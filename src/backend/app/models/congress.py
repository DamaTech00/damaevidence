"""Congress radar: events relevant to evidence synthesis, with deadlines."""

import uuid
from datetime import date, datetime

from sqlalchemy import JSON, Date, DateTime, ForeignKey, String, Text, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Congress(Base):
    __tablename__ = "congresses"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    organizer: Mapped[str | None] = mapped_column(String(255), nullable=True)
    start_date: Mapped[date | None] = mapped_column(Date, nullable=True, index=True)
    end_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    location: Mapped[str | None] = mapped_column(String(255), nullable=True)
    format: Mapped[str | None] = mapped_column(String(20), nullable=True)  # in_person | virtual | hybrid
    abstract_deadline: Mapped[date | None] = mapped_column(Date, nullable=True, index=True)
    registration_deadline: Mapped[date | None] = mapped_column(Date, nullable=True)
    topics: Mapped[list | None] = mapped_column(JSON().with_variant(JSONB, "postgresql"), nullable=True)
    official_url: Mapped[str] = mapped_column(String(512), nullable=False)
    # confirmed = dates checked on the official page; to_verify = listed but not yet checked
    status: Mapped[str] = mapped_column(String(16), default="to_verify", nullable=False)
    verified_at: Mapped[date | None] = mapped_column(Date, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )


class CongressWatch(Base):
    __tablename__ = "congress_watches"
    __table_args__ = (UniqueConstraint("user_id", "congress_id", name="uq_congress_watch"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    congress_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("congresses.id", ondelete="CASCADE"), nullable=False
    )
