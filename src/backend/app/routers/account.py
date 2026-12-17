"""
Account privacy (LGPD / GDPR): see what Dama holds about you, and leave.

  GET    /account/export   everything tied to the caller, as a JSON download
  DELETE /account          anonymise the account

Why anonymise rather than hard-delete: screening decisions and extractions
belong to a review that other people are still working on and may publish. A
cascade delete would silently change another team's kappa, conflict list and
PRISMA counts. So personal data goes (name, email, avatar, Google id, AI keys,
watches, invitations, sign-in links) and the user row stays as an empty
"Deleted user" that the audit trail can still point at.
"""

import secrets
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, EmailStr
from sqlalchemy import and_, delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user
from app.database import get_db
from app.models.ai_connection import AIConnection
from app.models.congress import CongressWatch
from app.models.decision import Decision
from app.models.extraction import Extraction
from app.models.invitation import ProjectInvitation
from app.models.login_token import LoginToken
from app.models.project import Project, ProjectMember, ProjectRole
from app.models.user import User

router = APIRouter(prefix="/account", tags=["account"])


@router.get("/export", summary="Download everything Dama holds about you")
async def export_account(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    memberships = (
        await db.execute(
            select(ProjectMember, Project.name)
            .join(Project, Project.id == ProjectMember.project_id)
            .where(ProjectMember.user_id == user.id)
        )
    ).all()
    decisions = (await db.execute(select(Decision).where(Decision.user_id == user.id))).scalars().all()
    extractions = (await db.execute(select(Extraction).where(Extraction.user_id == user.id))).scalars().all()
    connections = (await db.execute(select(AIConnection).where(AIConnection.user_id == user.id))).scalars().all()
    watches = (await db.execute(select(CongressWatch).where(CongressWatch.user_id == user.id))).scalars().all()

    payload = {
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "profile": {
            "id": str(user.id),
            "email": user.email,
            "name": user.name,
            "avatar_url": user.avatar_url,
            "created_at": user.created_at.isoformat() if user.created_at else None,
            "google_linked": bool(user.google_sub),
        },
        "projects": [
            {"project_id": str(m.project_id), "name": name, "role": m.role.value, "joined_at": m.joined_at.isoformat()}
            for m, name in memberships
        ],
        "screening_decisions": [
            {
                "project_id": str(d.project_id), "article_id": str(d.article_id), "phase": d.phase,
                "decision": d.decision.value, "exclusion_reason": d.exclusion_reason, "note": d.note,
                "decided_at": d.decided_at.isoformat() if getattr(d, "decided_at", None) else None,
            }
            for d in decisions
        ],
        "extractions": [
            {"project_id": str(e.project_id), "article_id": str(e.article_id), "data": e.data, "rob2": e.rob2}
            for e in extractions
        ],
        # Keys are never exported or shown again: only that one exists and its last characters.
        "ai_connections": [
            {"provider": c.provider, "label": c.label, "model": c.model, "base_url": c.base_url,
             "key_saved": bool(c.key_ciphertext), "key_hint": c.key_hint}
            for c in connections
        ],
        "congress_watches": [str(w.congress_id) for w in watches],
    }
    return Response(
        content=__import__("json").dumps(payload, ensure_ascii=False, indent=2),
        media_type="application/json",
        headers={"Content-Disposition": 'attachment; filename="dama-account-export.json"'},
    )


class DeleteAccountRequest(BaseModel):
    confirm_email: EmailStr
    # A project you alone belong to is deleted with you only if you say so.
    delete_sole_projects: bool = False


@router.delete("", status_code=204, summary="Anonymise your account")
async def delete_account(
    body: DeleteAccountRequest,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if str(body.confirm_email).strip().lower() != user.email.lower():
        raise HTTPException(status_code=400, detail="Type your own email address to confirm")

    my_projects = (
        await db.execute(select(ProjectMember).where(ProjectMember.user_id == user.id))
    ).scalars().all()

    blocking: list[str] = []
    sole: list[uuid.UUID] = []
    for m in my_projects:
        others = (
            await db.execute(
                select(func.count()).select_from(ProjectMember).where(
                    and_(ProjectMember.project_id == m.project_id, ProjectMember.user_id != user.id)
                )
            )
        ).scalar_one()
        if m.role == ProjectRole.pi:
            other_pis = (
                await db.execute(
                    select(func.count()).select_from(ProjectMember).where(
                        and_(
                            ProjectMember.project_id == m.project_id,
                            ProjectMember.user_id != user.id,
                            ProjectMember.role == ProjectRole.pi,
                        )
                    )
                )
            ).scalar_one()
            if others == 0:
                sole.append(m.project_id)
            elif other_pis == 0:
                blocking.append(str(m.project_id))
    if blocking:
        raise HTTPException(
            status_code=409,
            detail={"message": "Hand over the PI role first in these projects", "project_ids": blocking},
        )
    if sole and not body.delete_sole_projects:
        raise HTTPException(
            status_code=409,
            detail={"message": "These projects have only you in them; confirm deleting them", "project_ids": [str(p) for p in sole]},
        )

    old_email = user.email
    for pid in sole:
        proj = (await db.execute(select(Project).where(Project.id == pid))).scalar_one_or_none()
        if proj:
            await db.delete(proj)
    await db.flush()

    await db.execute(delete(AIConnection).where(AIConnection.user_id == user.id))
    await db.execute(delete(CongressWatch).where(CongressWatch.user_id == user.id))
    await db.execute(delete(LoginToken).where(LoginToken.email == old_email.lower()))
    await db.execute(delete(ProjectInvitation).where(ProjectInvitation.email == old_email.lower()))

    user.email = f"deleted-{secrets.token_hex(8)}@deleted.invalid"
    user.name = "Deleted user"
    user.avatar_url = None
    user.google_sub = None
    await db.commit()
