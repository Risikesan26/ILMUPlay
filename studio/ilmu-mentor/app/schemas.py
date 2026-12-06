"""Pydantic request/response models shared by all API endpoints."""

from typing import List, Literal, Optional

from pydantic import BaseModel, Field, field_validator

Language = Literal["en", "ms"]
AgeGroup = Literal["9-11", "12-15"]
HintLevel = Literal[1, 2, 3]


class StudentProfile(BaseModel):
    age_group: AgeGroup = Field(description="Student age group: '9-11' or '12-15'")
    language: Language = Field(default="en", description="Response language: 'en' or 'ms'")


class GameContext(BaseModel):
    game_name: str = Field(min_length=1, max_length=100)
    mission: Optional[str] = Field(default=None, max_length=300)
    programming_concept: Optional[str] = Field(default=None, max_length=100)
    expected_behaviour: Optional[str] = Field(default=None, max_length=600)
    actual_behaviour: Optional[str] = Field(default=None, max_length=600)


class ConversationTurn(BaseModel):
    role: Literal["student", "mentor"]
    content: str = Field(min_length=1, max_length=4000)


class ChatRequest(BaseModel):
    student: StudentProfile
    game_context: GameContext
    code: Optional[str] = Field(default=None, max_length=8000)
    question: str = Field(min_length=1, max_length=2000)
    previous_hints: List[str] = Field(default_factory=list, max_length=20)
    conversation_history: List[ConversationTurn] = Field(
        default_factory=list,
        max_length=40,
        description="Earlier dialogue turns (oldest first) so the tutor can follow up on what was already discussed.",
    )

    @field_validator("question")
    @classmethod
    def question_not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("question must not be blank")
        return v.strip()


class HintRequest(BaseModel):
    student: StudentProfile
    game_context: GameContext
    code: Optional[str] = Field(default=None, max_length=8000)
    hint_level: HintLevel
    previous_hints: List[str] = Field(default_factory=list, max_length=20)


class AnalyzeRequest(BaseModel):
    student: StudentProfile
    game_context: GameContext
    code: str = Field(min_length=1, max_length=8000)


class RetrievedChunk(BaseModel):
    source_doc: str
    concept: str
    title: str
    similarity: float


class RetrievalInfo(BaseModel):
    query: str
    chunks: List[RetrievedChunk]
    provider: str


class MentorResponse(BaseModel):
    """Consistent envelope for all mentor endpoints."""

    success: bool
    concept: Optional[str] = None
    hint_level: Optional[int] = None
    message: str
    suggested_action: Optional[str] = None
    next_hint_available: Optional[bool] = None
    language: Language = "en"
    age_group: Optional[AgeGroup] = None
    retrieval: Optional[RetrievalInfo] = None
    generated_by: Literal["llm", "retrieval_fallback"] = "llm"
    error: Optional[str] = None


class HealthResponse(BaseModel):
    status: Literal["ok", "degraded"]
    llm_connected: bool
    embedding_provider: str
    vector_store: str
    knowledge_chunks: int
    version: str


class ErrorResponse(BaseModel):
    detail: str


# Session-scoped adaptive-hint extensions shared by the hint/chat contracts:
# the pairing session token keys a temporary learning context that expires
# with the session (no student accounts, no persistent profiles).
SESSION_KEY_FIELD = Field(default=None, max_length=128)
ATTEMPT_EVENT_FIELD = Field(default=None)


class AdaptiveHintMixin(BaseModel):
    """Optional session-scoped hint-context fields on the mentor contracts."""

    sessionKey: Optional[str] = SESSION_KEY_FIELD
    attemptEvent: Optional[Literal["failed", "solved"]] = ATTEMPT_EVENT_FIELD


# --- Pre-mission lesson introduction (virtual mentor spoken lesson) ----------

LessonEmotion = Literal[
    "happy", "explaining", "thinking", "encouraging",
    "curious", "proud", "celebrate", "reassure",
]
LessonAnimation = Literal["greeting", "talking", "pointing", "cheer"]


class LessonDialogue(BaseModel):
    """One spoken line of the virtual mentor's pre-mission lesson."""

    id: int = Field(ge=1, le=99)
    text: str = Field(min_length=1, max_length=600)
    emotion: LessonEmotion = "explaining"
    animation: LessonAnimation = "talking"


class LessonIntro(BaseModel):
    """Structured pre-mission lesson introduction (virtual mentor speech)."""

    topic: str = Field(min_length=1, max_length=120)
    dialogues: List[LessonDialogue] = Field(min_length=3, max_length=6)
    generatedBy: Literal["llm", "retrieval_fallback"]


class LessonIntroRequest(BaseModel):
    """Request for the pre-mission lesson introduction."""

    studentId: str = Field(min_length=1, max_length=64)
    gameId: str = Field(min_length=1, max_length=64)
    missionId: str = Field(min_length=1, max_length=64)
    missionTitle: Optional[str] = Field(default=None, max_length=120)
    programmingConcept: Optional[str] = Field(default=None, max_length=120)
    learningObjective: Optional[str] = Field(default=None, max_length=500)
    objective: Optional[str] = Field(default=None, max_length=500)
    bugDescription: Optional[str] = Field(default=None, max_length=500)
    expected: Optional[str] = Field(default=None, max_length=500)
    observed: Optional[str] = Field(default=None, max_length=500)
    ageGroup: AgeGroup = "12-15"
    language: Language = "en"


# --- Conversational mentor chat (intent-aware, structured reaction) -----------


class MentorChatRequest(BaseModel):
    """Contract request for the conversational mentor chat.

    Extends the sendMessage contract with conversation history and the
    richer context fields the workbench already sends, so the mentor can
    understand intent and maintain context.
    """

    studentId: str = Field(min_length=1, max_length=64)
    gameId: str = Field(min_length=1, max_length=64)
    missionId: str = Field(min_length=1, max_length=64)
    programmingConcept: str = Field(min_length=1, max_length=120)
    currentCode: str = Field(default="", max_length=8000)
    attemptCount: int = Field(default=0, ge=0, le=999)
    hintsRequested: int = Field(default=0, ge=0, le=99)
    studentQuestion: str = Field(min_length=1, max_length=2000)
    missionTitle: Optional[str] = Field(default=None, max_length=120)
    objective: Optional[str] = Field(default=None, max_length=500)
    expected: Optional[str] = Field(default=None, max_length=500)
    observed: Optional[str] = Field(default=None, max_length=500)
    ageGroup: AgeGroup = "12-15"
    language: Language = "en"
    # session-scoped adaptive-hint context: the pairing session token. The
    # learning context keyed by it lives only as long as the session.
    sessionKey: Optional[str] = Field(default=None, max_length=128)
    # optional learning event markers fed to the session context
    attemptEvent: Optional[Literal["failed", "solved"]] = Field(default=None)
    editorMode: Optional[Literal["blocks", "text"]] = Field(default=None)
    conversationHistory: List[ConversationTurn] = Field(
        default_factory=list,
        max_length=20,
        description="Recent dialogue turns (oldest first) for context-aware replies.",
    )

    @field_validator("studentQuestion")
    @classmethod
    def question_not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("studentQuestion must not be blank")
        return v.strip()


class MentorChatResponse(BaseModel):
    """Structured conversational reply: text + character behaviour.

    `emotion` and `animation` drive the virtual mentor's expression and
    gesture in the frontend; `speakingStyle` tunes the TTS delivery;
    `responseType` classifies the reply (explanation, guidance, celebration,
    ...) for analytics and UI affordances.
    """

    message: str
    emotion: Literal[
        "happy", "excited", "curious", "thinking", "confused",
        "encouraging", "concerned", "proud", "neutral", "celebrating",
    ] = "neutral"
    animation: Literal[
        "greeting", "explain", "point", "cheer", "nod", "wave", "think", "idle",
    ] = "idle"
    speakingStyle: Literal[
        "enthusiastic", "warm", "calm", "playful", "neutral",
    ] = "neutral"
    responseType: Literal[
        "explanation", "example", "guidance", "clarification", "encouragement",
        "celebration", "correction", "smalltalk", "unknown",
    ] = "unknown"
    generatedBy: Literal["llm", "retrieval_fallback"]
