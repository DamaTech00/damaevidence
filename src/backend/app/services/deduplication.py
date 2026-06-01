"""
Deduplication engine.

Three-pass strategy:
  1. Exact DOI match         — fastest, most reliable
  2. Exact PMID match        — fast, reliable for PubMed records
  3. Fuzzy title match       — catches same article from different databases

All comparisons are case-insensitive and strip punctuation/whitespace.

Returns a list of ParsedArticle with is_duplicate flagged.
Each duplicate keeps a reference to the canonical article's position
(the first occurrence in the list = canonical).
"""

import re
import unicodedata
from difflib import SequenceMatcher

from app.services.parsers.ris import ParsedArticle

# Similarity threshold for title dedup (0.0–1.0)
# 0.92 = very conservative, catches typos and minor word-order changes
TITLE_SIMILARITY_THRESHOLD = 0.92


def deduplicate(articles: list[ParsedArticle]) -> tuple[list[ParsedArticle], int]:
    """
    Mark duplicates in-place (sets article.is_duplicate on a wrapper).
    Returns (articles, n_duplicates_found).

    Note: ParsedArticle doesn't have is_duplicate — we return a DeduplicationResult list.
    """
    results: list[_DeduResult] = [_DeduResult(article=a) for a in articles]

    doi_index: dict[str, int] = {}   # normalized_doi → first occurrence idx
    pmid_index: dict[str, int] = {}  # normalized_pmid → first occurrence idx
    title_index: list[tuple[str, int]] = []  # (normalized_title, idx) for fuzzy

    n_dupes = 0

    for idx, res in enumerate(results):
        a = res.article

        # --- Pass 1: DOI ---
        if a.doi:
            norm_doi = _normalize_doi(a.doi)
            if norm_doi in doi_index:
                res.is_duplicate = True
                res.duplicate_of_idx = doi_index[norm_doi]
                n_dupes += 1
                continue
            doi_index[norm_doi] = idx

        # --- Pass 2: PMID ---
        if a.pmid:
            norm_pmid = a.pmid.strip()
            if norm_pmid in pmid_index:
                res.is_duplicate = True
                res.duplicate_of_idx = pmid_index[norm_pmid]
                n_dupes += 1
                continue
            pmid_index[norm_pmid] = idx

        # --- Pass 3: Fuzzy title ---
        if a.title:
            norm_title = _normalize_title(a.title)
            match_idx = _find_similar_title(norm_title, title_index)
            if match_idx is not None:
                res.is_duplicate = True
                res.duplicate_of_idx = match_idx
                n_dupes += 1
                continue
            title_index.append((norm_title, idx))

    return results, n_dupes


class _DeduResult:
    __slots__ = ("article", "is_duplicate", "duplicate_of_idx")

    def __init__(self, article: ParsedArticle):
        self.article = article
        self.is_duplicate = False
        self.duplicate_of_idx: int | None = None


def _normalize_doi(doi: str) -> str:
    return doi.lower().strip().rstrip("/")


def _normalize_title(title: str) -> str:
    """Lowercase, remove punctuation and extra spaces, normalize unicode."""
    title = unicodedata.normalize("NFKD", title)
    title = title.encode("ascii", "ignore").decode("ascii")
    title = title.lower()
    title = re.sub(r"[^\w\s]", " ", title)   # remove punctuation
    title = re.sub(r"\s+", " ", title).strip()
    return title


def _find_similar_title(
    norm_title: str,
    index: list[tuple[str, int]],
) -> int | None:
    """
    Return the index of an existing title that's similar enough,
    or None if no match found.
    Uses SequenceMatcher for speed (O(n) scan but fast for <50k records).
    """
    if not norm_title:
        return None

    for existing_title, existing_idx in index:
        ratio = SequenceMatcher(
            None, norm_title, existing_title, autojunk=False
        ).ratio()
        if ratio >= TITLE_SIMILARITY_THRESHOLD:
            return existing_idx

    return None
