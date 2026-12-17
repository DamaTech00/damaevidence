import uuid

from pydantic import BaseModel, ConfigDict, EmailStr


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class TokenRefreshRequest(BaseModel):
    refresh_token: str


class UserMe(BaseModel):
    """Current user info returned after login."""
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: str
    name: str
    avatar_url: str | None


class MagicLinkRequest(BaseModel):
    """Ask for a sign-in link to be emailed."""
    email: EmailStr


class MagicLinkRequestResponse(BaseModel):
    """
    Deliberately says the same thing whether or not the address has an
    account, so this endpoint cannot be used to find out who is registered.
    """
    detail: str = (
        "If that address has a Dama account, a sign-in link is on its way."
    )
    # Only populated when EMAIL_TRANSPORT=console in development, so the
    # flow can be driven without a mailbox. Never set in production.
    dev_link: str | None = None


class MagicLinkVerifyRequest(BaseModel):
    token: str
