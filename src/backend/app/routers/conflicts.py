"""
Conflicts router.

A conflict exists when two reviewers both decided on the same article
but reached different conclusions (include vs exclude, etc.).

Blind is lifted automatically when viewing conflicts — both decisions
are shown side by side to the arbitrator.

Endpoints:
  GET  /projects/{id}/conflicts              → list all conflicts
  GET  /projects/{id}/conflicts/{article_id} → single conflict detail
  POST /projects/{id}/conflicts/{article_id}/arbitrate → resolve conflict
  GET  /projects/{id}/conflicts/{article_id}/ai-analysis → AI explains divergence
"""

import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import get_current_user_id
from app.database import get_db
from app.models.article import Article
from app.models.decision import Decision, DecisionValue
from app.core.access import require_member
from app.services.llm import LLMError, resolve_llm
from app.models.project import ProjectMember, ProjectRole
from app.schemas.article import ArticleOut
from app.schemas.conflict import (
    ArbitrationRequest,
    ConflictItem,
    ConflictListResponse,
    ReviewerDecision,
)
from app.schemas.decision import DecisionOut

router = APIRouter(prefix="/projects/{project_id}", tags=["conflicts"])


# ── Helpers ───────────────────────────────────────────────────────────────────

async def _assert_member(
    db: AsyncSession,
    project_id: uuid.UUID,
    user_id: uuid.UUID,
    min_role: ProjectRole = ProjectRole.observer,
) -> None:
    await require_member(db, project_id, user_id, min_role)


async def _get_conflict_pairs(
    db: AsyncSession,
    project_id: uuid.UUID,
    phase: str,
) -> list[tuple[Article, Decision, Decision]]:
    """
    Return all (article, dec1, dec2) where both reviewers decided differently.
    Only returns non-arbitrated conflicts (no third decision yet).
    """
    # Get all articles with exactly 2 decisions from different users
    decisions_q = await db.execute(
        select(Decision)
        .where(and_(Decision.project_id == project_id, Decision.phase == phase))
        .options(selectinload(Decision.user))
        .order_by(Decision.article_id, Decision.decided_at)
    )
    all_decisions = decisions_q.scalars().all()

    # Group by article
    from collections import defaultdict
    by_article: dict[uuid.UUID, list[Decision]] = defaultdict(list)
    for d in all_decisions:
        by_article[d.article_id].append(d)

    conflicts: list[tuple[Article, Decision, Decision]] = []

    for article_id, decs in by_article.items():
        # Get unique user decisions (last decision per user)
        user_latest: dict[uuid.UUID, Decision] = {}
        for d in decs:
            user_latest[d.user_id] = d  # last one wins

        if len(user_latest) < 2:
            continue

        user_decs = list(user_latest.values())
        d1, d2 = user_decs[0], user_decs[1]

        # Conflict = both decided but different outcomes
        if d1.decision == d2.decision:
            continue

        # Not already arbitrated (3rd decision from a different user = resolved)
        if len(user_latest) >= 3:
            continue

        # Fetch article
        art_q = await db.execute(
            select(Article).where(Article.id == article_id)
        )
        article = art_q.scalar_one_or_none()
        if article:
            conflicts.append((article, d1, d2))

    return conflicts


def _decision_to_reviewer(d: Decision) -> ReviewerDecision:
    return ReviewerDecision(
        user_id=d.user_id,
        name=d.user.name if d.user else "Unknown",
        role="reviewer",
        decision=d.decision,
        exclusion_reason=d.exclusion_reason,
        note=d.note,
        decided_at=d.decided_at,
    )


# ── List conflicts ────────────────────────────────────────────────────────────

@router.get(
    "/conflicts",
    response_model=ConflictListResponse,
    summary="List all screening conflicts (blind lifted)",
)
async def list_conflicts(
    project_id: uuid.UUID,
    phase: str = Query("screening", pattern="^(screening|fulltext)$"),
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    await _assert_member(db, project_id, user_id)

    pairs = await _get_conflict_pairs(db, project_id, phase)

    items = [
        ConflictItem(
            article=ArticleOut.model_validate(art),
            reviewer_1=_decision_to_reviewer(d1),
            reviewer_2=_decision_to_reviewer(d2),
        )
        for art, d1, d2 in pairs
    ]

    return ConflictListResponse(
        items=items,
        total=len(items),
        resolved=0,  # TODO: count resolved
    )


# ── Single conflict ───────────────────────────────────────────────────────────

@router.get(
    "/conflicts/{article_id}",
    response_model=ConflictItem,
    summary="Get a single conflict — both reviewer decisions revealed",
)
async def get_conflict(
    project_id: uuid.UUID,
    article_id: uuid.UUID,
    phase: str = Query("screening", pattern="^(screening|fulltext)$"),
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    await _assert_member(db, project_id, user_id)

    art_q = await db.execute(
        select(Article).where(
            and_(Article.id == article_id, Article.project_id == project_id)
        )
    )
    article = art_q.scalar_one_or_none()
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")

    decs_q = await db.execute(
        select(Decision)
        .where(
            and_(
                Decision.article_id == article_id,
                Decision.project_id == project_id,
                Decision.phase == phase,
            )
        )
        .options(selectinload(Decision.user))
        .order_by(Decision.decided_at)
    )
    decs = decs_q.scalars().all()

    # Get unique user decisions
    user_latest: dict[uuid.UUID, Decision] = {}
    for d in decs:
        user_latest[d.user_id] = d

    if len(user_latest) < 2:
        raise HTTPException(status_code=404, detail="No conflict found for this article")

    user_decs = list(user_latest.values())
    d1, d2 = user_decs[0], user_decs[1]

    if d1.decision == d2.decision:
        raise HTTPException(status_code=404, detail="No conflict — both reviewers agreed")

    return ConflictItem(
        article=ArticleOut.model_validate(article),
        reviewer_1=_decision_to_reviewer(d1),
        reviewer_2=_decision_to_reviewer(d2),
    )


# ── Arbitrate ─────────────────────────────────────────────────────────────────

@router.post(
    "/conflicts/{article_id}/arbitrate",
    response_model=DecisionOut,
    status_code=status.HTTP_201_CREATED,
    summary="Resolve a conflict — casts the deciding vote",
)
async def arbitrate(
    project_id: uuid.UUID,
    article_id: uuid.UUID,
    body: ArbitrationRequest,
    phase: str = Query("screening", pattern="^(screening|fulltext)$"),
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    await _assert_member(db, project_id, user_id, ProjectRole.reviewer)

    if body.decision == DecisionValue.exclude and not body.exclusion_reason:
        raise HTTPException(
            status_code=422,
            detail="exclusion_reason is required when arbitrating as 'exclude'",
        )

    # Check user hasn't already decided on this article
    existing_q = await db.execute(
        select(Decision).where(
            and_(
                Decision.article_id == article_id,
                Decision.project_id == project_id,
                Decision.user_id == user_id,
                Decision.phase == phase,
            )
        )
    )
    if existing_q.scalar_one_or_none():
        raise HTTPException(
            status_code=409,
            detail="You already submitted a decision on this article. "
                   "Arbitration should come from a third reviewer.",
        )

    decision = Decision(
        article_id=article_id,
        project_id=project_id,
        user_id=user_id,
        phase=phase,
        decision=body.decision,
        exclusion_reason=body.exclusion_reason,
        note=body.note,
    )
    db.add(decision)
    await db.commit()
    await db.refresh(decision)
    return DecisionOut.model_validate(decision)


# ── AI analysis ───────────────────────────────────────────────────────────────

@router.get(
    "/conflicts/{article_id}/ai-analysis",
    summary="Ask AI to explain why the two reviewers diverged",
)
async def ai_conflict_analysis(
    project_id: uuid.UUID,
    article_id: uuid.UUID,
    phase: str = Query("screening", pattern="^(screening|fulltext)$"),
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    await _assert_member(db, project_id, user_id)

    # Fetch article + decisions
    art_q = await db.execute(
        select(Article).where(and_(Article.id == article_id, Article.project_id == project_id))
    )
    article = art_q.scalar_one_or_none()
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")

    decs_q = await db.execute(
        select(Decision)
        .where(and_(
            Decision.article_id == article_id,
            Decision.project_id == project_id,
            Decision.phase == phase,
        ))
        .options(selectinload(Decision.user))
        .order_by(Decision.decided_at)
    )
    decs = list(decs_q.scalars().all())

    user_latest: dict[uuid.UUID, Decision] = {}
    for d in decs:
        user_latest[d.user_id] = d

    if len(user_latest) < 2:
        raise HTTPException(status_code=404, detail="No conflict found")

    d_list = list(user_latest.values())[:2]

    llm = await resolve_llm(db, user_id, purpose="analysis")
    if llm is None:
        # No model connected: offline summary, no text leaves the server
        return {
            "analysis": (
                f"[Offline — no AI connection saved; add one under Settings → AI]\n\n"
                f"Reviewer 1 chose **{d_list[0].decision.value}**"
                + (f" (reason: {d_list[0].exclusion_reason})" if d_list[0].exclusion_reason else "")
                + f". Reviewer 2 chose **{d_list[1].decision.value}**"
                + (f" (reason: {d_list[1].exclusion_reason})" if d_list[1].exclusion_reason else "")
                + ". The divergence likely stems from different interpretations of "
                  "the eligibility criteria. Recommend reviewing PICOTT definition for "
                  "the population criterion."
            ),
            "recommendation": d_list[0].decision.value,
        }

    # Build the prompt
    picott_text = ""
    # Fetch project PICOTT
    from app.models.project import Project
    proj_q = await db.execute(select(Project).where(Project.id == project_id))
    project_obj = proj_q.scalar_one_or_none()
    if project_obj and project_obj.picott:
        p = project_obj.picott
        picott_text = "\n".join(f"  {k}: {v}" for k, v in p.items() if v)

    prompt = f"""You are a systematic review methodologist. Two independent reviewers \
disagree on whether to include or exclude an article.

ARTICLE:
Title: {article.title}
Abstract: {article.abstract or '(no abstract)'}

ELIGIBILITY CRITERIA (PICOTT):
{picott_text or '(not defined)'}

REVIEWER DECISIONS:
- Reviewer 1: {d_list[0].decision.value.upper()}
  Reason: {d_list[0].exclusion_reason or 'none given'}
  Note: {d_list[0].note or 'none'}

- Reviewer 2: {d_list[1].decision.value.upper()}
  Reason: {d_list[1].exclusion_reason or 'none given'}
  Note: {d_list[1].note or 'none'}

Explain in 3–4 sentences why they likely diverged. \
Then give a concrete recommendation (include / exclude / seek full-text) \
with a one-sentence justification. Be direct and specific."""

    try:
        result = await llm.complete(prompt, max_tokens=400)
    except LLMError as exc:
        raise HTTPException(status_code=502, detail=str(exc))
    await db.commit()  # records last_used_at on the connection

    return {
        "analysis": result.text,
        "recommendation": None,  # extracted from text by frontend
        "tokens_used": result.tokens_used,
        "provider": result.provider,
        "model": result.model,
    }
