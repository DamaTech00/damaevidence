"""
BibTeX parser.

Handles exports from:
  - Mendeley, Zotero, EndNote (BibTeX export)
  - Google Scholar (BibTeX button)
  - Most reference managers

Parses @article, @inproceedings, @book, @misc entries.
"""

import re

from app.services.parsers.ris import ParsedArticle, _extract_year


# Regex to match a BibTeX entry
_ENTRY_RE = re.compile(
    r"@\w+\s*\{([^,]+),(.+?)(?=\n@|\Z)",
    re.DOTALL,
)

# Regex to match field = {value} or field = "value"
_FIELD_RE = re.compile(
    r'(\w+)\s*=\s*(?:\{((?:[^{}]|\{[^{}]*\})*)\}|"([^"]*)")',
    re.DOTALL,
)


def parse_bib(content: str) -> list[ParsedArticle]:
    """Parse a BibTeX string and return a list of ParsedArticle."""
    records: list[ParsedArticle] = []

    for match in _ENTRY_RE.finditer(content):
        body = match.group(2)
        fields: dict[str, str] = {}

        for fm in _FIELD_RE.finditer(body):
            key = fm.group(1).lower()
            value = (fm.group(2) or fm.group(3) or "").strip()
            value = _clean_braces(value)
            fields[key] = value

        title = fields.get("title") or fields.get("booktitle")
        if not title:
            continue

        article = ParsedArticle(
            title=title,
            abstract=fields.get("abstract"),
            authors=_format_bib_authors(fields.get("author", "")),
            year=_extract_year(fields.get("year", "")),
            journal=fields.get("journal") or fields.get("booktitle"),
            doi=_clean_doi(fields.get("doi", "")),
            pmid=fields.get("pmid") or _extract_pmid(fields.get("url", "")),
            source_id=fields.get("url") or fields.get("eprint"),
        )
        records.append(article)

    return records


def _clean_braces(s: str) -> str:
    """Remove LaTeX-style braces used for case protection: {COVID-19} → COVID-19."""
    return re.sub(r"\{([^{}]*)\}", r"\1", s).strip()


def _clean_doi(doi: str) -> str | None:
    doi = doi.replace("https://doi.org/", "").replace("http://dx.doi.org/", "").strip()
    return doi if doi else None


def _extract_pmid(url: str) -> str | None:
    """Extract PMID from PubMed URLs like https://pubmed.ncbi.nlm.nih.gov/12345678/."""
    m = re.search(r"pubmed\.ncbi\.nlm\.nih\.gov/(\d+)", url)
    return m.group(1) if m else None


def _format_bib_authors(authors_str: str) -> str | None:
    """
    BibTeX author format: "Last, First and Last2, First2 and ..."
    Returns: "Last F, Last2 F2, ..."
    """
    if not authors_str:
        return None
    parts = re.split(r"\s+and\s+", authors_str, flags=re.IGNORECASE)
    formatted = []
    for p in parts:
        p = p.strip()
        if "," in p:
            last, _, first = p.partition(",")
            initials = "".join(x[0].upper() for x in first.split() if x)
            formatted.append(f"{last.strip()} {initials}" if initials else last.strip())
        else:
            formatted.append(p)
    return ", ".join(formatted) if formatted else None
