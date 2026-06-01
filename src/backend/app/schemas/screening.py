import uuid

from pydantic import BaseModel

from app.schemas.article import ArticleOut
from app.schemas.decision import DecisionOut


class ScreeningStats(BaseModel):
    project_id: uuid.UUID
    total: int
    screened: int          # articles with ≥1 decision (any reviewer)
    remaining: int         # articles with 0 decisions from current user
    included: int          # both reviewers: include
    excluded: int          # both reviewers: exclude
    conflicts: int         # both decided but disagree
    my_screened: int       # decisions by current user
    kappa: float | None    # Cohen's kappa (None until ≥20 paired decisions)
    kappa_n: int           # number of paired decisions used for kappa
    pace: float | None     # decisions per day (last 7 days)
    blind_active: bool


class NextArticleResponse(BaseModel):
    """Response for GET /screening/next"""
    article: ArticleOut | None       # None = screening complete for this user
    position: int | None             # 1-based position in queue
    total: int
    my_screened: int
    # In blind mode, we never expose other reviewer's decision here
    my_previous_decision: DecisionOut | None  # user's own prior decision (if editing)


class ConflictItem(BaseModel):
    article: ArticleOut
    reviewer_1: DecisionOut
    reviewer_2: DecisionOut


class ConflictListResponse(BaseModel):
    items: list[ConflictItem]
    total: int
