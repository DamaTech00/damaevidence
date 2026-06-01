"""
PRISMA 2020 service.

calculate_flow      — queries DB and returns live PrismaFlow numbers.
build_checklist     — returns checklist with auto-assessed items.
generate_methods    — writes the methods paragraph from flow data.
generate_svg        — renders the PRISMA flow diagram as an SVG string.
"""

from __future__ import annotations

import uuid
from collections import Counter, defaultdict

from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.article import Article
from app.models.decision import Decision, DecisionValue
from app.models.project import Project
from app.schemas.prisma import (
    ChecklistItem,
    EligibilityPhase,
    ExclusionReason,
    IdentificationPhase,
    IncludedPhase,
    PrismaChecklist,
    PrismaFlow,
    PrismaReport,
    ScreeningPhase,
    SourceCount,
)


# ── Flow calculation ──────────────────────────────────────────────────────────

async def calculate_flow(db: AsyncSession, project_id: uuid.UUID) -> PrismaFlow:

    # ── Identification ────────────────────────────────────────────────────────

    # All articles (including duplicates)
    total_q = await db.execute(
        select(func.count(Article.id)).where(Article.project_id == project_id)
    )
    records_identified: int = total_q.scalar_one()

    # Duplicates
    dupes_q = await db.execute(
        select(func.count(Article.id)).where(
            and_(Article.project_id == project_id, Article.is_duplicate == True)
        )
    )
    duplicates_removed: int = dupes_q.scalar_one()
    records_after_dedup = records_identified - duplicates_removed

    # Per-source counts (non-duplicates only)
    src_q = await db.execute(
        select(Article.source_db, func.count(Article.id))
        .where(and_(Article.project_id == project_id, Article.is_duplicate == False))
        .group_by(Article.source_db)
    )
    by_source = [
        SourceCount(source=row[0] or "unknown", n=row[1])
        for row in src_q.fetchall()
    ]

    identification = IdentificationPhase(
        records_identified=records_identified,
        by_source=sorted(by_source, key=lambda x: x.n, reverse=True),
        duplicates_removed=duplicates_removed,
        records_after_dedup=records_after_dedup,
    )

    # ── Screening ─────────────────────────────────────────────────────────────

    # Articles with ≥ 1 T/A screening decision
    screened_articles_q = await db.execute(
        select(func.count(func.distinct(Decision.article_id))).where(
            and_(Decision.project_id == project_id, Decision.phase == "screening")
        )
    )
    records_screened: int = screened_articles_q.scalar_one()

    # Articles screened by exactly 1 reviewer (not yet both)
    screened_by_one_q = await db.execute(
        select(Decision.article_id)
        .where(and_(Decision.project_id == project_id, Decision.phase == "screening"))
        .group_by(Decision.article_id)
        .having(func.count(func.distinct(Decision.user_id)) == 1)
    )
    screened_by_one = len(screened_by_one_q.fetchall())

    # Consensus excludes (both reviewers → exclude)
    all_screening_q = await db.execute(
        select(Decision).where(
            and_(Decision.project_id == project_id, Decision.phase == "screening")
        )
    )
    all_screening = all_screening_q.scalars().all()

    # Group decisions by article → find consensus excludes
    article_decisions: dict[uuid.UUID, list[Decision]] = defaultdict(list)
    for d in all_screening:
        article_decisions[d.article_id].append(d)

    consensus_excluded: list[Decision] = []  # one representative decision per article
    for art_id, decs in article_decisions.items():
        user_latest = {d.user_id: d for d in decs}
        if len(user_latest) >= 2:
            vals = [d.decision for d in user_latest.values()]
            if all(v == DecisionValue.exclude for v in vals):
                consensus_excluded.append(list(user_latest.values())[0])

    records_excluded_screening = len(consensus_excluded)

    # Exclusion reasons breakdown
    reason_counter: Counter = Counter()
    for d in consensus_excluded:
        reason = d.exclusion_reason or "Not specified"
        reason_counter[reason] += 1

    exclusion_reasons_screening = [
        ExclusionReason(reason=r, n=n)
        for r, n in reason_counter.most_common()
    ]

    progress_pct = round(records_screened / records_after_dedup * 100, 1) if records_after_dedup else 0.0

    screening = ScreeningPhase(
        records_screened=records_screened,
        records_excluded=records_excluded_screening,
        exclusion_reasons=exclusion_reasons_screening,
        screened_by_one=screened_by_one,
        in_progress=records_screened < records_after_dedup,
        progress_pct=progress_pct,
    )

    # ── Eligibility ───────────────────────────────────────────────────────────

    # Articles with ≥ 1 full-text decision
    ft_screened_q = await db.execute(
        select(func.count(func.distinct(Decision.article_id))).where(
            and_(Decision.project_id == project_id, Decision.phase == "fulltext")
        )
    )
    fulltext_assessed: int = ft_screened_q.scalar_one()

    # Consensus excludes in full-text
    all_ft_q = await db.execute(
        select(Decision).where(
            and_(Decision.project_id == project_id, Decision.phase == "fulltext")
        )
    )
    all_ft = all_ft_q.scalars().all()

    ft_article_decisions: dict[uuid.UUID, list[Decision]] = defaultdict(list)
    for d in all_ft:
        ft_article_decisions[d.article_id].append(d)

    ft_excluded: list[Decision] = []
    for art_id, decs in ft_article_decisions.items():
        user_latest = {d.user_id: d for d in decs}
        if len(user_latest) >= 2:
            vals = [d.decision for d in user_latest.values()]
            if all(v == DecisionValue.exclude for v in vals):
                ft_excluded.append(list(user_latest.values())[0])

    ft_reason_counter: Counter = Counter()
    for d in ft_excluded:
        reason = d.exclusion_reason or "Not specified"
        ft_reason_counter[reason] += 1

    eligibility = EligibilityPhase(
        fulltext_assessed=fulltext_assessed,
        fulltext_excluded=len(ft_excluded),
        exclusion_reasons=[
            ExclusionReason(reason=r, n=n)
            for r, n in ft_reason_counter.most_common()
        ],
        pending=records_screened < records_after_dedup,
    )

    # ── Included ──────────────────────────────────────────────────────────────

    # Consensus includes in full-text
    ft_included = 0
    for art_id, decs in ft_article_decisions.items():
        user_latest = {d.user_id: d for d in decs}
        if len(user_latest) >= 2:
            vals = [d.decision for d in user_latest.values()]
            if all(v == DecisionValue.include for v in vals):
                ft_included += 1

    # If full-text phase hasn't started, fall back to screening includes
    if ft_included == 0 and fulltext_assessed == 0:
        # Count articles with ≥1 screening include (preliminary)
        sc_inc_q = await db.execute(
            select(func.count(func.distinct(Decision.article_id))).where(
                and_(
                    Decision.project_id == project_id,
                    Decision.phase == "screening",
                    Decision.decision == DecisionValue.include,
                )
            )
        )
        ft_included = sc_inc_q.scalar_one()

    included = IncludedPhase(
        studies_included=ft_included,
        qualitative_synthesis=ft_included,
        quantitative_synthesis=0,   # set by PI in the analysis phase
    )

    return PrismaFlow(
        project_id=project_id,
        identification=identification,
        screening=screening,
        eligibility=eligibility,
        included=included,
    )


# ── Checklist ─────────────────────────────────────────────────────────────────

def build_checklist(flow: PrismaFlow, project: Project) -> PrismaChecklist:
    """
    PRISMA 2020 checklist — 27 items, auto-assessed where possible.
    """
    has_prospero = bool(project.prospero_id)
    has_picott = bool(project.picott)
    screening_started = flow.screening.records_screened > 0
    has_exclusion_reasons = bool(flow.screening.exclusion_reasons)
    ft_started = flow.eligibility.fulltext_assessed > 0

    items: list[ChecklistItem] = [
        # Title
        _item("1",  "Title",    "Identify as systematic review",
              "complete" if project.name else "pending", True),

        # Abstract
        _item("2",  "Abstract", "Structured abstract with PRISMA-A",
              "pending", False),

        # Introduction
        _item("3a", "Introduction", "Rationale described",
              "pending", False),
        _item("3b", "Introduction", "Objectives clearly stated",
              "complete" if has_picott else "pending", True,
              "PICOTT defined" if has_picott else "Define PICOTT in Protocol"),

        # Methods
        _item("4",  "Methods", "Protocol registered (PROSPERO / OSF)",
              "complete" if has_prospero else "pending", True,
              f"PROSPERO {project.prospero_id}" if has_prospero else "Register protocol"),
        _item("5",  "Methods", "Eligibility criteria (PICOTT)",
              "complete" if has_picott else "pending", True),
        _item("6a", "Methods", "Information sources (databases)",
              "complete" if flow.identification.by_source else "pending", True),
        _item("6b", "Methods", "Search dates specified",
              "pending", False),
        _item("7",  "Methods", "Search strategy (full string ≥1 DB)",
              "pending", False),
        _item("8",  "Methods", "Selection process (blind, dual, arbitration)",
              "complete", True, "Blind dual-reviewer screening with arbitration"),
        _item("9",  "Methods", "Data collection process",
              "complete" if ft_started else "partial", True),
        _item("10a","Methods", "Outcomes list specified",
              "complete" if has_picott else "pending", True),
        _item("10b","Methods", "Statistical methods for synthesis",
              "pending", False),
        _item("10c","Methods", "Methods to assess certainty (GRADE)",
              "pending", False),
        _item("11", "Methods", "Risk of Bias assessment (RoB-2)",
              "partial" if ft_started else "pending", True),

        # Results
        _item("12", "Results", "Study selection (PRISMA flow diagram)",
              "complete" if screening_started else "partial", True,
              "Auto-generated from screening data"),
        _item("13a","Results", "Exclusion reasons reported",
              "complete" if has_exclusion_reasons else "pending", True),
        _item("13b","Results", "Studies excluded at full-text with reasons",
              "complete" if flow.eligibility.fulltext_excluded > 0 else "pending", True),
        _item("14a","Results", "Study characteristics table",
              "partial" if ft_started else "pending", True),
        _item("14b","Results", "Risk of bias summary",
              "pending", False),
        _item("15", "Results", "Results of individual studies",
              "pending", False),
        _item("16", "Results", "Results of synthesis",
              "pending", False),
        _item("17", "Results", "Reporting biases (funnel plot)",
              "pending", False),
        _item("18", "Results", "Certainty of evidence (GRADE table)",
              "pending", False),

        # Discussion
        _item("19", "Discussion", "Interpretation of results",
              "pending", False),
        _item("20", "Discussion", "Limitations discussed",
              "pending", False),
        _item("21", "Discussion", "Conclusions",
              "pending", False),
    ]

    complete = sum(1 for i in items if i.status == "complete")
    partial  = sum(1 for i in items if i.status == "partial")
    pending  = sum(1 for i in items if i.status == "pending")
    pct = round(complete / len(items) * 100, 1)

    return PrismaChecklist(
        items=items,
        complete=complete,
        partial=partial,
        pending=pending,
        pct=pct,
    )


def _item(number, section, text, status, auto, notes=None) -> ChecklistItem:
    return ChecklistItem(
        number=number,
        section=section,
        item=text,
        status=status,
        auto_assessed=auto,
        notes=notes,
    )


# ── Methods text ──────────────────────────────────────────────────────────────

def generate_methods_text(flow: PrismaFlow, project: Project) -> str:
    """
    Auto-generate a methods paragraph suitable for the manuscript.
    Conforms to PRISMA 2020 reporting requirements.
    """
    p = project.picott or {}
    prospero = f" (PROSPERO {project.prospero_id})" if project.prospero_id else ""
    sources = ", ".join(s.source.upper() for s in flow.identification.by_source) or "multiple databases"

    excl_reasons = ""
    if flow.screening.exclusion_reasons:
        top = flow.screening.exclusion_reasons[:4]
        excl_reasons = " The main reasons for exclusion were: " + "; ".join(
            f"{r.reason} (n={r.n})" for r in top
        ) + "."

    ft_excl = ""
    if flow.eligibility.fulltext_excluded > 0 and flow.eligibility.exclusion_reasons:
        top_ft = flow.eligibility.exclusion_reasons[:3]
        ft_excl = (
            f" Of the {flow.eligibility.fulltext_assessed} full-text articles assessed, "
            f"{flow.eligibility.fulltext_excluded} were excluded ({'; '.join(f'{r.reason} n={r.n}' for r in top_ft)})."
        )

    return (
        f"This systematic review was conducted following the PRISMA 2020 guidelines{prospero}. "
        f"A comprehensive literature search was performed in {sources}. "
        f"The search retrieved {flow.identification.records_identified} records, "
        f"of which {flow.identification.duplicates_removed} were duplicates and removed, "
        f"leaving {flow.identification.records_after_dedup} unique records for screening. "
        f"Title and abstract screening was performed independently by two reviewers in "
        f"blinded mode (Cohen's κ reported separately). "
        f"A total of {flow.screening.records_screened} records were screened at the "
        f"title/abstract level; {flow.screening.records_excluded} were excluded.{excl_reasons}"
        f"{ft_excl} "
        f"A final total of {flow.included.studies_included} studies were included in the "
        f"{'qualitative' if flow.included.quantitative_synthesis == 0 else 'qualitative and quantitative'} "
        f"synthesis{' (meta-analysis)' if flow.included.quantitative_synthesis > 0 else ''}. "
        f"Disagreements between reviewers were resolved through consensus or arbitration by a third reviewer. "
        f"Risk of bias was assessed using the Cochrane RoB 2 tool."
    ).strip()


# ── SVG generator ─────────────────────────────────────────────────────────────

def generate_svg(flow: PrismaFlow) -> str:
    """
    Render the PRISMA 2020 flow diagram as a self-contained SVG string.
    Uses clean boxes, arrows, and PRISMA blue palette.
    """
    W, H = 720, 680
    BLUE  = "#2563EB"
    LBLUE = "#DBEAFE"
    MBLUE = "#93C5FD"
    GRN   = "#D1FAE5"
    GRNB  = "#059669"
    GRAY  = "#F8FAFC"
    DARK  = "#1E293B"
    MID   = "#64748B"

    f = flow

    def box(x, y, w, h, fill, stroke, lines, bold_first=False):
        parts = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="5" '
                 f'fill="{fill}" stroke="{stroke}" stroke-width="1.5"/>']
        line_h = 16
        total_text_h = len(lines) * line_h
        start_y = y + (h - total_text_h) / 2 + 12
        for i, line in enumerate(lines):
            weight = "700" if (i == 0 and bold_first) else "400"
            color = DARK if fill != LBLUE else DARK
            parts.append(
                f'<text x="{x + w/2}" y="{start_y + i * line_h}" '
                f'text-anchor="middle" font-size="12" font-weight="{weight}" fill="{color}">'
                f'{_esc(line)}</text>'
            )
        return "\n".join(parts)

    def arrow_down(x, y1, y2):
        mid = (y1 + y2) // 2
        return (
            f'<line x1="{x}" y1="{y1}" x2="{x}" y2="{y2 - 8}" '
            f'stroke="{BLUE}" stroke-width="1.5" marker-end="url(#arr)"/>'
        )

    def arrow_right(x1, x2, y):
        return (
            f'<line x1="{x1}" y1="{y}" x2="{x2 - 8}" y2="{y}" '
            f'stroke="{MID}" stroke-width="1.5" marker-end="url(#arr2)"/>'
        )

    def label(x, y, text, color=MID):
        return (f'<text x="{x}" y="{y}" text-anchor="middle" '
                f'font-size="9" font-weight="700" letter-spacing="0.08em" '
                f'text-transform="uppercase" fill="{color}">{_esc(text)}</text>')

    # Exclusion reasons text (top 3)
    def excl_lines(reasons, n_total, label_text):
        lines = [f"{label_text}: n = {n_total}"]
        for r in reasons[:3]:
            lines.append(f"  · {r.reason}: {r.n}")
        if len(reasons) > 3:
            rest = n_total - sum(r.n for r in reasons[:3])
            lines.append(f"  · Other: {rest}")
        return lines

    # Layout constants
    LX, RX = 60, 430   # left column x, right column x
    BW = 300            # box width
    EW = 230            # exclusion box width
    LCX = LX + BW // 2  # left col center x

    svg_parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" '
        f'font-family="system-ui,-apple-system,sans-serif">',
        # Arrow markers
        '<defs>'
        '<marker id="arr" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">'
        f'<path d="M0,0 L0,6 L8,3 z" fill="{BLUE}"/></marker>'
        '<marker id="arr2" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">'
        f'<path d="M0,0 L0,6 L8,3 z" fill="{MID}"/></marker>'
        '</defs>',
        # Background
        f'<rect width="{W}" height="{H}" fill="white"/>',

        # Phase labels (left gutter)
        label(28, 90, "Ident."),
        label(28, 200, "Triagem"),
        label(28, 360, "Elegib."),
        label(28, 530, "Incluídos"),

        # Phase separator lines
        f'<line x1="45" y1="105" x2="45" y2="{H-40}" stroke="#E2E8F0" stroke-width="1"/>',

        # ── IDENTIFICATION ────────────────────────────────────────────────
        box(LX, 60, BW, 55, LBLUE, BLUE, [
            f"Registros identificados (n = {f.identification.records_identified})",
            " + ".join(f"{s.source.upper()}: {s.n}" for s in f.identification.by_source[:3]),
        ], True),

        arrow_down(LCX, 115, 148),

        box(LX, 148, BW, 50, GRAY, "#CBD5E1", [
            f"Duplicatas removidas: n = {f.identification.duplicates_removed}",
            f"Registros únicos: n = {f.identification.records_after_dedup}",
        ]),

        # ── SCREENING ─────────────────────────────────────────────────────
        arrow_down(LCX, 198, 228),

        box(LX, 228, BW, 55, LBLUE, BLUE, [
            f"Triados (título/resumo): n = {f.screening.records_screened}",
            f"Progresso: {f.screening.progress_pct}%"
            + (" ⟳ em andamento" if f.screening.in_progress else " ✓ concluído"),
        ], True),

        # Arrow right to exclusion box
        arrow_right(LX + BW, RX, 256),

        box(RX, 228, EW, 75,
            "#FFF7ED", "#FED7AA",
            excl_lines(f.screening.exclusion_reasons,
                       f.screening.records_excluded,
                       "Excluídos T/A"), True),

        # ── ELIGIBILITY ───────────────────────────────────────────────────
        arrow_down(LCX, 283, 330),

        box(LX, 330, BW, 55, LBLUE, BLUE, [
            f"Textos completos avaliados: n = {f.eligibility.fulltext_assessed}",
            "Aguardando triagem" if f.eligibility.pending else "Fase concluída",
        ], True),

        arrow_right(LX + BW, RX, 358),

        box(RX, 330, EW, 75,
            "#FFF7ED" if f.eligibility.fulltext_excluded else GRAY,
            "#FED7AA" if f.eligibility.fulltext_excluded else "#CBD5E1",
            excl_lines(f.eligibility.exclusion_reasons,
                       f.eligibility.fulltext_excluded,
                       "Excluídos full-text")
            if f.eligibility.fulltext_excluded
            else ["Excluídos full-text: n = —", "A preencher"], True),

        # ── INCLUDED ──────────────────────────────────────────────────────
        arrow_down(LCX, 385, 460),

        box(LX, 460, BW, 80, GRN, GRNB, [
            f"Estudos incluídos: n = {f.included.studies_included}",
            f"Síntese qualitativa: n = {f.included.qualitative_synthesis}",
            f"Metanálise: n = {f.included.quantitative_synthesis}"
            if f.included.quantitative_synthesis
            else "Metanálise: a definir",
        ], True),

        # Citation
        f'<text x="{W//2}" y="{H-15}" text-anchor="middle" font-size="9" fill="{MID}">'
        'Page MJ et al. BMJ 2021;372:n71 · Gerado pelo Dama Evidence'
        '</text>',

        '</svg>',
    ]

    return "\n".join(svg_parts)


def _esc(s: str) -> str:
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
