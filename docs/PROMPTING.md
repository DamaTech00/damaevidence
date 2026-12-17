# Dama Evidence — Prompting Kit

How to drive AI-assisted work on Dama so it stays consistent instead of vibe-coded.
Paste a template, fill the blanks, and the model inherits the project's invariants.

> The original build prompts weren't saved. This file reconstructs the guardrails
> from the real code so future sessions don't re-discover them by trial and error.

---

## 0. Core context block (paste at the top of any task prompt)

```
This is Dama Evidence — an open-source (AGPL-3.0) evidence-synthesis platform.
Stack: FastAPI (Python, async, SQLAlchemy+asyncpg+Alembic) backend, Next.js 15 +
TypeScript frontend, PostgreSQL, Claude API. Repo branch is `master`.

Hard rules:
- Backend routers are ALL async. ORM only (SQLAlchemy), never raw SQL.
- Do NOT change the DB schema without an Alembic migration AND my approval.
- Do NOT add dependencies or features that aren't on the roadmap (see CLAUDE.md).
- Frontend has a DEMO mode: NEXT_PUBLIC_DEMO_MODE swaps the real API for mocks
  (src/lib/api.ts). Anything touching data flow must work with demo OFF.
- Respect existing UX patterns; don't restyle (tailwind.config is off-limits).
- The code is public under AGPL-3.0; still avoid pasting unpublished research data into public
  issues, commits, or external services.
```

---

## 1. Templates

### A. New feature
```
<core context block>

GOAL: <one sentence — the user-visible outcome>
ROADMAP CHECK: this corresponds to <phase/priority in CLAUDE.md>. If it is NOT
on the roadmap, stop and tell me before writing code.

SCOPE:
- Files you may touch: <list, or "propose a list first">
- Out of scope: <DB schema / auth / styling / etc.>

REQUIREMENTS:
- <behaviour 1>
- <behaviour 2>

REUSE FIRST: search for existing helpers before writing new ones
(parsers/, services/, lib/api.ts). Name what you reused.

DONE = <Definition of Done from §3>.
```

### B. Bug fix
```
<core context block>

BUG: <observed behaviour> — expected <correct behaviour>.
REPRO: <steps / endpoint / file:line if known>.

Find the ROOT CAUSE before patching — explain it in one line, then fix the
smallest surface that addresses it. No drive-by refactors, no new abstractions.

DONE = the repro no longer happens + <test or manual check from §3>.
```

### C. Refactor / cleanup (quality only, no behaviour change)
```
<core context block>

REFACTOR: <what reads badly and why>.
CONSTRAINT: zero behaviour change. Match surrounding style/naming.
Do it as the smallest diff that achieves the goal — no speculative generality.

DONE = same behaviour, <typecheck/tests green from §3>.
```

### D. Infra / deploy
```
<core context block>

TASK: <e.g. deploy backend to Render>.
Touch ONLY infra/config files unless I say otherwise. Never commit secrets
(ANTHROPIC_API_KEY, SECRET_KEY, DATABASE_URL) — use the host's env vars.
Show me the exact commands/config; explain anything irreversible before running it.
```

---

## 2. Invariants (also fold these into CLAUDE.md)

These are the load-bearing facts that, when missed, produce the classic
vibe-coding failures.

| Invariant | Why it bites | Where |
|---|---|---|
| Exclusion-reason **labels are persisted strings** reused in PRISMA — never change the text | renaming a chip silently orphans every stored decision | `frontend .../screening/page.tsx`, `models/decision.py` |
| `exclusion_reason` is a **free `str`**, no enum | screening features are frontend-only; no migration needed | `schemas/decision.py:11` |
| Demo mode **swaps the whole API** for mocks | a "working" UI may be hitting `mock.ts`, not the backend | `lib/api.ts:377` |
| CI triggers on `main`/`develop`, repo is `master` | **CI has never run** — tests/build/security scan all skipped | `.github/workflows/ci.yml` |
| Cloud = **frontend demo only**; backend never deployed | "it's live" is misleading | `vercel.json` |
| **One source of truth for model IDs**, current strings only | docs drifted to a retired ID (404) | see §4 |
| Schema changes need an **Alembic migration** | direct model edits break prod DB | `CLAUDE.md` standards |

---

## 3. Definition of Done (verification)

Pick what applies and state it back in the prompt so the model self-checks:

- **Frontend:** `cd src/frontend && npx tsc --noEmit` is clean. For real behaviour:
  `docker-compose up` → exercise the page with demo OFF.
- **Backend:** `docker-compose exec backend pytest tests/` green. New endpoint →
  2-3 tests in `tests/test_routers.py`.
- **End-to-end:** import a RIS (`test-data/example-studies.ris`) → screen →
  conflict → PRISMA, with `NEXT_PUBLIC_DEMO_MODE=false`.
- **No silent scope creep:** the diff touches only the files named in SCOPE.

---

## 4. Model IDs — single source of truth

Current, valid Claude model IDs (do **not** append date suffixes):

| Use in Dama | Model | ID |
|---|---|---|
| Conflict analysis (hardest reasoning) | Claude Opus 4.8 | `claude-opus-4-8` |
| Data extraction (cheap, structured, high-volume) | Claude Haiku 4.5 | `claude-haiku-4-5` |
| Balanced default if ever needed | Claude Sonnet 4.6 | `claude-sonnet-4-6` |

⚠️ **`claude-3-5-sonnet-20241022` is RETIRED (returns 404).** It still appears in
`CLAUDE.md`, `docs/CLAUDE_INTEGRATION.md`, `docs/ARCHITECTURE.md`, and
`src/backend/README.md` — those examples are broken and must be updated.

API call shape (current SDK): adaptive thinking, no `budget_tokens`,
`output_config.format` for structured JSON. See the `claude-api` reference if unsure;
don't write API calls from memory.

---

## 5. Ready-to-run next-step prompts

### 5a. Fix the CI branch bug (do this first — safe, unblocks everything)
```
<core context block>
In .github/workflows/ci.yml the `on:` triggers list `main` and `develop`, but
this repo's branch is `master`, so CI has never run. Add `master` to the push and
pull_request branch lists. Change nothing else. DONE = the workflow would trigger
on a push to master.
```

### 5b. Deploy the backend to Render
```
<core context block>
TASK: get the FastAPI backend running in the cloud. The backend Dockerfile is ready
(it runs `alembic upgrade head && uvicorn`). Walk me through, step by step:
1. A managed Postgres (Render or Neon) and its asyncpg DATABASE_URL.
2. A Render web service built from src/backend/Dockerfile.
3. Env vars on the host: DATABASE_URL, SECRET_KEY (real random), ANTHROPIC_API_KEY
   (real — never committed), ALLOWED_ORIGINS including the Vercel frontend URL.
Give exact values/commands. Flag anything irreversible before I run it.
```

### 5c. Connect the frontend to the live backend
```
<core context block>
The frontend is deployed on Vercel in DEMO mode. Wire it to the real backend:
- Set NEXT_PUBLIC_API_URL to the deployed backend URL.
- Set NEXT_PUBLIC_DEMO_MODE=false (currently hardcoded true in vercel.json).
Confirm api.ts (line ~377) will then use realApi, and that CORS (main.py:35) will
accept the Vercel origin. DONE = the deployed app loads real projects, not mocks.
```

---

## 6. Anti-patterns that caused the vibe-coding pain

- Renaming a UI label that's actually a persisted value (exclusion reasons).
- "It works" while demo mode is hiding that the backend isn't wired.
- Editing a SQLAlchemy model without an Alembic migration.
- Hardcoding a model ID string in N files instead of referencing one constant.
- Adding a library/abstraction "while I'm here" that isn't on the roadmap.
- Silently capping scope (e.g. handling 3 of 10 exclusion reasons) without saying so.
