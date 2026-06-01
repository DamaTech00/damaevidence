"""
Import pipeline orchestrator.

Flow:
  upload file → detect format → parse → deduplicate (within batch + against DB) → persist

Supported formats:
  .ris / .nbib  — RIS format
  .bib          — BibTeX
  .csv          — CSV (PubMed, Scopus, WoS, generic)
"""

import uuid
from dataclasses import dataclass

from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.article import Article
from app.services.deduplication import deduplicate
from app.services.parsers import parse_bib, parse_csv, parse_ris
from app.services.parsers.ris import ParsedArticle


class UnsupportedFormatError(ValueError):
    pass


@dataclass
class ImportResult:
    total_parsed: int
    imported: int       # new, non-duplicate articles saved
    duplicates: int     # duplicates detected (within batch + against existing DB)
    errors: int         # parse/validation errors
    source_db: str      # detected source ("pubmed", "embase", "scopus", "generic")


def detect_format(filename: str, content: str) -> str:
    """Return 'ris', 'bib', or 'csv'. Raises UnsupportedFormatError if unknown."""
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""

    if ext in ("ris", "nbib"):
        return "ris"
    if ext == "bib":
        return "bib"
    if ext == "csv":
        return "csv"

    # Try to auto-detect from content
    stripped = content.lstrip()
    if stripped.startswith("TY  -") or stripped.startswith("TY -"):
        return "ris"
    if stripped.startswith("@"):
        return "bib"
    # CSV: first line should have comma-separated headers
    first_line = stripped.split("\n", 1)[0]
    if "," in first_line and len(first_line.split(",")) >= 2:
        return "csv"

    raise UnsupportedFormatError(
        f"Cannot determine format for '{filename}'. "
        "Supported: .ris, .nbib, .bib, .csv"
    )


def detect_source_db(filename: str, content: str) -> str:
    """Best-effort detection of which database the file came from."""
    fn = filename.lower()
    if "pubmed" in fn or "medline" in fn or fn.endswith(".nbib"):
        return "pubmed"
    if "embase" in fn:
        return "embase"
    if "cochrane" in fn:
        return "cochrane"
    if "scopus" in fn:
        return "scopus"
    if "wos" in fn or "webofscience" in fn or "web_of_science" in fn:
        return "wos"
    # Check content for database signatures
    if "Database Provider: Ovid Technologies" in content:
        return "ovid"
    if "Unique Identifier" in content and "Accession Number" in content:
        return "embase"
    return "generic"


def parse_file(fmt: str, content: str) -> list[ParsedArticle]:
    """Parse content by format and return raw ParsedArticle list."""
    if fmt == "ris":
        return parse_ris(content)
    if fmt == "bib":
        return parse_bib(content)
    if fmt == "csv":
        return parse_csv(content)
    raise UnsupportedFormatError(f"Unknown format: {fmt}")


async def run_import(
    db: AsyncSession,
    project_id: uuid.UUID,
    filename: str,
    content: str,
    encoding: str = "utf-8",
) -> ImportResult:
    """
    Full import pipeline: parse → dedup within batch → dedup against DB → persist.
    Returns an ImportResult summary.
    """
    fmt = detect_format(filename, content)
    source_db = detect_source_db(filename, content)

    # Parse
    parsed = parse_file(fmt, content)
    total_parsed = len(parsed)

    if not parsed:
        return ImportResult(
            total_parsed=0, imported=0, duplicates=0,
            errors=0, source_db=source_db
        )

    # Dedup within this batch
    dedu_results, batch_dupes = deduplicate(parsed)

    # Get existing DOIs and PMIDs from DB (for cross-batch dedup)
    existing_dois = await _get_existing_identifiers(db, project_id, "doi")
    existing_pmids = await _get_existing_identifiers(db, project_id, "pmid")
    existing_titles = await _get_existing_titles(db, project_id)

    # Determine starting queue position
    max_pos_q = await db.execute(
        select(Article.queue_position)
        .where(Article.project_id == project_id)
        .order_by(Article.queue_position.desc())
        .limit(1)
    )
    max_pos = max_pos_q.scalar_one_or_none() or 0
    next_pos = max_pos + 1

    articles_to_add: list[Article] = []
    db_dupes = 0

    from app.services.deduplication import (
        _normalize_doi, _normalize_title, _find_similar_title,
        TITLE_SIMILARITY_THRESHOLD,
    )

    title_index_db = list(enumerate(existing_titles))

    for res in dedu_results:
        a = res.article

        # Already marked as duplicate within batch
        if res.is_duplicate:
            continue

        # Cross-batch dedup: DOI
        if a.doi and _normalize_doi(a.doi) in existing_dois:
            db_dupes += 1
            continue

        # Cross-batch dedup: PMID
        if a.pmid and a.pmid.strip() in existing_pmids:
            db_dupes += 1
            continue

        # Cross-batch dedup: title (only if no exact-match identifiers)
        if a.title:
            norm_t = _normalize_title(a.title)
            if _find_similar_title(norm_t, [(t, i) for i, t in enumerate(existing_titles)]) is not None:
                db_dupes += 1
                continue
            # Add to in-memory index so subsequent articles in this batch
            # are also checked against newly added articles
            existing_titles.append(norm_t)

        articles_to_add.append(
            Article(
                project_id=project_id,
                title=a.title or "(No title)",
                abstract=a.abstract,
                authors=a.authors,
                year=a.year,
                journal=a.journal,
                doi=a.doi,
                pmid=a.pmid,
                source_db=source_db,
                source_id=a.source_id,
                is_duplicate=False,
                queue_position=next_pos,
            )
        )
        next_pos += 1

    # Persist in bulk
    db.add_all(articles_to_add)
    await db.commit()

    total_dupes = batch_dupes + db_dupes

    return ImportResult(
        total_parsed=total_parsed,
        imported=len(articles_to_add),
        duplicates=total_dupes,
        errors=total_parsed - len(dedu_results),  # parse failures (currently 0)
        source_db=source_db,
    )


async def _get_existing_identifiers(
    db: AsyncSession, project_id: uuid.UUID, field: str
) -> set[str]:
    """Return a set of all non-null DOIs or PMIDs already in this project."""
    from app.services.deduplication import _normalize_doi

    col = Article.doi if field == "doi" else Article.pmid
    q = await db.execute(
        select(col).where(
            and_(Article.project_id == project_id, col.isnot(None))
        )
    )
    vals = q.scalars().all()
    if field == "doi":
        return {_normalize_doi(v) for v in vals if v}
    return {v.strip() for v in vals if v}


async def _get_existing_titles(
    db: AsyncSession, project_id: uuid.UUID
) -> list[str]:
    """Return normalized titles of all existing articles in the project."""
    from app.services.deduplication import _normalize_title

    q = await db.execute(
        select(Article.title).where(
            and_(Article.project_id == project_id, Article.title.isnot(None))
        )
    )
    return [_normalize_title(t) for t in q.scalars().all() if t]
