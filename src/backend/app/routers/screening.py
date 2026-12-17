"""
Screening router.

Endpoints:
  GET  /projects/{project_id}/screening/next        → next article to screen
  GET  /projects/{project_id}/screening/stats       → live stats + kappa
  POST /projects/{project_id}/articles/{article_id}/decision  → submit decision
  GET  /projects/{project_id}/articles              → list articles (paginated)
  GET  /projects/{project_id}/articles/{article_id} → single article detail

Dev shortcut: x-user-id header used instead of JWT (auth not yet implemented).
"""

import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.access import require_member
from app.core.deps import get_current_user_id
from app.database import get_db
from app.models.article import Article
from app.models.decision import Decision
from app.models.project import ProjectRole
from app.schemas.article import ArticleListItem, ArticleOut
from app.schemas.decision import DecisionCreate, DecisionOut
from app.schemas.screening import NextArticleResponse, ScreeningStats
from app.services import screening as svc

router = APIRouter(prefix="/projects/{project_id}", tags=["screening"])


# ---------------------------------------------------------------------------
# Stats
# ---------------------------------------------------------------------------

@router.get(
    "/screening/stats",
    response_model=ScreeningStats,
    summary="Live screening stats — progress, kappa, conflicts",
)
async def screening_stats(
    project_id: uuid.UUID,
    phase: str = Query("screening", pattern="^(screening|fulltext)$"),
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    await require_member(db, project_id, user_id)
    return await svc.get_screening_stats(db, project_id, user_id, phase)


# ---------------------------------------------------------------------------
# Next article
# ---------------------------------------------------------------------------

@router.get(
    "/screening/next",
    response_model=NextArticleResponse,
    summary="Get next unscreened article for current user",
)
async def next_article(
    project_id: uuid.UUID,
    phase: str = Query("screening", pattern="^(screening|fulltext)$"),
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    await require_member(db, project_id, user_id, ProjectRole.reviewer)
    stats = await svc.get_screening_stats(db, project_id, user_id, phase)
    article = await svc.get_next_article(db, project_id, user_id, phase)
    my_prev = None

    if article:
        my_prev_dec = await svc.get_user_decision(db, article.id, user_id, phase)
        if my_prev_dec:
            my_prev = DecisionOut.model_validate(my_prev_dec)

    return NextArticleResponse(
        article=ArticleOut.model_validate(article) if article else None,
        position=stats.my_screened + 1 if article else None,
        total=stats.total,
        my_screened=stats.my_screened,
        my_previous_decision=my_prev,
    )


# ---------------------------------------------------------------------------
# Submit decision
# ---------------------------------------------------------------------------

@router.post(
    "/articles/{article_id}/decision",
    response_model=DecisionOut,
    status_code=status.HTTP_201_CREATED,
    summary="Submit or update a screening decision",
)
async def submit_decision(
    project_id: uuid.UUID,
    article_id: uuid.UUID,
    body: DecisionCreate,
    phase: str = Query("screening", pattern="^(screening|fulltext)$"),
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    await require_member(db, project_id, user_id, ProjectRole.reviewer)

    # Validate article belongs to project
    art_q = await db.execute(
        select(Article).where(
            and_(Article.id == article_id, Article.project_id == project_id)
        )
    )
    article = art_q.scalar_one_or_none()
    if not article:
        raise HTTPException(status_code=404, detail="Article not found in this project")

    # Exclusion reason required when excluding
    if body.decision.value == "exclude" and not body.exclusion_reason:
        raise HTTPException(
            status_code=422,
            detail="exclusion_reason is required when decision is 'exclude'",
        )

    decision = await svc.submit_decision(
        db=db,
        article_id=article_id,
        project_id=project_id,
        user_id=user_id,
        decision=body.decision,
        exclusion_reason=body.exclusion_reason,
        note=body.note,
        time_ms=body.time_ms,
        phase=phase,
    )
    await db.commit()
    await db.refresh(decision)
    return DecisionOut.model_validate(decision)


# ---------------------------------------------------------------------------
# Article list
# ---------------------------------------------------------------------------

@router.get(
    "/articles",
    response_model=list[ArticleListItem],
    summary="List articles in project (paginated)",
)
async def list_articles(
    project_id: uuid.UUID,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    await require_member(db, project_id, user_id)
    q = await db.execute(
        select(Article)
        .where(and_(Article.project_id == project_id, Article.is_duplicate == False))
        .order_by(Article.queue_position.nulls_last(), Article.imported_at)
        .offset(skip)
        .limit(limit)
    )
    articles = q.scalars().all()
    return [ArticleListItem.model_validate(a) for a in articles]


# ---------------------------------------------------------------------------
# Single article
# ---------------------------------------------------------------------------

@router.get(
    "/articles/{article_id}",
    response_model=ArticleOut,
    summary="Get article detail",
)
async def get_article(
    project_id: uuid.UUID,
    article_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    await require_member(db, project_id, user_id)
    q = await db.execute(
        select(Article).where(
            and_(Article.id == article_id, Article.project_id == project_id)
        )
    )
    article = q.scalar_one_or_none()
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")
    return ArticleOut.model_validate(article)
