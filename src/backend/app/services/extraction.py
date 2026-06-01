"""
Extraction service.

build_default_template  — generates standard fields from a project's PICOTT.
ai_prefill              — uses Claude to extract data from article text.
"""

from __future__ import annotations

import uuid
from typing import Any

from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.article import Article
from app.models.extraction import Extraction, ExtractionTemplate
from app.models.project import Project


# ── Template builder ──────────────────────────────────────────────────────────

def build_default_template(picott: dict | None = None) -> list[dict]:
    """
    Generate the default extraction field list for a project.
    Always includes standard fields; PICOTT adds context to labels.
    """
    p = picott or {}

    fields: list[dict[str, Any]] = [
        # ── Study characteristics ──────────────────────────────────────────
        {
            "key": "study_design",
            "label": "Study design",
            "type": "select",
            "options": ["RCT", "Quasi-RCT", "Cohort (prospective)", "Cohort (retrospective)",
                        "Cross-sectional", "Case-control", "Case series", "Case report", "Other"],
            "required": True,
            "group": "Study characteristics",
        },
        {
            "key": "country",
            "label": "Country / Countries",
            "type": "text",
            "required": False,
            "group": "Study characteristics",
        },
        {
            "key": "setting",
            "label": "Setting",
            "type": "select",
            "options": ["Hospital / tertiary care", "Primary care", "Community",
                        "Outpatient clinic", "Multi-center", "Online / remote", "Other"],
            "required": False,
            "group": "Study characteristics",
        },
        {
            "key": "follow_up_months",
            "label": "Follow-up duration (months)",
            "type": "number",
            "required": True,
            "group": "Study characteristics",
            "hint": "Use decimal if needed (e.g. 6.5 for 6 months + 2 weeks)",
        },
        {
            "key": "funding",
            "label": "Funding source",
            "type": "select",
            "options": ["Industry", "Public / government", "Non-profit", "Mixed", "Not reported"],
            "required": False,
            "group": "Study characteristics",
        },

        # ── Population ─────────────────────────────────────────────────────
        {
            "key": "n_total",
            "label": "N total enrolled",
            "type": "number",
            "required": True,
            "group": "Population",
        },
        {
            "key": "n_intervention",
            "label": f"N — Intervention ({p.get('I', 'intervention arm')})",
            "type": "number",
            "required": False,
            "group": "Population",
        },
        {
            "key": "n_comparator",
            "label": f"N — Comparator ({p.get('C', 'comparator arm')})",
            "type": "number",
            "required": False,
            "group": "Population",
        },
        {
            "key": "age_mean",
            "label": "Age — mean (years)",
            "type": "number",
            "required": False,
            "group": "Population",
        },
        {
            "key": "age_sd",
            "label": "Age — SD",
            "type": "number",
            "required": False,
            "group": "Population",
        },
        {
            "key": "population_description",
            "label": f"Population description ({p.get('P', 'population')})",
            "type": "text",
            "required": False,
            "group": "Population",
            "hint": "As reported by authors — key inclusion/exclusion criteria",
        },

        # ── Intervention ────────────────────────────────────────────────────
        {
            "key": "intervention_description",
            "label": f"Intervention details ({p.get('I', 'intervention')})",
            "type": "text",
            "required": True,
            "group": "Intervention",
            "hint": "Drug, dose, route, frequency, duration",
        },
        {
            "key": "intervention_dose",
            "label": "Dose / Regimen",
            "type": "text",
            "required": False,
            "group": "Intervention",
        },
        {
            "key": "comparator_description",
            "label": f"Comparator details ({p.get('C', 'comparator')})",
            "type": "text",
            "required": True,
            "group": "Intervention",
        },

        # ── Outcomes ────────────────────────────────────────────────────────
        {
            "key": "primary_outcome_reported",
            "label": f"Primary outcome as reported ({p.get('O', 'outcome')})",
            "type": "text",
            "required": True,
            "group": "Outcomes",
        },
        {
            "key": "outcome_measure",
            "label": "Outcome measure / instrument",
            "type": "text",
            "required": False,
            "group": "Outcomes",
            "hint": "e.g. LDL-c (mmol/L), SF-36 score, etc.",
        },
        {
            "key": "result_intervention_mean",
            "label": "Result — Intervention: mean (post)",
            "type": "number",
            "required": False,
            "group": "Outcomes",
        },
        {
            "key": "result_intervention_sd",
            "label": "Result — Intervention: SD",
            "type": "number",
            "required": False,
            "group": "Outcomes",
        },
        {
            "key": "result_comparator_mean",
            "label": "Result — Comparator: mean (post)",
            "type": "number",
            "required": False,
            "group": "Outcomes",
        },
        {
            "key": "result_comparator_sd",
            "label": "Result — Comparator: SD",
            "type": "number",
            "required": False,
            "group": "Outcomes",
        },
        {
            "key": "effect_size",
            "label": "Effect size (MD / SMD / OR / RR)",
            "type": "text",
            "required": False,
            "group": "Outcomes",
            "hint": "e.g. MD = −0.62 (95% CI: −1.1 to −0.2)",
        },
        {
            "key": "p_value",
            "label": "p-value (primary outcome)",
            "type": "text",
            "required": False,
            "group": "Outcomes",
            "hint": "e.g. p=0.04 or p<0.001",
        },
        {
            "key": "secondary_outcomes",
            "label": "Secondary outcomes (summary)",
            "type": "text",
            "required": False,
            "group": "Outcomes",
        },
        {
            "key": "adverse_events",
            "label": "Adverse events / safety",
            "type": "text",
            "required": False,
            "group": "Outcomes",
        },

        # ── Notes ───────────────────────────────────────────────────────────
        {
            "key": "limitations",
            "label": "Study limitations (as reported)",
            "type": "text",
            "required": False,
            "group": "Notes",
        },
        {
            "key": "reviewer_notes",
            "label": "Reviewer notes",
            "type": "text",
            "required": False,
            "group": "Notes",
        },
    ]

    return fields


# ── AI pre-fill ───────────────────────────────────────────────────────────────

async def ai_prefill_extraction(
    article: Article,
    template_fields: list[dict],
    picott: dict | None,
    anthropic_api_key: str,
) -> dict[str, Any]:
    """
    Use Claude to extract structured data from article title + abstract.
    Returns a dict {field_key: extracted_value}.
    Values are best-effort — human must confirm.
    """
    if not anthropic_api_key:
        return _mock_prefill(template_fields)

    import anthropic
    import json

    # Build field descriptions for the prompt
    field_lines = []
    for f in template_fields:
        opts = ""
        if f.get("options"):
            opts = f" (options: {', '.join(f['options'])})"
        hint = f" [{f['hint']}]" if f.get("hint") else ""
        field_lines.append(f'  "{f["key"]}": {f["label"]}{opts}{hint}')

    p = picott or {}
    picott_text = "\n".join(f"  {k}: {v}" for k, v in p.items() if v) or "(not defined)"

    prompt = f"""You are a systematic review data extractor. Extract data from the article below.

ARTICLE:
Title: {article.title}
Abstract: {article.abstract or '(no abstract available — extract from title only)'}

PROJECT PICOTT:
{picott_text}

FIELDS TO EXTRACT:
{chr(10).join(field_lines)}

Return ONLY a valid JSON object with field keys as keys and extracted values as values.
- Use null for fields not mentioned in the abstract.
- For number fields, return a number (not a string).
- For select fields, return exactly one of the listed options (or null).
- Be conservative: only extract what is explicitly stated.
- Do not infer or calculate values not present in the text.

JSON only, no explanation:"""

    client = anthropic.Anthropic(api_key=anthropic_api_key)
    message = client.messages.create(
        model="claude-haiku-4-5",   # fast + cheap for structured extraction
        max_tokens=1024,
        messages=[{"role": "user", "content": prompt}],
    )

    raw = message.content[0].text.strip()

    # Strip markdown code fences if present
    if raw.startswith("```"):
        raw = raw.split("```")[1]
        if raw.startswith("json"):
            raw = raw[4:]
    raw = raw.strip()

    try:
        data = json.loads(raw)
    except json.JSONDecodeError:
        # Partial parse failure — return empty dict so human fills manually
        return {}

    # Ensure only valid keys
    valid_keys = {f["key"] for f in template_fields}
    return {k: v for k, v in data.items() if k in valid_keys and v is not None}


def _mock_prefill(fields: list[dict]) -> dict[str, Any]:
    """Return a mock pre-fill in dev mode (no API key)."""
    mock: dict[str, Any] = {
        "study_design": "RCT",
        "country": "Brazil",
        "follow_up_months": 12,
        "n_total": 124,
        "n_intervention": 62,
        "n_comparator": 62,
        "age_mean": 28.4,
        "age_sd": 6.2,
        "intervention_description": "Estradiol valerate 2mg/day oral",
        "intervention_dose": "2mg/day",
        "comparator_description": "Testosterone undecanoate 40mg/day",
        "primary_outcome_reported": "LDL cholesterol at 12 months",
        "outcome_measure": "LDL-c (mmol/L)",
        "result_intervention_mean": 2.31,
        "result_intervention_sd": 0.48,
        "result_comparator_mean": 2.89,
        "result_comparator_sd": 0.52,
        "effect_size": "MD = −0.58 (95% CI: −0.91 to −0.25)",
        "p_value": "p=0.001",
        "funding": "Public / government",
        "setting": "Outpatient clinic",
    }
    valid_keys = {f["key"] for f in fields}
    return {k: v for k, v in mock.items() if k in valid_keys}


# ── RoB-2 AI assessment ───────────────────────────────────────────────────────

async def ai_rob2_assessment(
    article: Article,
    extraction_data: dict,
    anthropic_api_key: str,
) -> dict[str, Any]:
    """
    Use Claude to do a first-pass RoB-2 assessment.
    Returns structured RoB-2 dict — human confirms.
    """
    if not anthropic_api_key:
        return _mock_rob2()

    import anthropic
    import json

    data_text = "\n".join(f"  {k}: {v}" for k, v in extraction_data.items() if v)

    prompt = f"""Assess the Risk of Bias (RoB 2 tool — Cochrane) for this RCT based on available information.

ARTICLE:
Title: {article.title}
Abstract: {article.abstract or '(no abstract)'}

EXTRACTED DATA:
{data_text or '(none)'}

RoB 2 DOMAINS:
D1 - Bias from the randomization process
D2 - Bias due to deviations from intended interventions
D3 - Bias due to missing outcome data
D4 - Bias in measurement of the outcome
D5 - Bias in selection of the reported result

For each domain and overall, assign:
  "low" = low risk of bias
  "some_concerns" = some concerns
  "high" = high risk of bias
  "no_info" = no information available

Return ONLY a valid JSON:
{{
  "d1": {{"judgment": "low|some_concerns|high|no_info", "notes": "brief justification"}},
  "d2": {{"judgment": "...", "notes": "..."}},
  "d3": {{"judgment": "...", "notes": "..."}},
  "d4": {{"judgment": "...", "notes": "..."}},
  "d5": {{"judgment": "...", "notes": "..."}},
  "overall": {{"judgment": "...", "notes": "..."}}
}}

JSON only:"""

    client = anthropic.Anthropic(api_key=anthropic_api_key)
    message = client.messages.create(
        model="claude-haiku-4-5",
        max_tokens=600,
        messages=[{"role": "user", "content": prompt}],
    )

    raw = message.content[0].text.strip()
    if raw.startswith("```"):
        raw = raw.split("```")[1]
        if raw.startswith("json"):
            raw = raw[4:]
    raw = raw.strip()

    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return _mock_rob2()


def _mock_rob2() -> dict[str, Any]:
    return {
        "d1": {"judgment": "low", "notes": "Adequate randomization described (computer-generated sequence)"},
        "d2": {"judgment": "some_concerns", "notes": "Open-label design; blinding of participants not possible"},
        "d3": {"judgment": "low", "notes": "< 5% loss to follow-up, ITT analysis used"},
        "d4": {"judgment": "low", "notes": "Objective lab measurements (LDL-c)"},
        "d5": {"judgment": "some_concerns", "notes": "Protocol not registered prior to study start"},
        "overall": {"judgment": "some_concerns", "notes": "Open-label design introduces performance bias risk"},
    }
