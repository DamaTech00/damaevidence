"""
CSV parser for reference imports.

Handles CSV exports from:
  - PubMed (via MyNCBI)
  - Scopus
  - Web of Science
  - Rayyan (migration)
  - Generic (auto-detect columns)

Column name matching is case-insensitive and fuzzy —
so "Title", "TITLE", "Article Title" all map to title.
"""

import csv
import io

from app.services.parsers.ris import ParsedArticle, _extract_year

# Column aliases: canonical → list of accepted CSV column headers
_COLUMN_MAP: dict[str, list[str]] = {
    "title": ["title", "article title", "document title", "name", "ti"],
    "abstract": ["abstract", "abstract text", "ab", "summary"],
    "authors": ["authors", "author", "au", "author names", "full author name"],
    "year": ["year", "publication year", "pub year", "py", "year published"],
    "journal": ["journal", "source", "publication", "journal/book", "source title", "so"],
    "doi": ["doi", "digital object identifier"],
    "pmid": ["pmid", "pubmed id", "pm", "medline id"],
}


def parse_csv(content: str) -> list[ParsedArticle]:
    """Parse a CSV string and return a list of ParsedArticle."""
    reader = csv.DictReader(io.StringIO(content))
    if not reader.fieldnames:
        return []

    col_map = _build_column_map(reader.fieldnames)
    records: list[ParsedArticle] = []

    for row in reader:
        title = _get(row, col_map, "title")
        if not title:
            continue

        year_raw = _get(row, col_map, "year") or ""
        doi_raw = _get(row, col_map, "doi") or ""
        doi = doi_raw.replace("https://doi.org/", "").replace("http://dx.doi.org/", "").strip()

        records.append(
            ParsedArticle(
                title=title,
                abstract=_get(row, col_map, "abstract"),
                authors=_get(row, col_map, "authors"),
                year=_extract_year(year_raw),
                journal=_get(row, col_map, "journal"),
                doi=doi if doi else None,
                pmid=_get(row, col_map, "pmid"),
            )
        )

    return records


def _build_column_map(fieldnames: list[str]) -> dict[str, str]:
    """
    Returns {canonical_key → actual_csv_column} for the detected columns.
    """
    result: dict[str, str] = {}
    lower_fields = {f.lower().strip(): f for f in fieldnames}

    for canonical, aliases in _COLUMN_MAP.items():
        for alias in aliases:
            if alias in lower_fields:
                result[canonical] = lower_fields[alias]
                break

    return result


def _get(row: dict, col_map: dict[str, str], key: str) -> str | None:
    col = col_map.get(key)
    if not col:
        return None
    val = row.get(col, "").strip()
    return val if val else None
