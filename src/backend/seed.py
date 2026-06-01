"""
Dev seed: creates 2 users, 1 project, and 847 mock articles
matching the tE2 vs ADT / Breast Cancer demo project.

Run with:
  cd src/backend
  python seed.py
"""

import asyncio
import uuid

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.config import settings
from app.database import Base
from app.models.article import Article
from app.models.project import Project, ProjectMember, ProjectRole
from app.models.user import User

# Fixed UUIDs for reproducible dev sessions
USER_FERNANDA_ID = uuid.UUID("00000000-0000-0000-0000-000000000001")
USER_MARCO_ID = uuid.UUID("00000000-0000-0000-0000-000000000002")
PROJECT_ID = uuid.UUID("00000000-0000-0000-0000-000000000010")

SAMPLE_TITLES = [
    "Estradiol valerate versus testosterone undecanoate in transgender women: effects on cardiovascular risk markers — a randomized controlled trial",
    "Cardiovascular effects of gender-affirming hormone therapy in transgender women: a systematic review",
    "Lipid profile changes in transgender women on estrogen therapy: a meta-analysis",
    "Long-term safety of hormone replacement therapy in transgender populations",
    "Quality of life outcomes in transgender women following hormone therapy",
    "Venous thromboembolism risk in transgender women on estrogen: cohort study",
    "Blood pressure changes associated with feminizing hormone therapy",
    "Metabolic syndrome prevalence in transgender women: cross-sectional study",
    "Inflammatory markers and estrogen therapy in gender-diverse individuals",
    "Bone density outcomes in transgender women on long-term estrogen",
]

ABSTRACT_TEMPLATE = (
    "Background: Hormone therapy in transgender women involves significant cardiovascular implications. "
    "Objective: To compare the effects of estradiol valerate and testosterone undecanoate on cardiovascular "
    "risk markers in transgender women. Methods: Randomized controlled trial with {n} participants followed "
    "for {months} months. Primary outcomes included LDL cholesterol, HDL cholesterol, triglycerides, and "
    "blood pressure. Results: Estradiol valerate significantly reduced LDL cholesterol compared to baseline "
    "(p<0.05). No significant difference was observed in HDL. Conclusion: Estradiol-based regimens show "
    "favorable cardiovascular profiles in short-term follow-up."
)

JOURNALS = [
    "Journal of Clinical Endocrinology & Metabolism",
    "Transgender Health",
    "European Journal of Endocrinology",
    "Archives of Endocrinology and Metabolism",
    "The Lancet Diabetes & Endocrinology",
    "Journal of Sexual Medicine",
    "BMC Endocrine Disorders",
    "Endocrine Practice",
]

AUTHORS_POOL = [
    "Costa et al.",
    "Alzahrani et al.",
    "Bunck et al.",
    "Gava et al.",
    "Lim et al.",
    "Nota et al.",
    "Toorians et al.",
    "Gooren et al.",
    "Wierckx et al.",
    "Fernandez-Aranda et al.",
]


async def seed():
    engine = create_async_engine(settings.database_url, echo=False)

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    SessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with SessionLocal() as db:
        # --- Users ---
        fernanda = User(
            id=USER_FERNANDA_ID,
            email="fer.damas96@gmail.com",
            name="Fernanda Damas",
        )
        marco = User(
            id=USER_MARCO_ID,
            email="marco.vieira@pesquisa.br",
            name="Marco Vieira",
        )

        # --- Project ---
        project = Project(
            id=PROJECT_ID,
            name="tE2 vs ADT — Breast Cancer",
            description="Systematic review comparing estradiol valerate vs testosterone undecanoate in transgender women: cardiovascular risk markers",
            picott={
                "P": "Transgender women on hormone therapy",
                "I": "Estradiol-based regimens (valerate, cypionate, transdermal)",
                "C": "Testosterone-based / no HRT",
                "O": "Cardiovascular outcomes, lipid profile, QoL, safety",
                "T": "≥ 6 months",
                "T2": "RCT, cohort",
            },
            prospero_id="CRD42026000124",
            phase="screening",
            blind_mode=True,
            created_by=USER_FERNANDA_ID,
        )

        member_fernanda = ProjectMember(
            project_id=PROJECT_ID,
            user_id=USER_FERNANDA_ID,
            role=ProjectRole.pi,
        )
        member_marco = ProjectMember(
            project_id=PROJECT_ID,
            user_id=USER_MARCO_ID,
            role=ProjectRole.reviewer,
        )

        db.add_all([fernanda, marco, project, member_fernanda, member_marco])
        await db.flush()

        # --- Articles (847) ---
        articles = []
        for i in range(847):
            title_base = SAMPLE_TITLES[i % len(SAMPLE_TITLES)]
            title = title_base if i < 10 else f"{title_base} [{i+1}]"
            n = 80 + (i * 7) % 120
            months = 6 + (i * 3) % 18

            articles.append(
                Article(
                    project_id=PROJECT_ID,
                    title=title,
                    abstract=ABSTRACT_TEMPLATE.format(n=n, months=months),
                    authors=AUTHORS_POOL[i % len(AUTHORS_POOL)],
                    year=2015 + (i % 11),
                    journal=JOURNALS[i % len(JOURNALS)],
                    doi=f"10.1000/dama.{i+1:04d}",
                    source_db="pubmed",
                    source_id=f"PMD{30000000 + i}",
                    picott_score=round(0.6 + (i % 40) / 100, 2),
                    queue_position=i + 1,
                    is_duplicate=(i % 43 == 0 and i > 0),  # ~2% duplicates
                )
            )

        db.add_all(articles)
        await db.commit()
        print(f"✓ Seeded: 2 users, 1 project, {len(articles)} articles")
        print(f"  Fernanda ID: {USER_FERNANDA_ID}")
        print(f"  Marco    ID: {USER_MARCO_ID}")
        print(f"  Project  ID: {PROJECT_ID}")
        print()
        print("Try the API:")
        print(f"  GET  /projects/{PROJECT_ID}/screening/next")
        print(f"       -H 'x-user-id: {USER_FERNANDA_ID}'")

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(seed())
