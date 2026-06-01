"""
PRISMA 2020 schemas.

PrismaFlow  — the four-phase diagram data (all numbers from DB).
PrismaCheck — checklist item completion tracking.
PrismaReport — full response: flow + checklist + auto-generated methods text.
"""

from __future__ import annotations

import uuid
from pydantic import BaseModel


# ── Flow diagram ──────────────────────────────────────────────────────────────

class SourceCount(BaseModel):
    source: str         # "pubmed", "embase", "cochrane", etc.
    n: int


class ExclusionReason(BaseModel):
    reason: str
    n: int


class IdentificationPhase(BaseModel):
    records_identified: int          # total rows in articles table (incl. dupes)
    by_source: list[SourceCount]     # breakdown per database
    duplicates_removed: int
    records_after_dedup: int         # = identified - duplicates


class ScreeningPhase(BaseModel):
    records_screened: int            # articles with ≥ 1 decision
    records_excluded: int            # consensus exclude in T/A
    exclusion_reasons: list[ExclusionReason]
    screened_by_one: int             # screened by 1 reviewer but not both yet
    in_progress: bool
    progress_pct: float              # screened / total_after_dedup * 100


class EligibilityPhase(BaseModel):
    fulltext_assessed: int           # articles that reached full-text review
    fulltext_excluded: int           # excluded in full-text phase
    exclusion_reasons: list[ExclusionReason]
    pending: bool                    # True if screening still running


class IncludedPhase(BaseModel):
    studies_included: int            # confirmed include after full-text
    qualitative_synthesis: int       # = studies_included (all go to qual)
    quantitative_synthesis: int      # meta-analysis subset (0 until set by PI)


class PrismaFlow(BaseModel):
    project_id: uuid.UUID
    identification: IdentificationPhase
    screening: ScreeningPhase
    eligibility: EligibilityPhase
    included: IncludedPhase
    # Page MJ et al. BMJ 2021;372:n71
    prisma_version: str = "PRISMA 2020"


# ── Checklist ─────────────────────────────────────────────────────────────────

class ChecklistItem(BaseModel):
    number: str          # "1", "2", "3a", "3b", ...
    section: str         # "Title", "Abstract", "Methods", etc.
    item: str            # checklist item text (abbreviated)
    status: str          # "complete" | "partial" | "pending" | "na"
    auto_assessed: bool  # True if Dama can check this automatically
    notes: str | None = None


class PrismaChecklist(BaseModel):
    items: list[ChecklistItem]
    complete: int
    partial: int
    pending: int
    pct: float


# ── Full report ───────────────────────────────────────────────────────────────

class PrismaReport(BaseModel):
    flow: PrismaFlow
    checklist: PrismaChecklist
    methods_text: str         # ready-to-paste methods paragraph
    citation: str = (
        "Page MJ, McKenzie JE, Bossuyt PM, et al. "
        "The PRISMA 2020 statement: an updated guideline for reporting systematic reviews. "
        "BMJ. 2021;372:n71. doi:10.1136/bmj.n71"
    )
