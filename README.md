# Dama — Evidence Synthesis Platform

> Intelligent platform for systematic review and evidence synthesis.

Dama lets research teams import references from multiple databases, deduplicate studies, run blinded screening, record exclusion reasons, auto-generate PRISMA flowcharts, extract data, run statistical analyses, and turn everything into notes, tables, figures, and manuscripts.

The AI acts as a methodological co-pilot — helping structure PICO/PICOTT, assess study viability, suggest screening decisions, extract data, and challenge results — without replacing human judgment.

---

## Quick Start (5 min)

### Using Docker (Recommended)

```bash
docker-compose up
```

Then open:
- **App:** http://localhost:3000
- **API docs:** http://localhost:8000/docs
- **Database UI:** http://localhost:5050

### Manual Setup

See [SETUP.md](./SETUP.md) for detailed instructions.

---

## Documentation

- **[SETUP.md](./SETUP.md)** — Installation & troubleshooting
- **[src/backend/README.md](./src/backend/README.md)** — Backend API guide
- **[src/frontend/README.md](./src/frontend/README.md)** — Frontend guide
- **[docs/](./docs/)** — Architecture, API endpoints, roadmap

---

## Status

✅ **MVP complete** — Import, screening, conflicts, extraction, PRISMA flow working.

🔄 **In development:**
- Full-text PDF viewer with AI chat
- Data extraction templates
- GRADE automation
- RoB-2 AI pre-fill

---

## Core Pipeline

```
0. Protocol + Team
1. Import + Deduplication       ✅ RIS/CSV/BIB parsers
2. Title/Abstract Screening      ✅ Blinded mode + exclusion reasons
3. Full-Text Review             🔄 PDF viewer + AI chat
4. Conflict Resolution          ✅ AI-assisted analysis
5. Data Extraction + RoB-2      ✅ Extraction, 🔄 RoB-2 AI pre-fill
6. Analysis + GRADE             ✅ Basic stats, 🔄 GRADE automation
7. Vault + Manuscript           ✅ PRISMA flow diagram
```

---

## Key Differentiators

- **PICOTT overlay** on every article card — highlights matches vs. protocol
- **AI conflict analysis** — explains *why* reviewers diverged
- **Full-text AI chat** — ask questions about any article (NotebookLM-style)
- **PRISMA-trAIce compliant** — tracks AI vs. human decisions separately
- **Self-hostable** — data stays on your infrastructure
- **Extensible** — built for academic use + research integration

---

## Compared to Existing Tools

|  | Rayyan | Covidence | RevMan | **Dama** |
|---|---|---|---|---|
| Self-hostable | ❌ | ❌ | ❌ | ✅ |
| PICOTT overlay | ❌ | ❌ | ❌ | ✅ |
| AI conflict analysis | ❌ | ❌ | ❌ | ✅ |
| Full-text AI chat | ❌ | ❌ | ❌ | ✅ |
| Integrated stats | ❌ | ❌ | ✅ | ✅ |
| PRISMA automation | partial | partial | ✅ | ✅ |

---

## Tech Stack

- **Frontend:** Next.js 15 + TypeScript + Tailwind + shadcn/ui
- **Backend:** FastAPI (Python 3.11+) + async/await
- **Database:** PostgreSQL 14+ + SQLAlchemy + Alembic
- **AI:** Claude API (Anthropic SDK)
- **File parsing:** PyMuPDF (PDF), custom RIS/CSV/BIB parsers
- **Infrastructure:** Docker + Docker Compose
- **Auth:** Google OAuth (framework in place, not yet wired)

---

## Project Structure

```
damaevidence/
├── SETUP.md                    # Installation guide (START HERE)
├── docker-compose.yml          # One-command startup
├── .env.example                # Environment template
├── src/
│   ├── backend/                # FastAPI app
│   │   ├── app/
│   │   │   ├── main.py         # Entry point (8 routers)
│   │   │   ├── models/         # Database schemas
│   │   │   ├── services/       # Business logic
│   │   │   └── routers/        # API endpoints
│   │   ├── requirements.txt
│   │   ├── README.md           # Backend guide
│   │   └── Dockerfile
│   └── frontend/               # Next.js app
│       ├── src/
│       │   ├── app/            # Pages (15+ routes)
│       │   ├── components/     # React UI
│       │   └── lib/            # Utilities
│       ├── package.json
│       ├── README.md           # Frontend guide
│       └── Dockerfile.dev
├── test-data/
│   └── example-studies.ris     # Sample import file
└── docs/
    ├── ARCHITECTURE.md         # System design
    ├── API.md                  # Endpoint documentation
    └── ROADMAP.md              # Feature roadmap
```

---

## Founded By

[Fernanda Damasceno de Souza](https://github.com/ferdamas96) — physician-in-training, researcher, and the first Dama user.

---

## License & Confidentiality

**Proprietary — All Rights Reserved.** © 2026 Fernanda Damasceno de Souza.

This is private, confidential software. No permission is granted to use, copy, modify, distribute, or reverse-engineer the source code without prior written consent of the author. A publicly hosted demo, if any, is for viewing only and grants no rights over the source. See [LICENSE](LICENSE).

> For academic evaluation or research collaboration, contact the author. Access is shared in confidence and conveys no ownership or license.

---

## Questions?

**Email:** fer.damas96@gmail.com  
**GitHub:** [@ferdamas96](https://github.com/ferdamas96)
