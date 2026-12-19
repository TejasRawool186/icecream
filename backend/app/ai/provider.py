"""
Gemini Flash AI provider layer using the official Google GenAI SDK (`google-genai`).

Features:
  - Structured JSON output enforced via Pydantic response_schema.
  - Strict schema validation before returning results.
  - Clean provider abstraction so other AI providers can be added later.
  - Explicit handling of missing API key, timeouts, rate limits, empty/invalid
    responses, model refusals, and bounded retries.
  - Never silently falls back to rule-based generation.
"""

from __future__ import annotations

import asyncio
import json
import logging
from dataclasses import dataclass
from typing import Protocol, TypeVar

from pydantic import BaseModel, ValidationError

from app.core.config import get_settings

logger = logging.getLogger("icecream.ai")

T = TypeVar("T", bound=BaseModel)

_FALLBACK_FLASH_MODELS = (
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
    "gemini-3.5-flash",
)


class AIProviderError(RuntimeError):
    """Raised when the AI provider fails to produce a valid structured response."""

    def __init__(
        self,
        message: str,
        *,
        code: str = "ai_error",
        retryable: bool = False,
        status_code: int = 502,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.code = code
        self.retryable = retryable
        self.status_code = status_code


@dataclass
class TokenUsage:
    input_tokens: int = 0
    output_tokens: int = 0
    total_tokens: int = 0
    model: str = ""

    def add(self, other: "TokenUsage") -> None:
        self.input_tokens += other.input_tokens
        self.output_tokens += other.output_tokens
        self.total_tokens += other.total_tokens
        if other.model and not self.model:
            self.model = other.model


class AIProvider(Protocol):
    async def generate_structured(
        self,
        prompt: str,
        response_schema: type[T],
        *,
        system_instruction: str = "",
        temperature: float = 0.2,
    ) -> tuple[T, TokenUsage]:
        ...


class GeminiFlashProvider:
    """Official Google GenAI SDK (`google-genai`) provider for Gemini Flash."""

    def __init__(
        self,
        api_key: str | None = None,
        model: str | None = None,
        timeout: int | None = None,
        max_retries: int | None = None,
    ) -> None:
        settings = get_settings()
        self.api_key = (api_key if api_key is not None else settings.gemini_api_key).strip()
        self.model = (model or settings.gemini_model or "gemini-3.5-flash-lite").strip()
        self.timeout = max(10, int(timeout or settings.gemini_timeout or 60))
        self.max_retries = max(0, int(max_retries if max_retries is not None else settings.gemini_max_retries))

    def _build_client(self):
        if not self.api_key:
            raise AIProviderError(
                "Gemini API key is not configured. Set GEMINI_API_KEY in backend/.env to generate AI quizzes.",
                code="missing_api_key",
                retryable=False,
                status_code=503,
            )
        from google import genai
        return genai.Client(api_key=self.api_key)

    def _call_sync(
        self,
        prompt: str,
        response_schema: type[T],
        system_instruction: str,
        temperature: float,
        model_name: str,
    ) -> tuple[T, TokenUsage]:
        from google.genai import types

        client = self._build_client()
        config_kwargs: dict = {
            "response_mime_type": "application/json",
            "response_schema": response_schema,
            "temperature": temperature,
        }
        if system_instruction:
            config_kwargs["system_instruction"] = system_instruction

        response = client.models.generate_content(
            model=model_name,
            contents=prompt,
            config=types.GenerateContentConfig(**config_kwargs),
        )

        # Check for safety/refusal finish reasons
        candidates = getattr(response, "candidates", None) or []
        if candidates:
            finish_reason = str(getattr(candidates[0], "finish_reason", "") or "")
            if any(flag in finish_reason.upper() for flag in ("SAFETY", "RECITATION", "BLOCKLIST", "PROHIBITED")):
                raise AIProviderError(
                    f"Gemini refused to generate content ({finish_reason}).",
                    code="model_refusal",
                    retryable=False,
                    status_code=422,
                )

        usage_meta = getattr(response, "usage_metadata", None)
        usage = TokenUsage(
            input_tokens=int(getattr(usage_meta, "prompt_token_count", 0) or 0),
            output_tokens=int(getattr(usage_meta, "candidates_token_count", 0) or 0),
            total_tokens=int(getattr(usage_meta, "total_token_count", 0) or 0),
            model=model_name,
        )

        parsed = getattr(response, "parsed", None)
        if parsed is not None:
            if isinstance(parsed, response_schema):
                return parsed, usage
            return response_schema.model_validate(parsed), usage

        raw_text = (getattr(response, "text", None) or "").strip()
        if not raw_text:
            raise AIProviderError(
                "Gemini returned an empty response.",
                code="empty_response",
                retryable=True,
                status_code=502,
            )

        try:
            data = json.loads(raw_text)
        except json.JSONDecodeError as exc:
            raise AIProviderError(
                f"Gemini returned invalid JSON: {exc}",
                code="invalid_json",
                retryable=True,
                status_code=502,
            ) from exc

        try:
            return response_schema.model_validate(data), usage
        except ValidationError as exc:
            raise AIProviderError(
                f"Gemini response failed schema validation: {exc}",
                code="schema_validation_failed",
                retryable=True,
                status_code=502,
            ) from exc

    async def generate_structured(
        self,
        prompt: str,
        response_schema: type[T],
        *,
        system_instruction: str = "",
        temperature: float = 0.2,
    ) -> tuple[T, TokenUsage]:
        if not self.api_key:
            raise AIProviderError(
                "Gemini API key is not configured. Set GEMINI_API_KEY in backend/.env to generate AI quizzes.",
                code="missing_api_key",
                retryable=False,
                status_code=503,
            )

        candidate_models = [self.model] + [
            m for m in _FALLBACK_FLASH_MODELS if m != self.model
        ]
        last_error: AIProviderError | None = None

        for model_idx, model_name in enumerate(candidate_models):
            for attempt in range(self.max_retries + 1):
                try:
                    return await asyncio.wait_for(
                        asyncio.to_thread(
                            self._call_sync,
                            prompt,
                            response_schema,
                            system_instruction,
                            temperature,
                            model_name,
                        ),
                        timeout=self.timeout,
                    )
                except AIProviderError as exc:
                    last_error = exc
                    if not exc.retryable:
                        raise
                    if attempt >= self.max_retries:
                        break
                except asyncio.TimeoutError:
                    last_error = AIProviderError(
                        f"Gemini request timed out after {self.timeout}s.",
                        code="timeout",
                        retryable=True,
                        status_code=504,
                    )
                    if attempt >= self.max_retries:
                        break
                except Exception as exc:
                    msg = str(exc)
                    lower = msg.lower()
                    is_not_found = "404" in msg or "not_found" in lower
                    is_rate_limit = "429" in msg or "resource_exhausted" in lower or "rate" in lower
                    is_overloaded = "503" in msg or "unavailable" in lower or "high demand" in lower
                    is_auth = "401" in msg or "403" in msg or "api_key" in lower or "permission" in lower
                    is_token_limit = "token" in lower and ("limit" in lower or "exceed" in lower)
                    retryable = is_rate_limit or is_overloaded or any(c in msg for c in ("500", "502", "504"))

                    if is_auth:
                        raise AIProviderError(
                            "Gemini API authentication failed. Check GEMINI_API_KEY.",
                            code="auth_error",
                            retryable=False,
                            status_code=502,
                        ) from exc
                    if is_token_limit:
                        raise AIProviderError(
                            "Source content exceeded the Gemini model token limit.",
                            code="token_limit",
                            retryable=False,
                            status_code=413,
                        ) from exc
                    if is_not_found and model_idx < len(candidate_models) - 1:
                        logger.warning("Model %s returned 404; failing over to next Flash model", model_name)
                        last_error = AIProviderError(
                            f"Model {model_name} unavailable.",
                            code="model_not_found",
                            retryable=True,
                            status_code=502,
                        )
                        break

                    friendly = (
                        "Gemini AI is temporarily experiencing high demand (503). Please wait a few seconds and click Retry."
                        if is_overloaded
                        else "Gemini AI rate limit reached (429). Please wait a moment and click Retry."
                        if is_rate_limit
                        else f"Gemini API error: {msg}"
                    )
                    last_error = AIProviderError(
                        friendly,
                        code="overloaded" if is_overloaded else ("rate_limit" if is_rate_limit else "api_error"),
                        retryable=retryable,
                        status_code=503 if is_overloaded else (429 if is_rate_limit else 502),
                    )
                    if not retryable:
                        raise last_error from exc
                    if attempt >= self.max_retries:
                        break

                backoff = min(6.0, 1.2 * (2 ** attempt))
                logger.warning(
                    "Gemini (%s) retry %d/%d after %s; sleeping %.1fs",
                    model_name,
                    attempt + 1,
                    self.max_retries,
                    last_error.code if last_error else "unknown",
                    backoff,
                )
                await asyncio.sleep(backoff)

            if model_idx < len(candidate_models) - 1:
                logger.warning(
                    "Failing over from %s to %s after %s",
                    model_name,
                    candidate_models[model_idx + 1],
                    last_error.code if last_error else "error",
                )

        assert last_error is not None
        raise last_error


def get_ai_provider() -> AIProvider:
    """Factory returning the configured AI provider."""
    return GeminiFlashProvider()

