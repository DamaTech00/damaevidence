# Claude API Integration Guide

How Dama uses Claude for AI-assisted research synthesis.

---

## Overview

Claude is integrated into Dama for **methodological support**, not content generation. The AI helps with:
- Analyzing reviewer disagreements
- Suggesting screening decisions
- Hinting at data extraction
- Automating quality assessments (GRADE)
- Pre-filling risk-of-bias assessments

**Core principle:** AI augments human judgment; humans make final decisions.

---

## Where Claude Is Called

### 1. Conflict Resolution (Implemented)

**File:** `src/backend/app/services/screening.py`

**Trigger:** When 2 reviewers disagree on an article's inclusion.

**Example:**
```
Reviewer 1: Include (reason: "RCT in target population")
Reviewer 2: Exclude (reason: "Wrong outcome measured")
```

**Claude is asked:**
```
Title: "Effects of exercise on blood pressure"
Abstract: [full text]
Reviewer 1 decision: Include
Reviewer 1 reason: RCT in target population
Reviewer 2 decision: Exclude
Reviewer 2 reason: Wrong outcome measured

Please explain why these reviewers disagree and highlight the key methodological issue.
```

**Output (JSON):**
```json
{
  "disagreement_reason": "Ambiguous outcome measurement in abstract",
  "key_issue": "Study reports multiple outcomes; unclear which is primary",
  "suggestion": "Arbiter should review full text for primary outcome clarity",
  "confidence": 0.85
}
```

**Token usage:** ~500 tokens per conflict
**Cost:** 10 conflicts = $0.05 (at current pricing)

**Code location:** `src/backend/app/services/screening.py::analyze_conflict()`

---

### 2. Screening Suggestions (Phase 2 — Planned)

**Trigger:** User requests AI suggestion for next article.

**Input:**
```
Protocol PICO:
  Population: Adults with type 2 diabetes
  Intervention: Exercise training
  Comparator: Usual care
  Outcome: HbA1c change

Article title: "Effects of exercise on blood pressure in sedentary adults"
Abstract: [full text]
```

**Claude is asked:**
```
Based on the PICO criteria above, should this study be included in the review?
Respond with: decision (include/exclude/uncertain), confidence (0-1), reasoning.
```

**Output:**
```json
{
  "decision": "uncertain",
  "confidence": 0.6,
  "reasoning": "Focuses on blood pressure, not HbA1c. May have HbA1c data; needs full text review."
}
```

**Token usage:** ~300 tokens per suggestion
**Estimated usage:** 50 articles × 300 = 15,000 tokens per project

---

### 3. Data Extraction Hints (Phase 2 — Planned)

**Trigger:** User clicks "AI hint" on extraction form.

**Input:**
```
Extraction template:
  - Sample size (n)
  - Intervention duration (weeks)
  - Primary outcome value
  - Primary outcome 95% CI

Article text: [full abstract + key excerpts from full text]
```

**Claude is asked:**
```
Based on the text above, extract these fields if mentioned:
- Sample size
- Intervention duration
- Primary outcome value
- Primary outcome 95% CI

Respond with JSON only.
```

**Output:**
```json
{
  "sample_size": "120",
  "intervention_duration": "12 weeks",
  "primary_outcome": "HbA1c -0.8%",
  "primary_outcome_ci": "[-1.1%, -0.5%]"
}
```

**Token usage:** ~400 tokens per article
**Estimated usage:** 50 articles × 400 = 20,000 tokens per project

---

### 4. GRADE Automation (Phase 2+ — Planned)

**Trigger:** Arbiter completes all inclusion decisions; clicks "Assess quality."

**Input:**
```
Study characteristics (extracted):
  - Design: RCT
  - Blinding: Double-blind
  - Withdrawal rate: 2%
  - N: 120
  - Duration: 12 weeks
  - Funding: Nonprofit

GRADE domains:
  - Risk of bias
  - Inconsistency
  - Indirectness
  - Imprecision
  - Publication bias
```

**Claude is asked:**
```
Based on the study characteristics above, assess each GRADE domain
and suggest a preliminary quality rating.

Respond with JSON: domain name, rating (serious/moderate/low concern), justification.
```

**Output:**
```json
{
  "risk_of_bias": {"rating": "low", "justification": "Blinded RCT with low dropout"},
  "inconsistency": {"rating": "n/a", "justification": "Single study"},
  "indirectness": {"rating": "low", "justification": "Population matches protocol"},
  "imprecision": {"rating": "low", "justification": "N=120, CI excludes null"},
  "publication_bias": {"rating": "moderate", "justification": "Nonprofit-funded; low bias likely"}
}
```

**Token usage:** ~600 tokens per study
**Estimated usage:** 50 studies × 600 = 30,000 tokens per project

---

### 5. Risk-of-Bias (RoB-2) Pre-fill (Phase 2+ — Planned)

**Trigger:** User clicks "AI pre-fill" on RoB-2 assessment form.

**Input:**
```
RoB-2 assessment template:
  - Bias in randomization process
  - Bias due to deviations from intended intervention
  - Bias due to missing outcome data
  - Bias in measurement of outcome
  - Bias in selection of reported results

Full-text excerpts mentioning methodology.
```

**Claude is asked:**
```
Based on the text, pre-fill the RoB-2 domains below.
For each domain, respond with: verdict (low/some concerns/high), evidence quote.

Respond with JSON.
```

**Output:**
```json
{
  "randomization": {
    "verdict": "low",
    "evidence": "Computer-generated randomization list; sealed envelopes"
  },
  "deviations": {
    "verdict": "low",
    "evidence": "No deviations reported; double-blind maintained"
  },
  ...
}
```

**Token usage:** ~700 tokens per study
**Estimated usage:** 50 studies × 700 = 35,000 tokens per project

---

## Token Budget Estimation

### Typical 50-study project:

| Task | Count | Tokens/each | Total | Cost |
|------|-------|-------------|-------|------|
| Conflicts | 15 | 500 | 7,500 | $0.08 |
| Extraction hints | 50 | 400 | 20,000 | $0.22 |
| GRADE automation | 50 | 600 | 30,000 | $0.33 |
| RoB-2 pre-fill | 50 | 700 | 35,000 | $0.39 |
| **Total** | - | - | **92,500** | **~$1.02** |

**At current Claude Haiku pricing (~$0.08/1M input tokens), a 50-study review costs <$1.**

---

## Implementation Patterns

### Pattern 1: Structured Output

```python
from anthropic import Anthropic

client = Anthropic()

response = client.messages.create(
    model="claude-3-5-sonnet-20241022",
    max_tokens=1024,
    messages=[
        {
            "role": "user",
            "content": """Analyze this conflict and respond with JSON only:
            {
              "disagreement_reason": "...",
              "key_issue": "...",
              "suggestion": "...",
              "confidence": 0.0-1.0
            }"""
        }
    ]
)

# Parse JSON from response
import json
result = json.loads(response.content[0].text)
```

### Pattern 2: Token Estimation

```python
from anthropic import Anthropic

# Estimate tokens before calling API
client = Anthropic()

message = client.messages.create(
    model="claude-3-5-sonnet-20241022",
    max_tokens=1,  # Minimal; just get the count
    messages=[{"role": "user", "content": long_prompt}]
)

input_tokens = message.usage.input_tokens
output_tokens = message.usage.output_tokens
total_cost = (input_tokens / 1_000_000) * 0.08  # Haiku pricing
```

### Pattern 3: Error Handling

```python
from anthropic import Anthropic
import json

client = Anthropic()

try:
    response = client.messages.create(
        model="claude-3-5-sonnet-20241022",
        max_tokens=1024,
        messages=[{"role": "user", "content": prompt}]
    )
    result = json.loads(response.content[0].text)
except json.JSONDecodeError:
    # Claude returned non-JSON; log and use fallback
    logger.warning(f"Claude returned non-JSON: {response.content[0].text}")
    result = {"decision": "uncertain", "confidence": 0.0}
except Exception as e:
    # Network error, rate limit, etc.
    logger.error(f"Claude API error: {e}")
    raise
```

---

## Rate Limiting & Quotas

**Current:** No rate limiting on Claude API calls.

**Recommended for production:**
- Max 10 calls/second per project
- Queue conflicts for batch processing during off-hours
- Cache PICO embeddings to avoid re-embedding on each suggestion

---

## Privacy & Data Handling

**What is sent to Claude:**
- Article title & abstract
- Reviewer decisions & reasoning
- Study characteristics (no identifiable patient data)

**What is NOT sent:**
- Raw PDFs (only extracted text)
- User identities (only decision types)
- Study author names or affiliations

**Compliance:** PICOT/PICO data are methodological (not personal). No PHI (Protected Health Information) is sent to Claude unless the study itself published it in the abstract.

---

## Monitoring & Cost Control

### Token tracking (per call):

```python
# In services/screening.py
input_tokens = response.usage.input_tokens
output_tokens = response.usage.output_tokens
project_id = request.project_id

# Log for cost accounting
logger.info(f"project_id={project_id} tokens={input_tokens + output_tokens}")

# Store in DB for billing
db.create(UsageLog, {
    "project_id": project_id,
    "input_tokens": input_tokens,
    "output_tokens": output_tokens,
    "task": "conflict_analysis"
})
```

### Cost reporting (dashboard idea):

```
Project: "Diabetes Exercise Review"
Conflicts analyzed: 15 → 7,500 tokens → $0.08
Extractions hinted: 50 → 20,000 tokens → $0.22
Total: 27,500 tokens → $0.30 for this project
```

---

## Future: Fine-tuning

Once Dama has 1000+ conflict resolutions, we can fine-tune a smaller model (Claude 3.5 Haiku) on Dama's specific patterns, reducing cost by 10x and latency by 5x.

---

## FAQ

**Q: Can Claude replace human reviewers?**
A: No. Claude assists; humans decide. All AI suggestions are optional hints.

**Q: What if Claude's suggestion is wrong?**
A: Reviewers override. Every AI decision is human-reviewable.

**Q: Can I use OpenAI instead of Claude?**
A: Yes, but Claude's reasoning is better for methodological tasks. Structured output support is better in Claude 3.5.

**Q: How do I disable Claude?**
A: Set `ANTHROPIC_API_KEY=""` in .env. All AI features gracefully degrade (hints disappear, but app still works).

**Q: What's the cost per study?**
A: ~$0.02-0.03 per study if using all AI features. Free if using none.

---

## Contact

For Claude integration questions: fer.damas96@gmail.com
