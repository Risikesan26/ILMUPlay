"""Application configuration loaded from environment variables / .env."""

from pathlib import Path

from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[1]

KNOWLEDGE_BASE_DIR = BASE_DIR / "knowledge_base" / "docs"
DATA_DIR = BASE_DIR / "data"
STATIC_DIR = BASE_DIR / "static"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "ILMU Mentor"
    app_version: str = "0.1.0"

    # --- LLM ---------------------------------------------------------------
    # Default: ILMU OpenAI-compatible gateway (https://api.ilmu.ai/v1 · ilmu-glm-5.3).
    # Also works with any OpenAI-compatible or Anthropic-compatible endpoint.
    llm_provider: str = "openai"          # openai | anthropic
    llm_api_key: str = Field(
        default="",
        validation_alias=AliasChoices("ILMU_API_KEY", "LLM_API_KEY"),
    )
    llm_base_url: str = Field(
        default="https://api.ilmu.ai/v1",
        validation_alias=AliasChoices("LLM_BASE_URL", "ILMU_API_BASE_URL"),
    )
    llm_model: str = Field(
        default="ilmu-glm-5.3",
        validation_alias=AliasChoices("LLM_MODEL", "ILMU_MODEL"),
    )
    llm_temperature: float = 0.4
    llm_timeout_seconds: float = 45.0

    # --- Embeddings ----------------------------------------------------------
    # "openai" when LLM_API_KEY is an OpenAI key, otherwise the local
    # feature-hashing embedder is used (no network, deterministic).
    embedding_provider: str = "auto"     # auto | openai | local
    embedding_model: str = "text-embedding-3-small"

    # --- Vector store ---------------------------------------------------------
    # "memory" (numpy, default) or "supabase" (pgvector).
    vector_store: str = "memory"
    supabase_url: str = ""
    supabase_service_key: str = ""
    supabase_table: str = "ilmu_mentor_kb"

    # --- Retrieval --------------------------------------------------------------
    retrieval_top_k: int = 4
    retrieval_min_similarity: float = 0.10

    # --- Misc -----------------------------------------------------------------
    max_code_chars: int = 8000
    max_question_chars: int = 2000
    # Includes the ILMUplay Go dev server (5173) and the Studio dev server
    # (3100) so both can reach the mentor during local development.
    allowed_origins: str = (
        "http://localhost:3000,http://127.0.0.1:3000,"
        "http://localhost:5173,http://127.0.0.1:5173,"
        "http://localhost:3100,http://127.0.0.1:3100"
    )


settings = Settings()
