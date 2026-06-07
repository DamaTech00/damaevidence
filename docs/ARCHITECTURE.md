# Dama Evidence — Architecture

System design overview for developers and stakeholders.

---

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        User Browser                         │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ HTTP(S)
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                   Frontend (Next.js 15)                     │
│  - React UI (TypeScript)                                    │
│  - shadcn/ui components                                     │
│  - Pages: Dashboard, Screening, Extraction, Analysis, etc   │
│  - Auth context + API client                                │
│  - File upload (RIS/CSV/BIB)                                │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ REST API (fetch)
                              │ Content-Type: application/json
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                  Backend (FastAPI)                          │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  Routers (8 endpoints groups)                       │   │
│  │  - auth.py          (login, user)                   │   │
│  │  - projects.py      (CRUD projects)                 │   │
│  │  - screening.py     (record decisions)              │   │
│  │  - imports.py       (parse RIS/CSV/BIB)             │   │
│  │  - conflicts.py     (resolve disagreements)         │   │
│  │  - extraction.py    (extract data from articles)    │   │
│  │  - prisma.py        (generate flow diagram)         │   │
│  │  - fulltext.py      (PDF management)                │   │
│  └─────────────────────────────────────────────────────┘   │
│                          │                                  │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  Services (Business Logic)                          │   │
│  │  - screening.py     (Kappa agreement, decisions)    │   │
│  │  - deduplication.py (DOI-based dedup)               │   │
│  │  - import_pipeline.py (RIS→DB)                      │   │
│  │  - parsers/         (RIS, CSV, BIB, etc)            │   │
│  │  - kappa.py         (Inter-rater reliability)       │   │
│  └─────────────────────────────────────────────────────┘   │
│                          │                                  │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  AI Integration (Claude API)                        │   │
│  │  - Conflict resolution analysis                     │   │
│  │  - Screening suggestions                            │   │
│  │  - Data extraction hints                            │   │
│  │  - (Future) GRADE automation, RoB-2 pre-fill        │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                              │
                    Database Queries (asyncpg)
                              │
                              ▼
        ┌─────────────────────────────────────┐
        │   PostgreSQL Database               │
        │  ┌───────────────────────────────┐  │
        │  │ Tables                        │  │
        │  │ - users                       │  │
        │  │ - projects                    │  │
        │  │ - articles                    │  │
        │  │ - decisions (screening)       │  │
        │  │ - extractions                 │  │
        │  │ - conflicts                   │  │
        │  │ - imports                     │  │
        │  └───────────────────────────────┘  │
        │  Alembic migrations                 │
        │  SQLAlchemy ORM                     │
        └─────────────────────────────────────┘
                              │
                    External API Calls
                              │
        ┌─────────────────────────────────────┐
        │   Claude API (Anthropic)            │
        │  - claude-3-5-sonnet (default)      │
        │  - Structured output (JSON)         │
        │  - Token tracking                   │
        └─────────────────────────────────────┘
```

---

## Data Flow: Screening Example

```
1. User imports RIS file
   └─> Frontend: POST /imports/
       └─> Backend: parse RIS → deduplicate → DB

2. User starts screening
   └─> Frontend: GET /articles?project_id=X
       └─> Backend: SQLAlchemy query → JSON response
           └─> Frontend: renders article cards

3. User makes screening decision
   └─> Frontend: POST /decisions
       {"article_id": 123, "decision": "exclude", "reason": "Not RCT"}
       └─> Backend: saves decision → checks for conflicts
           └─> If 2 reviewers → call Claude for conflict analysis
               └─> Claude API: "Why did reviewer 1 include but reviewer 2 exclude?"
                   └─> Response: saved to DB + sent to frontend

4. User resolves conflict
   └─> Frontend: POST /conflicts/{id}/resolve
       └─> Backend: arbiter decision → DB
```

---

## Component Interactions

### Frontend → Backend

**REST API Contract:**

| Method | Endpoint | Body | Response |
|--------|----------|------|----------|
| POST | `/projects/` | `{name, pico}` | `{id, name, ...}` |
| POST | `/imports/` | Form (RIS file) | `{import_id, status}` |
| GET | `/projects/{id}/articles` | query params | `[{id, title, abstract, ...}]` |
| POST | `/decisions` | `{article_id, decision, reason}` | `{decision_id, conflict?}` |
| GET | `/conflicts` | - | `[{id, reviewer1, reviewer2, ...}]` |

**Authentication:**
- JWT token in Authorization header
- Google OAuth flow (currently scaffolded, not wired)

### Backend → Database

**Async/Await Pattern:**
```python
# Every route is async
@router.get("/articles/")
async def list_articles(project_id: int, session: AsyncSession):
    result = await session.execute(
        select(Article).where(Article.project_id == project_id)
    )
    return result.scalars().all()
```

**Migrations:**
- Alembic auto-generates from SQLAlchemy models
- Version control in `alembic/versions/`
- Auto-applied on startup in dev mode

### Backend → Claude API

**When Claude is called:**

1. **Conflict Resolution** (service: screening.py)
   - Trigger: 2 reviewers disagree on an article
   - Input: title, abstract, both decisions, both reasons
   - Output: JSON explaining the disagreement
   - Cost: ~500 tokens per conflict

2. **Screening Suggestions** (planned, phase 2)
   - Input: article + PICO/PICOTT
   - Output: recommendation + confidence
   - Cost: ~300 tokens per article

3. **Data Extraction Hints** (planned, phase 2)
   - Input: article text + extraction template
   - Output: suggested values
   - Cost: ~400 tokens per article

4. **GRADE Automation** (planned, phase 2+)
   - Input: study characteristics
   - Output: GRADE domains assessed
   - Cost: ~600 tokens per study

**Token Budget Estimation:**

Typical project (50 studies, 3 reviewers):
- Conflicts: ~15 disagreements → 15 × 500 = 7,500 tokens
- Extraction hints: 50 studies × 400 = 20,000 tokens
- GRADE: 50 studies × 600 = 30,000 tokens
- **Total: ~55,000 tokens (~$1.65 at current Claude pricing)**

---

## Deployment Architecture

### Development

```
docker-compose up
├── PostgreSQL (port 5432)
├── Backend (port 8000)
├── Frontend (port 3000)
└── pgAdmin (port 5050)
```

All services auto-reload on file changes.

### Production (Planned)

```
Cloud Platform (AWS/GCP/Azure)
├── Load Balancer
├── Backend Cluster (Gunicorn + Uvicorn)
├── Frontend CDN (Vercel or self-hosted)
├── PostgreSQL (Managed RDS)
└── S3/GCS (PDF storage)
```

---

## Security Model

### Authentication
- Session tokens (JWT)
- Google OAuth for external logins
- `SECRET_KEY` for token signing (env var)

### Authorization
- User owns projects (1:N relationship)
- Screening decisions scoped to project
- No cross-project data access

### Data Privacy
- Self-hostable: data never leaves your infrastructure
- PDFs stored locally (not in cloud)
- No telemetry or usage tracking

### API Security
- CORS restricted to frontend URLs (env var `ALLOWED_ORIGINS`)
- No API key in frontend code
- Anthropic API key server-side only

---

## Performance Considerations

### Database
- **Indexes on:** `article.project_id`, `article.doi`, `decision.article_id`, `decision.reviewer_id`
- **Connection pooling:** SQLAlchemy default (10 connections)
- **Async I/O:** All routes are async, no blocking operations
- **Query optimization:** N+1 problems avoided via `joinedload`

### API
- **Pagination:** List endpoints should paginate (not yet implemented)
- **Caching:** Cache PICOTT overlay on article load (TODO)
- **Rate limiting:** Not yet implemented (add for production)

### Frontend
- **Code splitting:** Next.js automatic per route
- **Image optimization:** Use `next/image` (TODO)
- **Bundle size:** ~200KB gzipped (target: <150KB)

---

## Scaling Roadmap

### Phase 1 (Now)
- Single-user, single-instance
- Local PostgreSQL
- Claude API calls (no batching)

### Phase 2 (Next 3 months)
- Multi-user with project sharing
- PostgreSQL on managed hosting (RDS)
- Claude API batching for cost optimization
- Full-text search (Elasticsearch or PostgreSQL FTS)

### Phase 3 (6+ months)
- Distributed backend (Kubernetes)
- Read replicas for analytics
- Caching layer (Redis)
- WebSocket for real-time collaboration

---

## Tech Decisions & Rationale

| Decision | Why |
|----------|-----|
| **FastAPI** | Async-first, automatic OpenAPI docs, fast performance |
| **Next.js** | Server components, built-in API routes, Vercel deployment |
| **PostgreSQL** | ACID compliance, JSON support, mature async driver (asyncpg) |
| **Claude API** | Best-in-class reasoning, structured output, cost-effective |
| **Docker** | Reproducible dev environment, easy deployment |
| **SQLAlchemy** | ORM flexibility, migration support (Alembic), type hints |

---

## Known Limitations & Future Work

- **No real-time collaboration** yet (coming phase 2)
- **No full-text PDF chat** yet (coming phase 2)
- **No GRADE automation** yet (coming phase 2+)
- **No RoB-2 AI pre-fill** yet (coming phase 2+)
- **No audit logging** yet (coming phase 2)
- **No user invitations** yet (coming phase 2)

---

## Monitoring & Debugging

### Development
- FastAPI interactive docs: `http://localhost:8000/docs`
- pgAdmin: `http://localhost:5050`
- Browser DevTools: Network tab for API debugging
- Backend logs: stdout from `docker-compose logs backend`

### Production
- Structured logging: JSON format (TODO)
- Error tracking: Sentry (TODO)
- Performance monitoring: OpenTelemetry (TODO)
- Database monitoring: Query logs, slow query logs

---

## Contact

For architecture questions, contact: fer.damas96@gmail.com
