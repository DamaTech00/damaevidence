import uuid
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Article(Base):
    __tablename__ = "articles"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    project_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True
    )

    # Bibliographic data
    title: Mapped[str] = mapped_column(Text, nullable=False)
    abstract: Mapped[str | None] = mapped_column(Text, nullable=True)
    authors: Mapped[str | None] = mapped_column(Text, nullable=True)
    year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    journal: Mapped[str | None] = mapped_column(String(512), nullable=True)
    doi: Mapped[str | None] = mapped_column(String(255), nullable=True, index=True)
    pmid: Mapped[str | None] = mapped_column(String(50), nullable=True, index=True)

    # Source tracking
    source_db: Mapped[str | None] = mapped_column(String(50), nullable=True)
    # e.g. "pubmed", "embase", "cochrane", "manual"
    source_id: Mapped[str | None] = mapped_column(String(255), nullable=True)

    # Deduplication
    is_duplicate: Mapped[bool] = mapped_column(default=False, nullable=False)
    duplicate_of: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("articles.id"), nullable=True
    )

    # PICOTT AI analysis (populated by AI after import)
    # {"P": {"text": "...", "match": true}, "I": {...}, ...}
    picott_match: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    picott_score: Mapped[float | None] = mapped_column(nullable=True)
    # 0.0–1.0 overall PICOTT match score

    # Position in screening queue (for ordered display)
    queue_position: Mapped[int | None] = mapped_column(Integer, nullable=True, index=True)

    imported_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    project: Mapped["Project"] = relationship("Project", back_populates="articles")  # noqa: F821
    decisions: Mapped[list["Decision"]] = relationship(  # noqa: F821
        "Decision", back_populates="article", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<Article {self.title[:60]}>"
