"""
Load or refresh the congress radar from a JSON file.

    cd src/backend
    python -m app.scripts.import_congresses data/congresses.json

Entries are matched on (name, start_date) and updated in place, so running it
again after editing the file is safe. Only add an event after reading its
official page; mark anything you have not confirmed as "to_verify".
"""

import asyncio
import json
import sys
from datetime import date
from pathlib import Path

from sqlalchemy import select

from app.database import AsyncSessionLocal
from app.models.congress import Congress

_DATE_FIELDS = ("start_date", "end_date", "abstract_deadline", "registration_deadline", "verified_at")
_FIELDS = ("name", "organizer", "location", "format", "topics", "official_url", "status", "notes") + _DATE_FIELDS


def _clean(entry: dict) -> dict:
    out = {k: entry.get(k) for k in _FIELDS}
    for k in _DATE_FIELDS:
        out[k] = date.fromisoformat(out[k]) if out.get(k) else None
    if not out["name"] or not out["official_url"]:
        raise ValueError(f"entry needs name and official_url: {entry!r}")
    if out["status"] not in ("confirmed", "to_verify"):
        raise ValueError(f"status must be confirmed or to_verify: {entry['name']}")
    return out


async def main(path: str) -> None:
    entries = [_clean(e) for e in json.loads(Path(path).read_text(encoding="utf-8"))]
    async with AsyncSessionLocal() as db:
        for e in entries:
            row = (
                await db.execute(select(Congress).where(Congress.name == e["name"], Congress.start_date == e["start_date"]))
            ).scalar_one_or_none()
            if row is None:
                db.add(Congress(**e))
            else:
                for k, v in e.items():
                    setattr(row, k, v)
        await db.commit()
    print(f"{len(entries)} congress(es) loaded")


if __name__ == "__main__":
    asyncio.run(main(sys.argv[1] if len(sys.argv) > 1 else "data/congresses.json"))
