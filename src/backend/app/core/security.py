"""
JWT token utilities.

Dama issues its own short-lived access tokens (15 min) and
long-lived refresh tokens (30 days). The Google OAuth flow
is handled in routers/auth.py — this module is pure JWT logic.
"""

import uuid
from datetime import datetime, timedelta, timezone
from typing import Literal

from jose import JWTError, jwt

from app.config import settings

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 15
REFRESH_TOKEN_EXPIRE_DAYS = 30

TokenType = Literal["access", "refresh"]


def create_token(
    user_id: uuid.UUID,
    token_type: TokenType,
) -> str:
    now = datetime.now(timezone.utc)

    if token_type == "access":
        expire = now + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    else:
        expire = now + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)

    payload = {
        "sub": str(user_id),
        "type": token_type,
        "iat": now,
        "exp": expire,
    }
    return jwt.encode(payload, settings.secret_key, algorithm=ALGORITHM)


def decode_token(token: str) -> dict:
    """
    Decode and validate a JWT. Raises JWTError on invalid/expired tokens.
    Returns the full payload dict.
    """
    return jwt.decode(token, settings.secret_key, algorithms=[ALGORITHM])


def create_token_pair(user_id: uuid.UUID) -> dict[str, str]:
    """Return both access and refresh tokens in one call."""
    return {
        "access_token": create_token(user_id, "access"),
        "refresh_token": create_token(user_id, "refresh"),
        "token_type": "bearer",
    }
