# Dama — Evidence Synthesis Platform

> Intelligent platform for systematic search and evidence synthesis.

Dama lets research teams import references from multiple databases, deduplicate studies, run blinded screening, record exclusion reasons, auto-generate PRISMA flowcharts, extract data, run statistical analyses, and turn everything into notes, tables, figures, and manuscripts.

The AI acts as a methodological co-pilot — helping structure PICO/PICOTT, assess study viability, suggest screening decisions, extract data, and challenge results — without replacing human judgment.

---

## Status

🌱 Early development — MVP in progress.

---

## Core pipeline

```
0. Protocol + Team
1. Import + Deduplication
2. Title/Abstract Screening  (blinded)
3. Full-Text Review          (blinded — PDF→MD, highlights, AI chat)
4. Conflict Resolution       (blind lifted after both reviewers complete)
5. Data Extraction + RoB-2
6. Analysis + GRADE
7. Vault + Manuscript
```

---

## Key differentiators

- **PICOTT overlay** on every article card — highlights what matches and contradicts the protocol
- **AI conflict analysis** — explains *why* two reviewers diverged before the arbiter decides
- **Full-text AI chat** — ask questions about any article (NotebookLM-style)
- **RoB-2 AI pre-fill** — domains pre-assessed from the PDF, confirmed by humans
- **PRISMA-trAIce compliant** — separate tracking of AI vs. human exclusions
- **Auto-generated disclosure text** — methods section AI declaration, ready to paste
- **Vault manager AI** — connects notes, tracks project state, surfaces gaps
- **Self-hostable** — runs on your own infrastructure (data sovereignty)

---

## Compared to existing tools

|  | Rayyan | Covidence | RevMan | **Dama** |
|---|---|---|---|---|
| Self-hostable | ❌ | ❌ | ❌ | ✅ |
| PICOTT overlay | ❌ | ❌ | ❌ | ✅ |
| AI conflict analysis | ❌ | ❌ | ❌ | ✅ |
| Full-text AI chat | ❌ | ❌ | ❌ | ✅ |
| RoB-2 AI assist | ❌ | ❌ | ❌ | ✅ |
| Integrated stats (RevMan-like) | ❌ | ❌ | ✅ | ✅ |
| Connected vault | ❌ | ❌ | ❌ | ✅ |
| Manuscript assist | ❌ | ❌ | ❌ | ✅ |
| Auto PRISMA flow | partial | partial | ✅ | ✅ |

---

## Tech stack (planned)

- **Frontend:** Next.js + Tailwind + shadcn/ui
- **Backend:** FastAPI (Python)
- **AI:** Claude API (Anthropic) + Whisper (audio)
- **Storage:** PostgreSQL + Google Drive API
- **Auth:** Google OAuth
- **PDF → MD:** PyMuPDF
- **Stats:** R (meta, metafor) via subprocess
- **Deploy:** Docker

---

## Founded by

[Fernanda Damasceno de Souza](https://github.com/ferdamas96) — physician-in-training, researcher, and the first Dama user.

---

## License & Confidentiality

**Proprietary — All Rights Reserved.** © 2026 Fernanda Damasceno de Souza.

This is private, confidential software. No permission is granted to use, copy,
modify, distribute, or reverse-engineer the source code without prior written
consent of the author. A publicly hosted demo, if any, is for viewing only and
grants no rights over the source. See [LICENSE](LICENSE).

> For academic evaluation or research collaboration, contact the author. Access
> is shared in confidence and conveys no ownership or license.

## Contributing

Not open to external contributions at this stage (private MVP).
