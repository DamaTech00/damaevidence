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

## Where Dama Fits

Rayyan, Covidence and RevMan are mature tools and each does its job well — this is not a replacement for them. Dama exists because of four things a reviewer working alone, or on a shoestring budget, keeps running into:

- **Runs on your own infrastructure.** Clone it, `docker-compose up`, and the protocol, the PDFs and the screening decisions never leave your machine. No seat licence, no per-review fee, no vendor holding the data of an unpublished review.
- **The protocol stays on screen.** Every article card carries a PICOTT overlay that highlights what matches the protocol and what does not, so inclusion criteria are applied rather than remembered.
- **Disagreements get explained, not just counted.** When two reviewers diverge, Dama drafts an analysis of *why* — which criterion each one appears to have weighted — and the arbiter decides from there.
- **Questions you can ask the paper.** Full-text chat over an uploaded PDF, with answers pointing back at the passage, for the methodological details that never make it into the abstract.

And one commitment that matters for reproducibility: **AI-assisted decisions are recorded separately from human decisions**, so a review done in Dama can report exactly where a model was involved.

If you need an established, supported, institutionally-procured platform today, use one of the tools above. Dama is for people who want the pipeline open, inspectable and on their own terms.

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

## Author

[Fernanda Damasceno de Souza](https://github.com/DamaTech00) — physician-in-training, researcher, and the first Dama user.
ORCID: [0009-0001-8579-6436](https://orcid.org/0009-0001-8579-6436)

---

## Citing Dama

If Dama supports a review you publish, please cite it. Machine-readable metadata is in [CITATION.cff](CITATION.cff); GitHub renders a ready-made citation under **Cite this repository** in the sidebar.

---

## Contributing

Issues and pull requests are welcome — bug reports, methodological corrections and parser fixes especially. Open an issue before starting substantial work so we can agree on the approach.

---

## License

**GNU Affero General Public License v3.0** — © 2026 Fernanda Damasceno de Souza. See [LICENSE](LICENSE).

You may use, study, modify and redistribute this software, including commercially. In return, derivative works must carry the same licence, and **if you run a modified version as a network service, you must make your source available to its users**. That last clause is what distinguishes the AGPL from the ordinary GPL, and it is deliberate: Dama is meant to stay open for the researchers who depend on it.

Copyright remains with the author, who can license the same code under different terms on request. See [AUTHORSHIP.md](AUTHORSHIP.md) for authorship, provenance and collaboration terms.

---

## Questions?

**Email:** fer.damas96@gmail.com
**GitHub:** [@DamaTech00](https://github.com/DamaTech00)
