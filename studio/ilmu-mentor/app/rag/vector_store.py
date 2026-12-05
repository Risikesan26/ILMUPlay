"""Vector stores: in-memory numpy and Supabase pgvector.

Both implement the same interface:
- build(chunks, embeddings)  -> populate the index
- search(query_embedding, top_k) -> [(chunk, similarity)]
"""

import logging
from typing import List, Tuple

import numpy as np

from ..config import settings
from .chunker import DocumentChunk

logger = logging.getLogger("ilmu.mentor.vectorstore")


class InMemoryVectorStore:
    def __init__(self):
        self._chunks: List[DocumentChunk] = []
        self._matrix: np.ndarray | None = None

    def build(self, chunks: List[DocumentChunk], embeddings: np.ndarray) -> None:
        norms = np.linalg.norm(embeddings, axis=1, keepdims=True)
        norms[norms == 0] = 1.0
        self._chunks = chunks
        self._matrix = embeddings / norms

    def search(self, query_embedding: np.ndarray, top_k: int) -> List[Tuple[DocumentChunk, float]]:
        if self._matrix is None or not self._chunks:
            return []
        q = np.asarray(query_embedding, dtype=np.float32).reshape(1, -1)
        qn = np.linalg.norm(q)
        if qn == 0:
            return []
        q = q / qn
        scores = (self._matrix @ q.T).ravel()  # cosine similarity
        top_idx = np.argsort(-scores)[:top_k]
        return [(self._chunks[i], float(scores[i])) for i in top_idx]

    @property
    def size(self) -> int:
        return len(self._chunks)

    @property
    def name(self) -> str:
        return "memory:numpy"


class SupabaseVectorStore:
    """pgvector-backed store. Requires SUPABASE_URL + SUPABASE_SERVICE_KEY and
    a table matching data/supabase_schema.sql. Vectors are upserted on build()."""

    def __init__(self):
        from supabase import create_client  # imported lazily; optional dependency

        self._client = create_client(settings.supabase_url, settings.supabase_service_key)
        self._table = settings.supabase_table
        self._chunks: List[DocumentChunk] = []

    def build(self, chunks: List[DocumentChunk], embeddings: np.ndarray) -> None:
        self._chunks = chunks
        self._rebuild(chunks, embeddings)

    def _rebuild(self, chunks, embeddings):
        # full rebuild: clear then insert the current corpus
        self._client.table(self._table).delete().neq("chunk_id", "").execute()
        rows = [
            {
                "chunk_id": c.chunk_id,
                "source_doc": c.source_doc,
                "concept": c.concept,
                "title": c.title,
                "content": c.text,
                "embedding": embeddings[i].tolist(),
            }
            for i, c in enumerate(chunks)
        ]
        for i in range(0, len(rows), 50):
            self._client.table(self._table).insert(rows[i : i + 50]).execute()

    def search(self, query_embedding: np.ndarray, top_k: int) -> List[Tuple[DocumentChunk, float]]:
        vec = np.asarray(query_embedding, dtype=np.float32).ravel().tolist()
        result = self._client.rpc(
            "match_ilmu_mentor_kb",
            {"query_embedding": vec, "match_count": top_k},
        ).execute()
        out: List[Tuple[DocumentChunk, float]] = []
        for row in result.data or []:
            out.append(
                (
                    DocumentChunk(
                        chunk_id=row["chunk_id"],
                        source_doc=row["source_doc"],
                        concept=row["concept"],
                        title=row["title"],
                        text=row["content"],
                    ),
                    float(row["similarity"]),
                )
            )
        return out

    @property
    def size(self) -> int:
        return len(self._chunks)

    @property
    def name(self) -> str:
        return f"supabase:pgvector:{self._table}"


def get_vector_store():
    if settings.vector_store == "supabase" and settings.supabase_url and settings.supabase_service_key:
        try:
            store = SupabaseVectorStore()
            logger.info("Using Supabase pgvector store")
            return store
        except Exception as exc:  # noqa: BLE001
            logger.warning("Supabase store unavailable (%s); falling back to memory", exc)
    return InMemoryVectorStore()
