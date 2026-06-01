"""
Auth router — Google OAuth 2.0 + JWT.

Flow:
  1. Frontend → GET /auth/google/login
     Redirects browser to Google consent screen.

  2. Google → GET /auth/google/callback?code=...
     Backend exchanges code for Google tokens,
     verifies identity, upserts User, issues JWT pair,
     redirects frontend to /auth/callback?token=...&refresh=...

  3. Frontend stores tokens, sends Authorization: Bearer <access_token>.

  4. POST /auth/refresh  { refresh_token }
     Returns new access_token (no re-login needed).

  5. GET /auth/me
     Returns current user info.

Dev mode (GOOGLE_CLIENT_ID not set):
  POST /auth/dev-login  { email, name }
  → issues a real JWT for any email (never in production).
"""

import uuid

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import RedirectResponse
from jose import JWTError
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.core.deps import get_current_user
from app.core.security import create_token_pair, decode_token
from app.database import get_db
from app.models.user import User
from app.schemas.auth import TokenRefreshRequest, TokenResponse, UserMe

router = APIRouter(prefix="/auth", tags=["auth"])

GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo"


# ── 1. Redirect to Google ─────────────────────────────────────────────────────

@router.get(
    "/google/login",
    summary="Redirect to Google OAuth consent screen",
    include_in_schema=True,
)
async def google_login():
    if not settings.google_configured:
        raise HTTPException(
            status_code=503,
            detail="Google OAuth not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env",
        )

    import urllib.parse

    params = urllib.parse.urlencode({
        "client_id": settings.google_client_id,
        "redirect_uri": settings.google_redirect_uri,
        "response_type": "code",
        "scope": "openid email profile",
        "access_type": "offline",
        "prompt": "select_account",
    })
    return RedirectResponse(f"{GOOGLE_AUTH_URL}?{params}")


# ── 2. Google callback ────────────────────────────────────────────────────────

@router.get(
    "/google/callback",
    summary="Google OAuth callback — exchanges code for JWT",
    include_in_schema=True,
)
async def google_callback(
    code: str,
    db: AsyncSession = Depends(get_db),
):
    if not settings.google_configured:
        raise HTTPException(status_code=503, detail="Google OAuth not configured")

    import httpx

    # Exchange code for Google tokens
    async with httpx.AsyncClient() as client:
        token_resp = await client.post(
            GOOGLE_TOKEN_URL,
            data={
                "code": code,
                "client_id": settings.google_client_id,
                "client_secret": settings.google_client_secret,
                "redirect_uri": settings.google_redirect_uri,
                "grant_type": "authorization_code",
            },
        )

    if token_resp.status_code != 200:
        raise HTTPException(
            status_code=400,
            detail=f"Google token exchange failed: {token_resp.text}",
        )

    google_tokens = token_resp.json()
    access_token_google = google_tokens.get("access_token")

    # Get user info from Google
    async with httpx.AsyncClient() as client:
        userinfo_resp = await client.get(
            GOOGLE_USERINFO_URL,
            headers={"Authorization": f"Bearer {access_token_google}"},
        )

    if userinfo_resp.status_code != 200:
        raise HTTPException(status_code=400, detail="Failed to fetch Google user info")

    info = userinfo_resp.json()
    google_sub = info.get("sub")
    email = info.get("email")
    name = info.get("name") or email
    avatar_url = info.get("picture")

    if not email or not google_sub:
        raise HTTPException(status_code=400, detail="Google did not return email")

    # Upsert user
    user = await _upsert_user(db, google_sub, email, name, avatar_url)

    # Issue Dama JWT pair
    tokens = create_token_pair(user.id)

    # Redirect frontend with tokens in query string
    # (frontend reads from URL, stores in memory / httpOnly cookie)
    redirect_url = (
        f"{settings.frontend_url}/auth/callback"
        f"?access_token={tokens['access_token']}"
        f"&refresh_token={tokens['refresh_token']}"
    )
    return RedirectResponse(redirect_url)


# ── 3. Refresh ────────────────────────────────────────────────────────────────

@router.post(
    "/refresh",
    response_model=TokenResponse,
    summary="Get new access token using refresh token",
)
async def refresh_token(
    body: TokenRefreshRequest,
    db: AsyncSession = Depends(get_db),
):
    try:
        payload = decode_token(body.refresh_token)
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token",
        )

    if payload.get("type") != "refresh":
        raise HTTPException(status_code=401, detail="Not a refresh token")

    user_id = uuid.UUID(payload["sub"])
    q = await db.execute(select(User).where(User.id == user_id))
    user = q.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")

    tokens = create_token_pair(user.id)
    return TokenResponse(**tokens)


# ── 4. Me ─────────────────────────────────────────────────────────────────────

@router.get(
    "/me",
    response_model=UserMe,
    summary="Get current authenticated user",
)
async def me(user: User = Depends(get_current_user)):
    return UserMe.model_validate(user)


# ── Dev login (never in production) ──────────────────────────────────────────

@router.post(
    "/dev-login",
    response_model=TokenResponse,
    summary="[DEV ONLY] Login with any email — skips Google OAuth",
    include_in_schema=True,
)
async def dev_login(
    email: str,
    name: str = "Dev User",
    db: AsyncSession = Depends(get_db),
):
    if not settings.is_dev:
        raise HTTPException(status_code=404, detail="Not found")

    user = await _upsert_user(db, google_sub=None, email=email, name=name, avatar_url=None)
    tokens = create_token_pair(user.id)
    return TokenResponse(**tokens)


# ── Helpers ───────────────────────────────────────────────────────────────────

async def _upsert_user(
    db: AsyncSession,
    google_sub: str | None,
    email: str,
    name: str,
    avatar_url: str | None,
) -> User:
    """Find existing user by google_sub or email, or create new one."""
    user: User | None = None

    # Try by google_sub first (most reliable)
    if google_sub:
        q = await db.execute(select(User).where(User.google_sub == google_sub))
        user = q.scalar_one_or_none()

    # Fall back to email (handles first login after google_sub added)
    if not user:
        q = await db.execute(select(User).where(User.email == email))
        user = q.scalar_one_or_none()

    if user:
        # Update profile fields that may have changed
        user.name = name
        user.avatar_url = avatar_url
        if google_sub and not user.google_sub:
            user.google_sub = google_sub
        await db.flush()
    else:
        user = User(
            email=email,
            name=name,
            avatar_url=avatar_url,
            google_sub=google_sub,
        )
        db.add(user)
        await db.flush()

    await db.commit()
    await db.refresh(user)
    return user
