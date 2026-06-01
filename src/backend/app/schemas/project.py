import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.project import ProjectRole


class PicottSchema(BaseModel):
    P: str | None = Field(None, description="Population")
    I: str | None = Field(None, description="Intervention")
    C: str | None = Field(None, description="Comparator")
    O: str | None = Field(None, description="Outcome")
    T: str | None = Field(None, description="Time frame")
    T2: str | None = Field(None, description="Trial type / Study design")


class ProjectCreate(BaseModel):
    name: str = Field(..., min_length=3, max_length=255)
    description: str | None = None
    picott: PicottSchema | None = None
    prospero_id: str | None = None
    blind_mode: bool = True


class ProjectUpdate(BaseModel):
    name: str | None = Field(None, min_length=3, max_length=255)
    description: str | None = None
    picott: PicottSchema | None = None
    prospero_id: str | None = None
    blind_mode: bool | None = None
    phase: str | None = None


class MemberOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user_id: uuid.UUID
    role: ProjectRole
    joined_at: datetime
    # Flattened from User
    name: str
    email: str
    avatar_url: str | None


class ProjectOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    description: str | None
    picott: dict | None
    prospero_id: str | None
    phase: str
    blind_mode: bool
    created_by: uuid.UUID
    created_at: datetime
    member_count: int = 0
    article_count: int = 0


class ProjectDetail(ProjectOut):
    """Full project with members list."""
    members: list[MemberOut] = []


class InviteMemberRequest(BaseModel):
    email: str
    role: ProjectRole = ProjectRole.reviewer
