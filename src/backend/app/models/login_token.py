"""
Single-use login tokens for passwordless (magic link) sign-in.

Only the SHA-256 hash of the token is stored. The raw token exists in the
email we send and nowhere else, so a dump of this table does not let anyone
log in as anybody.
"""

import uuid
from datetime import datetime

from sqlalchemy import DateTime, String, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class LoginToken(Base):
    __tablename__ = "login_tokens"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    # Stored lowercased and stripped. Not a foreign key on purpose: a token can
    # be requested before the account exists, when sign-up is enabled.
    email: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    # SHA-256 hex digest of the raw token. Never the token itself.
    token_hash: Mapped[str] = mapped_column(
        String(64), unique=True, nullable=False, index=True
    )
    expires_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    # Set the moment the token is redeemed. A token with this set is spent.
    used_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    def __repr__(self) -> str:
        return f"<LoginToken {self.email} expires={self.expires_at.isoformat()}>"
