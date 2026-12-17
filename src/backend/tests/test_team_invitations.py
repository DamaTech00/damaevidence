"""Invite-only sign-in + project invitations."""

from sqlalchemy import select

from app.models.project import ProjectMember, ProjectRole
from app.models.user import User


async def _request_link(client, email):
    r = await client.post("/auth/magic-link/request", json={"email": email})
    assert r.status_code == 200, r.text
    return r.json().get("dev_link")


async def test_uninvited_stranger_gets_no_link(client):
    assert await _request_link(client, "nobody@x.org") is None


async def test_invited_newcomer_can_sign_in_and_lands_in_the_project(client, world, session_maker):
    pi, h_pi = await world.user("pi@x.org", "Prof PI")
    proj = await world.project(pi, name="Statins review")

    r = await client.post(f"/projects/{proj.id}/invitations", json={"email": "New.Person@X.org", "role": "reviewer"}, headers=h_pi)
    assert r.status_code == 201, r.text

    link = await _request_link(client, "new.person@x.org")
    assert link, "an invited address must be allowed to request a sign-in link"
    token = link.split("token=")[1]
    r = await client.post("/auth/magic-link/verify", json={"token": token})
    assert r.status_code == 200, r.text

    async with session_maker() as s:
        u = (await s.execute(select(User).where(User.email == "new.person@x.org"))).scalar_one()
        m = (await s.execute(select(ProjectMember).where(ProjectMember.user_id == u.id))).scalar_one()
        assert m.project_id == proj.id and m.role == ProjectRole.reviewer


async def test_revoked_invitation_stops_working(client, world):
    pi, h_pi = await world.user("pi@x.org")
    proj = await world.project(pi)
    await client.post(f"/projects/{proj.id}/invitations", json={"email": "late@x.org"}, headers=h_pi)
    lst = (await client.get(f"/projects/{proj.id}/invitations", headers=h_pi)).json()
    assert [i["email"] for i in lst] == ["late@x.org"]
    assert (await client.delete(f"/projects/{proj.id}/invitations/{lst[0]['id']}", headers=h_pi)).status_code == 204
    assert await _request_link(client, "late@x.org") is None


async def test_only_pi_can_invite_and_cannot_invite_a_pi(client, world):
    pi, h_pi = await world.user("pi@x.org")
    rev, h_rev = await world.user("rev@x.org")
    proj = await world.project(pi, [(rev, ProjectRole.reviewer)])
    assert (await client.post(f"/projects/{proj.id}/invitations", json={"email": "a@x.org"}, headers=h_rev)).status_code == 403
    assert (await client.post(f"/projects/{proj.id}/invitations", json={"email": "a@x.org", "role": "pi"}, headers=h_pi)).status_code == 422


async def test_inviting_existing_user_adds_them_and_looks_identical(client, world, session_maker):
    pi, h_pi = await world.user("pi@x.org")
    known, _ = await world.user("known@x.org")
    proj = await world.project(pi)
    a = await client.post(f"/projects/{proj.id}/invitations", json={"email": "known@x.org"}, headers=h_pi)
    b = await client.post(f"/projects/{proj.id}/invitations", json={"email": "unknown@x.org"}, headers=h_pi)
    assert a.status_code == b.status_code == 201
    assert a.json()["status"] == b.json()["status"] == "ok"
    async with session_maker() as s:
        rows = (await s.execute(select(ProjectMember).where(ProjectMember.user_id == known.id))).scalars().all()
        assert len(rows) == 1
