"""
Connect your own AI model.

  GET    /ai/providers                       what can be connected
  GET    /ai/connections                     your saved connections (never the key)
  POST   /ai/connections                     save one
  POST   /ai/connections/{id}/test           one tiny call to check it works
  PATCH  /ai/connections/{id}/default        use this one by default
  DELETE /ai/connections/{id}                forget it

Keys are encrypted at rest (services/crypto.py), accepted over TLS once, and
never returned. See docs/AI_PROVIDERS.md for why this is API keys and not
"sign in with your ChatGPT / Claude / Gemini account".
"""

import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.core.deps import get_current_user
from app.database import get_db
from app.models.ai_connection import AIConnection
from app.models.user import User
from app.services import crypto
from app.services.llm import PROVIDERS, LLMError, build_client, validate_base_url

router = APIRouter(prefix="/ai", tags=["ai"])

MAX_CONNECTIONS = 10


class ProviderOut(BaseModel):
    id: str
    label: str
    needs_key: bool
    needs_model: bool
    needs_base_url: bool
    default_base_url: str | None
    local: bool
    available: bool  # false when the server forbids it (e.g. local endpoints)


class ConnectionOut(BaseModel):
    id: uuid.UUID
    provider: str
    label: str
    key_saved: bool
    key_hint: str | None
    model: str | None
    base_url: str | None
    is_default: bool
    last_used_at: datetime | None


class ConnectionCreate(BaseModel):
    provider: str
    label: str = Field("default", min_length=1, max_length=80)
    api_key: str | None = Field(None, max_length=512, repr=False)
    model: str | None = Field(None, max_length=120)
    base_url: str | None = Field(None, max_length=512)
    make_default: bool = False


def _out(c: AIConnection) -> ConnectionOut:
    return ConnectionOut(
        id=c.id, provider=c.provider, label=c.label, key_saved=bool(c.key_ciphertext),
        key_hint=c.key_hint, model=c.model, base_url=c.base_url, is_default=c.is_default,
        last_used_at=c.last_used_at,
    )


@router.get("/providers", response_model=list[ProviderOut])
async def providers(_: User = Depends(get_current_user)):
    return [
        ProviderOut(
            id=pid, label=spec["label"], needs_key=spec["needs_key"], needs_model=spec["needs_model"],
            needs_base_url=bool(spec.get("needs_base_url")), default_base_url=spec["base_url"],
            local=bool(spec.get("local")),
            available=(not spec.get("local")) or settings.local_ai_endpoints_allowed,
        )
        for pid, spec in PROVIDERS.items()
    ]


@router.get("/connections", response_model=list[ConnectionOut])
async def list_connections(db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    rows = (await db.execute(select(AIConnection).where(AIConnection.user_id == user.id).order_by(AIConnection.created_at))).scalars().all()
    return [_out(c) for c in rows]


@router.post("/connections", response_model=ConnectionOut, status_code=status.HTTP_201_CREATED)
async def create_connection(
    body: ConnectionCreate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    spec = PROVIDERS.get(body.provider)
    if spec is None:
        raise HTTPException(status_code=422, detail=f"Unknown provider '{body.provider}'")

    key = (body.api_key or "").strip() or None
    if key and any(ch in key for ch in "\r\n\t "):
        raise HTTPException(status_code=422, detail="The key contains spaces or line breaks; paste it again")
    if spec["needs_key"] and not key:
        raise HTTPException(status_code=422, detail=f"{spec['label']} needs an API key")
    model = (body.model or "").strip() or None
    if spec["needs_model"] and not model:
        raise HTTPException(status_code=422, detail=f"{spec['label']} needs a model name")
    base_url = (body.base_url or "").strip() or None
    if spec.get("needs_base_url") and not base_url:
        raise HTTPException(status_code=422, detail="This provider needs an endpoint URL")

    try:
        if base_url or spec["base_url"]:
            validate_base_url(base_url or spec["base_url"], body.provider)
    except LLMError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

    count = (await db.execute(select(func.count()).select_from(AIConnection).where(AIConnection.user_id == user.id))).scalar_one()
    if count >= MAX_CONNECTIONS:
        raise HTTPException(status_code=409, detail="Too many saved connections; delete one first")

    dup = (
        await db.execute(
            select(AIConnection).where(
                AIConnection.user_id == user.id, AIConnection.provider == body.provider, AIConnection.label == body.label
            )
        )
    ).scalar_one_or_none()
    if dup:
        raise HTTPException(status_code=409, detail="You already have a connection with this provider and label")

    try:
        ciphertext = crypto.encrypt(key) if key else None
    except crypto.EncryptionUnavailable as exc:
        raise HTTPException(status_code=503, detail=str(exc))

    first = count == 0
    conn = AIConnection(
        user_id=user.id, provider=body.provider, label=body.label, key_ciphertext=ciphertext,
        key_hint=key[-4:] if key else None, base_url=base_url, model=model,
        is_default=first or body.make_default,
    )
    if conn.is_default:
        await db.execute(update(AIConnection).where(AIConnection.user_id == user.id).values(is_default=False))
    db.add(conn)
    await db.commit()
    await db.refresh(conn)
    return _out(conn)


async def _mine(db: AsyncSession, user: User, conn_id: uuid.UUID) -> AIConnection:
    c = (await db.execute(select(AIConnection).where(AIConnection.id == conn_id, AIConnection.user_id == user.id))).scalar_one_or_none()
    if not c:
        raise HTTPException(status_code=404, detail="Connection not found")
    return c


@router.post("/connections/{conn_id}/test")
async def test_connection(conn_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    c = await _mine(db, user, conn_id)
    try:
        client = build_client(c, "fast")
        res = await client.complete("Reply with the single word: ok", max_tokens=16)
    except (LLMError, crypto.EncryptionUnavailable) as exc:
        raise HTTPException(status_code=502, detail=str(exc))
    return {"ok": True, "provider": res.provider, "model": res.model}


@router.patch("/connections/{conn_id}/default", response_model=ConnectionOut)
async def make_default(conn_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    c = await _mine(db, user, conn_id)
    await db.execute(update(AIConnection).where(AIConnection.user_id == user.id).values(is_default=False))
    c.is_default = True
    await db.commit()
    return _out(c)


@router.delete("/connections/{conn_id}", status_code=204)
async def delete_connection(conn_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    c = await _mine(db, user, conn_id)
    await db.delete(c)
    await db.commit()
