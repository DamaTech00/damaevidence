"""
Unit tests for parsers and deduplication.
No database required — pure logic tests.

Run with:  cd src/backend && pytest tests/test_parsers.py -v
"""

import pytest
from app.services.parsers.ris import parse_ris
from app.services.parsers.bib import parse_bib
from app.services.parsers.csv_parser import parse_csv
from app.services.deduplication import deduplicate, TITLE_SIMILARITY_THRESHOLD


# ── RIS ──────────────────────────────────────────────────────────────────────

RIS_SAMPLE = """\
TY  - JOUR
TI  - Estradiol valerate versus testosterone undecanoate in transgender women
AU  - Costa, Ana
AU  - Silva, Bruno
PY  - 2023
JO  - Journal of Clinical Endocrinology & Metabolism
DO  - 10.1210/clinem/dgad001
PM  - 36789012
AB  - Background: This RCT compared estradiol vs testosterone in 124 participants.
ER  -

TY  - JOUR
TI  - Cardiovascular outcomes in transgender women on HRT
AU  - Alzahrani, Tariq
PY  - 2022
JO  - Transgender Health
AB  - Methods: Cohort study, 12 months follow-up.
ER  -
"""

def test_ris_parses_two_records():
    records = parse_ris(RIS_SAMPLE)
    assert len(records) == 2

def test_ris_title():
    records = parse_ris(RIS_SAMPLE)
    assert "Estradiol valerate" in records[0].title

def test_ris_authors_formatted():
    records = parse_ris(RIS_SAMPLE)
    assert records[0].authors == "Costa A, Silva B"

def test_ris_year():
    records = parse_ris(RIS_SAMPLE)
    assert records[0].year == 2023

def test_ris_doi():
    records = parse_ris(RIS_SAMPLE)
    assert records[0].doi == "10.1210/clinem/dgad001"

def test_ris_pmid():
    records = parse_ris(RIS_SAMPLE)
    assert records[0].pmid == "36789012"

def test_ris_abstract():
    records = parse_ris(RIS_SAMPLE)
    assert "RCT" in records[0].abstract

def test_ris_missing_abstract_ok():
    ris = "TY  - JOUR\nTI  - Only title\nPY  - 2020\nER  -\n"
    records = parse_ris(ris)
    assert len(records) == 1
    assert records[0].abstract is None

def test_ris_empty_returns_empty():
    assert parse_ris("") == []

def test_ris_skips_record_without_title():
    ris = "TY  - JOUR\nAU  - Nobody\nPY  - 2020\nER  -\n"
    assert parse_ris(ris) == []


# ── BibTeX ───────────────────────────────────────────────────────────────────

BIB_SAMPLE = r"""
@article{costa2023,
  title   = {Estradiol valerate versus testosterone undecanoate},
  author  = {Costa, Ana and Silva, Bruno and Ferreira, Carlos},
  year    = {2023},
  journal = {JCEM},
  doi     = {10.1210/clinem/dgad001},
  abstract = {Background: RCT comparing estradiol vs testosterone.},
}

@article{alzahrani2022,
  title   = {Cardiovascular outcomes in transgender women},
  author  = {Alzahrani, Tariq},
  year    = {2022},
  journal = {Transgender Health},
}
"""

def test_bib_parses_two_records():
    records = parse_bib(BIB_SAMPLE)
    assert len(records) == 2

def test_bib_title():
    records = parse_bib(BIB_SAMPLE)
    assert "Estradiol valerate" in records[0].title

def test_bib_authors():
    records = parse_bib(BIB_SAMPLE)
    assert "Costa A" in records[0].authors
    assert "Silva B" in records[0].authors

def test_bib_doi():
    records = parse_bib(BIB_SAMPLE)
    assert records[0].doi == "10.1210/clinem/dgad001"

def test_bib_year():
    records = parse_bib(BIB_SAMPLE)
    assert records[0].year == 2023


# ── CSV ───────────────────────────────────────────────────────────────────────

CSV_SAMPLE = """\
Title,Authors,Year,Journal,DOI,Abstract
Estradiol vs testosterone in transgender women,Costa A,2023,JCEM,10.1210/test,Short abstract.
Cardiovascular outcomes,Alzahrani T,2022,Transgender Health,,Another abstract.
,Missing title,2021,Journal,,Should be skipped.
"""

def test_csv_parses_two_valid_records():
    records = parse_csv(CSV_SAMPLE)
    assert len(records) == 2  # row with empty title skipped

def test_csv_title():
    records = parse_csv(CSV_SAMPLE)
    assert "Estradiol" in records[0].title

def test_csv_doi():
    records = parse_csv(CSV_SAMPLE)
    assert records[0].doi == "10.1210/test"

def test_csv_empty_doi_is_none():
    records = parse_csv(CSV_SAMPLE)
    assert records[1].doi is None

def test_csv_year():
    records = parse_csv(CSV_SAMPLE)
    assert records[0].year == 2023


# ── Deduplication ─────────────────────────────────────────────────────────────

def test_dedup_exact_doi():
    from app.services.parsers.ris import ParsedArticle
    articles = [
        ParsedArticle(title="Title A", doi="10.1000/abc"),
        ParsedArticle(title="Title A (duplicate)", doi="10.1000/abc"),
        ParsedArticle(title="Title B", doi="10.1000/xyz"),
    ]
    results, n = deduplicate(articles)
    assert n == 1
    assert results[1].is_duplicate is True
    assert results[0].is_duplicate is False
    assert results[2].is_duplicate is False

def test_dedup_exact_pmid():
    from app.services.parsers.ris import ParsedArticle
    articles = [
        ParsedArticle(title="Title A", pmid="12345678"),
        ParsedArticle(title="Title A copy", pmid="12345678"),
    ]
    results, n = deduplicate(articles)
    assert n == 1

def test_dedup_fuzzy_title():
    from app.services.parsers.ris import ParsedArticle
    articles = [
        ParsedArticle(title="Estradiol valerate versus testosterone undecanoate in transgender women"),
        ParsedArticle(title="Estradiol valerate versus testosterone undecanoate in transgender women."),
    ]
    results, n = deduplicate(articles)
    assert n == 1

def test_dedup_different_titles_not_flagged():
    from app.services.parsers.ris import ParsedArticle
    articles = [
        ParsedArticle(title="Estradiol effects on lipid profile"),
        ParsedArticle(title="Testosterone effects on cardiovascular markers"),
    ]
    results, n = deduplicate(articles)
    assert n == 0

def test_dedup_empty_list():
    results, n = deduplicate([])
    assert results == []
    assert n == 0
