"""ILMU Mentor tutoring core.

Every response is retrieval-augmented: the retriever runs first, then either
the LLM (grounded in the retrieved chunks) or the retrieval-grounded fallback
composer generates the student-facing text. The fallback never pretends to be
a model: responses are assembled from retrieved KB content and clearly
reported as generated_by="retrieval_fallback".
"""

import logging
import re
from dataclasses import dataclass

from .config import settings
from .llm import llm_client
from .prompts import (
    ANALYZE_USER_TEMPLATE,
    CHAT_USER_TEMPLATE,
    HINT_USER_TEMPLATE,
    build_context_block,
    build_system_prompt,
)
from .rag.retriever import RetrievalResult, build_search_query
from .schemas import MentorResponse, RetrievedChunk, RetrievalInfo

logger = logging.getLogger("ilmu.mentor.tutor")


@dataclass
class TutorContext:
    game_name: str
    mission: str | None
    programming_concept: str | None
    code: str | None
    expected_behaviour: str | None
    actual_behaviour: str | None
    previous_hints: list[str]
    age_group: str
    language: str
    question: str | None = None
    conversation_history: list[tuple[str, str]] | None = None
    connected_go: bool = False


# ---------------------------------------------------------------------------
# Fallback composer (no LLM key configured). Templates stay age/language
# adaptive by picking tone and phrasing per band.
# ---------------------------------------------------------------------------

_HINT_OPENERS = {
    ("en", "9-11"): "Great effort so far! Let's be code detectives together.",
    ("en", "12-15"): "Good attempt — let's narrow this down step by step.",
    ("ms", "9-11"): "Bagus usaha kamu! Jom kita jadi detektif kod bersama.",
    ("ms", "12-15"): "Cubaan yang baik — jom kita rungkaikan masalah ini langkah demi langkah.",
}

_FALLBACK_NOTICE = {
    "en": "ILMU Mentor is running in retrieval-only mode (no LLM API key configured). "
          "The guidance below is based on the matching knowledge-base sections.",
    "ms": "ILMU Mentor berjalan dalam mod capaian pengetahuan sahaja (kunci API LLM belum ditetapkan). "
          "Panduan di bawah berdasarkan bahagian pangkalan pengetahuan yang sepadan.",
}

_INVESTIGATE = {
    "en": "Try changing one thing and observe what happens — that's how programmers learn.",
    "ms": "Cuba ubah satu benda dan perhatikan apa berlaku — begitulah cara pengatur cara belajar.",
}


def _best_chunk(result: RetrievalResult):
    return result.chunks[0] if result.chunks else None


def _fallback_hint(ctx: TutorContext, result: RetrievalResult, level: int) -> MentorResponse:
    chunk = _best_chunk(result)
    opener = _HINT_OPENERS.get((ctx.language, ctx.age_group), _HINT_OPENERS[("en", "12-15")])
    notice = _FALLBACK_NOTICE[ctx.language]
    if ctx.connected_go:
        notice = ""
    if chunk is None:
        return MentorResponse(
            success=False,
            message=notice or _INVESTIGATE[ctx.language],
            hint_level=level,
            language=ctx.language,
            age_group=ctx.age_group,
            generated_by="retrieval_fallback",
            error="no_relevant_knowledge",
            suggested_action=_INVESTIGATE[ctx.language],
            next_hint_available=False,
            retrieval=RetrievalInfo(query=result.query, chunks=[], provider=result.provider),
        )
    concept = ctx.programming_concept or chunk.concept
    if level == 1:
        if ctx.language == "ms":
            message = (
                f"{opener} Ada satu petunjuk: baca semula bahagian tentang "
                f"\"{chunk.title}\" dalam topik {chunk.concept}. "
                f"Boleh kamu teka bahagian mana dalam kod kamu yang berkaitan dengannya?"
            )
            action = f"Kembali ke kod kamu dan cari baris yang berkaitan dengan {chunk.concept}."
        else:
            message = (
                f"{opener} Here's a clue: re-read the section about "
                f"\"{chunk.title}\" in the topic {chunk.concept}. "
                f"Can you guess which part of your code is related to it?"
            )
            action = f"Go back to your code and look for the lines related to {chunk.concept}."
    elif level == 2:
        excerpt = _first_sentences(chunk.text, 4)
        if ctx.language == "ms":
            message = (
                f"{opener} Bahagian kod yang berkemungkinan berkaitan: kawasan yang melibatkan "
                f"{chunk.concept}. Konsep: {excerpt}"
            )
            action = f"Bandingkan kod kamu dengan nota {chunk.concept} di atas — apa yang berbeza?"
        else:
            message = (
                f"{opener} The code section that likely matters: the area involving "
                f"{chunk.concept}. Concept refresher: {excerpt}"
            )
            action = f"Compare your code with the {chunk.concept} notes above — what's different?"
    else:
        excerpt = _first_sentences(chunk.text, 8)
        if ctx.language == "ms":
            message = (
                f"{opener} Penjelasan terperinci daripada nota {chunk.concept} ({chunk.title}):\n\n{excerpt}\n\n"
                f"{_INVESTIGATE[ctx.language]}"
            )
            action = f"Ubah kod kamu berdasarkan nota {chunk.concept}, kemudian uji semula permainan."
        else:
            message = (
                f"{opener} Detailed explanation from the {chunk.concept} notes ({chunk.title}):\n\n{excerpt}\n\n"
                f"{_INVESTIGATE[ctx.language]}"
            )
            action = f"Adjust your code following the {chunk.concept} notes, then re-test the game."
    return MentorResponse(
        success=True,
        concept=concept,
        hint_level=level,
        message=f"{notice}\n\n{message}" if notice and not _notice_suppressed() else message,
        suggested_action=action,
        next_hint_available=level < 3,
        language=ctx.language,
        age_group=ctx.age_group,
        generated_by="retrieval_fallback",
        retrieval=RetrievalInfo(
            query=result.query,
            chunks=[RetrievedChunk(source_doc=c.source_doc, concept=c.concept, title=c.title, similarity=s)
                    for c, s in zip(result.chunks, result.similarities)],
            provider=result.provider,
        ),
    )


def _notice_suppressed() -> bool:
    return False


def _first_sentences(text: str, n: int) -> str:
    text = re.sub(r"```.*?```", "", text, flags=re.S).strip()
    parts = [p.strip() for p in text.split("\n") if p.strip()][: n * 2]
    return " ".join(parts)[:600]


def _fallback_chat(ctx: TutorContext, result: RetrievalResult) -> MentorResponse:
    resp = _fallback_hint(ctx, result, 2)
    if ctx.language == "ms" and ctx.question:
        prefix = f"Soalan kamu: \"{ctx.question}\"\n\n"
        resp.message = prefix + resp.message
    elif ctx.question:
        prefix = f"Your question: \"{ctx.question}\"\n\n"
        resp.message = prefix + resp.message
    resp.hint_level = None
    resp.next_hint_available = True
    return resp


# ---------------------------------------------------------------------------
# Main entry points
# ---------------------------------------------------------------------------

def _retrieval_for(ctx: TutorContext) -> RetrievalResult:
    from .rag.retriever import get_retriever

    query = build_search_query(
        programming_concept=ctx.programming_concept,
        question=ctx.question,
        expected_behaviour=ctx.expected_behaviour,
        actual_behaviour=ctx.actual_behaviour,
        game_name=ctx.game_name,
        previous_hints=ctx.previous_hints,
    )
    return get_retriever().retrieve(query, concept_hint=ctx.programming_concept,
                                    exclude_legacy_wau_missions=ctx.connected_go)


def _retrieval_info(result: RetrievalResult) -> RetrievalInfo:
    return RetrievalInfo(
        query=result.query,
        chunks=[
            RetrievedChunk(source_doc=c.source_doc, concept=c.concept, title=c.title, similarity=s)
            for c, s in zip(result.chunks, result.similarities)
        ],
        provider=result.provider,
    )


def chat(ctx: TutorContext) -> MentorResponse:
    result = _retrieval_for(ctx)
    system = build_system_prompt(ctx.age_group, ctx.language)
    user = CHAT_USER_TEMPLATE.format(
        knowledge=result.context_block(),
        context=build_context_block(
            game_name=ctx.game_name,
            mission=ctx.mission,
            programming_concept=ctx.programming_concept,
            code=ctx.code,
            expected_behaviour=ctx.expected_behaviour,
            actual_behaviour=ctx.actual_behaviour,
            previous_hints=ctx.previous_hints,
            question=ctx.question,
            conversation_history=ctx.conversation_history,
        ),
    )
    answer = llm_client.generate(system, user)
    if answer is None:
        logger.info("LLM unavailable; using retrieval fallback for chat")
        return _fallback_chat(ctx, result)
    return MentorResponse(
        success=True,
        concept=ctx.programming_concept or (_best_chunk(result).concept if result.chunks else None),
        message=answer.strip(),
        suggested_action=_closing_action(ctx.language),
        next_hint_available=True,
        language=ctx.language,
        age_group=ctx.age_group,
        generated_by="llm",
        retrieval=_retrieval_info(result),
    )


def hint(ctx: TutorContext, level: int) -> MentorResponse:
    result = _retrieval_for(ctx)
    system = build_system_prompt(ctx.age_group, ctx.language, hint_level=level)
    user = HINT_USER_TEMPLATE.format(
        knowledge=result.context_block(),
        context=build_context_block(
            game_name=ctx.game_name,
            mission=ctx.mission,
            programming_concept=ctx.programming_concept,
            code=ctx.code,
            expected_behaviour=ctx.expected_behaviour,
            actual_behaviour=ctx.actual_behaviour,
            previous_hints=ctx.previous_hints,
            question=None,
        ),
        hint_level=level,
    )
    data = llm_client.generate_json(system, user)
    if data is None:
        logger.info("LLM unavailable; using retrieval fallback for hint level %d", level)
        return _fallback_hint(ctx, result, level)
    return MentorResponse(
        success=True,
        concept=data.get("concept") or ctx.programming_concept
        or (_best_chunk(result).concept if result.chunks else None),
        hint_level=level,
        message=str(data.get("message", "")).strip() or "Let's look at this together — try the hint again.",
        suggested_action=data.get("suggested_action"),
        next_hint_available=level < 3,
        language=ctx.language,
        age_group=ctx.age_group,
        generated_by="llm",
        retrieval=_retrieval_info(result),
    )


def analyze(ctx: TutorContext) -> MentorResponse:
    result = _retrieval_for(ctx)
    system = build_system_prompt(ctx.age_group, ctx.language)
    user = ANALYZE_USER_TEMPLATE.format(
        knowledge=result.context_block(),
        context=build_context_block(
            game_name=ctx.game_name,
            mission=ctx.mission,
            programming_concept=ctx.programming_concept,
            code=ctx.code,
            expected_behaviour=ctx.expected_behaviour,
            actual_behaviour=ctx.actual_behaviour,
            previous_hints=ctx.previous_hints,
            question=None,
        ),
    )
    data = llm_client.generate_json(system, user)
    if data is None:
        logger.info("LLM unavailable; using retrieval fallback for analyze")
        resp = _fallback_chat(ctx, result)
        resp.next_hint_available = True
        return resp
    issues = data.get("issues") or []
    message = str(data.get("message", "")).strip()
    if issues:
        bullet = "\n".join(f"- {i}" for i in issues)
        message = f"{message}\n\n{bullet}" if message else bullet
    return MentorResponse(
        success=True,
        concept=data.get("concept") or ctx.programming_concept
        or (_best_chunk(result).concept if result.chunks else None),
        message=message or "Could not identify a specific issue — try describing the expected vs actual behaviour.",
        suggested_action=data.get("suggested_action"),
        next_hint_available=True,
        language=ctx.language,
        age_group=ctx.age_group,
        generated_by="llm",
        retrieval=_retrieval_info(result),
    )


def _closing_action(language: str) -> str:
    if language == "ms":
        return "Cuba ubah satu benda dalam kod dan uji semula — kemudian beritahu saya apa berlaku."
    return "Try changing one thing in your code and re-test — then tell me what happened."
