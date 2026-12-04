"""ILMUplay frontend-contract adapter endpoints.

The ILMUplay React frontend (see INTEGRATION_CONTRACTS.md in the ILMUplay repo)
speaks a specific request/response shape defined by its MentorAdapter:

  request:  studentId, gameId, missionId, programmingConcept (lowercase),
            currentCode, attemptCount, hintsRequested, studentQuestion
  response: message, hintLevel, isAnswerRevealed

These endpoints translate that shape into the mentor's internal tutoring
pipeline (RAG retrieval + LLM) and translate the answer back, so the frontend
can switch its mock adapter to this service with no UI changes.
"""

import logging
from typing import List, Literal, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from ..rag.retriever import get_retriever
from ..schemas import MentorResponse
from ..tutor import TutorContext, analyze as tutor_analyze, chat as tutor_chat, hint as tutor_hint

logger = logging.getLogger("ilmu.mentor.contract")

router = APIRouter(tags=["ilmuplay-contract"])

# Wau Adventure missions: how the game describes each mission for tutoring.
WAU_MISSIONS = {
    "mission-01": {
        "title": "The Missing Point",
        "concept": "variables",
        "mission": "Collect coins and grow your score",
        "expected": "Collecting a coin increases the score",
        "actual": "Coins are collected but the score stays at 0",
    },
    "mission-02": {
        "title": "Wrong Direction",
        "concept": "operators",
        "mission": "Steer the wau through the course",
        "expected": "Steering right moves the wau to the right",
        "actual": "The wau moves the opposite way to the steering",
    },
    "mission-03": {
        "title": "The Invisible Barrier",
        "concept": "conditions",
        "mission": "Dodge the obstacles",
        "expected": "The wau reacts when it touches an obstacle",
        "actual": "The wau crashes even though the collision check exists",
    },
    "mission-04": {
        "title": "Missing Obstacles",
        "concept": "loops",
        "mission": "Spawn the obstacle field",
        "expected": "Many obstacles appear along the flight path",
        "actual": "Only one obstacle ever appears",
    },
    "mission-05": {
        "title": "Broken Special Power",
        "concept": "functions",
        "mission": "Use the Wind Boost power",
        "expected": "Using the power makes the wau faster",
        "actual": "Nothing happens when the power is used",
    },
}

CONCEPT_MAP = {
    "variables": "Variables",
    "operators": "Operators",
    "conditions": "Conditions",
    "loops": "Loops",
    "functions": "Functions",
}


class ContractMentorRequest(BaseModel):
    """Exact request shape from ILMUplay's MentorAdapter (INTEGRATION_CONTRACTS.md)."""

    studentId: str = Field(min_length=1, max_length=64)
    gameId: str = Field(min_length=1, max_length=64)
    missionId: str = Field(min_length=1, max_length=64)
    programmingConcept: Literal["variables", "operators", "conditions", "loops", "functions"]
    currentCode: str = Field(max_length=8000)
    attemptCount: int = Field(default=0, ge=0, le=999)
    hintsRequested: int = Field(default=0, ge=0, le=99)
    studentQuestion: Optional[str] = Field(default=None, max_length=2000)
    missionTitle: Optional[str] = Field(default=None, max_length=120)
    objective: Optional[str] = Field(default=None, max_length=500)
    expected: Optional[str] = Field(default=None, max_length=500)
    observed: Optional[str] = Field(default=None, max_length=500)
    # extensions the mentor understands (optional, safe to omit)
    ageGroup: Literal["9-11", "12-15"] = "12-15"
    language: Literal["en", "ms"] = "en"
    conversationHistory: List[dict] = Field(default_factory=list, max_length=40)


class ContractMentorResponse(BaseModel):
    """Exact response shape expected by ILMUplay's MentorAdapter."""

    message: str
    hintLevel: int
    isAnswerRevealed: bool
    generatedBy: Literal["llm", "retrieval_fallback"]


def _game_title(game_id: str) -> str:
    return "Wau Adventure" if game_id == "wau-adventure" else game_id.replace("-", " ").title()


def _mission_context(req: ContractMentorRequest) -> TutorContext:
    info = WAU_MISSIONS.get(req.missionId)
    if info is None:
        # unknown mission (future games): still tutor, using generic context
        logger.info("Unknown missionId %s; using generic mission context", req.missionId)
        info = {"title": req.missionId, "concept": req.programmingConcept,
                "mission": "", "expected": "", "actual": ""}
    history = []
    for turn in req.conversationHistory[-12:]:
        role = turn.get("role")
        content = turn.get("text") or turn.get("content") or ""
        if role in ("student", "mentor") and content:
            history.append((role, str(content)[:600]))
    title = req.missionTitle or info["title"]
    objective = req.objective or info["mission"]
    return TutorContext(
        game_name=_game_title(req.gameId),
        mission=f"{title} — {objective}" if objective else title,
        programming_concept=CONCEPT_MAP.get(req.programmingConcept, req.programmingConcept.title()),
        code=req.currentCode or None,
        expected_behaviour=req.expected or info["expected"] or None,
        actual_behaviour=req.observed or info["actual"] or None,
        previous_hints=[],
        age_group=req.ageGroup,
        language=req.language,
        question=req.studentQuestion,
        conversation_history=history or None,
        connected_go=bool(req.missionTitle and req.expected and req.observed),
    )


@router.post("/mentor/sendMessage", response_model=ContractMentorResponse)
async def contract_send_message(req: ContractMentorRequest) -> ContractMentorResponse:
    """ILMUplay-contract chat: student asked a question about their mission."""
    if not (req.studentQuestion or "").strip():
        raise HTTPException(status_code=422, detail="studentQuestion is required for sendMessage")
    try:
        resp = tutor_chat(_mission_context(req))
    except Exception as exc:  # noqa: BLE001
        logger.exception("contract sendMessage failed")
        raise HTTPException(status_code=500, detail=f"mentor failed: {exc}") from exc
    return _to_contract(resp, hint_level=0)


@router.post("/mentor/requestHint", response_model=ContractMentorResponse)
async def contract_request_hint(req: ContractMentorRequest) -> ContractMentorResponse:
    """ILMUplay-contract progressive hint: level is derived from hintsRequested
    (1-3, clamped) unless the client passes an explicit hintLevel extension."""
    level = getattr(req, "hintLevel", None)
    if level not in (1, 2, 3):
        level = min(max(req.hintsRequested + 1, 1), 3) if req.hintsRequested else 1
    try:
        resp = tutor_hint(_mission_context(req), level)
    except Exception as exc:  # noqa: BLE001
        logger.exception("contract requestHint failed")
        raise HTTPException(status_code=500, detail=f"mentor failed: {exc}") from exc
    return _to_contract(resp, hint_level=resp.hint_level or level)


def _to_contract(resp: MentorResponse, hint_level: int) -> ContractMentorResponse:
    return ContractMentorResponse(
        message=resp.message,
        hintLevel=resp.hint_level if resp.hint_level is not None else hint_level,
        isAnswerRevealed=bool(resp.hint_level == 3),
        generatedBy=resp.generated_by,
    )
