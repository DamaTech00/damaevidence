"""
PRISMA 2020 router.

GET  /projects/{id}/prisma               → full report (flow + checklist + methods text)
GET  /projects/{id}/prisma/flow          → flow diagram data only (JSON)
GET  /projects/{id}/prisma/checklist     → checklist items + completion %
GET  /projects/{id}/prisma/svg           → SVG diagram (ready for embedding / download)
GET  /projects/{id}/prisma/methods-text  → ready-to-paste methods paragraph
POST /projects/{id}/prisma/meta-analysis → set quantitative_synthesis count (PI only)
"""

import uuid

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.access import require_member
from app.core.deps import get_current_user_id
from app.database import get_db
from app.models.project import Project, ProjectMember, ProjectRole
from app.schemas.prisma import PrismaChecklist, PrismaFlow, PrismaReport
from app.services.prisma import (
    build_checklist,
    calculate_flow,
    generate_methods_text,
    generate_svg,
)

router = APIRouter(prefix="/projects/{project_id}/prisma", tags=["prisma"])


# ── Helpers ───────────────────────────────────────────────────────────────────

async def _get_project(
    db: AsyncSession,
    project_id: uuid.UUID,
    user_id: uuid.UUID,
    min_role: ProjectRole = ProjectRole.observer,
) -> Project:
    await require_member(db, project_id, user_id, min_role)
    q = await db.execute(select(Project).where(Project.id == project_id))
    project = q.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


# ── Full report ───────────────────────────────────────────────────────────────

@router.get(
    "",
    response_model=PrismaReport,
    summary="Full PRISMA 2020 report — flow + checklist + methods text",
)
async def prisma_report(
    project_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    project = await _get_project(db, project_id, user_id)
    flow = await calculate_flow(db, project_id)
    checklist = build_checklist(flow, project)
    methods = generate_methods_text(flow, project)

    return PrismaReport(
        flow=flow,
        checklist=checklist,
        methods_text=methods,
    )


# ── Flow only ─────────────────────────────────────────────────────────────────

@router.get(
    "/flow",
    response_model=PrismaFlow,
    summary="PRISMA 2020 flow diagram data (live from DB)",
)
async def prisma_flow(
    project_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    await _get_project(db, project_id, user_id)
    return await calculate_flow(db, project_id)


# ── Checklist ─────────────────────────────────────────────────────────────────

@router.get(
    "/checklist",
    response_model=PrismaChecklist,
    summary="PRISMA 2020 checklist with auto-assessed items",
)
async def prisma_checklist(
    project_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    project = await _get_project(db, project_id, user_id)
    flow = await calculate_flow(db, project_id)
    return build_checklist(flow, project)


# ── SVG diagram ───────────────────────────────────────────────────────────────

@router.get(
    "/svg",
    summary="PRISMA 2020 flow diagram as SVG (embed or download)",
    responses={
        200: {
            "content": {"image/svg+xml": {}},
            "description": "SVG diagram",
        }
    },
)
async def prisma_svg(
    project_id: uuid.UUID,
    download: bool = False,
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    project = await _get_project(db, project_id, user_id)
    flow = await calculate_flow(db, project_id)
    svg = generate_svg(flow)

    headers = {}
    if download:
        safe_name = project.name.replace(" ", "_")[:40]
        headers["Content-Disposition"] = f'attachment; filename="prisma_{safe_name}.svg"'

    return Response(content=svg, media_type="image/svg+xml", headers=headers)


# ── Methods text ──────────────────────────────────────────────────────────────

@router.get(
    "/methods-text",
    summary="Auto-generated methods paragraph (ready to paste into manuscript)",
)
async def prisma_methods_text(
    project_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    project = await _get_project(db, project_id, user_id)
    flow = await calculate_flow(db, project_id)
    text = generate_methods_text(flow, project)
    return {"text": text, "word_count": len(text.split())}


# ── Set meta-analysis count ───────────────────────────────────────────────────

@router.post(
    "/meta-analysis",
    summary="Set the number of studies in quantitative synthesis (PI only)",
    status_code=status.HTTP_200_OK,
)
async def set_meta_analysis_count(
    project_id: uuid.UUID,
    n: int,
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    """
    The meta-analysis subset isn't automatically calculable —
    the PI defines which included studies go into the forest plot.
    This endpoint stores that number for the PRISMA diagram.
    """
    project = await _get_project(db, project_id, user_id, ProjectRole.reviewer)

    # Verify PI
    q = await db.execute(
        select(ProjectMember).where(
            and_(
                ProjectMember.project_id == project_id,
                ProjectMember.user_id == user_id,
                ProjectMember.role == ProjectRole.pi,
            )
        )
    )
    if not q.scalar_one_or_none():
        raise HTTPException(status_code=403, detail="Only the PI can set this value")

    if n < 0:
        raise HTTPException(status_code=422, detail="n must be ≥ 0")

    # Store in project PICOTT metadata (reuse JSONB — no new column needed)
    meta = project.picott or {}
    meta["_meta_analysis_n"] = n
    project.picott = meta
    await db.commit()

    return {"quantitative_synthesis": n, "message": "Updated"}
