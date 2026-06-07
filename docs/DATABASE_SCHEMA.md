# Database Schema

PostgreSQL schema for Dama Evidence Synthesis.

---

## Overview

Relational model for managing research projects, screening decisions, conflicts, and extractions.

```
users (1) ──────┬──── (N) projects
                │
                ├──────────┬──── (N) articles
                │          │
                │          ├──── (N) decisions
                │          │
                │          ├──── (N) extractions
                │          │
                │          ├──── (N) conflicts
                │          │
                │          └──── (N) imports
                │
                └──────────────── (N) fulltext_pdfs
```

---

## Tables

### `users`

User accounts (not yet fully implemented; scaffolded).

| Column | Type | Constraints |
|--------|------|-------------|
| `id` | SERIAL | PRIMARY KEY |
| `email` | VARCHAR(255) | UNIQUE, NOT NULL |
| `full_name` | VARCHAR(255) | |
| `password_hash` | VARCHAR(255) | |
| `google_id` | VARCHAR(255) | UNIQUE (for OAuth) |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |
| `updated_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |

**Indexes:**
- `UNIQUE(email)`
- `UNIQUE(google_id)`

---

### `projects`

Systematic review projects.

| Column | Type | Constraints |
|--------|------|-------------|
| `id` | SERIAL | PRIMARY KEY |
| `user_id` | INTEGER | FOREIGN KEY users(id) |
| `name` | VARCHAR(255) | NOT NULL |
| `description` | TEXT | |
| `protocol_pico` | JSON | {"population": "...", "intervention": "...", ...} |
| `protocol_picott` | JSON | Extends PICO with "time" & "type" |
| `status` | ENUM | 'planning', 'screening', 'fulltext', 'extraction', 'analysis' |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |
| `updated_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |

**Indexes:**
- `FK(user_id)`
- `UNIQUE(user_id, name)` — user can't have duplicate project names

**Example `protocol_pico`:**
```json
{
  "population": "Adults with type 2 diabetes",
  "intervention": "Exercise training",
  "comparator": "Usual care or placebo",
  "outcome": "HbA1c change from baseline"
}
```

---

### `articles`

Research articles to be screened and reviewed.

| Column | Type | Constraints |
|--------|------|-------------|
| `id` | SERIAL | PRIMARY KEY |
| `project_id` | INTEGER | FOREIGN KEY projects(id) |
| `doi` | VARCHAR(255) | |
| `pmid` | VARCHAR(255) | |
| `title` | TEXT | NOT NULL |
| `abstract` | TEXT | |
| `authors` | TEXT | Semicolon-separated |
| `year` | SMALLINT | |
| `journal` | VARCHAR(255) | |
| `keywords` | TEXT | Comma-separated |
| `url` | VARCHAR(255) | |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |
| `updated_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |

**Indexes:**
- `FK(project_id)`
- `UNIQUE(project_id, doi)` — no duplicate imports
- `INDEX(project_id, doi)` — fast deduplication
- `INDEX(project_id, created_at)` — list articles in order

**Storage Note:**
Full PDFs stored on disk: `storage/articles/{project_id}/{article_id}/fulltext.pdf`

---

### `decisions`

Screening decisions by reviewers.

| Column | Type | Constraints |
|--------|------|-------------|
| `id` | SERIAL | PRIMARY KEY |
| `article_id` | INTEGER | FOREIGN KEY articles(id) |
| `project_id` | INTEGER | FOREIGN KEY projects(id) |
| `reviewer_id` | INTEGER | FOREIGN KEY users(id) |
| `decision` | ENUM | 'include', 'exclude' |
| `exclusion_reason` | VARCHAR(255) | (null if include) |
| `notes` | TEXT | Reviewer's justification |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |
| `updated_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |

**Indexes:**
- `FK(article_id, project_id, reviewer_id)`
- `UNIQUE(article_id, reviewer_id)` — one decision per reviewer
- `INDEX(project_id, reviewer_id)` — list decisions by reviewer

**Example:**
```
article_id: 123
decision: "exclude"
exclusion_reason: "Not an RCT"
notes: "Study compares two exercise protocols, not exercise vs. control"
```

---

### `conflicts`

Reviewer disagreements on article inclusion.

| Column | Type | Constraints |
|--------|------|-------------|
| `id` | SERIAL | PRIMARY KEY |
| `article_id` | INTEGER | FOREIGN KEY articles(id) |
| `project_id` | INTEGER | FOREIGN KEY projects(id) |
| `reviewer1_id` | INTEGER | FOREIGN KEY users(id) |
| `reviewer2_id` | INTEGER | FOREIGN KEY users(id) |
| `reviewer1_decision` | ENUM | 'include', 'exclude' |
| `reviewer2_decision` | ENUM | 'include', 'exclude' |
| `reviewer1_reason` | TEXT | |
| `reviewer2_reason` | TEXT | |
| `claude_analysis` | JSON | {"disagreement_reason": "...", "key_issue": "...", "suggestion": "..."} |
| `arbiter_id` | INTEGER | FOREIGN KEY users(id) (null until resolved) |
| `arbiter_decision` | ENUM | 'include', 'exclude', 'uncertain' |
| `resolved_at` | TIMESTAMP | (null until resolved) |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |
| `updated_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |

**Indexes:**
- `FK(article_id, project_id, reviewer1_id, reviewer2_id, arbiter_id)`
- `INDEX(project_id, resolved_at)` — pending conflicts

---

### `extractions`

Data extracted from included articles.

| Column | Type | Constraints |
|--------|------|-------------|
| `id` | SERIAL | PRIMARY KEY |
| `article_id` | INTEGER | FOREIGN KEY articles(id) |
| `project_id` | INTEGER | FOREIGN KEY projects(id) |
| `extractor_id` | INTEGER | FOREIGN KEY users(id) |
| `template_name` | VARCHAR(255) | (e.g., "RCT Diabetes") |
| `data` | JSON | {"sample_size": 120, "duration_weeks": 12, ...} |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |
| `updated_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |

**Example `data`:**
```json
{
  "sample_size": 120,
  "intervention_duration_weeks": 12,
  "primary_outcome": "HbA1c change",
  "primary_outcome_value": "-0.8%",
  "primary_outcome_ci": "[-1.1%, -0.5%]",
  "dropouts": 2,
  "funding_source": "Government"
}
```

---

### `imports`

File upload logs.

| Column | Type | Constraints |
|--------|------|-------------|
| `id` | SERIAL | PRIMARY KEY |
| `project_id` | INTEGER | FOREIGN KEY projects(id) |
| `user_id` | INTEGER | FOREIGN KEY users(id) |
| `filename` | VARCHAR(255) | |
| `format` | ENUM | 'RIS', 'CSV', 'BIB' |
| `file_size_bytes` | INTEGER | |
| `articles_imported` | INTEGER | |
| `articles_deduplicated` | INTEGER | |
| `status` | ENUM | 'pending', 'success', 'failed' |
| `error_message` | TEXT | (if failed) |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |

---

### `fulltext_pdfs`

PDF file metadata.

| Column | Type | Constraints |
|--------|------|-------------|
| `id` | SERIAL | PRIMARY KEY |
| `article_id` | INTEGER | FOREIGN KEY articles(id) |
| `project_id` | INTEGER | FOREIGN KEY projects(id) |
| `filename` | VARCHAR(255) | |
| `file_size_bytes` | INTEGER | |
| `pages` | SMALLINT | |
| `stored_at` | VARCHAR(255) | Local path: `storage/articles/{project_id}/{article_id}/` |
| `uploaded_by_id` | INTEGER | FOREIGN KEY users(id) |
| `extracted_text` | TEXT | (cached full text for Claude) |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |

---

## Relationships

### Cascade Behavior

| Relationship | Delete Action |
|--------------|---------------|
| user → projects | CASCADE (delete all projects) |
| user → decisions | CASCADE (delete all decisions) |
| project → articles | CASCADE (delete all articles) |
| article → decisions | CASCADE (delete all screening decisions) |
| article → conflicts | CASCADE (delete all conflicts) |
| article → extractions | CASCADE (delete all extractions) |

---

## Key Constraints

### Uniqueness
- User email must be unique
- Project name unique per user
- Article DOI unique per project (prevents duplicate imports)
- Decision unique per (article, reviewer)

### Referential Integrity
- All foreign keys enforced
- No orphaned decisions, conflicts, extractions
- Deleting article cascades to decisions

### Temporal
- All tables have `created_at` and `updated_at` (auto-managed)
- Conflicts track `resolved_at` (null until arbiter decides)

---

## Migration Strategy

### Current (Development)
```python
# In main.py (dev only)
if settings.is_dev:
    Base.metadata.create_all(engine)
```

### Production (Recommended)
```bash
# Auto-generate from model changes
alembic revision --autogenerate -m "Add field X"

# Review migration file before applying
alembic upgrade head
```

---

## Querying Examples

### List articles in project
```python
result = await session.execute(
    select(Article)
    .where(Article.project_id == project_id)
    .order_by(Article.created_at.desc())
)
articles = result.scalars().all()
```

### Find conflicts
```python
result = await session.execute(
    select(Conflict)
    .where(Conflict.project_id == project_id)
    .where(Conflict.resolved_at.is_(None))
)
pending = result.scalars().all()  # unresolved conflicts
```

### Extract data by template
```python
result = await session.execute(
    select(Extraction)
    .where(Extraction.template_name == "RCT Diabetes")
    .where(Extraction.project_id == project_id)
)
rows = result.scalars().all()

# Convert to CSV
import csv
with open("extractions.csv", "w") as f:
    writer = csv.DictWriter(f, fieldnames=["article_id", ...])
    for row in rows:
        writer.writerow(row.data)
```

---

## Storage Layout

### File System

```
storage/
├── articles/
│   └── {project_id}/
│       └── {article_id}/
│           ├── fulltext.pdf
│           ├── fulltext_ocr.txt
│           └── metadata.json
└── uploads/
    └── {year}-{month}/
        └── import_{id}.ris
```

### Backups

- **Database:** Snapshot every 6 hours → S3
- **Files:** Sync to cold storage (Glacier) monthly

---

## Performance Tuning

### Indexes Added
```sql
CREATE INDEX idx_articles_project_doi ON articles(project_id, doi);
CREATE INDEX idx_decisions_article_reviewer ON decisions(article_id, reviewer_id);
CREATE INDEX idx_conflicts_project_resolved ON conflicts(project_id, resolved_at);
CREATE INDEX idx_extractions_template ON extractions(template_name, project_id);
```

### N+1 Query Prevention
```python
# BAD: N+1 — queries once per article
for article in articles:
    decisions = session.query(Decision).filter_by(article_id=article.id)

# GOOD: joinedload — queries all at once
articles = session.query(Article).options(
    joinedload(Article.decisions)
).all()
```

---

## Future Enhancements

- [ ] Audit logs table (who changed what, when)
- [ ] Version control on decisions (track arbiter overrides)
- [ ] Collaboration table (shared projects)
- [ ] Analytics materialized views (Kappa over time)
