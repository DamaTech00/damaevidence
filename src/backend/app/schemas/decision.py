import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, field_validator

from app.models.decision import DecisionValue


class DecisionCreate(BaseModel):
    decision: DecisionValue
    exclusion_reason: str | None = None
    note: str | None = None
    time_ms: int | None = None

    @field_validator("exclusion_reason")
    @classmethod
    def reason_required_for_exclude(cls, v: str | None, info) -> str | None:
        # Soft validation — router enforces this for UX consistency
        return v


class DecisionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    article_id: uuid.UUID
    project_id: uuid.UUID
    user_id: uuid.UUID
    phase: str
    decision: DecisionValue
    exclusion_reason: str | None
    note: str | None
    decided_at: datetime
