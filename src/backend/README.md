# Dama Evidence Backend

FastAPI-based API for systematic review and evidence synthesis.

---

## Quick Start

### Using Docker (recommended)

```bash
# From project root
docker-compose up
```

Backend will be available at `http://localhost:8000`

### Manual Setup

```bash
# Create virtual environment
python3 -m venv venv
source venv/bin/activate  # on Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Add environment file (copy from project root .env.example)
cp ../../.env.example .env

# Run server
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

---

## API Documentation

Once the server is running:

- **Swagger UI:** http://localhost:8000/docs
- **ReDoc:** http://localhost:8000/redoc
- **Health check:** http://localhost:8000/health

---

## Project Structure

```
src/backend/
├── app/
│   ├── main.py              # FastAPI app initialization
│   ├── config.py            # Settings (loads from .env)
│   ├── database.py          # SQLAlchemy setup
│   ├── models/              # Database models
│   │   ├── user.py
│   │   ├── project.py
│   │   ├── article.py
│   │   └── decision.py
│   ├── schemas/             # Pydantic request/response schemas
│   │   ├── article.py
│   │   ├── decision.py
│   │   ├── screening.py
│   │   └── imports.py
│   ├── routers/             # API endpoints (8 routers)
│   │   ├── auth.py          # Authentication
│   │   ├── projects.py      # Project CRUD
│   │   ├── screening.py     # Screening decisions
│   │   ├── imports.py       # RIS/CSV/BIB import
│   │   ├── conflicts.py     # Conflict resolution
│   │   ├── extraction.py    # Data extraction
│   │   ├── prisma.py        # PRISMA flow diagram
│   │   └── fulltext.py      # PDF management
│   └── services/            # Business logic
│       ├── screening.py     # Screening logic
│       ├── kappa.py         # Inter-rater agreement
│       ├── deduplication.py # DOI-based dedup
│       ├── import_pipeline.py
│       └── parsers/         # Format parsers
│           ├── ris.py       # RIS parser
│           ├── csv_parser.py
│           └── bib.py       # BibTeX parser
├── alembic/                 # Database migrations
├── tests/
│   └── test_parsers.py      # Parser unit tests
├── requirements.txt
├── run_dev.sh               # Dev runner script
└── seed.py                  # Database seeding (optional)
```

---

## Environment Variables

Create `.env` in this directory:

```env
# Database
DATABASE_URL=postgresql+asyncpg://dama:dama_dev@localhost:5432/dama

# API
SECRET_KEY=your-random-32-char-secret-key-here
APP_ENV=development
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173

# Claude API (optional — AI features disabled if missing)
ANTHROPIC_API_KEY=sk-ant-...

# Google OAuth (optional for now)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
```

---

## Database

### Auto-migration (Development)

In development mode (`APP_ENV=development`), the app automatically creates all tables on startup.

### Manual migration (Production)

```bash
# Create migration
alembic revision --autogenerate -m "Add new column"

# Apply migrations
alembic upgrade head

# Rollback
alembic downgrade -1
```

### Inspect database

```bash
# Using psql
psql -U dama -d dama -c "\dt"  # List tables

# Using pgAdmin (Docker)
# http://localhost:5050
# Email: fer.damas96@gmail.com
# Password: dama_dev
```

---

## API Endpoints

### Authentication
- `POST /auth/login` — Login with credentials
- `POST /auth/logout` — Logout
- `GET /auth/me` — Get current user

### Projects
- `GET /projects/` — List all projects
- `POST /projects/` — Create new project
- `GET /projects/{projectId}` — Get project details
- `PUT /projects/{projectId}` — Update project
- `DELETE /projects/{projectId}` — Delete project

### Screening
- `GET /projects/{projectId}/articles` — List articles for screening
- `POST /projects/{projectId}/decisions` — Record screening decision
- `GET /projects/{projectId}/conflicts` — List conflicts

### Imports
- `POST /projects/{projectId}/imports` — Import RIS/CSV/BIB file
- `GET /projects/{projectId}/imports/{importId}` — Get import status

### Extraction
- `POST /projects/{projectId}/extractions` — Extract data from article
- `GET /projects/{projectId}/extractions` — List extractions

### PRISMA
- `GET /projects/{projectId}/prisma-flow` — Generate PRISMA flow diagram (JSON)

### Full-text
- `POST /projects/{projectId}/articles/{articleId}/pdf` — Upload PDF
- `GET /projects/{projectId}/articles/{articleId}/pdf` — Download PDF

---

## Testing

Run tests:

```bash
pytest
```

Run with coverage:

```bash
pytest --cov=app tests/
```

---

## Common Tasks

### Add a new API endpoint

1. Create route file in `app/routers/`:
   ```python
   from fastapi import APIRouter
   
   router = APIRouter(prefix="/myroute", tags=["my-feature"])
   
   @router.get("/")
   async def list_items():
       return {"items": []}
   ```

2. Register in `app/main.py`:
   ```python
   from app.routers.myroute import router as myroute_router
   app.include_router(myroute_router)
   ```

### Add database model

1. Create in `app/models/`:
   ```python
   from sqlalchemy import Column, String, DateTime
   from app.database import Base
   
   class MyModel(Base):
       __tablename__ = "my_model"
       id = Column(Integer, primary_key=True)
       name = Column(String)
   ```

2. Auto-migrate:
   ```bash
   alembic revision --autogenerate -m "Add MyModel"
   alembic upgrade head
   ```

### Integrate Claude API

Use the existing pattern in `services/`:

```python
from anthropic import Anthropic

client = Anthropic()
response = client.messages.create(
    model="claude-3-5-sonnet-20241022",
    max_tokens=1024,
    messages=[
        {"role": "user", "content": "Your prompt"}
    ]
)
```

---

## Performance Tips

- Database indexes on frequently-queried columns (DOI, project_id, article_id)
- Async/await throughout (never block I/O)
- Connection pooling via SQLAlchemy (default: 10 connections)
- Pagination for large result sets (implement in list endpoints)

---

## Troubleshooting

### "Can't connect to database"

```bash
# Check PostgreSQL running
psql -U dama -d dama -c "SELECT 1;"

# Check connection string in .env
grep DATABASE_URL .env
```

### "Dependency error: starlette, uvicorn"

```bash
pip install --upgrade pip
pip install -r requirements.txt
```

### "ModuleNotFoundError: No module named 'app'"

Make sure you're in the `src/backend/` directory when running the server.

---

## Deployment

For production:

1. Set `APP_ENV=production`
2. Generate a strong `SECRET_KEY`
3. Run migrations: `alembic upgrade head`
4. Start with: `gunicorn app.main:app --workers 4`
5. Use a reverse proxy (nginx) in front

---

## Contributing

See [CLAUDE.md](../../CLAUDE.md) for contribution guidelines.

---

**Questions?** Contact: fer.damas96@gmail.com
