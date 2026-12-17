"""
Provider-agnostic text generation.

Dama talks to a model through `LLMClient.complete()`. Which model answers is the
user's choice: they can save their own API key for Anthropic, OpenAI,
xAI (Grok), Google (Gemini), OpenRouter, a local Ollama server, or any
OpenAI-compatible endpoint. If they saved nothing, the server's own Anthropic
key (if configured) answers; if that is missing too, callers get `None` and
fall back to their offline behaviour.

What this does NOT do: sign in with a consumer chat subscription (a Claude,
ChatGPT or Gemini app login). Those plans are for their own apps and CLIs and
their terms do not allow a third-party service to borrow the session. API keys
are the supported route; OpenRouter and local servers cover users without one.
"""

from __future__ import annotations

import ipaddress
import socket
import uuid
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any
from urllib.parse import urlparse

import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models.ai_connection import AIConnection
from app.services import crypto

# kind: how the HTTP API is spoken
PROVIDERS: dict[str, dict[str, Any]] = {
    "anthropic": {"label": "Anthropic (Claude)", "kind": "anthropic", "base_url": "https://api.anthropic.com", "needs_key": True, "needs_model": False},
    "openai": {"label": "OpenAI (GPT, Codex models)", "kind": "openai", "base_url": "https://api.openai.com/v1", "needs_key": True, "needs_model": True},
    "xai": {"label": "xAI (Grok)", "kind": "openai", "base_url": "https://api.x.ai/v1", "needs_key": True, "needs_model": True},
    "google": {"label": "Google (Gemini)", "kind": "gemini", "base_url": "https://generativelanguage.googleapis.com/v1beta", "needs_key": True, "needs_model": True},
    "openrouter": {"label": "OpenRouter (many models, one key)", "kind": "openai", "base_url": "https://openrouter.ai/api/v1", "needs_key": True, "needs_model": True},
    "ollama": {"label": "Ollama (local)", "kind": "openai", "base_url": "http://localhost:11434/v1", "needs_key": False, "needs_model": True, "local": True},
    "custom": {"label": "Other OpenAI-compatible endpoint", "kind": "openai", "base_url": None, "needs_key": False, "needs_model": True, "needs_base_url": True},
}


class LLMError(RuntimeError):
    """A model call failed. The message never contains the API key."""


@dataclass
class LLMResult:
    text: str
    tokens_used: int | None
    provider: str
    model: str


def validate_base_url(url: str, provider: str) -> str:
    """Reject URLs that would turn the server into a proxy for internal services."""
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        raise LLMError("The endpoint must be an http(s) URL")
    if parsed.username or parsed.password:
        raise LLMError("Do not put credentials in the endpoint URL")

    local_ok = settings.local_ai_endpoints_allowed
    if parsed.scheme == "http" and not local_ok:
        raise LLMError("Only https endpoints are allowed on this server")

    try:
        infos = socket.getaddrinfo(parsed.hostname, parsed.port or (443 if parsed.scheme == "https" else 80))
    except socket.gaierror as exc:
        raise LLMError(f"Cannot resolve host '{parsed.hostname}'") from exc
    for info in infos:
        ip = ipaddress.ip_address(info[4][0])
        private = ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_multicast
        if private and not local_ok:
            raise LLMError("Local and private-network endpoints are disabled on this server")
    return url.rstrip("/")


@dataclass
class LLMClient:
    provider: str
    api_key: str | None
    model: str
    base_url: str

    async def complete(self, prompt: str, *, system: str | None = None, max_tokens: int = 800) -> LLMResult:
        kind = PROVIDERS[self.provider]["kind"]
        try:
            async with httpx.AsyncClient(timeout=90.0) as http:
                if kind == "anthropic":
                    return await self._anthropic(http, prompt, system, max_tokens)
                if kind == "gemini":
                    return await self._gemini(http, prompt, system, max_tokens)
                return await self._openai(http, prompt, system, max_tokens)
        except httpx.HTTPStatusError as exc:
            code = exc.response.status_code
            hint = {401: "key rejected", 403: "access denied", 404: "model or endpoint not found", 429: "rate limit or quota"}.get(code, "provider error")
            raise LLMError(f"{PROVIDERS[self.provider]['label']}: {hint} (HTTP {code})") from None
        except httpx.HTTPError as exc:
            raise LLMError(f"{PROVIDERS[self.provider]['label']}: could not reach the provider ({type(exc).__name__})") from None

    async def _anthropic(self, http, prompt, system, max_tokens) -> LLMResult:
        body: dict[str, Any] = {"model": self.model, "max_tokens": max_tokens, "messages": [{"role": "user", "content": prompt}]}
        if system:
            body["system"] = system
        r = await http.post(
            f"{self.base_url}/v1/messages",
            headers={"x-api-key": self.api_key or "", "anthropic-version": "2023-06-01", "content-type": "application/json"},
            json=body,
        )
        r.raise_for_status()
        d = r.json()
        text = "".join(b.get("text", "") for b in d.get("content", []) if b.get("type") == "text")
        u = d.get("usage") or {}
        return LLMResult(text, (u.get("input_tokens", 0) + u.get("output_tokens", 0)) or None, self.provider, self.model)

    async def _openai(self, http, prompt, system, max_tokens) -> LLMResult:
        msgs = ([{"role": "system", "content": system}] if system else []) + [{"role": "user", "content": prompt}]
        headers = {"content-type": "application/json"}
        if self.api_key:
            headers["authorization"] = f"Bearer {self.api_key}"
        r = await http.post(
            f"{self.base_url}/chat/completions",
            headers=headers,
            json={"model": self.model, "messages": msgs, "max_tokens": max_tokens},
        )
        r.raise_for_status()
        d = r.json()
        text = (d.get("choices") or [{}])[0].get("message", {}).get("content") or ""
        u = d.get("usage") or {}
        return LLMResult(text, u.get("total_tokens"), self.provider, self.model)

    async def _gemini(self, http, prompt, system, max_tokens) -> LLMResult:
        body: dict[str, Any] = {
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {"maxOutputTokens": max_tokens},
        }
        if system:
            body["systemInstruction"] = {"parts": [{"text": system}]}
        r = await http.post(
            f"{self.base_url}/models/{self.model}:generateContent",
            headers={"x-goog-api-key": self.api_key or "", "content-type": "application/json"},
            json=body,
        )
        r.raise_for_status()
        d = r.json()
        parts = ((d.get("candidates") or [{}])[0].get("content") or {}).get("parts") or []
        text = "".join(p.get("text", "") for p in parts)
        u = d.get("usageMetadata") or {}
        return LLMResult(text, u.get("totalTokenCount"), self.provider, self.model)


def build_client(conn: AIConnection, purpose: str = "analysis") -> LLMClient:
    spec = PROVIDERS[conn.provider]
    base = conn.base_url or spec["base_url"]
    model = conn.model
    if not model and conn.provider == "anthropic":
        model = settings.anthropic_model_fast if purpose == "fast" else settings.anthropic_model_analysis
    if not model:
        raise LLMError("This connection has no model name set")
    key = crypto.decrypt(conn.key_ciphertext) if conn.key_ciphertext else None
    return LLMClient(conn.provider, key, model, validate_base_url(base, conn.provider))


async def resolve_llm(
    db: AsyncSession, user_id: uuid.UUID, *, purpose: str = "analysis", provider: str | None = None
) -> LLMClient | None:
    """The user's chosen model, else the server's Anthropic key, else None (offline)."""
    q = select(AIConnection).where(AIConnection.user_id == user_id)
    if provider:
        q = q.where(AIConnection.provider == provider)
    q = q.order_by(AIConnection.is_default.desc(), AIConnection.created_at)
    conn = (await db.execute(q)).scalars().first()
    if conn is not None:
        client = build_client(conn, purpose)
        conn.last_used_at = datetime.now(timezone.utc)
        return client
    if settings.anthropic_api_key:
        model = settings.anthropic_model_fast if purpose == "fast" else settings.anthropic_model_analysis
        return LLMClient("anthropic", settings.anthropic_api_key, model, PROVIDERS["anthropic"]["base_url"])
    return None
