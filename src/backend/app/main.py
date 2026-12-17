from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import Base, engine
from app.routers.auth import router as auth_router
from app.routers.projects import router as projects_router
from app.routers.screening import router as screening_router
from app.routers.imports import router as import_router
from app.routers.conflicts import router as conflicts_router
from app.routers.extraction import router as extraction_router
from app.routers.prisma import router as prisma_router
from app.routers.fulltext import router as fulltext_router
from app.routers.account import router as account_router
from app.routers.invitations import router as invitations_router
from app.routers.ai import router as ai_router
from app.routers.analysis import router as analysis_router
from app.routers.congresses import router as congresses_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create all tables on startup (dev only — use Alembic in production)
    if not settings.is_dev:
        problems = settings.production_problems()
        if problems:
            raise RuntimeError(
                "Refusing to start outside development: " + "; ".join(problems)
            )
    if settings.is_dev:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
    yield
    await engine.dispose()


app = FastAPI(
    title="Dama — Evidence Synthesis API",
    description="Backend for systematic review and evidence synthesis.",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth_router)
app.include_router(projects_router)
app.include_router(screening_router)
app.include_router(import_router)
app.include_router(conflicts_router)
app.include_router(extraction_router)
app.include_router(prisma_router)
app.include_router(fulltext_router)
app.include_router(account_router)
app.include_router(invitations_router)
app.include_router(ai_router)
app.include_router(analysis_router)
app.include_router(congresses_router)


@app.get("/health", tags=["health"])
async def health():
    return {"status": "ok", "env": settings.app_env}
