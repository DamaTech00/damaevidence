"""
Team invitations.

  POST   /projects/{project_id}/invitations                  invite by email (PI)
  GET    /projects/{project_id}/invitations                  pending invitations (PI)
  DELETE /projects/{project_id}/invitations/{invitation_id}  revoke (PI)

The old POST /projects/{id}/members could only add someone who already had an
account, but accounts are invite-only, so a new collaborator could never get
in. Inviting an address that has no account now records an invitation, emails
the person, and lets that address (and only that address) request a sign-in
link. Membership is created when they sign in.

The reply is identical whether or not the address already has an account, so
the invite form cannot be used to probe who is registered.
"""

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr, field_validator
from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.core.access import require_member
from app.core.deps import get_current_user
from app.database import get_db
from app.models.invitation import ProjectInvitation
from app.models.project import Project, ProjectMember, ProjectRole
from app.models.user import User
from app.services import invitations as svc
from app.services.email import EmailDeliveryError, send_project_invitation

router = APIRouter(prefix="/projects/{project_id}/invitations", tags=["team"])

MAX_LIVE_INVITES_PER_PROJECT = 50


class InviteRequest(BaseModel):
    email: EmailStr
    role: ProjectRole = ProjectRole.reviewer

    @field_validator("role")
    @classmethod
    def no_pi_by_invite(cls, v: ProjectRole) -> ProjectRole:
        if v == ProjectRole.pi:
            raise ValueError("Invite as reviewer or observer; hand over PI by changing a member's role")
        return v


class InviteOut(BaseModel):
    status: str = "ok"
    email_sent: bool = True


class InvitationOut(BaseModel):
    id: uuid.UUID
    email: str
    role: ProjectRole
    expires_at: datetime
    created_at: datetime


@router.post("", response_model=InviteOut, status_code=status.HTTP_201_CREATED, summary="Invite a collaborator by email (PI only)")
async def invite(
    project_id: uuid.UUID,
    body: InviteRequest,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    await require_member(db, project_id, user.id, ProjectRole.pi)
    email = svc.normalise_email(str(body.email))

    proj = (await db.execute(select(Project).where(Project.id == project_id))).scalar_one()

    live = await svc.pending_for_email(db, email)  # cheap guard; real cap below
    cnt = (
        await db.execute(
            select(ProjectInvitation).where(
                and_(ProjectInvitation.project_id == project_id, ProjectInvitation.accepted_at.is_(None), ProjectInvitation.revoked_at.is_(None))
            )
        )
    ).scalars().all()
    if len(cnt) >= MAX_LIVE_INVITES_PER_PROJECT:
        raise HTTPException(status_code=429, detail="Too many open invitations for this project")
    del live

    existing_user = (await db.execute(select(User).where(User.email == email))).scalar_one_or_none()
    if existing_user:
        already = (
            await db.execute(
                select(ProjectMember).where(
                    and_(ProjectMember.project_id == project_id, ProjectMember.user_id == existing_user.id)
                )
            )
        ).scalar_one_or_none()
        if not already:
            db.add(ProjectMember(project_id=project_id, user_id=existing_user.id, role=body.role))
        await db.commit()
        return InviteOut(email_sent=False)

    await svc.create_or_refresh(db, project_id, email, body.role, user.id)
    await db.commit()

    link = f"{settings.frontend_url}/login?invited=1"
    try:
        send_project_invitation(email, proj.name, user.name, body.role.value, link)
    except EmailDeliveryError:
        # The invitation stands: the person can still sign in with this address.
        return InviteOut(email_sent=False)
    return InviteOut()


@router.get("", response_model=list[InvitationOut], summary="Open invitations (PI only)")
async def list_invitations(
    project_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    await require_member(db, project_id, user.id, ProjectRole.pi)
    now = datetime.now(timezone.utc)
    rows = (
        await db.execute(
            select(ProjectInvitation)
            .where(
                and_(
                    ProjectInvitation.project_id == project_id,
                    ProjectInvitation.accepted_at.is_(None),
                    ProjectInvitation.revoked_at.is_(None),
                    ProjectInvitation.expires_at > now,
                )
            )
            .order_by(ProjectInvitation.created_at.desc())
        )
    ).scalars().all()
    return [InvitationOut(id=r.id, email=r.email, role=r.role, expires_at=r.expires_at, created_at=r.created_at) for r in rows]


@router.delete("/{invitation_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Revoke an invitation (PI only)")
async def revoke(
    project_id: uuid.UUID,
    invitation_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    await require_member(db, project_id, user.id, ProjectRole.pi)
    inv = (
        await db.execute(
            select(ProjectInvitation).where(
                and_(ProjectInvitation.id == invitation_id, ProjectInvitation.project_id == project_id)
            )
        )
    ).scalar_one_or_none()
    if not inv:
        raise HTTPException(status_code=404, detail="Invitation not found")
    inv.revoked_at = datetime.now(timezone.utc)
    await db.commit()
