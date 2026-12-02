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
