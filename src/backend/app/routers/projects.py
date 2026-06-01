"""
Projects router.

Endpoints:
  POST   /projects                          → create project (creator becomes PI)
  GET    /projects                          → list my projects
  GET    /projects/{project_id}             → project detail + members
  PATCH  /projects/{project_id}             → update name / PICOTT / phase / blind_mode
  DELETE /projects/{project_id}             → delete (PI only)

  GET    /projects/{project_id}/members     → list members
  POST   /projects/{project_id}/members     → invite by email (PI only)
  PATCH  /projects/{project_id}/members/{user_id} → change role (PI only)
  DELETE /projects/{project_id}/members/{user_id} → remove member (PI only)
"""

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import get_current_user, get_current_user_id
from app.database import get_db
from app.models.article import Article
from app.models.project import Project, ProjectMember, ProjectRole
from app.models.user import User
from app.schemas.project import (
    InviteMemberRequest,
    MemberOut,
    ProjectCreate,
    ProjectDetail,
    ProjectOut,
    ProjectUpdate,
)

router = APIRouter(prefix="/projects", tags=["projects"])


# ── Helpers ───────────────────────────────────────────────────────────────────

async def _get_project_or_404(
    db: AsyncSession,
    project_id: uuid.UUID,
    user_id: uuid.UUID,
) -> Project:
    """Return project if current user is a member, else 404."""
    q = await db.execute(
        select(Project)
        .join(ProjectMember, ProjectMember.project_id == Project.id)
        .where(
            and_(
                Project.id == project_id,
                ProjectMember.user_id == user_id,
            )
        )
        .options(selectinload(Project.members).selectinload(ProjectMember.user))
    )
    project = q.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


async def _require_pi(
    db: AsyncSession,
    project_id: uuid.UUID,
    user_id: uuid.UUID,
) -> Project:
    """Return project if user is PI, else 403."""
    project = await _get_project_or_404(db, project_id, user_id)
    member = next((m for m in project.members if m.user_id == user_id), None)
    if not member or member.role != ProjectRole.pi:
        raise HTTPException(status_code=403, detail="Only the PI can perform this action")
    return project


async def _article_count(db: AsyncSession, project_id: uuid.UUID) -> int:
    q = await db.execute(
        select(func.count(Article.id)).where(
            and_(Article.project_id == project_id, Article.is_duplicate == False)
        )
    )
    return q.scalar_one()


def _to_project_out(project: Project, article_count: int = 0) -> ProjectOut:
    return ProjectOut(
        id=project.id,
        name=project.name,
        description=project.description,
        picott=project.picott,
        prospero_id=project.prospero_id,
        phase=project.phase,
        blind_mode=project.blind_mode,
        created_by=project.created_by,
        created_at=project.created_at,
        member_count=len(project.members),
        article_count=article_count,
    )


def _to_member_out(member: ProjectMember) -> MemberOut:
    return MemberOut(
        user_id=member.user_id,
        role=member.role,
        joined_at=member.joined_at,
        name=member.user.name,
        email=member.user.email,
        avatar_url=member.user.avatar_url,
    )


# ── Create ────────────────────────────────────────────────────────────────────

@router.post(
    "",
    response_model=ProjectOut,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new systematic review project",
)
async def create_project(
    body: ProjectCreate,
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    project = Project(
        name=body.name,
        description=body.description,
        picott=body.picott.model_dump(exclude_none=True) if body.picott else None,
        prospero_id=body.prospero_id,
        blind_mode=body.blind_mode,
        created_by=user_id,
    )
    db.add(project)
    await db.flush()

    # Creator becomes PI automatically
    member = ProjectMember(
        project_id=project.id,
        user_id=user_id,
        role=ProjectRole.pi,
    )
    db.add(member)
    await db.commit()
    await db.refresh(project)

    # Reload with members
    project = await _get_project_or_404(db, project.id, user_id)
    return _to_project_out(project, 0)


# ── List ──────────────────────────────────────────────────────────────────────

@router.get(
    "",
    response_model=list[ProjectOut],
    summary="List all projects I'm a member of",
)
async def list_projects(
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    q = await db.execute(
        select(Project)
        .join(ProjectMember, ProjectMember.project_id == Project.id)
        .where(ProjectMember.user_id == user_id)
        .options(selectinload(Project.members))
        .order_by(Project.created_at.desc())
    )
    projects = q.scalars().all()

    result = []
    for p in projects:
        count = await _article_count(db, p.id)
        result.append(_to_project_out(p, count))
    return result


# ── Get detail ────────────────────────────────────────────────────────────────

@router.get(
    "/{project_id}",
    response_model=ProjectDetail,
    summary="Get project details + member list",
)
async def get_project(
    project_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    project = await _get_project_or_404(db, project_id, user_id)
    count = await _article_count(db, project_id)
    out = _to_project_out(project, count)
    members = [_to_member_out(m) for m in project.members]
    return ProjectDetail(**out.model_dump(), members=members)


# ── Update ────────────────────────────────────────────────────────────────────

@router.patch(
    "/{project_id}",
    response_model=ProjectOut,
    summary="Update project metadata (PI or self for non-destructive fields)",
)
async def update_project(
    project_id: uuid.UUID,
    body: ProjectUpdate,
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    project = await _get_project_or_404(db, project_id, user_id)

    if body.name is not None:
        project.name = body.name
    if body.description is not None:
        project.description = body.description
    if body.picott is not None:
        project.picott = body.picott.model_dump(exclude_none=True)
    if body.prospero_id is not None:
        project.prospero_id = body.prospero_id
    if body.blind_mode is not None:
        project.blind_mode = body.blind_mode
    if body.phase is not None:
        valid_phases = {"protocol", "import", "screening", "fulltext", "extraction", "analysis", "manuscript"}
        if body.phase not in valid_phases:
            raise HTTPException(status_code=422, detail=f"Invalid phase. Choose from: {valid_phases}")
        project.phase = body.phase

    await db.commit()
    await db.refresh(project)
    project = await _get_project_or_404(db, project_id, user_id)
    count = await _article_count(db, project_id)
    return _to_project_out(project, count)


# ── Delete ────────────────────────────────────────────────────────────────────

@router.delete(
    "/{project_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete project (PI only)",
)
async def delete_project(
    project_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    project = await _require_pi(db, project_id, user_id)
    await db.delete(project)
    await db.commit()


# ── Members ───────────────────────────────────────────────────────────────────

@router.get(
    "/{project_id}/members",
    response_model=list[MemberOut],
    summary="List project members",
)
async def list_members(
    project_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    project = await _get_project_or_404(db, project_id, user_id)
    return [_to_member_out(m) for m in project.members]


@router.post(
    "/{project_id}/members",
    response_model=MemberOut,
    status_code=status.HTTP_201_CREATED,
    summary="Invite a user by email (PI only)",
)
async def invite_member(
    project_id: uuid.UUID,
    body: InviteMemberRequest,
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    project = await _require_pi(db, project_id, user_id)

    # Find user by email
    q = await db.execute(select(User).where(User.email == body.email))
    invitee = q.scalar_one_or_none()
    if not invitee:
        raise HTTPException(
            status_code=404,
            detail=f"No user found with email '{body.email}'. They need to log in to Dama first.",
        )

    # Check not already a member
    already = next((m for m in project.members if m.user_id == invitee.id), None)
    if already:
        raise HTTPException(status_code=409, detail="User is already a member of this project")

    member = ProjectMember(
        project_id=project_id,
        user_id=invitee.id,
        role=body.role,
    )
    db.add(member)
    await db.commit()
    await db.refresh(member)

    # Reload with user
    q = await db.execute(
        select(ProjectMember)
        .where(and_(ProjectMember.project_id == project_id, ProjectMember.user_id == invitee.id))
        .options(selectinload(ProjectMember.user))
    )
    member = q.scalar_one()
    return _to_member_out(member)


@router.patch(
    "/{project_id}/members/{target_user_id}",
    response_model=MemberOut,
    summary="Change a member's role (PI only)",
)
async def update_member_role(
    project_id: uuid.UUID,
    target_user_id: uuid.UUID,
    role: ProjectRole,
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    project = await _require_pi(db, project_id, user_id)

    if target_user_id == user_id:
        raise HTTPException(status_code=400, detail="Cannot change your own role")

    q = await db.execute(
        select(ProjectMember)
        .where(and_(ProjectMember.project_id == project_id, ProjectMember.user_id == target_user_id))
        .options(selectinload(ProjectMember.user))
    )
    member = q.scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")

    member.role = role
    await db.commit()
    await db.refresh(member)
    return _to_member_out(member)


@router.delete(
    "/{project_id}/members/{target_user_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove a member (PI only)",
)
async def remove_member(
    project_id: uuid.UUID,
    target_user_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    project = await _require_pi(db, project_id, user_id)

    if target_user_id == user_id:
        raise HTTPException(status_code=400, detail="Cannot remove yourself — transfer PI role first")

    q = await db.execute(
        select(ProjectMember).where(
            and_(ProjectMember.project_id == project_id, ProjectMember.user_id == target_user_id)
        )
    )
    member = q.scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")

    await db.delete(member)
    await db.commit()
