"""API routes for the mentor endpoints."""

import logging

from fastapi import APIRouter, HTTPException

from .. import __version__
from ..config import settings
from ..llm import llm_client
from ..rag.retriever import get_retriever
from ..schemas import (
    AnalyzeRequest,
    ChatRequest,
    HealthResponse,
    HintRequest,
    MentorResponse,
)
from ..tutor import TutorContext, analyze, chat, hint as tutor_hint

logger = logging.getLogger("ilmu.mentor.api")

router = APIRouter(tags=["mentor"])


def _ctx_from(req, *, question: str | None = None) -> TutorContext:
    g = req.game_context
    return TutorContext(
        game_name=g.game_name,
        mission=g.mission,
        programming_concept=g.programming_concept,
        code=req.code,
        expected_behaviour=g.expected_behaviour,
        actual_behaviour=g.actual_behaviour,
        previous_hints=list(getattr(req, "previous_hints", None) or []),
        age_group=req.student.age_group,
        language=req.student.language,
        question=question,
        conversation_history=[(t.role, t.content) for t in req.conversation_history]
        if hasattr(req, "conversation_history") else None,
    )


@router.post("/mentor/chat", response_model=MentorResponse)
async def mentor_chat(req: ChatRequest) -> MentorResponse:
    """Context-aware tutoring chat. The response is retrieval-augmented: relevant
    knowledge-base sections are fetched before generation."""
    try:
        return chat(_ctx_from(req, question=req.question))
    except Exception as exc:  # noqa: BLE001
        logger.exception("chat endpoint failed")
        raise HTTPException(status_code=500, detail=f"mentor chat failed: {exc}") from exc


@router.post("/mentor/hint", response_model=MentorResponse)
async def mentor_hint(req: HintRequest) -> MentorResponse:
    """Progressive hint at level 1 (small), 2 (guided) or 3 (detailed)."""
    try:
        return tutor_hint(_ctx_from(req), req.hint_level)
    except Exception as exc:  # noqa: BLE001
        logger.exception("hint endpoint failed")
        raise HTTPException(status_code=500, detail=f"mentor hint failed: {exc}") from exc


@router.post("/mentor/analyze", response_model=MentorResponse)
async def mentor_analyze(req: AnalyzeRequest) -> MentorResponse:
    """Analyse the student's code for likely bugs using retrieved knowledge."""
    try:
        return analyze(_ctx_from(req))
    except Exception as exc:  # noqa: BLE001
        logger.exception("analyze endpoint failed")
        raise HTTPException(status_code=500, detail=f"mentor analyze failed: {exc}") from exc


@router.get("/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    try:
        retriever = get_retriever()
        chunks = retriever.store.size
        embedder = retriever.embedder.name
        store = retriever.store.name
        status = "ok"
    except Exception as exc:  # noqa: BLE001
        logger.exception("health check: RAG index unavailable")
        chunks, embedder, store = 0, "unavailable", "unavailable"
        status = "degraded"
    return HealthResponse(
        status=status,
        llm_connected=llm_client.connected,
        embedding_provider=embedder,
        vector_store=store,
        knowledge_chunks=chunks,
        version=__version__,
    )
