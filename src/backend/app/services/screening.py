"""
Core screening business logic.
Handles: next article, stats, kappa computation, conflict detection.
"""

import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.article import Article
from app.models.decision import Decision, DecisionValue
from app.models.project import Project, ProjectMember
from app.schemas.screening import ScreeningStats
from app.services.kappa import cohen_kappa


async def get_screening_stats(
    db: AsyncSession,
    project_id: uuid.UUID,
    user_id: uuid.UUID,
    phase: str = "screening",
) -> ScreeningStats:
    """Compute live screening stats for a project + current user."""

    # Total non-duplicate articles
    total_q = await db.execute(
        select(func.count(Article.id)).where(
            and_(Article.project_id == project_id, Article.is_duplicate == False)
        )
    )
    total: int = total_q.scalar_one()

    # Articles where current user has decided
    my_q = await db.execute(
        select(func.count(Decision.id)).where(
            and_(
                Decision.project_id == project_id,
                Decision.user_id == user_id,
                Decision.phase == phase,
            )
        )
    )
    my_screened: int = my_q.scalar_one()
    remaining = total - my_screened

    # Articles with ≥1 decision (any reviewer)
    screened_q = await db.execute(
        select(func.count(func.distinct(Decision.article_id))).where(
            and_(Decision.project_id == project_id, Decision.phase == phase)
        )
    )
    screened: int = screened_q.scalar_one()

    # Paired decisions (both reviewers decided on the same article)
    # We need: for each article, exactly 2 decisions from different users
    paired_subq = (
        select(
            Decision.article_id,
            func.count(func.distinct(Decision.user_id)).label("reviewer_count"),
        )
        .where(and_(Decision.project_id == project_id, Decision.phase == phase))
        .group_by(Decision.article_id)
        .having(func.count(func.distinct(Decision.user_id)) >= 2)
        .subquery()
    )

    paired_articles_q = await db.execute(
        select(paired_subq.c.article_id)
    )
    paired_article_ids = [r[0] for r in paired_articles_q.fetchall()]

    # For kappa: get the two decisions per paired article
    included = 0
    excluded = 0
    conflicts = 0
    rater1_decisions: list[str] = []
    rater2_decisions: list[str] = []

    for article_id in paired_article_ids:
        decisions_q = await db.execute(
            select(Decision).where(
                and_(
                    Decision.article_id == article_id,
                    Decision.project_id == project_id,
                    Decision.phase == phase,
                )
            ).order_by(Decision.decided_at)
        )
        dec_rows = decisions_q.scalars().all()

        if len(dec_rows) < 2:
            continue

        # Take first two distinct-user decisions
        r1, r2 = dec_rows[0], dec_rows[1]

        rater1_decisions.append(r1.decision.value)
        rater2_decisions.append(r2.decision.value)

        if r1.decision == r2.decision:
            if r1.decision == DecisionValue.include:
                included += 1
            elif r1.decision == DecisionValue.exclude:
                excluded += 1
        else:
            conflicts += 1

    kappa = cohen_kappa(rater1_decisions, rater2_decisions)

    # Pace: decisions by current user in last 7 days
    week_ago = datetime.now(timezone.utc) - timedelta(days=7)
    pace_q = await db.execute(
        select(func.count(Decision.id)).where(
            and_(
                Decision.project_id == project_id,
                Decision.user_id == user_id,
                Decision.phase == phase,
                Decision.decided_at >= week_ago,
            )
        )
    )
    pace_count: int = pace_q.scalar_one()
    pace = round(pace_count / 7, 1) if pace_count else None

    # Blind mode from project
    proj_q = await db.execute(select(Project).where(Project.id == project_id))
    project = proj_q.scalar_one_or_none()
    blind_active = project.blind_mode if project else True

    return ScreeningStats(
        project_id=project_id,
        total=total,
        screened=screened,
        remaining=remaining,
        included=included,
        excluded=excluded,
        conflicts=conflicts,
        my_screened=my_screened,
        kappa=kappa,
        kappa_n=len(rater1_decisions),
        pace=pace,
        blind_active=blind_active,
    )


async def get_next_article(
    db: AsyncSession,
    project_id: uuid.UUID,
    user_id: uuid.UUID,
    phase: str = "screening",
) -> Article | None:
    """
    Return the next article the user hasn't decided on yet,
    ordered by queue_position (then imported_at).
    """
    decided_subq = (
        select(Decision.article_id)
        .where(
            and_(
                Decision.project_id == project_id,
                Decision.user_id == user_id,
                Decision.phase == phase,
            )
        )
        .subquery()
    )

    q = await db.execute(
        select(Article)
        .where(
            and_(
                Article.project_id == project_id,
                Article.is_duplicate == False,
                Article.id.not_in(select(decided_subq)),
            )
        )
        .order_by(Article.queue_position.nulls_last(), Article.imported_at)
        .limit(1)
    )
    return q.scalar_one_or_none()


async def get_user_decision(
    db: AsyncSession,
    article_id: uuid.UUID,
    user_id: uuid.UUID,
    phase: str = "screening",
) -> Decision | None:
    """Get current user's decision for an article (if any)."""
    q = await db.execute(
        select(Decision).where(
            and_(
                Decision.article_id == article_id,
                Decision.user_id == user_id,
                Decision.phase == phase,
            )
        )
    )
    return q.scalar_one_or_none()


async def submit_decision(
    db: AsyncSession,
    article_id: uuid.UUID,
    project_id: uuid.UUID,
    user_id: uuid.UUID,
    decision: DecisionValue,
    exclusion_reason: str | None,
    note: str | None,
    time_ms: int | None,
    phase: str = "screening",
) -> Decision:
    """
    Create or update a decision.
    Upsert: if user already decided on this article, update in place.
    """
    existing = await get_user_decision(db, article_id, user_id, phase)

    if existing:
        existing.decision = decision
        existing.exclusion_reason = exclusion_reason
        existing.note = note
        existing.time_ms = time_ms
        existing.decided_at = datetime.now(timezone.utc)
        await db.flush()
        return existing

    dec = Decision(
        article_id=article_id,
        project_id=project_id,
        user_id=user_id,
        phase=phase,
        decision=decision,
        exclusion_reason=exclusion_reason,
        note=note,
        time_ms=time_ms,
    )
    db.add(dec)
    await db.flush()
    return dec
