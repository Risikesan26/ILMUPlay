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
    CHAT_CONVERSATIONAL_SYSTEM_TEMPLATE,
    CHAT_CONVERSATIONAL_USER_TEMPLATE,
    CHAT_USER_TEMPLATE,
    HINT_USER_TEMPLATE,
    LESSON_INTRO_USER_TEMPLATE,
    build_context_block,
    build_system_prompt,
)
from .rag.retriever import RetrievalResult, build_search_query
from .schemas import (
    LessonDialogue,
    LessonIntro,
    MentorChatResponse,
    MentorResponse,
    RetrievedChunk,
    RetrievalInfo,
)
from .session_context import SessionContext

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
    editor_mode: str | None = None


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

# sentinel: "concept hint not overridden"
_UNSET = object()


def _concepts_in(text: str) -> set[str]:
    """Concept keywords present in a free-text message (question or label)."""
    lowered = text.lower()
    found = set()
    for key, words in _CONCEPT_KEYWORDS.items():
        if any(word in lowered for word in words):
            found.add(key)
    return found


def _retrieval_for(ctx: TutorContext, concept_hint: str | None | object = _UNSET) -> RetrievalResult:
    from .rag.retriever import get_retriever

    query = build_search_query(
        programming_concept=ctx.programming_concept,
        question=ctx.question,
        expected_behaviour=ctx.expected_behaviour,
        actual_behaviour=ctx.actual_behaviour,
        game_name=ctx.game_name,
        previous_hints=ctx.previous_hints,
    )
    hint = ctx.programming_concept if concept_hint is _UNSET else concept_hint
    return get_retriever().retrieve(query, concept_hint=hint,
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
            editor_mode=ctx.editor_mode,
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


def hint(ctx: TutorContext, level: int, session_ctx: SessionContext | None = None) -> MentorResponse:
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
            editor_mode=ctx.editor_mode,
        ),
        session_context=_session_context_block(session_ctx),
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


# ---------------------------------------------------------------------------
# Pre-mission lesson introduction (virtual mentor spoken lesson)
# ---------------------------------------------------------------------------

_LESSON_EMOTIONS = {
    "happy", "explaining", "thinking", "encouraging",
    "curious", "proud", "celebrate", "reassure",
}
_LESSON_ANIMATIONS = {"greeting", "talking", "pointing", "cheer"}

_DIALOGUE_MIN = 3
_DIALOGUE_MAX = 6
_TEXT_MAX = 600

# In-process cache: revisiting a mission repeats the same lesson instead of
# generating a new one every time.
_LESSON_CACHE: dict[tuple[str | None, str, str], LessonIntro] = {}


def lesson_intro(ctx: TutorContext) -> LessonIntro:
    """Generate the spoken pre-mission lesson for the current mission.

    LLM path (grounded in retrieved KB chunks) or retrieval-grounded fallback
    that composes a fixed five-beat teaching arc from the mission context and
    the best retrieved concept chunk.
    """
    cache_key = (ctx.mission, ctx.language, ctx.age_group)
    if cache_key in _LESSON_CACHE:
        return _LESSON_CACHE[cache_key]
    result = _retrieval_for(ctx)
    data = None
    if llm_client.connected:
        system = build_system_prompt(ctx.age_group, ctx.language)
        user = LESSON_INTRO_USER_TEMPLATE.format(
            knowledge=result.context_block(),
            context=build_context_block(
                game_name=ctx.game_name,
                mission=ctx.mission,
                programming_concept=ctx.programming_concept,
                code=None,  # the lesson plays BEFORE the student sees code
                expected_behaviour=ctx.expected_behaviour,
                actual_behaviour=ctx.actual_behaviour,
                previous_hints=[],
                question=None,
            ),
        )
        data = llm_client.generate_json(system, user)
    lesson = _lesson_from_llm(data) if data else None
    if lesson is None:
        logger.info("LLM unavailable or invalid; using retrieval fallback for lesson intro")
        lesson = _fallback_lesson(ctx, result)
    _LESSON_CACHE[cache_key] = lesson
    return lesson


def _lesson_from_llm(data: dict) -> LessonIntro | None:
    dialogues_raw = data.get("dialogues")
    if not isinstance(dialogues_raw, list):
        return None
    dialogues: list[LessonDialogue] = []
    for i, entry in enumerate(dialogues_raw):
        if not isinstance(entry, dict):
            return None
        text = str(entry.get("text", "")).strip()
        if not text:
            return None
        emotion = str(entry.get("emotion", "explaining")).strip() or "explaining"
        animation = str(entry.get("animation", "talking")).strip() or "talking"
        dialogues.append(LessonDialogue(
            id=i + 1,
            text=text[:_TEXT_MAX],
            emotion=emotion if emotion in _LESSON_EMOTIONS else "explaining",
            animation=animation if animation in _LESSON_ANIMATIONS else "talking",
        ))
    if not (_DIALOGUE_MIN <= len(dialogues) <= _DIALOGUE_MAX):
        return None
    topic = str(data.get("topic", "")).strip() or "Lesson"
    return LessonIntro(topic=topic[:120], dialogues=dialogues, generatedBy="llm")


_LESSON_BEATS = {
    "en": {
        "greeting": "Hey there! Welcome back, young programmer. Today we are going to learn about "
                     "{concept} — one of the superpowers that makes our game work.",
        "concept": "Here is the big idea: {concept_text} Keep that in mind, because our game uses it "
                   "every single time you fly.",
        "example": "Think about it like this: {example} That is exactly what {concept} does for us in "
                   "Wau Adventure.",
        "bug": "In today's mission, \"{mission}\", something is wrong with the way the game uses "
               "{concept}. Watch the flight closely: {observed}. Your challenge is to investigate the "
               "code, find the mistake, and fix it. I will not spoil the answer — that is your job!",
        "encourage": "Do not worry if you get stuck. Ask me for hints any time, and remember: "
                     "debugging is about understanding the problem, not guessing. Ready to give it a try?",
    },
    "ms": {
        "greeting": "Hai! Selamat kembali, pengatur cara muda. Hari ini kita akan belajar tentang "
                     "{concept} — salah satu kuasa hebat yang membuatkan permainan kita berfungsi.",
        "concept": "Ini idea besarnya: {concept_text} Ingat ini, kerana permainan kita "
                   "menggunakannya setiap kali kamu terbang.",
        "example": "Fikirkan seperti ini: {example} Itulah tugas {concept} dalam Wau Adventure.",
        "bug": "Dalam misi hari ini, \"{mission}\", ada yang tidak kena dengan cara permainan "
               "menggunakan {concept}. Perhatikan penerbangan kamu: {observed}. Tugasan kamu ialah "
               "menyiasat kod, mencari kesilapan, dan membetulkannya. Saya tidak akan beri jawapan — "
               "itu tugas kamu!",
        "encourage": "Jangan risau kalau tersangkut. Tanya saya petunjuk bila-bila masa, dan ingat: "
                     "debugging adalah tentang memahami masalah, bukan meneka. Sedia untuk mencuba?",
    },
}

_FALLBACK_CONCEPT_SENTENCES = {
    ("variable", "en"): "a variable is a labelled box that stores a value, and the game reads and "
                        "updates that value as you play",
    ("variable", "ms"): "variable ialah kotak berlabel yang menyimpan nilai, dan permainan membaca "
                        "serta mengemas kini nilai itu semasa kamu bermain",
    ("operator", "en"): "operators like + and - decide how numbers change, so the direction your "
                        "kite moves depends on them",
    ("operator", "ms"): "operator seperti + dan - menentukan bagaimana nombor berubah, jadi arah "
                        "kite kamu terbang bergantung padanya",
    ("condition", "en"): "conditions let the game ask yes-or-no questions and act on the answer",
    ("condition", "ms"): "condition membolehkan permainan bertanya soalan ya-tidak dan bertindak "
                         "mengikut jawapannya",
    ("loop", "en"): "a loop repeats one instruction many times instead of writing it many times",
    ("loop", "ms"): "loop mengulang satu arahan berkali-kali dan bukannya menulisnya berkali-kali",
    ("function", "en"): "a function is a named mini-program: it takes input, does its job, and "
                        "returns an answer",
    ("function", "ms"): "function ialah mini-program bernama: ia menerima input, melakukan "
                        "kerjanya, dan memulangkan jawapan",
}

_FALLBACK_CONCEPT_EXAMPLES = {
    ("variable", "en"): "imagine a small labelled box that stores your coin count — every coin you "
                        "collect goes into that box",
    ("variable", "ms"): "bayangkan kotak berlabel kecil yang menyimpan bilangan syiling kamu — "
                        "setiap syiling yang kamu kutip masuk ke dalam kotak itu",
    ("operator", "en"): "imagine a remote control where pressing UP must take you up, and the maths "
                        "inside decides which way you actually go",
    ("operator", "ms"): "bayangkan alat kawalan jauh yang menekan UP mesti membawa kamu ke atas, dan "
                        "kiraan di dalam menentukan arah sebenar kamu",
    ("condition", "en"): "the game constantly asks yes-or-no questions — 'did the kite touch an "
                         "obstacle?' — and acts on the answer",
    ("condition", "ms"): "permainan sentiasa bertanya soalan ya-tidak — 'adakah kite menyentuh "
                         "halangan?' — dan bertindak mengikut jawapannya",
    ("loop", "en"): "instead of writing the same instruction five times, a loop repeats one "
                    "instruction for you",
    ("loop", "ms"): "seandainya menulis arahan yang sama lima kali, loop mengulang satu arahan "
                    "untuk kamu",
    ("function", "en"): "a function is a mini-machine: you hand it an input, and it hands back an "
                        "answer",
    ("function", "ms"): "function ialah mesin kecil: kamu beri input, ia memulangkan jawapan",
}

_CONCEPT_KEYWORDS = {
    "variable": ("variable", "assignment", "data type", "store"),
    "operator": ("operator", "arithmetic", "direction", "movement"),
    "condition": ("condition", "boolean", "if", "logic"),
    "loop": ("loop", "repeat", "iteration"),
    "function": ("function", "return", "parameter", "reusable"),
}


def _concept_key(concept: str) -> str | None:
    lowered = concept.lower()
    for key, words in _CONCEPT_KEYWORDS.items():
        if any(word in lowered for word in words):
            return key
    return None


def _fallback_lesson(ctx: TutorContext, result: RetrievalResult) -> LessonIntro:
    chunk = _best_chunk(result)
    concept = ctx.programming_concept or (chunk.concept if chunk else "Programming")
    language = ctx.language if ctx.language in _LESSON_BEATS else "en"
    key = _concept_key(concept) or _concept_key(chunk.concept if chunk else "")
    concept_sentence = (
        _FALLBACK_CONCEPT_SENTENCES.get((key, language))
        or ("it is a core building block of every program" if language == "en"
            else "ia adalah blok asas setiap program")
    )
    concept_text = concept_sentence + "."
    example = (
        _FALLBACK_CONCEPT_EXAMPLES.get((key, language))
        or ("it is a tool the game uses every frame" if language == "en"
            else "ia adalah alat yang permainan gunakan setiap frame")
    )
    def beat(name: str, **fields: str) -> str:
        text = _LESSON_BEATS[language][name].format(**fields)
        if ctx.age_group == "9-11":
            text = text.replace(" — ", ". ").replace("; ", ". ")
        return text

    dialogues = [
        LessonDialogue(id=1, text=beat("greeting", concept=concept),
                       emotion="happy", animation="greeting"),
        LessonDialogue(id=2, text=beat("concept", concept=concept, concept_text=concept_text),
                       emotion="explaining", animation="talking"),
        LessonDialogue(id=3, text=beat("example", concept=concept, example=example),
                       emotion="explaining", animation="pointing"),
        LessonDialogue(id=4, text=beat("bug", concept=concept,
                                       mission=ctx.mission or "today's mission",
                                       observed=(ctx.actual_behaviour or "the game does not behave "
                                                 "the way it should")),
                       emotion="thinking", animation="talking"),
        LessonDialogue(id=5, text=beat("encourage"),
                       emotion="encouraging", animation="cheer"),
    ]
    return LessonIntro(topic=concept, dialogues=dialogues, generatedBy="retrieval_fallback")


# ---------------------------------------------------------------------------
# Conversational mentor chat — intent-aware, short-mode, structured reaction.
# ---------------------------------------------------------------------------

_CHAT_EMOTIONS = {
    "happy", "excited", "curious", "thinking", "confused",
    "encouraging", "concerned", "proud", "neutral", "celebrating",
}
_CHAT_ANIMATIONS = {"greeting", "explain", "point", "cheer", "nod", "wave", "think", "idle"}
_CHAT_SPEAKING = {"enthusiastic", "warm", "calm", "playful", "neutral"}
_CHAT_TYPES = {
    "explanation", "example", "guidance", "clarification", "encouragement",
    "celebration", "correction", "smalltalk", "unknown",
}


def chat_conversational(ctx: TutorContext, session_ctx: "SessionContext | None" = None) -> MentorChatResponse:
    """Intent-aware conversational reply with structured character behaviour.

    LLM path: grounded in retrieved KB chunks, conversation history, the
    student's code and (when present) the session's adaptive-hint context,
    with strict short-response rules. Fallback path: a light intent
    classifier composes a concise, KB-grounded reply with an appropriate
    emotion — varied, never a single fixed template.
    """
    # If the student's message clearly discusses a DIFFERENT concept than the
    # mission's (e.g. "what is a loop?" during the variables mission), drop
    # the mission-concept retrieval boost so the answer is about what they
    # actually asked.
    question_concepts = _concepts_in(ctx.question or "")
    mission_concepts = _concepts_in(ctx.programming_concept or "")
    hint = None if question_concepts and not (question_concepts & mission_concepts) else _UNSET
    result = _retrieval_for(ctx, concept_hint=hint)
    data = None
    if llm_client.connected:
        system = CHAT_CONVERSATIONAL_SYSTEM_TEMPLATE.format(persona=build_system_prompt(ctx.age_group, ctx.language))
        user = CHAT_CONVERSATIONAL_USER_TEMPLATE.format(
            knowledge=result.context_block(),
            context=build_context_block(
                game_name=ctx.game_name,
                mission=ctx.mission,
                programming_concept=ctx.programming_concept,
                code=ctx.code,
                expected_behaviour=ctx.expected_behaviour,
                actual_behaviour=ctx.actual_behaviour,
                previous_hints=ctx.previous_hints,
                question=None,  # the student message is quoted in the template
                conversation_history=ctx.conversation_history,
                editor_mode=ctx.editor_mode,
            ),
            session_context=_session_context_block(session_ctx),
            question=ctx.question or "",
        )
        data = llm_client.generate_json(system, user)
    if data:
        reply = _chat_from_llm(data)
        if reply is not None:
            return reply
    logger.info("LLM unavailable or invalid; using intent-aware fallback for chat")
    return _fallback_chat_conversational(ctx, result)


def _session_context_block(session_ctx: "SessionContext | None") -> str:
    """Render the session-scoped adaptive-hint context for the prompts."""
    if session_ctx is None:
        return "SESSION LEARNING CONTEXT: first contact in this session — no attempts or hints yet."
    lines = ["SESSION LEARNING CONTEXT (this student, this session only):"]
    lines.append(f"- Attempts so far: {session_ctx.total_attempts} "
                 f"({session_ctx.failed_attempts} did not pass)")
    if session_ctx.repeated_mistake():
        lines.append("- The student has submitted the SAME wrong code more than once.")
    if session_ctx.solved:
        outcome = "after receiving hints" if session_ctx.solved_after_hint else "independently, without hints"
        lines.append(f"- Mission SOLVED in this session ({outcome}).")
    if session_ctx.hints:
        lines.append(f"- Hints already given in this session ({len(session_ctx.hints)}):")
        for h in session_ctx.hints[-4:]:
            lines.append(f"    level {h.level}: {h.text}")
        improved = session_ctx.improved_after_hint()
        if improved is True:
            lines.append("- The student's code changed after the last hint (progress).")
        elif improved is False:
            lines.append("- The last hint did NOT change the student's code.")
    else:
        lines.append("- No hints given yet in this session.")
    return "\n".join(lines)


def _chat_from_llm(data: dict) -> MentorChatResponse | None:
    message = str(data.get("message", "")).strip()
    if not message:
        return None
    emotion = str(data.get("emotion", "neutral")).strip() or "neutral"
    animation = str(data.get("animation", "idle")).strip() or "idle"
    speaking = str(data.get("speakingStyle", "neutral")).strip() or "neutral"
    resp_type = str(data.get("responseType", "unknown")).strip() or "unknown"
    return MentorChatResponse(
        message=message[:1500],
        emotion=emotion if emotion in _CHAT_EMOTIONS else "neutral",
        animation=animation if animation in _CHAT_ANIMATIONS else "idle",
        speakingStyle=speaking if speaking in _CHAT_SPEAKING else "neutral",
        responseType=resp_type if resp_type in _CHAT_TYPES else "unknown",
        generatedBy="llm",
    )


# Light intent classifier for the no-LLM fallback. It recognises the shape of
# a message (question / confusion / frustration / progress / greeting / …)
# and picks a reply pattern; wording is varied per intent and grounded in the
# retrieved chunk, so replies stay concise and non-templated without a model.
_INTENT_MARKERS = {
    "greeting": ("hi mentor", "hello", "hey", "hai mentor", "good morning", "good afternoon"),
    "progress": ("i fixed", "i solved", "it works now", "fixed it", "i did it", "i got it"),
    "frustration": ("nothing works", "i've tried everything", "too difficult", "so hard",
                    "i give up", "still doesn't work", "masih tak jadi", "penat"),
    "confusion": ("i don't understand", "i dont understand", "confused", "lost", "i'm stuck",
                  "tak faham", "i have no idea"),
    "clarification": ("what do you mean", "can you explain more", "explain in more detail",
                      "tell me more", "explain further", "why exactly"),
    "example": ("give me an example", "show me an example", "for example", "example please",
                "another example"),
    "progress_confident": ("i think i know", "i think the answer", "i think i should"),
}


def _classify_intent(message: str) -> str:
    lowered = message.lower().strip()
    for intent, markers in _INTENT_MARKERS.items():
        if any(marker in lowered for marker in markers):
            return intent
    if lowered.endswith("?") or lowered.startswith(("what", "why", "how", "where", "when",
                                                     "who", "which", "can", "does", "is", "are")):
        return "question"
    return "statement"


_FALLBACK_CHAT_LINES = {
    "greeting": {
        "en": ["Hey! Ready to keep hunting that bug?", "Hi there! Where are we stuck — want a hint?",
               "Hello! I'm here whenever you need me."],
        "ms": ["Hai! Sedia terus memburu bug itu?", "Hai! Kat mana kita tersangkut — nak petunjuk?"],
    },
    "progress": {
        "en": ["Nice detective work! Run it on Go and see the tests confirm your fix.",
               "Love that! Go will double-check it — run the code and watch what happens.",
               "Great progress! Test it on Go and watch the mission complete."],
        "ms": ["Kerja detektif yang bagus! Uji di Go dan lihat keputusannya.",
               "Bagus! Jalankan di Go dan perhatikan apa berlaku."],
    },
    "frustration": {
        "en": ["Take a breath — debugging is genuinely tricky. Let's check one line together: {next_step}",
               "That's a normal part of coding. Try one small change and watch what happens: {next_step}",
               "You've been close for a while — let's narrow it down: {next_step}"],
        "ms": ["Tarik nafas — memang debugging ini mencabar. Jom semak satu baris: {next_step}",
               "Perkara biasa dalam pengaturan cara. Cubalah satu perubahan kecil: {next_step}"],
    },
    "confusion": {
        "en": ["No problem — simpler version: {concept_line} Want to try checking {next_step}?",
               "Let's take it one step at a time. {concept_line} Look at {next_step} first.",
               "Totally fine to be confused. Here's the short version: {concept_line}"],
        "ms": ["Tak apa — versi lebih mudah: {concept_line}",
               "Jom satu langkah demi satu. {concept_line} Lihat {next_step} dulu."],
    },
    "clarification": {
        "en": ["Of course — {concept_line} In our mission, that means {next_step}.",
               "Happy to expand: {concept_line} Concretely: {next_step}."],
        "ms": ["Mestilah — {concept_line} Dalam misi kita, itu bermakna {next_step}."],
    },
    "example": {
        "en": ["Here's one from our game: {concept_line} Try spotting it around {next_step}.",
               "In Wau Adventure: {concept_line} Your mission is exactly that, at {next_step}."],
        "ms": ["Contoh dari permainan kita: {concept_line} Cuba lihat di {next_step}."],
    },
    "progress_confident": {
        "en": ["Worth trying! Make the change and watch the game — the result will tell you.",
               "Sounds promising — test it on Go and observe what changes.",
               "Good hypothesis! Edit it, run it, and see if the behaviour changes."],
        "ms": ["Boleh cuba! Buat perubahan itu dan perhatikan permainan.",
               "Bunyi menarik — uji di Go dan lihat apa berubah."],
    },
    "question": {
        "en": ["{concept_line} Does that help with what you're seeing?",
               "{concept_line} Related to this mission: check {next_step}.",
               "Short version: {concept_line}"],
        "ms": ["{concept_line} Ada membantu?",
               "{concept_line} Berkaitan misi ini: semak {next_step}."],
    },
    "statement": {
        "en": ["Interesting thought! {concept_line} Want a hint about {next_step}?",
               "Let's think about that: {concept_line} Start by checking {next_step}."],
        "ms": ["Fikiran yang menarik! {concept_line} Nak petunjuk tentang {next_step}?"],
    },
}

_FALLBACK_REACTIONS = {
    "greeting": ("happy", "wave", "warm", "smalltalk"),
    "progress": ("celebrating", "cheer", "enthusiastic", "celebration"),
    "frustration": ("concerned", "nod", "calm", "encouragement"),
    "confusion": ("encouraging", "explain", "warm", "clarification"),
    "clarification": ("thinking", "explain", "calm", "explanation"),
    "example": ("curious", "point", "neutral", "example"),
    "progress_confident": ("encouraging", "nod", "warm", "guidance"),
    "question": ("thinking", "explain", "neutral", "explanation"),
    "statement": ("neutral", "nod", "neutral", "guidance"),
}

_FALLBACK_CONCEPT_BRIEF = {
    ("variable", "en"): "a variable stores a value the game can update — like the score.",
    ("variable", "ms"): "variable menyimpan nilai yang permainan boleh kemas kini — macam skor.",
    ("operator", "en"): "operators like + and - change values, which controls movement direction.",
    ("operator", "ms"): "operator seperti + dan - mengubah nilai, dan itu mengawal arah pergerakan.",
    ("condition", "en"): "a condition is a yes-or-no check the game acts on, like touching an obstacle.",
    ("condition", "ms"): "condition ialah semakan ya-tidak yang permainan bertindak atasnya.",
    ("loop", "en"): "a loop repeats one instruction many times, like spawning obstacles.",
    ("loop", "ms"): "loop mengulang satu arahan berkali-kali, macam memunculkan halangan.",
    ("function", "en"): "a function takes input, does its job, and returns an answer.",
    ("function", "ms"): "function menerima input, melakukan kerjanya, dan memulangkan jawapan.",
}

_REPLY_VARIATION: dict[str, int] = {}


def _pick(lines: list[str], key: str) -> str:
    index = _REPLY_VARIATION.get(key, 0)
    _REPLY_VARIATION[key] = index + 1
    return lines[index % len(lines)]


def _fallback_chat_conversational(ctx: TutorContext, result: RetrievalResult) -> MentorChatResponse:
    message = (ctx.question or "").strip()
    intent = _classify_intent(message)
    language = ctx.language if ctx.language in _FALLBACK_CHAT_LINES else "en"
    # greetings and small talk need no retrieval
    if intent == "greeting":
        emotion, animation, speaking, resp_type = _FALLBACK_REACTIONS["greeting"]
        return MentorChatResponse(
            message=_pick(_FALLBACK_CHAT_LINES["greeting"][language], "greeting"),
            emotion=emotion, animation=animation, speakingStyle=speaking,
            responseType=resp_type, generatedBy="retrieval_fallback",
        )

    chunk = _best_chunk(result)
    # Answer about what the student actually asked: if their message names a
    # different concept than the mission's, that concept wins. A follow-up
    # like "give me an example" with no concept words inherits the concept
    # from the most recent mentor turn.
    question_concepts = _concepts_in(message)
    mission_concepts = _concepts_in(ctx.programming_concept or "")
    if question_concepts and not (question_concepts & mission_concepts):
        key = next(iter(question_concepts))
    elif not question_concepts and ctx.conversation_history:
        for role, content in reversed(ctx.conversation_history):
            history_concepts = _concepts_in(content)
            if history_concepts:
                key = next(iter(history_concepts))
                break
        else:
            concept = ctx.programming_concept or (chunk.concept if chunk else "")
            key = _concept_key(concept or "")
    else:
        concept = ctx.programming_concept or (chunk.concept if chunk else "")
        key = _concept_key(concept or "")
    concept_line = (
        _FALLBACK_CONCEPT_BRIEF.get((key, language))
        or (str(chunk.title).lower() if chunk else
            ("it is one of the building blocks of the game's code" if language == "en"
             else "ia adalah salah satu blok asas kod permainan"))
    )
    # ground the next step in the actual mission context when available
    if ctx.actual_behaviour and intent in ("frustration", "question", "statement", "example"):
        next_step = f"the code behind: {ctx.actual_behaviour}"
    elif ctx.code:
        next_step = "the function in your code editor"
    else:
        next_step = "the line the mission highlights"

    lines = _FALLBACK_CHAT_LINES.get(intent, _FALLBACK_CHAT_LINES["statement"])[language]
    text = _pick(lines, intent).format(concept_line=concept_line, next_step=next_step)
    emotion, animation, speaking, resp_type = _FALLBACK_REACTIONS.get(intent, _FALLBACK_REACTIONS["statement"])
    return MentorChatResponse(
        message=text,
        emotion=emotion, animation=animation, speakingStyle=speaking,
        responseType=resp_type, generatedBy="retrieval_fallback",
    )
