import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class PicottItem(BaseModel):
    text: str | None = None
    match: bool | None = None


class PicottMatch(BaseModel):
    P: PicottItem | None = None
    I: PicottItem | None = None
    C: PicottItem | None = None
    O: PicottItem | None = None
    T: PicottItem | None = None
    T2: PicottItem | None = None  # Trial type


class ArticleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    project_id: uuid.UUID
    title: str
    abstract: str | None
    authors: str | None
    year: int | None
    journal: str | None
    doi: str | None
    pmid: str | None
    picott_match: dict | None
    picott_score: float | None
    queue_position: int | None
    imported_at: datetime


class ArticleListItem(BaseModel):
    """Lighter schema for list views."""
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    authors: str | None
    year: int | None
    journal: str | None
    picott_score: float | None
    queue_position: int | None
