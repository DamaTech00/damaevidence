"""Who can touch a project: members yes, strangers no, observers read-only."""

import uuid

from app.models.project import ProjectRole


async def test_health(client):
    r = await client.get("/health")
    assert r.status_code == 200


async def test_unauthenticated_requests_are_rejected(client):
    pid = uuid.uuid4()
    for path in (f"/projects/{pid}/articles", f"/projects/{pid}/screening/stats"):
        assert (await client.get(path)).status_code == 401


async def test_stranger_gets_404_everywhere(client, world):
    owner, _ = await world.user("owner@x.org")
    stranger, h_stranger = await world.user("stranger@x.org")
    proj = await world.project(owner)
    art = await world.article(proj)
    p, a = proj.id, art.id

    gets = [
        f"/projects/{p}/articles",
        f"/projects/{p}/articles/{a}",
        f"/projects/{p}/screening/stats",
        f"/projects/{p}/screening/next",
        f"/projects/{p}/prisma",
        f"/projects/{p}/fulltext",
    ]
    for path in gets:
        r = await client.get(path, headers=h_stranger)
        assert r.status_code == 404, f"{path} leaked to a non-member ({r.status_code})"

    r = await client.post(f"/projects/{p}/articles/{a}/decision", json={"decision": "include"}, headers=h_stranger)
    assert r.status_code == 404
    r = await client.post(f"/projects/{p}/import", files={"files": ("x.ris", b"TY  - JOUR\nER  - \n")}, headers=h_stranger)
    assert r.status_code == 404


async def test_member_can_read_and_decide(client, world):
    owner, h_owner = await world.user("owner@x.org")
    rev, h_rev = await world.user("rev@x.org")
    proj = await world.project(owner, [(rev, ProjectRole.reviewer)])
    art = await world.article(proj)

    assert (await client.get(f"/projects/{proj.id}/articles", headers=h_rev)).status_code == 200
    r = await client.post(f"/projects/{proj.id}/articles/{art.id}/decision", json={"decision": "include"}, headers=h_rev)
    assert r.status_code == 201, r.text


async def test_observer_is_read_only(client, world):
    owner, _ = await world.user("owner@x.org")
    obs, h_obs = await world.user("obs@x.org")
    proj = await world.project(owner, [(obs, ProjectRole.observer)])
    art = await world.article(proj)

    assert (await client.get(f"/projects/{proj.id}/articles", headers=h_obs)).status_code == 200
    assert (await client.get(f"/projects/{proj.id}/screening/stats", headers=h_obs)).status_code == 200
    r = await client.post(f"/projects/{proj.id}/articles/{art.id}/decision", json={"decision": "include"}, headers=h_obs)
    assert r.status_code == 403
    r = await client.post(f"/projects/{proj.id}/import", files={"files": ("x.ris", b"x")}, headers=h_obs)
    assert r.status_code == 403


async def test_import_is_pi_only(client, world):
    owner, _ = await world.user("owner@x.org")
    rev, h_rev = await world.user("rev@x.org")
    proj = await world.project(owner, [(rev, ProjectRole.reviewer)])
    r = await client.post(f"/projects/{proj.id}/import", files={"files": ("x.ris", b"x")}, headers=h_rev)
    assert r.status_code == 403


async def test_article_from_another_project_is_not_reachable(client, world):
    """A member of project A must not read project B's article by pairing ids."""
    a_owner, h_a = await world.user("a@x.org")
    b_owner, _ = await world.user("b@x.org")
    proj_a = await world.project(a_owner, name="A")
    proj_b = await world.project(b_owner, name="B")
    art_b = await world.article(proj_b, "secret unpublished trial")
    r = await client.get(f"/projects/{proj_a.id}/articles/{art_b.id}", headers=h_a)
    assert r.status_code == 404
    r = await client.get(f"/projects/{proj_a.id}/conflicts/{art_b.id}/ai-analysis", headers=h_a)
    assert r.status_code == 404
