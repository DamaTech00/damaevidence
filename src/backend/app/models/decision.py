import enum
import uuid
from datetime import datetime

from sqlalchemy import DateTime, Enum, ForeignKey, String, Text, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class DecisionValue(str, enum.Enum):
    include = "include"
    maybe = "maybe"
    exclude = "exclude"


class Decision(Base):
    """
    One row per (article, user, phase).
    Blind mode: users cannot see each other's decisions until both complete.
    Conflict: both reviewers decided but disagree → goes to conflict queue.
    """

    __tablename__ = "decisions"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )

    article_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("articles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    project_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    phase: Mapped[str] = mapped_column(
        String(50), default="screening", nullable=False
    )  # "screening" | "fulltext"

    decision: Mapped[DecisionValue] = mapped_column(
        Enum(DecisionValue), nullable=False
    )

    # Exclusion reason (required when decision == exclude)
    exclusion_reason: Mapped[str | None] = mapped_column(String(255), nullable=True)
    # e.g. "Wrong population", "Wrong intervention", etc.

    # Free-text note (optional, supports audio transcription)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Time spent on this decision (ms) — useful for kappa/quality tracking
    time_ms: Mapped[int | None] = mapped_column(nullable=True)

    decided_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    article: Mapped["Article"] = relationship("Article", back_populates="decisions")  # noqa: F821
    user: Mapped["User"] = relationship("User", back_populates="decisions")  # noqa: F821

    def __repr__(self) -> str:
        return f"<Decision {self.decision} on {self.article_id} by {self.user_id}>"
