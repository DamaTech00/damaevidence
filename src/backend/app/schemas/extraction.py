import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict


# ── Template ──────────────────────────────────────────────────────────────────

class ExtractionFieldSchema(BaseModel):
    key: str
    label: str
    type: str           # text | number | select | multiselect | boolean
    options: list[str] | None = None
    required: bool = False
    group: str = "General"
    hint: str | None = None


class TemplateCreate(BaseModel):
    """Override the auto-generated template with a custom field list."""
    fields: list[ExtractionFieldSchema]


class TemplateOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    project_id: uuid.UUID
    fields: list[dict]
    created_at: datetime
    updated_at: datetime


# ── Extraction ────────────────────────────────────────────────────────────────

class Rob2DomainSchema(BaseModel):
    judgment: str   # low | some_concerns | high | no_info
    notes: str | None = None


class Rob2Schema(BaseModel):
    d1: Rob2DomainSchema | None = None
    d2: Rob2DomainSchema | None = None
    d3: Rob2DomainSchema | None = None
    d4: Rob2DomainSchema | None = None
    d5: Rob2DomainSchema | None = None
    overall: Rob2DomainSchema | None = None


class ExtractionCreate(BaseModel):
    data: dict[str, Any] = {}
    rob2: Rob2Schema | None = None
    notes: str | None = None
    is_complete: bool = False


class ExtractionUpdate(BaseModel):
    data: dict[str, Any] | None = None
    rob2: Rob2Schema | None = None
    notes: str | None = None
    is_complete: bool | None = None


class ExtractionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    template_id: uuid.UUID
    article_id: uuid.UUID
    project_id: uuid.UUID
    user_id: uuid.UUID
    data: dict[str, Any]
    rob2: dict | None
    is_complete: bool
    ai_prefilled: bool
    notes: str | None
    created_at: datetime
    updated_at: datetime


class ExtractionSummary(BaseModel):
    """For list views — article + completion status."""
    article_id: uuid.UUID
    article_title: str
    extractions: list[ExtractionOut]
    is_consensus: bool   # True if all reviewers agree on key values
    conflicts: list[str] = []  # field keys where reviewers disagree
