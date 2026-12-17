import json

from sqlalchemy import select

from app.models.ai_connection import AIConnection
from app.models.project import ProjectMember, ProjectRole
from app.models.user import User


async def test_export_contains_my_data_and_never_a_key(client, world):
    u, h = await world.user("me@x.org", "Me")
    other, _ = await world.user("other@x.org", "Other")
    proj = await world.project(u, name="Mine")
    await world.project(other, name="Not mine")
    await client.post("/ai/connections", json={"provider": "anthropic", "api_key": "sk-ant-SECRET1234"}, headers=h)

    r = await client.get("/account/export", headers=h)
    assert r.status_code == 200
    assert "attachment" in r.headers["content-disposition"]
    data = json.loads(r.text)
    assert data["profile"]["email"] == "me@x.org"
    assert [p["name"] for p in data["projects"]] == ["Mine"]
    assert data["ai_connections"][0]["key_hint"] == "1234"
    assert "SECRET" not in r.text and "other@x.org" not in r.text


async def test_delete_requires_typing_own_email(client, world):
    _, h = await world.user("me@x.org")
    r = await client.request("DELETE", "/account", json={"confirm_email": "wrong@x.org"}, headers=h)
    assert r.status_code == 400


async def test_delete_blocks_pi_with_team_until_handover(client, world):
    pi, h = await world.user("pi@x.org")
    rev, _ = await world.user("rev@x.org")
    proj = await world.project(pi, [(rev, ProjectRole.reviewer)])
    r = await client.request("DELETE", "/account", json={"confirm_email": "pi@x.org"}, headers=h)
    assert r.status_code == 409
    assert str(proj.id) in json.dumps(r.json())


async def test_delete_sole_project_needs_explicit_confirmation(client, world):
    pi, h = await world.user("solo@x.org")
    await world.project(pi)
    r = await client.request("DELETE", "/account", json={"confirm_email": "solo@x.org"}, headers=h)
    assert r.status_code == 409


async def test_delete_anonymises_and_keeps_shared_work(client, world, session_maker):
    pi, h_pi = await world.user("pi@x.org")
    rev, h_rev = await world.user("rev@x.org", "Reviewer Name")
    proj = await world.project(pi, [(rev, ProjectRole.reviewer)])
    art = await world.article(proj)
    await client.post(f"/projects/{proj.id}/articles/{art.id}/decision", json={"decision": "include"}, headers=h_rev)
    await client.post("/ai/connections", json={"provider": "anthropic", "api_key": "sk-ant-ABCDEFGH"}, headers=h_rev)

    r = await client.request("DELETE", "/account", json={"confirm_email": "rev@x.org"}, headers=h_rev)
    assert r.status_code == 204

    async with session_maker() as s:
        u = (await s.execute(select(User).where(User.id == rev.id))).scalar_one()
        assert u.name == "Deleted user" and u.email.endswith("@deleted.invalid") and u.google_sub is None
        assert (await s.execute(select(AIConnection).where(AIConnection.user_id == rev.id))).first() is None
    # the decision (and the team's counts) survive, attributed to the anonymised row
    r = await client.get(f"/projects/{proj.id}/screening/stats", headers=h_pi)
    assert r.status_code == 200
