"""
Extraction router.

Template endpoints:
  GET   /projects/{id}/extraction/template          → get (or auto-generate) template
  PUT   /projects/{id}/extraction/template          → replace template fields (PI only)
  PATCH /projects/{id}/extraction/template          → append / edit fields (PI only)

Extraction endpoints:
  GET   /projects/{id}/extraction                   → list all articles + extraction status
  GET   /projects/{id}/extraction/{article_id}      → get extractions for one article (all reviewers)
  POST  /projects/{id}/extraction/{article_id}      → create / start my extraction
  PATCH /projects/{id}/extraction/{article_id}      → save partial progress
  POST  /projects/{id}/extraction/{article_id}/confirm  → mark as complete

AI endpoints:
  POST  /projects/{id}/extraction/{article_id}/ai-prefill   → Claude fills the fields
  POST  /projects/{id}/extraction/{article_id}/ai-rob2      → Claude assesses RoB-2

Export:
  GET   /projects/{id}/extraction/export            → CSV of all confirmed extractions
"""

import csv
import io
import uuid
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.config import settings
from app.core.access import require_member
from app.services.crypto import EncryptionUnavailable
from app.services.llm import LLMError, resolve_llm
from app.core.deps import get_current_user_id
from app.database import get_db
from app.models.article import Article
from app.models.extraction import Extraction, ExtractionTemplate
from app.models.project import Project, ProjectMember, ProjectRole
from app.schemas.extraction import (
    ExtractionCreate,
    ExtractionOut,
    ExtractionSummary,
    ExtractionUpdate,
    Rob2Schema,
    TemplateCreate,
    TemplateOut,
)
from app.services.extraction import (
    ai_prefill_extraction,
    ai_rob2_assessment,
    build_default_template,
)

router = APIRouter(prefix="/projects/{project_id}", tags=["extraction"])


# ── Helpers ───────────────────────────────────────────────────────────────────

async def _assert_member(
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


async def _assert_pi(db: AsyncSession, project_id: uuid.UUID, user_id: uuid.UUID) -> Project:
    project = await _assert_member(db, project_id, user_id)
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
        raise HTTPException(status_code=403, detail="Only the PI can manage the extraction template")
    return project


async def _llm_or_502(db: AsyncSession, user_id: uuid.UUID, purpose: str = "fast"):
    """The caller's chosen model, or None (offline mock). Config problems become 502s."""
    try:
        return await resolve_llm(db, user_id, purpose=purpose)
    except (LLMError, EncryptionUnavailable) as exc:
        raise HTTPException(status_code=502, detail=str(exc))


async def _get_or_create_template(db: AsyncSession, project_id: uuid.UUID) -> ExtractionTemplate:
    """Return existing template or auto-generate from PICOTT."""
    q = await db.execute(
        select(ExtractionTemplate).where(ExtractionTemplate.project_id == project_id)
    )
    tmpl = q.scalar_one_or_none()

    if not tmpl:
        proj_q = await db.execute(select(Project).where(Project.id == project_id))
        project = proj_q.scalar_one_or_none()
        picott = project.picott if project else None
        fields = build_default_template(picott)
        tmpl = ExtractionTemplate(project_id=project_id, fields=fields)
        db.add(tmpl)
        await db.flush()

    return tmpl


async def _get_my_extraction(
    db: AsyncSession,
    template_id: uuid.UUID,
    article_id: uuid.UUID,
    project_id: uuid.UUID,
    user_id: uuid.UUID,
) -> Extraction | None:
    q = await db.execute(
        select(Extraction).where(
            and_(
                Extraction.template_id == template_id,
                Extraction.article_id == article_id,
                Extraction.project_id == project_id,
                Extraction.user_id == user_id,
            )
        )
    )
    return q.scalar_one_or_none()


def _find_conflicts(extractions: list[Extraction], template_fields: list[dict]) -> list[str]:
    """Return field keys where reviewers gave different values."""
    if len(extractions) < 2:
        return []
    conflicts = []
    for field in template_fields:
        key = field["key"]
        values = {e.data.get(key) for e in extractions if e.data.get(key) is not None}
        if len(values) > 1:
            conflicts.append(key)
    return conflicts


# ── Template ──────────────────────────────────────────────────────────────────

@router.get(
    "/extraction/template",
    response_model=TemplateOut,
    summary="Get extraction template (auto-generated from PICOTT if first call)",
)
async def get_template(
    project_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    await _assert_member(db, project_id, user_id)
    tmpl = await _get_or_create_template(db, project_id)
    await db.commit()
    return TemplateOut.model_validate(tmpl)


@router.put(
    "/extraction/template",
    response_model=TemplateOut,
    summary="Replace extraction template fields (PI only)",
)
async def replace_template(
    project_id: uuid.UUID,
    body: TemplateCreate,
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    await _assert_pi(db, project_id, user_id)
    tmpl = await _get_or_create_template(db, project_id)
    tmpl.fields = [f.model_dump(exclude_none=True) for f in body.fields]
    await db.commit()
    await db.refresh(tmpl)
    return TemplateOut.model_validate(tmpl)


# ── Extraction list ───────────────────────────────────────────────────────────

@router.get(
    "/extraction",
    response_model=list[ExtractionSummary],
    summary="List all included articles and their extraction status",
)
async def list_extractions(
    project_id: uuid.UUID,
    complete_only: bool = Query(False),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    await _assert_member(db, project_id, user_id)
    tmpl = await _get_or_create_template(db, project_id)
    await db.commit()

    # Get included articles (have at least one include decision)
    from app.models.decision import Decision, DecisionValue
    included_subq = (
        select(Decision.article_id)
        .where(
            and_(
                Decision.project_id == project_id,
                Decision.decision == DecisionValue.include,
            )
        )
        .distinct()
        .subquery()
    )

    art_q = await db.execute(
        select(Article)
        .where(and_(
            Article.project_id == project_id,
            Article.id.in_(select(included_subq)),
        ))
        .order_by(Article.queue_position.nulls_last())
        .offset(skip)
        .limit(limit)
    )
    articles = art_q.scalars().all()

    result = []
    for art in articles:
        extr_q = await db.execute(
            select(Extraction).where(
                and_(
                    Extraction.article_id == art.id,
                    Extraction.template_id == tmpl.id,
                )
            )
        )
        extrs = extr_q.scalars().all()

        if complete_only and not any(e.is_complete for e in extrs):
            continue

        conflicts = _find_conflicts(list(extrs), tmpl.fields)
        is_consensus = len(conflicts) == 0 and len(extrs) >= 1

        result.append(ExtractionSummary(
            article_id=art.id,
            article_title=art.title,
            extractions=[ExtractionOut.model_validate(e) for e in extrs],
            is_consensus=is_consensus,
            conflicts=conflicts,
        ))

    return result


# ── Get one article's extractions ─────────────────────────────────────────────

@router.get(
    "/extraction/{article_id}",
    response_model=ExtractionSummary,
    summary="Get all reviewers' extractions for one article",
)
async def get_article_extractions(
    project_id: uuid.UUID,
    article_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    await _assert_member(db, project_id, user_id)
    tmpl = await _get_or_create_template(db, project_id)
    await db.commit()

    art_q = await db.execute(
        select(Article).where(and_(Article.id == article_id, Article.project_id == project_id))
    )
    article = art_q.scalar_one_or_none()
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")

    extr_q = await db.execute(
        select(Extraction).where(
            and_(Extraction.article_id == article_id, Extraction.template_id == tmpl.id)
        )
    )
    extrs = extr_q.scalars().all()
    conflicts = _find_conflicts(list(extrs), tmpl.fields)

    return ExtractionSummary(
        article_id=article.id,
        article_title=article.title,
        extractions=[ExtractionOut.model_validate(e) for e in extrs],
        is_consensus=len(conflicts) == 0,
        conflicts=conflicts,
    )


# ── Create / save extraction ──────────────────────────────────────────────────

@router.post(
    "/extraction/{article_id}",
    response_model=ExtractionOut,
    status_code=status.HTTP_201_CREATED,
    summary="Start or save my extraction for this article (upsert)",
)
async def upsert_extraction(
    project_id: uuid.UUID,
    article_id: uuid.UUID,
    body: ExtractionCreate,
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    await _assert_member(db, project_id, user_id, ProjectRole.reviewer)
    tmpl = await _get_or_create_template(db, project_id)
    await db.flush()

    existing = await _get_my_extraction(db, tmpl.id, article_id, project_id, user_id)

    if existing:
        if body.data:
            existing.data = {**existing.data, **body.data}
        if body.rob2:
            existing.rob2 = body.rob2.model_dump(exclude_none=True)
        if body.notes is not None:
            existing.notes = body.notes
        if body.is_complete is not None:
            existing.is_complete = body.is_complete
        await db.commit()
        await db.refresh(existing)
        return ExtractionOut.model_validate(existing)

    extr = Extraction(
        template_id=tmpl.id,
        article_id=article_id,
        project_id=project_id,
        user_id=user_id,
        data=body.data,
        rob2=body.rob2.model_dump(exclude_none=True) if body.rob2 else None,
        notes=body.notes,
        is_complete=body.is_complete,
    )
    db.add(extr)
    await db.commit()
    await db.refresh(extr)
    return ExtractionOut.model_validate(extr)


@router.patch(
    "/extraction/{article_id}",
    response_model=ExtractionOut,
    summary="Update fields on my existing extraction",
)
async def update_extraction(
    project_id: uuid.UUID,
    article_id: uuid.UUID,
    body: ExtractionUpdate,
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    await _assert_member(db, project_id, user_id, ProjectRole.reviewer)
    tmpl = await _get_or_create_template(db, project_id)
    await db.flush()

    extr = await _get_my_extraction(db, tmpl.id, article_id, project_id, user_id)
    if not extr:
        raise HTTPException(
            status_code=404,
            detail="No extraction found. Use POST to start one.",
        )

    if body.data is not None:
        extr.data = {**extr.data, **body.data}   # merge, don't overwrite
    if body.rob2 is not None:
        extr.rob2 = body.rob2.model_dump(exclude_none=True)
    if body.notes is not None:
        extr.notes = body.notes
    if body.is_complete is not None:
        extr.is_complete = body.is_complete

    await db.commit()
    await db.refresh(extr)
    return ExtractionOut.model_validate(extr)


@router.post(
    "/extraction/{article_id}/confirm",
    response_model=ExtractionOut,
    summary="Mark my extraction as complete / confirmed",
)
async def confirm_extraction(
    project_id: uuid.UUID,
    article_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    await _assert_member(db, project_id, user_id, ProjectRole.reviewer)
    tmpl = await _get_or_create_template(db, project_id)
    await db.flush()

    extr = await _get_my_extraction(db, tmpl.id, article_id, project_id, user_id)
    if not extr:
        raise HTTPException(status_code=404, detail="No extraction found. Use POST to start one.")

    extr.is_complete = True
    await db.commit()
    await db.refresh(extr)
    return ExtractionOut.model_validate(extr)


# ── AI endpoints ──────────────────────────────────────────────────────────────

@router.post(
    "/extraction/{article_id}/ai-prefill",
    response_model=ExtractionOut,
    summary="Ask Claude to pre-fill extraction fields from title + abstract",
)
async def ai_prefill(
    project_id: uuid.UUID,
    article_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    project = await _assert_member(db, project_id, user_id, ProjectRole.reviewer)
    tmpl = await _get_or_create_template(db, project_id)
    await db.flush()

    art_q = await db.execute(
        select(Article).where(and_(Article.id == article_id, Article.project_id == project_id))
    )
    article = art_q.scalar_one_or_none()
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")

    proj_q = await db.execute(select(Project).where(Project.id == project_id))
    proj = proj_q.scalar_one_or_none()

    llm = await _llm_or_502(db, user_id)
    extracted_data = await ai_prefill_extraction(
        article=article,
        template_fields=tmpl.fields,
        picott=proj.picott if proj else None,
        llm=llm,
    )

    # Upsert extraction with AI data
    extr = await _get_my_extraction(db, tmpl.id, article_id, project_id, user_id)
    if extr:
        extr.data = {**extr.data, **extracted_data}
        extr.ai_prefilled = True
    else:
        extr = Extraction(
            template_id=tmpl.id,
            article_id=article_id,
            project_id=project_id,
            user_id=user_id,
            data=extracted_data,
            ai_prefilled=True,
            is_complete=False,
        )
        db.add(extr)

    await db.commit()
    await db.refresh(extr)
    return ExtractionOut.model_validate(extr)


@router.post(
    "/extraction/{article_id}/ai-rob2",
    response_model=ExtractionOut,
    summary="Ask Claude for a first-pass RoB-2 assessment",
)
async def ai_rob2(
    project_id: uuid.UUID,
    article_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    await _assert_member(db, project_id, user_id, ProjectRole.reviewer)
    tmpl = await _get_or_create_template(db, project_id)
    await db.flush()

    art_q = await db.execute(
        select(Article).where(and_(Article.id == article_id, Article.project_id == project_id))
    )
    article = art_q.scalar_one_or_none()
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")

    extr = await _get_my_extraction(db, tmpl.id, article_id, project_id, user_id)
    current_data = extr.data if extr else {}

    llm = await _llm_or_502(db, user_id, purpose="analysis")
    rob2 = await ai_rob2_assessment(
        article=article,
        extraction_data=current_data,
        llm=llm,
    )

    if extr:
        extr.rob2 = rob2
        extr.ai_prefilled = True
    else:
        extr = Extraction(
            template_id=tmpl.id,
            article_id=article_id,
            project_id=project_id,
            user_id=user_id,
            data={},
            rob2=rob2,
            ai_prefilled=True,
        )
        db.add(extr)

    await db.commit()
    await db.refresh(extr)
    return ExtractionOut.model_validate(extr)


# ── Export ────────────────────────────────────────────────────────────────────

@router.get(
    "/extraction/export",
    summary="Export all confirmed extractions as CSV",
    response_class=Response,
)
async def export_csv(
    project_id: uuid.UUID,
    confirmed_only: bool = Query(True),
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    await _assert_member(db, project_id, user_id)
    tmpl = await _get_or_create_template(db, project_id)
    await db.commit()

    filters = [
        Extraction.project_id == project_id,
        Extraction.template_id == tmpl.id,
    ]
    if confirmed_only:
        filters.append(Extraction.is_complete == True)

    extr_q = await db.execute(
        select(Extraction)
        .where(and_(*filters))
        .options(selectinload(Extraction.article), selectinload(Extraction.user))
    )
    extractions = extr_q.scalars().all()

    # Build CSV
    field_keys = [f["key"] for f in tmpl.fields]
    rob2_keys = ["rob_d1", "rob_d2", "rob_d3", "rob_d4", "rob_d5", "rob_overall"]

    output = io.StringIO()
    writer = csv.writer(output)

    # Header
    writer.writerow(
        ["article_id", "title", "reviewer", "ai_prefilled", "is_complete"]
        + field_keys
        + rob2_keys
        + ["notes"]
    )

    for e in extractions:
        rob = e.rob2 or {}
        rob_vals = [
            rob.get("d1", {}).get("judgment", "") if isinstance(rob.get("d1"), dict) else "",
            rob.get("d2", {}).get("judgment", "") if isinstance(rob.get("d2"), dict) else "",
            rob.get("d3", {}).get("judgment", "") if isinstance(rob.get("d3"), dict) else "",
            rob.get("d4", {}).get("judgment", "") if isinstance(rob.get("d4"), dict) else "",
            rob.get("d5", {}).get("judgment", "") if isinstance(rob.get("d5"), dict) else "",
            rob.get("overall", {}).get("judgment", "") if isinstance(rob.get("overall"), dict) else "",
        ]

        writer.writerow(
            [
                str(e.article_id),
                e.article.title if e.article else "",
                e.user.email if e.user else str(e.user_id),
                e.ai_prefilled,
                e.is_complete,
            ]
            + [e.data.get(k, "") for k in field_keys]
            + rob_vals
            + [e.notes or ""]
        )

    proj_name = "project"
    proj_q = await db.execute(select(Project).where(Project.id == project_id))
    proj = proj_q.scalar_one_or_none()
    if proj:
        proj_name = proj.name.replace(" ", "_").lower()[:40]

    return Response(
        content=output.getvalue(),
        media_type="text/csv",
        headers={
            "Content-Disposition": f'attachment; filename="dama_extraction_{proj_name}.csv"'
        },
    )
