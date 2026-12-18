"""
Shared fixtures: an in-memory SQLite database and an HTTP client wired to the app.

SQLite keeps the suite runnable anywhere with no Postgres. The only Postgres
type the models use that SQLite lacks is JSONB, mapped to plain JSON below.
Behaviour that is Postgres-specific (the Alembic revisions) is not covered here.
"""

import uuid

import httpx
import pytest
import pytest_asyncio
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.ext.compiler import compiles
from sqlalchemy.pool import StaticPool

from app import models  # noqa: F401  (registers every table)
from app.core.security import create_token_pair
from app.database import Base, get_db
from app.main import app
from app.models.article import Article
from app.models.project import Project, ProjectMember, ProjectRole
from app.models.user import User


@compiles(JSONB, "sqlite")
def _jsonb_as_json(type_, compiler, **kw):  # pragma: no cover - trivial
    return "JSON"


@pytest_asyncio.fixture
async def session_maker():
    engine = create_async_engine(
        "sqlite+aiosqlite:///:memory:", poolclass=StaticPool, connect_args={"check_same_thread": False}
    )
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    await engine.dispose()


@pytest_asyncio.fixture
async def client(session_maker):
    async def _get_db():
        async with session_maker() as s:
            yield s

    app.dependency_overrides[get_db] = _get_db
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as c:
        yield c
    app.dependency_overrides.clear()


class World:
    """Small helper that builds users, projects and articles straight in the database."""

    def __init__(self, session_maker):
        self.sm = session_maker

    async def user(self, email: str, name: str = "Test User") -> tuple[User, dict]:
        async with self.sm() as s:
            u = User(email=email, name=name)
            s.add(u)
            await s.commit()
            await s.refresh(u)
        return u, {"Authorization": f"Bearer {create_token_pair(u.id)['access_token']}"}

    async def project(self, owner: User, members: list[tuple[User, ProjectRole]] = (), name: str = "Review") -> Project:
        async with self.sm() as s:
            p = Project(name=name, created_by=owner.id)
            s.add(p)
            await s.flush()
            s.add(ProjectMember(project_id=p.id, user_id=owner.id, role=ProjectRole.pi))
            for u, role in members:
                s.add(ProjectMember(project_id=p.id, user_id=u.id, role=role))
            await s.commit()
            await s.refresh(p)
            return p

    async def article(self, project: Project, title: str = "A trial") -> Article:
        async with self.sm() as s:
            a = Article(project_id=project.id, title=title, abstract="abstract text")
            s.add(a)
            await s.commit()
            await s.refresh(a)
            return a


@pytest_asyncio.fixture
async def world(session_maker):
    return World(session_maker)
