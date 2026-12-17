# Dama — Claude Code Instructions

Technical roadmap, architecture decisions, and AI automation priorities for Claude when assisting with Dama Evidence.

---

## Project Context

**Dama** is an open-source (AGPL-3.0) evidence synthesis platform for researchers conducting systematic reviews. It combines human judgment with AI-assisted methodology (Claude API) for:
- Study screening (title/abstract + full-text review)
- Data extraction from research papers
- Quality assessments (GRADE, Risk of Bias)
- Conflict resolution between co-reviewers
- PRISMA flowchart automation

**Author:** Fernanda Damasceno de Souza  
**Founded:** 2024  
**Stack:** FastAPI (Python) + Next.js 15 (TypeScript) + PostgreSQL + Claude API

---

## Phase 1 (MVP — Now ✅)

### Completed
- [x] Backend skeleton (FastAPI, 8 routers)
- [x] Frontend shell (Next.js 15, 7+ pages)
- [x] Database schema (SQLAlchemy + Alembic)
- [x] Docker setup (docker-compose.yml)
- [x] Basic parsers (RIS, CSV, BIB)
- [x] Screening logic (blinded + conflict detection)
- [x] Conflict resolution (Claude API integrated)
- [x] PRISMA flowchart generation

### What's Ready for Testing
```bash
docker-compose up
# Opens: http://localhost:3000 (app) + http://localhost:8000/docs (API)
# Try: import RIS file → screening → conflict resolution
```

---

## Phase 2 (Full-Text + Extraction — Next 3 months)

### Priority 1: Full-Text PDF Viewer + AI Chat (NotebookLM-style)
**Why:** Core research workflow; biggest time saver.

**What:** 
- [x] PDF upload & storage in project
- [ ] Viewer pane + text selection
- [ ] Claude API calls for user questions ("Why did they exclude this population?")
- [ ] Chat history per article
- [ ] Cost: ~$2/article (assume 3 questions @ 200 tokens each)

**Acceptance Criteria:**
- User can upload PDF → chat with Claude about methodology
- Responses cite relevant text
- 90% latency under 3 sec

---

### Priority 2: Data Extraction Templates
**Why:** Extracts metadata (N, duration, outcomes) from every article automatically.

**What:**
- [ ] Template builder (UI to define extraction fields)
- [ ] Claude API hints for each field ("sample size:", etc.)
- [ ] Exports to CSV + R ready format
- [ ] Cost: ~$0.02/article

**Acceptance Criteria:**
- Create template → mark articles → export data → formats match RevMan 5.4 spec

---

### Priority 3: GRADE Automation
**Why:** Quality assessment is repetitive; Claude can pre-fill domains.

**What:**
- [ ] Risk-of-Bias pre-fill (RoB-2 domains)
- [ ] GRADE domain assessments (bias, precision, indirectness, etc.)
- [ ] Confidence rating suggestions
- [ ] Cost: ~$0.03/study

**Acceptance Criteria:**
- Run GRADE wizard → Claude pre-fills → arbiter finalizes
- Output matches GRADEpro format

---

## Phase 2b (Collaboration & UX)

### Multi-User Screening (No duplicate work)
- [ ] Real-time conflict notification
- [ ] Project sharing + role-based access
- [ ] Audit logs (who screened what, when)
- [ ] User invitations (send link)

### Kappa Reporting
- [ ] Cohen's kappa vs. Fleiss (2+ reviewers)
- [ ] Fleiss kappa calculations
- [ ] Export for PRISMA-P reporting

---

## Phase 3 (Scale + Analytics — 6+ months)

- [ ] Batch Claude API calls (reduce cost 50%)
- [ ] Analytics dashboard (completion %, conflicts over time)
- [ ] Full-text search (Elasticsearch)
- [ ] WebSocket for real-time collab
- [ ] Kubernetes deployment (AWS/GCP/Azure)

---

## Code Standards

### Naming Conventions
- **Files:** `snake_case.py` (backend), `PascalCase.tsx` (frontend components)
- **Variables:** `snake_case` in Python, `camelCase` in TypeScript
- **Classes:** `PascalCase`
- **Constants:** `SCREAMING_SNAKE_CASE`

### Async Patterns
```python
# Backend: Every router must be async
@router.post("/decisions")
async def create_decision(req: DecisionRequest, session: AsyncSession):
    result = await session.execute(...)
    return result.scalars().first()

# Frontend: Use React Query (not fetch directly)
const { data: articles } = useQuery(
  ["articles", projectId],
  () => api.get(`/projects/${projectId}/articles`)
)
```

### Database
- **ORM:** SQLAlchemy (not raw SQL)
- **Migrations:** Alembic (auto-run on startup)
- **Async driver:** asyncpg (connection pooling handled by SQLAlchemy)

### Testing
- **Backend:** pytest (run via `docker-compose exec backend pytest`)
- **Frontend:** Vitest (not yet wired; Next.js tests auto-run on save)
- **E2E:** Playwright (optional; not priority)

---

## AI Usage Guidelines

### What Claude Should Do (Encouraged)
1. **Implement feature branches** — add screening hints, data extraction hints, GRADE pre-fill
2. **Fix bugs** — null checks, API contract violations, database consistency
3. **Refactor for clarity** — rename poorly named functions, split long routers
4. **Write tests** — pytest for API routes, type checking for TypeScript
5. **Update docs** — ARCHITECTURE.md, API.md when schema changes
6. **Optimize Claude calls** — reduce tokens, add caching, batch requests

### What Claude Should NOT Do
1. **Add optional parameters** — features must be on the roadmap
2. **Change database schema** — without explicit approval and migration
3. **Rewrite frontend design** — respect existing UX patterns (shadcn/ui)
4. **Add logging libraries** — use existing patterns (print statements for now)
5. **Increase complexity** — avoid premature abstractions

> **Before any AI-assisted task, read `docs/PROMPTING.md`** — reusable prompt
> templates + the project invariants (persisted exclusion-reason labels, demo-mode
> API swap, `master`-branch CI, single source of truth for model IDs). Model IDs:
> use `claude-opus-4-8` / `claude-haiku-4-5` / `claude-sonnet-4-6` only —
> `claude-3-5-sonnet-20241022` is retired (404).

---

## Critical Files

### Backend
- `src/backend/app/main.py` — FastAPI entry point, 8 routers
- `src/backend/app/models/` — SQLAlchemy schemas
- `src/backend/app/services/screening.py` — Conflict logic + Claude calls
- `src/backend/app/services/parsers/` — RIS, CSV, BIB parsing
- `.env.example` — Required keys: `ANTHROPIC_API_KEY`, `DATABASE_URL`, `SECRET_KEY`

### Frontend
- `src/frontend/src/app/` — Next.js pages (15+ routes)
- `src/frontend/src/components/` — Reusable UI (shadcn/ui)
- `src/frontend/src/lib/api.ts` — Fetch client
- `src/frontend/tailwind.config.ts` — Styling (do not modify)

### Infrastructure
- `docker-compose.yml` — 4 services: backend, frontend, postgres, pgAdmin
- `Dockerfile` (backend), `Dockerfile.dev` (frontend)
- `alembic/` — Database migrations (auto-generated)

---

## Common Tasks

### Add a New API Endpoint
1. Define request/response models in `models/`
2. Add route in `routers/new_feature.py`
3. Import in `main.py`
4. Add to `docs/ARCHITECTURE.md`
5. Write 2-3 tests in `tests/test_routers.py`

### Call Claude
```python
from anthropic import Anthropic

client = Anthropic()
response = client.messages.create(
    model="claude-opus-4-8",   # conflict analysis = hardest reasoning; see docs/PROMPTING.md §4
    max_tokens=1024,
    messages=[{
        "role": "user",
        "content": f"Analyze this conflict: {conflict_data}"
    }]
)
result = json.loads(response.content[0].text)
```

### Run Tests
```bash
# Backend
docker-compose exec backend pytest tests/

# Frontend (manual)
npm run test  # (not yet integrated; run locally)
```

### Database Migrations
```bash
# Auto-generate from model changes
docker-compose exec backend alembic revision --autogenerate -m "Add field X"

# Apply migrations
docker-compose exec backend alembic upgrade head
```

---

## Performance Targets

| Metric | Target |
|--------|--------|
| Page load | <2 sec |
| API response | <500 ms |
| Conflict analysis (Claude) | <5 sec |
| Data extraction (Claude) | <10 sec |
| Bundle size (frontend) | <200 KB |
| Database query (article list) | <100 ms |

---

## Known Issues & Workarounds

### Issue: `asyncpg` connection pool exhausted
**Cause:** Too many open connections.  
**Fix:** Reduce concurrent API calls; add backpressure.

### Issue: Claude API rate limiting
**Cause:** >60 requests/min.  
**Fix:** Queue conflicts for batch processing; cache PICO embeddings.

### Issue: Frontend build slow
**Cause:** Node modules not cached.  
**Fix:** `docker-compose build --no-cache frontend` only when upgrading packages.

---

## Deployment Checklist

Before shipping to production:
- [ ] Environment variables set (`.env.prod`)
- [ ] Database backups enabled (RDS)
- [ ] CORS restricted (not "*")
- [ ] Rate limiting enabled
- [ ] Error tracking (Sentry) wired
- [ ] Logging structured (JSON)
- [ ] HTTPS enforced
- [ ] Security headers added
- [ ] Load testing (k6) passes

---

## Contact & Questions

**Author:** Fernanda Damasceno de Souza  
**Email:** fer.damas96@gmail.com  
**GitHub:** [@DamaTech00](https://github.com/DamaTech00)

For architecture questions, see `docs/ARCHITECTURE.md`.  
For API details, see `docs/CLAUDE_INTEGRATION.md`.
