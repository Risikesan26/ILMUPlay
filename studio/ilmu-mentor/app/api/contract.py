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
from ..schemas import (
    AdaptiveHintMixin,
    LessonIntro,
    LessonIntroRequest,
    MentorChatRequest,
    MentorChatResponse,
    MentorResponse,
)
from ..session_context import get_session_context_store, select_hint_level
from ..tutor import (
    TutorContext,
    analyze as tutor_analyze,
    chat as tutor_chat,
    chat_conversational as tutor_chat_conversational,
    hint as tutor_hint,
    lesson_intro as tutor_lesson_intro,
)

logger = logging.getLogger("ilmu.mentor.contract")

router = APIRouter(tags=["ilmuplay-contract"])

# Wau Adventure missions: how the game describes each mission for tutoring.
# Matches the updated game's mission order (m1 = movement, m2 = variables, …).
WAU_MISSIONS = {
    "mission-01": {
        "title": "The Confused Kite",
        "concept": "operators",
        "mission": "Steer the wau through the course",
        "expected": "UP moves the kite toward the top of the screen",
        "actual": "The kite moves the opposite way to the direction you press",
    },
    "mission-02": {
        "title": "The Missing Score",
        "concept": "variables",
        "mission": "Collect coins and grow your score",
        "expected": "Collecting a coin adds 1 to the score",
        "actual": "Coins are collected but the score stays the same",
    },
    "mission-03": {
        "title": "The Invisible Collision",
        "concept": "conditions",
        "mission": "Dodge the obstacles",
        "expected": "Touching an obstacle while unprotected costs one life",
        "actual": "You hit an obstacle, but your lives did not change",
    },
    "mission-04": {
        "title": "The Lonely Obstacle",
        "concept": "loops",
        "mission": "Spawn the obstacle field",
        "expected": "Exactly five obstacles appear in the opening wave",
        "actual": "Only one obstacle ever appears",
    },
    "mission-05": {
        "title": "The Broken Shield",
        "concept": "functions",
        "mission": "Block damage with the shield",
        "expected": "An active shield prevents collision damage",
        "actual": "The shield glows, but collisions still cost lives",
    },
}

CONCEPT_MAP = {
    "variables": "Variables",
    "operators": "Operators",
    "conditions": "Conditions",
    "loops": "Loops",
    "functions": "Functions",
}


class ContractMentorRequest(AdaptiveHintMixin):
    """Exact request shape from ILMUplay's MentorAdapter (INTEGRATION_CONTRACTS.md),
    extended with the session-scoped adaptive-hint fields (optional)."""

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
    editorMode: Optional[Literal["blocks", "text"]] = None
    conversationHistory: List[dict] = Field(default_factory=list, max_length=40)


class ContractMentorResponse(BaseModel):
    """Exact response shape expected by ILMUplay's MentorAdapter."""

    message: str
    hintLevel: int
    isAnswerRevealed: bool
    generatedBy: Literal["llm", "retrieval_fallback"]


def _game_title(game_id: str) -> str:
    return "Wau Adventure" if game_id == "wau-adventure" else game_id.replace("-", " ").title()


def _mission_context(req: ContractMentorRequest, previous_hints: Optional[List[str]] = None) -> TutorContext:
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
        previous_hints=previous_hints or [],
        age_group=req.ageGroup,
        language=req.language,
        question=req.studentQuestion,
        conversation_history=history or None,
        connected_go=bool(req.missionTitle and req.expected and req.observed),
        editor_mode=req.editorMode,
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
    """Adaptive progressive hint.

    The level is selected from the session's observed learning behaviour
    (failed attempts, repeated mistakes, hints already given and whether
    they helped) when a sessionKey is provided — not blindly 1->2->3.
    Without a session (older clients), falls back to the hintsRequested
    derivation. An explicit hintLevel still wins (manual override).
    """
    store = get_session_context_store()
    try:
        ctx_record = store.get(req.sessionKey)
        if req.attemptEvent:
            store.note_attempt(
                req.sessionKey,
                mission=req.missionId,
                concept=req.programmingConcept,
                code=req.currentCode or None,
                passed=(req.attemptEvent == "solved") or None,
            )
            ctx_record = store.get(req.sessionKey)
        if req.sessionKey:
            # seed the context from the client's counters on first contact
            if ctx_record is None and (req.attemptCount or req.hintsRequested):
                ctx_record = store.ensure(req.sessionKey)
                ctx_record.failed_attempts = max(ctx_record.failed_attempts, req.attemptCount)
        level = getattr(req, "hintLevel", None)
        if level not in (1, 2, 3):
            if ctx_record is not None:
                level = select_hint_level(ctx_record)
            else:
                level = min(max(req.hintsRequested + 1, 1), 3) if req.hintsRequested else 1
        resp = tutor_hint(
            _mission_context(req, previous_hints=[h.text for h in ctx_record.hints] if ctx_record else []),
            level,
            session_ctx=ctx_record,
        )
        if req.sessionKey:
            store.note_hint(req.sessionKey, level, resp.message, req.missionId)
    except HTTPException:
        raise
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


@router.post("/mentor/lessonIntro", response_model=LessonIntro)
async def contract_lesson_intro(req: LessonIntroRequest) -> LessonIntro:
    """Pre-mission lesson introduction: the spoken lesson the virtual mentor
    narrates before a debugging mission starts. Content is grounded in the
    mission brief supplied by the game (title, concept, objective,
    expected/observed behaviour) plus the RAG knowledge base, and cached per
    (mission, language, age group) so revisits repeat the lesson."""
    concept = (req.programmingConcept or "").strip()
    if not concept:
        info = WAU_MISSIONS.get(req.missionId)
        concept = info["concept"] if info else "Programming"
    try:
        ctx = TutorContext(
            game_name=_game_title(req.gameId),
            mission=req.missionTitle or req.missionId,
            programming_concept=CONCEPT_MAP.get(concept, concept.title()),
            code=None,
            expected_behaviour=req.expected,
            actual_behaviour=req.observed or req.bugDescription,
            previous_hints=[],
            age_group=req.ageGroup,
            language=req.language,
            question=None,
            conversation_history=None,
            connected_go=True,
        )
        return tutor_lesson_intro(ctx)
    except Exception as exc:  # noqa: BLE001
        logger.exception("contract lessonIntro failed")
        raise HTTPException(status_code=500, detail=f"mentor failed: {exc}") from exc


@router.post("/mentor/mentorChat", response_model=MentorChatResponse)
async def contract_mentor_chat(req: MentorChatRequest) -> MentorChatResponse:
    """Conversational mentor chat for the interactive debugging stage.

    Intent-aware and context-aware: the reply is grounded in the mission
    brief, the student's current code, the recent conversation history, the
    session's adaptive-hint context (attempts, hints given, whether they
    helped) and the retrieved knowledge base, follows short-response rules
    by default, and carries structured character behaviour (emotion,
    animation, speaking style, response type) for the frontend's mentor."""
    concept = (req.programmingConcept or "").strip()
    if not concept:
        concept = "Programming"
    history = [
        (turn.role, turn.content[:600])
        for turn in req.conversationHistory[-10:]
    ]
    # session-scoped hint context: record attempt outcomes so follow-up
    # questions and future hints know how the attempt went
    session_store = get_session_context_store()
    if req.attemptEvent:
        session_store.note_attempt(
            req.sessionKey,
            mission=req.missionId,
            concept=concept,
            code=req.currentCode or None,
            passed=(req.attemptEvent == "solved") or None,
        )
    session_ctx = session_store.get(req.sessionKey)
    previous_hints = [h.text for h in session_ctx.hints] if session_ctx else []
    try:
        ctx = TutorContext(
            game_name=_game_title(req.gameId),
            mission=f"{req.missionTitle} — {req.objective}" if req.objective else (req.missionTitle or req.missionId),
            programming_concept=CONCEPT_MAP.get(concept, concept.title()),
            code=req.currentCode or None,
            expected_behaviour=req.expected,
            actual_behaviour=req.observed,
            previous_hints=previous_hints,
            age_group=req.ageGroup,
            language=req.language,
            question=req.studentQuestion,
            conversation_history=history or None,
            connected_go=bool(req.missionTitle and req.expected and req.observed),
            editor_mode=req.editorMode,
        )
        return tutor_chat_conversational(ctx, session_ctx=session_ctx)
    except Exception as exc:  # noqa: BLE001
        logger.exception("contract mentorChat failed")
        raise HTTPException(status_code=500, detail=f"mentor failed: {exc}") from exc
