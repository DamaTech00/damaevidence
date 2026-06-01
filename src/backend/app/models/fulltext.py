"""
FullTextDocument — stores the converted PDF content for one article.

PDF upload → PyMuPDF conversion → markdown + images saved → served via API.

One document per article (can be re-uploaded to replace).
Images stored on filesystem: data/fulltext/{article_id}/images/
Markdown stored in DB with /api/fulltext/{article_id}/images/{filename} refs.
"""

import enum
import uuid
from datetime import datetime

from sqlalchemy import DateTime, Enum, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class ConversionStatus(str, enum.Enum):
    pending    = "pending"     # just uploaded, not yet converted
    processing = "processing"  # conversion in progress
    done       = "done"        # markdown ready
    failed     = "failed"      # conversion error


class FullTextDocument(Base):
    __tablename__ = "fulltext_documents"

    id: Mapped[uuid.UUID] = mapped_column(
        "id",
        __import__("sqlalchemy.dialects.postgresql", fromlist=["UUID"]).UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    article_id: Mapped[uuid.UUID] = mapped_column(
        __import__("sqlalchemy.dialects.postgresql", fromlist=["UUID"]).UUID(as_uuid=True),
        ForeignKey("articles.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,   # one document per article
        index=True,
    )
    project_id: Mapped[uuid.UUID] = mapped_column(
        __import__("sqlalchemy.dialects.postgresql", fromlist=["UUID"]).UUID(as_uuid=True),
        ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    uploaded_by: Mapped[uuid.UUID] = mapped_column(
        __import__("sqlalchemy.dialects.postgresql", fromlist=["UUID"]).UUID(as_uuid=True),
        ForeignKey("users.id"),
        nullable=False,
    )

    # Original file info
    original_filename: Mapped[str] = mapped_column(String(512), nullable=False)
    file_size_bytes: Mapped[int | None] = mapped_column(Integer, nullable=True)

    # Conversion output
    status: Mapped[ConversionStatus] = mapped_column(
        Enum(ConversionStatus), default=ConversionStatus.pending, nullable=False
    )
    markdown: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Markdown text with image references like:
    # ![Figure 1 · p.3](/api/fulltext/{article_id}/images/p3_0.png)

    page_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    word_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    image_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)

    uploaded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    converted_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    # Relationships
    article: Mapped["Article"] = relationship("Article")  # noqa: F821
    uploader: Mapped["User"] = relationship("User")       # noqa: F821
