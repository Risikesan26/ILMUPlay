"""Retriever: query construction, vector search, and result filtering.

This is the "R" of RAG. build_search_query() combines the student's context
(concept, question, bug description, previous hints) into one retrieval query;
retrieve() runs vector similarity search and drops weak matches.
"""

import logging
from dataclasses import dataclass, field
from typing import List, Optional

import numpy as np

from ..config import settings
from .chunker import DocumentChunk, load_knowledge_base
from .embeddings import get_embedder
from .vector_store import get_vector_store

logger = logging.getLogger("ilmu.mentor.retriever")


@dataclass
class RetrievalResult:
    query: str
    chunks: List[DocumentChunk] = field(default_factory=list)
    similarities: List[float] = field(default_factory=list)
    provider: str = ""

    def context_block(self, max_chunks: Optional[int] = None) -> str:
        """Render retrieved chunks as the context block injected into prompts."""
        k = max_chunks or settings.retrieval_top_k
        parts = []
        for chunk, sim in zip(self.chunks[:k], self.similarities[:k]):
            parts.append(
                f"[{chunk.concept} | {chunk.title} | source: {chunk.source_doc} | relevance: {sim:.2f}]\n{chunk.text}"
            )
        return "\n\n---\n\n".join(parts) if parts else "(no relevant knowledge found)"


def build_search_query(
    *,
    programming_concept: Optional[str],
    question: Optional[str],
    expected_behaviour: Optional[str],
    actual_behaviour: Optional[str],
    game_name: Optional[str] = None,
    previous_hints: Optional[List[str]] = None,
) -> str:
    parts = [p for p in (programming_concept, question, expected_behaviour, actual_behaviour, game_name) if p and p.strip()]
    if previous_hints:
        parts.extend(h for h in previous_hints[-2:] if h and h.strip())
    return " ".join(parts).strip() or "programming debugging"


class KnowledgeRetriever:
    """Owns the embedding provider and the vector store over the KB corpus."""

    def __init__(self):
        self.embedder = get_embedder()
        self.store = get_vector_store()
        self.chunks: List[DocumentChunk] = load_knowledge_base(settings_kb_dir())
        if not self.chunks:
            raise RuntimeError("Knowledge base is empty — knowledge_base/docs has no .md files")
        embeddings = self.embedder.embed([c.text for c in self.chunks])
        self.store.build(self.chunks, embeddings)
        logger.info(
            "RAG index built: %d chunks via %s into %s",
            len(self.chunks), self.embedder.name, self.store.name,
        )

    def retrieve(self, query: str, concept_hint: str | None = None, *,
                 exclude_legacy_wau_missions: bool = False) -> RetrievalResult:
        query_embedding = self.embedder.embed([query])[0]
        hits = self.store.search(np.asarray(query_embedding), top_k=settings.retrieval_top_k * 2)
        if exclude_legacy_wau_missions:
            hits = [(chunk, sim) for chunk, sim in hits if not chunk.source_doc.startswith("wau_mission")]
        if concept_hint:
            # Hybrid retrieval: boost chunks whose concept tag matches the
            # declared game concept on top of vector similarity. Short concept
            # words like "Loops" are weak embedding signals on their own.
            stem = concept_hint.strip().lower().rstrip("s")
            boosted = []
            for chunk, sim in hits:
                concept = chunk.concept.lower().replace("_", " ").rstrip("s")
                if stem and stem in concept or concept in stem:
                    sim = sim + 0.30
                boosted.append((chunk, sim))
            boosted.sort(key=lambda pair: pair[1], reverse=True)
            hits = boosted
        hits = hits[: settings.retrieval_top_k]
        hits = [
            (chunk, sim)
            for chunk, sim in hits
            if sim >= settings.retrieval_min_similarity
        ]
        return RetrievalResult(
            query=query,
            chunks=[c for c, _ in hits],
            similarities=[s for _, s in hits],
            provider=self.embedder.name,
        )


def settings_kb_dir():
    from ..config import KNOWLEDGE_BASE_DIR

    return KNOWLEDGE_BASE_DIR


_retriever: KnowledgeRetriever | None = None


def get_retriever() -> KnowledgeRetriever:
    global _retriever
    if _retriever is None:
        _retriever = KnowledgeRetriever()
    return _retriever
