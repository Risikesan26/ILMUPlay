"""ILMU Mentor — FastAPI application entry point."""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from . import __version__
from .api.contract import router as contract_router
from .api.routes import router
from .config import STATIC_DIR, settings
from .llm import llm_client
from .rag.retriever import get_retriever

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(levelname)s %(message)s")
logger = logging.getLogger("ilmu.mentor")


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        retriever = get_retriever()
        logger.info("Knowledge base indexed: %d chunks (%s / %s)",
                    retriever.store.size, retriever.embedder.name, retriever.store.name)
    except Exception as exc:  # noqa: BLE001 - start anyway, health endpoint reports the failure
        logger.error("Failed to build RAG index at startup: %s", exc)
    if not llm_client.connected:
        logger.warning("LLM_API_KEY is not set — mentor endpoints will use the "
                       "retrieval-grounded fallback (generated_by='retrieval_fallback')")
    yield


app = FastAPI(
    title="ILMU Mentor API",
    description="AI programming tutor with RAG for the ILMUplay debugging game.",
    version=__version__,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.allowed_origins.split(",") if o.strip()],
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

app.include_router(router, prefix="/api")
app.include_router(contract_router, prefix="/api")

if STATIC_DIR.exists():
    app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


@app.get("/", include_in_schema=False)
async def index():
    return FileResponse(STATIC_DIR / "index.html")


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled error on %s", request.url.path)
    return JSONResponse(
        status_code=500,
        content={"success": False, "message": "Internal error in ILMU Mentor. Please try again.", "error": "internal_error"},
    )
