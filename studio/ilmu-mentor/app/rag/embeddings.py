"""Embedding providers.

- OpenAIEmbedder: real API embeddings via any OpenAI-compatible endpoint.
- LocalHashEmbedder: deterministic offline embedder (character n-gram feature
  hashing). Used when no embedding API credentials are configured so the RAG
  pipeline still performs genuine vector similarity search locally.

Both expose the same interface: embed(texts) -> numpy array (n, dim).
"""

import hashlib
import logging
import re

import numpy as np

from ..config import settings

logger = logging.getLogger("ilmu.mentor.embeddings")


class OpenAIEmbedder:
    def __init__(self, base_url: str, api_key: str, model: str, timeout: float):
        import httpx

        self._client = httpx.Client(timeout=timeout)
        self._url = f"{base_url.rstrip('/')}/embeddings"
        self._api_key = api_key
        self._model = model

    def embed(self, texts: list[str]) -> np.ndarray:
        resp = self._client.post(
            self._url,
            headers={"Authorization": f"Bearer {self._api_key}"},
            json={"model": self._model, "input": texts},
        )
        resp.raise_for_status()
        data = resp.json()["data"]
        vectors = [item["embedding"] for item in sorted(data, key=lambda d: d["index"])]
        return np.asarray(vectors, dtype=np.float32)

    @property
    def name(self) -> str:
        return f"openai:{self._model}"


class LocalHashEmbedder:
    """Feature-hashing embedder over word and character n-grams.

    Not a neural embedding, but a genuine vector-space representation:
    documents and queries are mapped into the same space and cosine
    similarity ranks related programming content above unrelated content.
    """

    DIM = 512
    _WORD = re.compile(r"[a-z0-9_]+")

    def _tokens(self, text: str) -> list[str]:
        words = self._WORD.findall(text.lower())
        grams: list[str] = []
        for w in words:
            grams.append(w)
            padded = f"^{w}$"
            for i in range(len(padded) - 2):
                grams.append(padded[i : i + 3])
        return grams

    def _bucket(self, token: str) -> int:
        h = hashlib.md5(token.encode("utf-8")).digest()
        return int.from_bytes(h[:4], "little") % self.DIM

    def _sign(self, token: str) -> int:
        h = hashlib.md5(token.encode("utf-8")).digest()
        return 1 if h[4] % 2 == 0 else -1

    def embed(self, texts: list[str]) -> np.ndarray:
        matrix = np.zeros((len(texts), self.DIM), dtype=np.float32)
        for row, text in enumerate(texts):
            for token in self._tokens(text):
                matrix[row, self._bucket(token)] += self._sign(token)
        # L2 normalise so cosine similarity is a dot product
        norms = np.linalg.norm(matrix, axis=1, keepdims=True)
        norms[norms == 0] = 1.0
        return matrix / norms

    @property
    def name(self) -> str:
        return "local:hash-512"


def get_embedder():
    """Pick the embedding provider based on configuration."""
    provider = settings.embedding_provider.lower()
    if provider == "openai" and settings.llm_api_key:
        try:
            return OpenAIEmbedder(
                settings.llm_base_url, settings.llm_api_key,
                settings.embedding_model, settings.llm_timeout_seconds,
            )
        except Exception as exc:  # noqa: BLE001 - fall back to local on config error
            logger.warning("OpenAI embedder unavailable (%s); using local embedder", exc)
    elif provider == "local":
        return LocalHashEmbedder()
    # auto: use API embeddings only when a key exists AND the provider is openai-capable
    if provider == "auto" and settings.llm_api_key:
        return OpenAIEmbedder(
            settings.llm_base_url, settings.llm_api_key,
            settings.embedding_model, settings.llm_timeout_seconds,
        )
    return LocalHashEmbedder()
