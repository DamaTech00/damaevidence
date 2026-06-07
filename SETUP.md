# Dama Evidence — Setup Guide

Get Dama running locally in **5 minutes** with Docker, or **10 minutes** with manual setup.

---

## Option 1: Docker (Recommended) — 5 min

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/) installed
- [Docker Compose](https://docs.docker.com/compose/install/) installed
- ~3GB free disk space

### Steps

1. **Clone the repo**
   ```bash
   git clone https://github.com/ferdamas96/damaevidence.git
   cd damaevidence
   ```

2. **Create `.env`**
   ```bash
   cp .env.example .env
   ```

3. **Add your Anthropic API key** (if you have one)
   ```bash
   # Edit .env and replace:
   ANTHROPIC_API_KEY=sk-ant-YOUR_KEY_HERE
   ```
   *Skip this for now if you don't have one — screening will work, but AI suggestions will be disabled.*

4. **Start everything**
   ```bash
   docker-compose up
   ```

5. **Wait for services to be ready**
   ```
   ✓ PostgreSQL ready (5-10 sec)
   ✓ Backend ready (15-20 sec)
   ✓ Frontend ready (20-30 sec)
   ```

6. **Open the app**
   - Frontend: http://localhost:3000
   - Backend docs: http://localhost:8000/docs
   - pgAdmin: http://localhost:5050 (email: `fer.damas96@gmail.com` / password: `dama_dev`)

---

## Option 2: Manual Setup — 10 min (for development)

### Prerequisites
- Python 3.11+
- Node.js 18+
- PostgreSQL 14+ running locally
- ~2GB free disk space

### Step 1: Database

```bash
# Start PostgreSQL (macOS with Homebrew)
brew services start postgresql@16

# OR manually (any OS):
createdb -U postgres dama
psql -U postgres dama -c "CREATE USER dama WITH PASSWORD 'dama_dev';"
psql -U postgres dama -c "GRANT ALL PRIVILEGES ON DATABASE dama TO dama;"
```

### Step 2: Backend

```bash
cd src/backend

# Create virtual environment
python3 -m venv venv
source venv/bin/activate  # on Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create .env
cp ../../.env.example .env

# Edit .env and add ANTHROPIC_API_KEY (optional)

# Run migrations (optional — app auto-creates tables in dev)
alembic upgrade head

# Start server
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**Expected output:**
```
Uvicorn running on http://127.0.0.1:8000
Press CTRL+C to quit
```

### Step 3: Frontend

In a **new terminal**:

```bash
cd src/frontend

# Install dependencies
npm install

# Create .env.local
echo "NEXT_PUBLIC_API_URL=http://localhost:8000" > .env.local

# Start dev server
npm run dev
```

**Expected output:**
```
  ▲ Next.js 15.x.x
  - Local:   http://localhost:3000
```

---

## Verify Setup

### Quick test

1. **Open http://localhost:3000** in your browser
2. You should see the login page
3. Click "Login with test user" (if available)
4. You're in! 🎉

### Full workflow test (5 min)

1. **Create a project**
   - Go to Dashboard
   - Click "New Project"
   - Name: "Test Review"
   - PICO: leave blank for now
   - Click "Create"

2. **Import studies**
   - Click "Import"
   - Download test file: [test-studies.ris](./test-data/test-studies.ris)
   - Upload the RIS file
   - Wait for deduplication (5-10 sec)
   - Should see "Imported 20 studies, 0 duplicates"

3. **Run screening**
   - Click "Screening"
   - Set blinded mode: ON
   - Review 3 studies (just test the UI)
   - You should see title, abstract, PICOTT overlay

4. **Check conflicts** (if you have 2 reviewers)
   - Click "Conflicts"
   - Should show any disagreements

5. **Extract data**
   - Click "Extraction"
   - Try extracting a few fields from a study

---

## Troubleshooting

### "Connection refused" / "Can't connect to database"

```bash
# Check PostgreSQL is running
psql -U dama -d dama -c "SELECT 1;"

# If using Docker:
docker-compose ps
# Should see: db Running, backend Running, frontend Running
```

### "Module not found" (Python backend)

```bash
# Reinstall requirements
pip install --upgrade pip
pip install -r requirements.txt

# Check Python version
python --version  # Should be 3.11+
```

### "Cannot find module '@anthropic-sdk/sdk'" (Frontend)

```bash
# Clear and reinstall
rm -rf node_modules package-lock.json
npm install
npm run dev
```

### Docker container exits immediately

```bash
# Check logs
docker-compose logs backend

# Rebuild images
docker-compose down
docker-compose build --no-cache
docker-compose up
```

### "ANTHROPIC_API_KEY is required"

The app works without it — just without AI features. If you have an API key:

```bash
# Add to .env
ANTHROPIC_API_KEY=sk-ant-YOUR_KEY_HERE

# Restart backend
docker-compose restart backend
# OR (manual): Ctrl+C, then rerun uvicorn
```

---

## Next Steps

### If setup worked:
- See [ARCHITECTURE.md](./docs/ARCHITECTURE.md) for tech overview
- See [API.md](./docs/API.md) for endpoint docs
- See [ROADMAP.md](./docs/ROADMAP.md) for what's next

### If you hit issues:
- Check the logs (above)
- Open an issue on GitHub
- Contact: fer.damas96@gmail.com

---

## Project Structure

```
damaevidence/
├── docker-compose.yml      # Docker setup (recommended)
├── .env.example            # Environment variables template
├── src/
│   ├── backend/            # FastAPI app
│   │   ├── requirements.txt
│   │   ├── app/
│   │   │   ├── main.py     # Entry point
│   │   │   ├── routers/    # API endpoints (8 routers)
│   │   │   ├── models/     # Database schemas
│   │   │   └── services/   # Business logic
│   │   └── tests/
│   └── frontend/           # Next.js app
│       ├── package.json
│       ├── src/
│       │   ├── app/        # Pages & layouts (15+ routes)
│       │   └── components/ # React components
│       └── public/
├── docs/                   # Documentation
└── test-data/              # Example RIS files
```

---

## Environment Variables Reference

| Variable | Default | Purpose |
|----------|---------|---------|
| `DATABASE_URL` | `postgresql+asyncpg://dama:dama_dev@localhost:5432/dama` | PostgreSQL connection |
| `ANTHROPIC_API_KEY` | (empty) | Claude API key |
| `SECRET_KEY` | `dev-secret-change-in-production` | JWT signing (dev only) |
| `APP_ENV` | `development` | Environment |
| `ALLOWED_ORIGINS` | `http://localhost:3000,http://localhost:5173` | CORS whitelist |

---

## Performance Notes

- **First startup:** Backend takes ~20 sec (DB + migrations), Frontend takes ~30 sec (Next.js build)
- **Subsequent startups:** 5-10 sec
- **Study import:** 5-10 sec for 100 studies
- **Screening:** Instant UI, AI suggestions ~2 sec (depends on Claude API)

---

## Hardware Requirements

| Component | Docker | Manual |
|-----------|--------|--------|
| RAM | 2GB | 1.5GB |
| Disk | 3GB | 2GB |
| CPU | 2 cores | 2 cores |

**Tested on:** macOS 12+, Ubuntu 20.04+, Windows 10 with WSL2

---

**Happy reviewing! 🚀**
