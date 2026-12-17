"""Project invitations addressed to an email (see models/invitation.py)."""

import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.invitation import ProjectInvitation
from app.models.project import ProjectMember
from app.models.user import User

INVITE_TTL_DAYS = 14


def normalise_email(raw: str) -> str:
    return raw.strip().lower()


def _live(now: datetime):
    return and_(
        ProjectInvitation.accepted_at.is_(None),
        ProjectInvitation.revoked_at.is_(None),
        ProjectInvitation.expires_at > now,
    )


async def pending_for_email(db: AsyncSession, email: str) -> list[ProjectInvitation]:
    now = datetime.now(timezone.utc)
    q = await db.execute(
        select(ProjectInvitation).where(
            and_(ProjectInvitation.email == normalise_email(email), _live(now))
        )
    )
    return list(q.scalars().all())


async def has_pending(db: AsyncSession, email: str) -> bool:
    return bool(await pending_for_email(db, email))


async def create_or_refresh(
    db: AsyncSession, project_id: uuid.UUID, email: str, role, invited_by: uuid.UUID
) -> ProjectInvitation:
    """One live invitation per project+email: re-inviting refreshes it."""
    email = normalise_email(email)
    now = datetime.now(timezone.utc)
    q = await db.execute(
        select(ProjectInvitation).where(
            and_(ProjectInvitation.project_id == project_id, ProjectInvitation.email == email, _live(now))
        )
    )
    inv = q.scalar_one_or_none()
    expires = now + timedelta(days=INVITE_TTL_DAYS)
    if inv:
        inv.role = role
        inv.expires_at = expires
        inv.invited_by = invited_by
    else:
        inv = ProjectInvitation(
            project_id=project_id, email=email, role=role, invited_by=invited_by, expires_at=expires
        )
        db.add(inv)
    await db.flush()
    return inv


async def accept_for_user(db: AsyncSession, user: User) -> int:
    """Turn every live invitation for this user's address into a membership."""
    now = datetime.now(timezone.utc)
    accepted = 0
    for inv in await pending_for_email(db, user.email):
        existing = await db.execute(
            select(ProjectMember).where(
                and_(ProjectMember.project_id == inv.project_id, ProjectMember.user_id == user.id)
            )
        )
        if existing.scalar_one_or_none() is None:
            db.add(ProjectMember(project_id=inv.project_id, user_id=user.id, role=inv.role))
            accepted += 1
        inv.accepted_at = now
    await db.flush()
    return accepted
