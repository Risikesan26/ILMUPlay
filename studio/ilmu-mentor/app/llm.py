"""LLM client for any OpenAI-compatible chat completions endpoint.

When LLM_API_KEY is configured, generate() calls the real model.
When it is not, generate() returns None so callers fall back to
retrieval-grounded responses and report generated_by="retrieval_fallback".
We never fabricate model output — absence of a connection is explicit.
"""

import json
import logging
from typing import Optional

from .config import settings

logger = logging.getLogger("ilmu.mentor.llm")


class LLMClient:
    def __init__(self):
        self._client = None

    @property
    def connected(self) -> bool:
        return bool(settings.llm_api_key)

    def _get_client(self):
        if self._client is None:
            import httpx

            self._client = httpx.Client(timeout=settings.llm_timeout_seconds)
        return self._client

    def generate(self, system_prompt: str, user_prompt: str, max_tokens: int = 700) -> Optional[str]:
        """Call the configured model. Returns None when no API key is set or the call fails."""
        if not self.connected:
            return None
        if settings.llm_provider == "anthropic":
            return self._generate_anthropic(system_prompt, user_prompt, max_tokens)
        return self._generate_openai(system_prompt, user_prompt, max_tokens)

    def _generate_openai(self, system_prompt: str, user_prompt: str, max_tokens: int) -> Optional[str]:
        try:
            resp = self._get_client().post(
                f"{settings.llm_base_url.rstrip('/')}/chat/completions",
                headers={"Authorization": f"Bearer {settings.llm_api_key}"},
                json={
                    "model": settings.llm_model,
                    "temperature": settings.llm_temperature,
                    "max_tokens": max_tokens,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                },
            )
            resp.raise_for_status()
            data = resp.json()
            content = data["choices"][0]["message"]["content"]
            logger.debug("LLM responded (%d chars)", len(content))
            return content
        except Exception as exc:  # noqa: BLE001 - degrade to fallback, never crash the API
            logger.warning("LLM call failed: %s", exc)
            return None

    def _generate_anthropic(self, system_prompt: str, user_prompt: str, max_tokens: int) -> Optional[str]:
        base = settings.llm_base_url.rstrip("/")
        # strip an accidental /v1 suffix; the Messages API path is appended below
        if base.endswith("/v1"):
            base = base[: -3]
        try:
            resp = self._get_client().post(
                f"{base}/v1/messages",
                headers={
                    "x-api-key": settings.llm_api_key,
                    "anthropic-version": "2023-06-01",
                },
                json={
                    "model": settings.llm_model,
                    "max_tokens": max_tokens,
                    "temperature": settings.llm_temperature,
                    "system": system_prompt,
                    "messages": [{"role": "user", "content": user_prompt}],
                },
            )
            resp.raise_for_status()
            data = resp.json()
            content = "".join(block.get("text", "") for block in data.get("content", []))
            logger.debug("LLM responded (%d chars)", len(content))
            return content or None
        except Exception as exc:  # noqa: BLE001 - degrade to fallback, never crash the API
            logger.warning("Anthropic LLM call failed: %s", exc)
            return None

    def generate_json(self, system_prompt: str, user_prompt: str, max_tokens: int = 700) -> Optional[dict]:
        """Generate and parse a JSON object from the model response."""
        raw = self.generate(system_prompt, user_prompt, max_tokens=max_tokens)
        if raw is None:
            return None
        try:
            return _extract_json(raw)
        except (ValueError, json.JSONDecodeError):
            logger.warning("LLM returned non-JSON output; falling back")
            return None


def _extract_json(text: str) -> dict:
    """Parse a JSON object, tolerating markdown code fences around it."""
    text = text.strip()
    if text.startswith("```"):
        text = text.split("```")[1]
        if text.startswith("json"):
            text = text[4:]
    start, end = text.find("{"), text.rfind("}")
    if start == -1 or end == -1:
        raise ValueError("no JSON object found")
    return json.loads(text[start : end + 1])


llm_client = LLMClient()
