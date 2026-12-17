"""
Project access control — one place that decides who may touch a project.

Every route that reads or writes project data goes through `require_member`.
A person who is not a member gets 404, not 403: the API must not confirm that
a project id exists to someone who has no business knowing.

Roles are ordered observer < reviewer < pi:
  observer  read-only
  reviewer  may screen, extract, upload full texts
  pi        everything, including members, imports and deletion
"""

import uuid

from fastapi import HTTPException, status
from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.project import ProjectMember, ProjectRole

_RANK = {
    ProjectRole.observer: 0,
    ProjectRole.reviewer: 1,
    ProjectRole.pi: 2,
}


async def get_membership(
    db: AsyncSession, project_id: uuid.UUID, user_id: uuid.UUID
) -> ProjectMember | None:
    q = await db.execute(
        select(ProjectMember).where(
            and_(
                ProjectMember.project_id == project_id,
                ProjectMember.user_id == user_id,
            )
        )
    )
    return q.scalar_one_or_none()


async def require_member(
    db: AsyncSession,
    project_id: uuid.UUID,
    user_id: uuid.UUID,
    min_role: ProjectRole = ProjectRole.observer,
) -> ProjectMember:
    """Return the caller's membership, or raise 404 (not a member) / 403 (role too low)."""
    member = await get_membership(db, project_id, user_id)
    if member is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
    if _RANK[member.role] < _RANK[min_role]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"This action needs the '{min_role.value}' role or higher",
        )
    return member
