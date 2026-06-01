"""
RIS / NBIB parser.

Supports exports from:
  - PubMed   (.nbib, .ris)
  - Embase   (.ris)
  - Cochrane (.ris)
  - Scopus   (.ris)
  - Web of Science (.ris)

RIS spec: https://en.wikipedia.org/wiki/RIS_(file_format)
"""

import re
from dataclasses import dataclass

# RIS tag line: 2-char tag + 2 spaces (or 1) + dash + optional space + value
# Handles: "TI  - Title", "TI - Title", "ER  -", "ER  - "
_TAG_RE = re.compile(r"^([A-Z0-9]{2})\s{1,2}-\s*(.*)")


@dataclass
class ParsedArticle:
    title: str | None = None
    abstract: str | None = None
    authors: str | None = None   # "Costa A, Silva B, ..."
    year: int | None = None
    journal: str | None = None
    doi: str | None = None
    pmid: str | None = None
    source_id: str | None = None  # database-specific ID


# RIS tag → field mapping
_TITLE_TAGS = {"TI", "T1", "TT"}
_ABSTRACT_TAGS = {"AB", "N2"}
_AUTHOR_TAGS = {"AU", "A1", "A2"}
_YEAR_TAGS = {"PY", "Y1", "DA"}
_JOURNAL_TAGS = {"JO", "JF", "J1", "J2", "T2", "SO", "PB"}
_DOI_TAGS = {"DO", "DI"}
_PMID_TAGS = {"PM", "AN", "C7"}   # C7 used by some PubMed exports
_ID_TAGS = {"AN", "ID", "UR"}


def parse_ris(content: str) -> list[ParsedArticle]:
    """Parse a RIS/NBIB file string and return a list of ParsedArticle."""
    records: list[ParsedArticle] = []
    current: ParsedArticle | None = None
    author_list: list[str] = []

    for line in content.splitlines():
        line = line.strip()

        # Skip blank lines and comment lines
        if not line or line.startswith("#"):
            continue

        # Parse tag — flexible: "TI  - value", "TI - value", "ER  -"
        m = _TAG_RE.match(line)
        if m:
            tag = m.group(1).upper()
            value = m.group(2).strip()
        else:
            # Continuation line (abstract can span multiple lines in some exports)
            if current and current.abstract and line and not _TAG_RE.match(line):
                current.abstract += " " + line
            continue

        if tag == "TY":
            # Start of a new record
            current = ParsedArticle()
            author_list = []
            continue

        if tag == "ER":
            # End of record
            if current:
                if author_list:
                    current.authors = ", ".join(author_list)
                # Only keep records with at least a title
                if current.title:
                    records.append(current)
            current = None
            author_list = []
            continue

        if current is None:
            continue

        if tag in _TITLE_TAGS and not current.title:
            current.title = value

        elif tag in _ABSTRACT_TAGS and not current.abstract:
            current.abstract = value

        elif tag in _AUTHOR_TAGS:
            author_list.append(_format_author(value))

        elif tag in _YEAR_TAGS and not current.year:
            current.year = _extract_year(value)

        elif tag in _JOURNAL_TAGS and not current.journal:
            current.journal = value

        elif tag in _DOI_TAGS and not current.doi:
            doi = value.replace("https://doi.org/", "").replace("http://dx.doi.org/", "")
            current.doi = doi if doi else None

        elif tag in _PMID_TAGS and not current.pmid:
            # Some exports put PMID in AN as "PMID:12345"
            pmid = value.replace("PMID:", "").strip()
            if pmid.isdigit():
                current.pmid = pmid
            elif not current.source_id:
                current.source_id = value

        elif tag == "UR" and not current.source_id:
            current.source_id = value

    return records


def _format_author(raw: str) -> str:
    """Normalize author name: 'Lastname, Firstname' → 'Lastname F'."""
    if "," in raw:
        last, _, first = raw.partition(",")
        initials = "".join(p[0].upper() for p in first.split() if p)
        return f"{last.strip()} {initials}" if initials else last.strip()
    return raw.strip()


def _extract_year(value: str) -> int | None:
    """Extract 4-digit year from values like '2023', '2023/05/01', '2023 Jan'."""
    for token in value.replace("/", " ").split():
        if token.isdigit() and len(token) == 4:
            y = int(token)
            if 1900 <= y <= 2100:
                return y
    return None
