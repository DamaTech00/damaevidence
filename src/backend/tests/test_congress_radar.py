import json
from datetime import date, timedelta
from pathlib import Path

import pytest

from app.config import settings
from app.models.congress import Congress
from app.scripts.import_congresses import _clean


async def _seed(session_maker):
    today = date.today()
    async with session_maker() as s:
        s.add_all([
            Congress(name="Soon", official_url="https://a.example", abstract_deadline=today + timedelta(days=20), start_date=today + timedelta(days=90), end_date=today + timedelta(days=92), status="confirmed", topics=["meta-analysis"]),
            Congress(name="Later", official_url="https://b.example", abstract_deadline=today + timedelta(days=200), start_date=today + timedelta(days=300), status="to_verify", topics=["pediatrics"]),
            Congress(name="Past", official_url="https://c.example", abstract_deadline=today - timedelta(days=60), start_date=today - timedelta(days=30), end_date=today - timedelta(days=28), status="confirmed"),
        ])
        await s.commit()


async def test_radar_lists_only_open_deadlines_soonest_first(client, world, session_maker):
    await _seed(session_maker)
    _, h = await world.user("me@x.org")
    r = (await client.get("/congresses/radar?horizon_days=365", headers=h)).json()
    assert [c["name"] for c in r] == ["Soon", "Later"]
    assert r[0]["days_to_abstract_deadline"] == 20
    assert [c["name"] for c in (await client.get("/congresses/radar?horizon_days=60", headers=h)).json()] == ["Soon"]


async def test_browse_hides_past_by_default_and_filters(client, world, session_maker):
    await _seed(session_maker)
    _, h = await world.user("me@x.org")
    assert {c["name"] for c in (await client.get("/congresses", headers=h)).json()} == {"Soon", "Later"}
    assert {c["name"] for c in (await client.get("/congresses?upcoming_only=false", headers=h)).json()} == {"Soon", "Later", "Past"}
    assert [c["name"] for c in (await client.get("/congresses?topic=meta", headers=h)).json()] == ["Soon"]
    assert [c["name"] for c in (await client.get("/congresses?deadline_within_days=30", headers=h)).json()] == ["Soon"]


async def test_watched_events_lead_the_radar(client, world, session_maker):
    await _seed(session_maker)
    _, h = await world.user("me@x.org")
    later = next(c for c in (await client.get("/congresses", headers=h)).json() if c["name"] == "Later")
    assert (await client.put(f"/congresses/{later['id']}/watch", headers=h)).status_code == 204
    assert (await client.put(f"/congresses/{later['id']}/watch", headers=h)).status_code == 204  # idempotent
    r = (await client.get("/congresses/radar?horizon_days=365", headers=h)).json()
    assert [c["name"] for c in r] == ["Later", "Soon"] and r[0]["watching"]
    assert (await client.delete(f"/congresses/{later['id']}/watch", headers=h)).status_code == 204


async def test_only_admins_edit_the_list(client, world, monkeypatch):
    _, h = await world.user("plain@x.org")
    body = {"name": "New Congress", "official_url": "https://example.org/congress"}
    assert (await client.post("/congresses", json=body, headers=h)).status_code == 403
    monkeypatch.setattr(settings, "admin_emails", ["plain@x.org"])
    r = await client.post("/congresses", json=body, headers=h)
    assert r.status_code == 201 and r.json()["status"] == "to_verify"
    assert (await client.post("/congresses", json={**body, "official_url": "not a url"}, headers=h)).status_code == 422


def test_shipped_seed_file_is_well_formed_and_honest():
    entries = json.loads((Path(__file__).parent.parent / "data" / "congresses.json").read_text(encoding="utf-8"))
    assert entries
    for e in entries:
        c = _clean(e)
        assert c["official_url"].startswith("https://")
        if c["status"] == "confirmed":
            assert c["verified_at"], f"{c['name']}: confirmed entries need a verification date"
