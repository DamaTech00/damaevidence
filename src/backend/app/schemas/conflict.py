import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.models.decision import DecisionValue
from app.schemas.article import ArticleOut
from app.schemas.decision import DecisionOut


class ReviewerDecision(BaseModel):
    """One reviewer's decision — shown only after blind is lifted."""
    user_id: uuid.UUID
    name: str
    role: str
    decision: DecisionValue
    exclusion_reason: str | None
    note: str | None
    decided_at: datetime


class ConflictItem(BaseModel):
    article: ArticleOut
    reviewer_1: ReviewerDecision
    reviewer_2: ReviewerDecision
    ai_summary: str | None = None   # populated by AI analysis endpoint


class ConflictListResponse(BaseModel):
    items: list[ConflictItem]
    total: int
    resolved: int


class ArbitrationRequest(BaseModel):
    """PI or third reviewer resolves the conflict."""
    decision: DecisionValue
    exclusion_reason: str | None = None
    note: str | None = None
