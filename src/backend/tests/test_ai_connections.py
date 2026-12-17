import pytest
from sqlalchemy import select

from app.config import settings
from app.models.ai_connection import AIConnection
from app.services import crypto, llm


async def test_key_is_encrypted_and_never_returned(client, world, session_maker):
    u, h = await world.user("me@x.org")
    r = await client.post("/ai/connections", json={"provider": "anthropic", "api_key": "sk-ant-api03-VERYSECRET9999"}, headers=h)
    assert r.status_code == 201, r.text
    body = r.json()
    assert body["key_saved"] and body["key_hint"] == "9999" and "VERYSECRET" not in r.text
    assert (await client.get("/ai/connections", headers=h)).text.count("VERYSECRET") == 0
    async with session_maker() as s:
        row = (await s.execute(select(AIConnection))).scalar_one()
        assert "VERYSECRET" not in row.key_ciphertext
        assert crypto.decrypt(row.key_ciphertext) == "sk-ant-api03-VERYSECRET9999"


async def test_validation(client, world):
    _, h = await world.user("me@x.org")
    assert (await client.post("/ai/connections", json={"provider": "nope", "api_key": "k"}, headers=h)).status_code == 422
    assert (await client.post("/ai/connections", json={"provider": "openai", "api_key": "sk-x"}, headers=h)).status_code == 422  # model missing
    assert (await client.post("/ai/connections", json={"provider": "anthropic"}, headers=h)).status_code == 422  # key missing
    assert (await client.post("/ai/connections", json={"provider": "anthropic", "api_key": "has space"}, headers=h)).status_code == 422
    ok = await client.post("/ai/connections", json={"provider": "xai", "api_key": "xai-123456", "model": "some-model"}, headers=h)
    assert ok.status_code == 201


async def test_connections_are_private_to_their_owner(client, world):
    _, h1 = await world.user("a@x.org")
    _, h2 = await world.user("b@x.org")
    cid = (await client.post("/ai/connections", json={"provider": "anthropic", "api_key": "sk-ant-aaaaaaaa"}, headers=h1)).json()["id"]
    assert (await client.get("/ai/connections", headers=h2)).json() == []
    assert (await client.delete(f"/ai/connections/{cid}", headers=h2)).status_code == 404
    assert (await client.post(f"/ai/connections/{cid}/test", headers=h2)).status_code == 404


async def test_first_connection_is_default_and_default_can_move(client, world):
    _, h = await world.user("me@x.org")
    a = (await client.post("/ai/connections", json={"provider": "anthropic", "api_key": "sk-ant-aaaaaaaa"}, headers=h)).json()
    b = (await client.post("/ai/connections", json={"provider": "xai", "api_key": "xai-bbbbbbbb", "model": "m"}, headers=h)).json()
    assert a["is_default"] and not b["is_default"]
    await client.patch(f"/ai/connections/{b['id']}/default", headers=h)
    got = {c["provider"]: c["is_default"] for c in (await client.get("/ai/connections", headers=h)).json()}
    assert got == {"anthropic": False, "xai": True}


async def test_connection_test_calls_the_provider(client, world, monkeypatch):
    _, h = await world.user("me@x.org")
    cid = (await client.post("/ai/connections", json={"provider": "anthropic", "api_key": "sk-ant-aaaaaaaa"}, headers=h)).json()["id"]
    seen = {}

    async def fake(self, prompt, *, system=None, max_tokens=800):
        seen["key"], seen["model"] = self.api_key, self.model
        return llm.LLMResult("ok", 3, self.provider, self.model)

    monkeypatch.setattr(llm.LLMClient, "complete", fake)
    r = await client.post(f"/ai/connections/{cid}/test", headers=h)
    assert r.status_code == 200 and r.json()["ok"]
    assert seen["key"] == "sk-ant-aaaaaaaa" and seen["model"] == settings.anthropic_model_fast


async def test_provider_failure_is_reported_without_the_key(client, world, monkeypatch):
    _, h = await world.user("me@x.org")
    cid = (await client.post("/ai/connections", json={"provider": "anthropic", "api_key": "sk-ant-LEAKCHECK"}, headers=h)).json()["id"]

    async def boom(self, prompt, *, system=None, max_tokens=800):
        raise llm.LLMError("Anthropic (Claude): key rejected (HTTP 401)")

    monkeypatch.setattr(llm.LLMClient, "complete", boom)
    r = await client.post(f"/ai/connections/{cid}/test", headers=h)
    assert r.status_code == 502 and "LEAKCHECK" not in r.text


def test_ssrf_guard_blocks_private_endpoints_in_production(monkeypatch):
    monkeypatch.setattr(settings, "app_env", "production")
    monkeypatch.setattr(settings, "allow_local_ai_endpoints", False)
    for url in ("http://169.254.169.254/latest/meta-data", "https://127.0.0.1:8000/v1", "http://localhost:11434/v1",
                "https://user:pw@api.example.com/v1", "ftp://example.com"):
        with pytest.raises(llm.LLMError):
            llm.validate_base_url(url, "custom")


def test_local_endpoints_allowed_in_development(monkeypatch):
    monkeypatch.setattr(settings, "app_env", "development")
    assert llm.validate_base_url("http://localhost:11434/v1/", "ollama") == "http://localhost:11434/v1"


def test_missing_encryption_key_is_an_error_outside_development(monkeypatch):
    monkeypatch.setattr(settings, "app_env", "production")
    monkeypatch.setattr(settings, "data_encryption_key", "")
    with pytest.raises(crypto.EncryptionUnavailable):
        crypto.encrypt("sk-x")


async def test_conflict_analysis_uses_the_users_own_model(client, world, monkeypatch):
    from app.models.decision import Decision, DecisionValue
    pi, h_pi = await world.user("pi@x.org")
    rev, h_rev = await world.user("rev@x.org")
    from app.models.project import ProjectRole
    proj = await world.project(pi, [(rev, ProjectRole.reviewer)])
    art = await world.article(proj)
    for hdr, dec in ((h_pi, "include"), (h_rev, "exclude")):
        body = {"decision": dec, **({"exclusion_reason": "Wrong population"} if dec == "exclude" else {})}
        assert (await client.post(f"/projects/{proj.id}/articles/{art.id}/decision", json=body, headers=hdr)).status_code == 201

    # offline first: no connection and no server key -> local summary, nothing sent anywhere
    monkeypatch.setattr(settings, "anthropic_api_key", "")
    r = await client.get(f"/projects/{proj.id}/conflicts/{art.id}/ai-analysis", headers=h_pi)
    assert r.status_code == 200 and "Offline" in r.json()["analysis"]

    await client.post("/ai/connections", json={"provider": "xai", "api_key": "xai-12345678", "model": "grok-test"}, headers=h_pi)

    async def fake(self, prompt, *, system=None, max_tokens=800):
        assert "Wrong population" in prompt
        return llm.LLMResult("They weighed the population criterion differently.", 42, self.provider, self.model)

    monkeypatch.setattr(llm.LLMClient, "complete", fake)
    r = await client.get(f"/projects/{proj.id}/conflicts/{art.id}/ai-analysis", headers=h_pi)
    assert r.status_code == 200
    assert r.json()["provider"] == "xai" and r.json()["model"] == "grok-test"
