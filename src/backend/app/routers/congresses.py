"""
Congress radar.

  GET    /congresses                 browse and filter
  GET    /congresses/radar           what is coming up for me (my watched events first)
  GET    /congresses/{id}
  PUT    /congresses/{id}/watch      follow an event
  DELETE /congresses/{id}/watch      stop following
  POST   /congresses                 add (admin)        PATCH /congresses/{id}  edit (admin)

Every entry carries a link to the official page and a status: `confirmed` means
the dates were read on that page, `to_verify` means they were not. The radar
never invents an event: if it is not on the list, it was not verified.
"""

import uuid
from datetime import date, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field, HttpUrl
from sqlalchemy import and_, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.core.deps import get_current_user
from app.database import get_db
from app.models.congress import Congress, CongressWatch
from app.models.user import User

router = APIRouter(prefix="/congresses", tags=["congresses"])


class CongressOut(BaseModel):
    id: uuid.UUID
    name: str
    organizer: str | None
    start_date: date | None
    end_date: date | None
    location: str | None
    format: str | None
    abstract_deadline: date | None
    registration_deadline: date | None
    topics: list[str] | None
    official_url: str
    status: str
    verified_at: date | None
    notes: str | None
    days_to_abstract_deadline: int | None = None
    watching: bool = False


class CongressIn(BaseModel):
    name: str = Field(..., min_length=3, max_length=255)
    organizer: str | None = None
    start_date: date | None = None
    end_date: date | None = None
    location: str | None = None
    format: str | None = Field(None, pattern="^(in_person|virtual|hybrid)$")
    abstract_deadline: date | None = None
    registration_deadline: date | None = None
    topics: list[str] | None = None
    official_url: HttpUrl
    status: str = Field("to_verify", pattern="^(confirmed|to_verify)$")
    verified_at: date | None = None
    notes: str | None = None


def _out(c: Congress, watching: set[uuid.UUID], today: date) -> CongressOut:
    d = (c.abstract_deadline - today).days if c.abstract_deadline else None
    return CongressOut(
        id=c.id, name=c.name, organizer=c.organizer, start_date=c.start_date, end_date=c.end_date,
        location=c.location, format=c.format, abstract_deadline=c.abstract_deadline,
        registration_deadline=c.registration_deadline, topics=c.topics, official_url=c.official_url,
        status=c.status, verified_at=c.verified_at, notes=c.notes,
        days_to_abstract_deadline=d, watching=c.id in watching,
    )


async def _watching(db: AsyncSession, user: User) -> set[uuid.UUID]:
    rows = (await db.execute(select(CongressWatch.congress_id).where(CongressWatch.user_id == user.id))).scalars().all()
    return set(rows)


def _require_admin(user: User) -> None:
    if user.email.lower() not in {e.lower() for e in settings.admin_emails}:
        raise HTTPException(status_code=403, detail="Only an administrator can edit the congress list")


@router.get("", response_model=list[CongressOut])
async def list_congresses(
    q: str | None = Query(None, max_length=80),
    topic: str | None = Query(None, max_length=60),
    upcoming_only: bool = True,
    deadline_within_days: int | None = Query(None, ge=0, le=730),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    today = date.today()
    stmt = select(Congress)
    if upcoming_only:
        stmt = stmt.where(or_(Congress.end_date >= today, and_(Congress.end_date.is_(None), Congress.start_date >= today),
                              and_(Congress.start_date.is_(None), Congress.abstract_deadline >= today),
                              and_(Congress.start_date.is_(None), Congress.abstract_deadline.is_(None))))
    if q:
        stmt = stmt.where(or_(Congress.name.ilike(f"%{q}%"), Congress.organizer.ilike(f"%{q}%")))
    if deadline_within_days is not None:
        stmt = stmt.where(and_(Congress.abstract_deadline >= today, Congress.abstract_deadline <= today + timedelta(days=deadline_within_days)))
    rows = (await db.execute(stmt.order_by(Congress.start_date.nulls_last(), Congress.name))).scalars().all()
    if topic:
        t = topic.lower()
        rows = [c for c in rows if any(t in (x or "").lower() for x in (c.topics or []))]
    w = await _watching(db, user)
    return [_out(c, w, today) for c in rows]


@router.get("/radar", response_model=list[CongressOut])
async def radar(
    horizon_days: int = Query(180, ge=1, le=730),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Open abstract deadlines in the next `horizon_days`, soonest first; followed events lead."""
    today = date.today()
    rows = (
        await db.execute(
            select(Congress).where(
                and_(Congress.abstract_deadline >= today, Congress.abstract_deadline <= today + timedelta(days=horizon_days))
            )
        )
    ).scalars().all()
    w = await _watching(db, user)
    rows.sort(key=lambda c: (c.id not in w, c.abstract_deadline))
    return [_out(c, w, today) for c in rows]


@router.get("/{congress_id}", response_model=CongressOut)
async def get_congress(congress_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    c = (await db.execute(select(Congress).where(Congress.id == congress_id))).scalar_one_or_none()
    if not c:
        raise HTTPException(status_code=404, detail="Congress not found")
    return _out(c, await _watching(db, user), date.today())


@router.put("/{congress_id}/watch", status_code=status.HTTP_204_NO_CONTENT)
async def watch(congress_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    if not (await db.execute(select(Congress.id).where(Congress.id == congress_id))).scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Congress not found")
    if congress_id not in await _watching(db, user):
        db.add(CongressWatch(user_id=user.id, congress_id=congress_id))
        await db.commit()


@router.delete("/{congress_id}/watch", status_code=status.HTTP_204_NO_CONTENT)
async def unwatch(congress_id: uuid.UUID, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    row = (await db.execute(select(CongressWatch).where(and_(CongressWatch.user_id == user.id, CongressWatch.congress_id == congress_id)))).scalar_one_or_none()
    if row:
        await db.delete(row)
        await db.commit()


@router.post("", response_model=CongressOut, status_code=status.HTTP_201_CREATED)
async def create_congress(body: CongressIn, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    _require_admin(user)
    data = body.model_dump()
    data["official_url"] = str(body.official_url)
    c = Congress(**data)
    db.add(c)
    await db.commit()
    await db.refresh(c)
    return _out(c, set(), date.today())


@router.patch("/{congress_id}", response_model=CongressOut)
async def update_congress(congress_id: uuid.UUID, body: CongressIn, db: AsyncSession = Depends(get_db), user: User = Depends(get_current_user)):
    _require_admin(user)
    c = (await db.execute(select(Congress).where(Congress.id == congress_id))).scalar_one_or_none()
    if not c:
        raise HTTPException(status_code=404, detail="Congress not found")
    for k, v in body.model_dump().items():
        setattr(c, k, str(v) if k == "official_url" else v)
    await db.commit()
    await db.refresh(c)
    return _out(c, await _watching(db, user), date.today())
