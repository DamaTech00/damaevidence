"""
Extraction models.

ExtractionTemplate  — defines which fields to extract for a project.
                      Created once per project (from PICOTT + standard fields).
                      PI can edit fields before extraction phase starts.

Extraction          — one row per (article × reviewer).
                      data: JSONB dict {field_key → value}
                      rob2: JSONB RoB-2 assessment
                      ai_prefilled: True if AI ran first pass (human confirms)
"""

import uuid
from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, String, Text, func
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class ExtractionTemplate(Base):
    """
    Project-level template: list of fields to extract.

    fields format (JSONB array):
    [
      {
        "key": "study_design",
        "label": "Study design",
        "type": "select",                  # text | number | select | multiselect | boolean
        "options": ["RCT", "Cohort", ...], # only for select/multiselect
        "required": true,
        "group": "Study characteristics",  # UI grouping
        "hint": "As reported by authors"
      },
      ...
    ]
    """

    __tablename__ = "extraction_templates"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    project_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,  # one template per project
        index=True,
    )
    fields: Mapped[list] = mapped_column(JSONB, nullable=False, default=list)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    extractions: Mapped[list["Extraction"]] = relationship(
        "Extraction", back_populates="template", cascade="all, delete-orphan"
    )


class Extraction(Base):
    """
    Data extracted from one article by one reviewer.
    AI can pre-fill; human confirms or edits.
    """

    __tablename__ = "extractions"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    template_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("extraction_templates.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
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

    # Extracted field values: {field_key: value}
    data: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)

    # RoB-2 (Cochrane Risk of Bias 2) assessment
    # {
    #   "d1": {"judgment": "low"|"some_concerns"|"high", "notes": "..."},
    #   "d2": {...}, "d3": {...}, "d4": {...}, "d5": {...},
    #   "overall": {"judgment": "low"|"some_concerns"|"high"}
    # }
    rob2: Mapped[dict | None] = mapped_column(JSONB, nullable=True)

    is_complete: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    # True once human marks extraction as confirmed

    ai_prefilled: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    # True if AI ran a first pass (data may still need human review)

    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Free-text notes for this extraction

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    # Relationships
    template: Mapped["ExtractionTemplate"] = relationship(
        "ExtractionTemplate", back_populates="extractions"
    )
    article: Mapped["Article"] = relationship("Article")  # noqa: F821
    user: Mapped["User"] = relationship("User")  # noqa: F821
