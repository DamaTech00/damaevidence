import time
import uuid

import pytest

from app.config import Settings
from app.core import signing


def test_signed_image_roundtrip_and_binding():
    aid = uuid.uuid4()
    tok = signing.sign_image(aid, "p1_0.png")
    assert signing.verify_image(aid, "p1_0.png", tok)
    assert not signing.verify_image(aid, "other.png", tok)          # bound to the file
    assert not signing.verify_image(uuid.uuid4(), "p1_0.png", tok)  # bound to the article
    assert not signing.verify_image(aid, "p1_0.png", tok[:-2] + "00")  # tampered
    assert not signing.verify_image(aid, "p1_0.png", "")
    assert not signing.verify_image(aid, "p1_0.png", "garbage")


def test_expired_image_token_is_rejected():
    aid = uuid.uuid4()
    tok = signing.sign_image(aid, "f.png", ttl=-5)
    assert not signing.verify_image(aid, "f.png", tok)


def test_markdown_links_get_fresh_signatures():
    aid = uuid.uuid4()
    md = f"text ![fig](http://api/api/fulltext/{aid}/images/p1_0.png) and ![x](/api/fulltext/{aid}/images/p2_1.jpg?t=old)"
    out = signing.sign_markdown_images(md)
    assert out.count("?t=") == 2 and "?t=old" not in out
    assert signing.sign_markdown_images(None) is None


async def test_image_endpoint_requires_a_valid_token(client):
    aid = uuid.uuid4()
    assert (await client.get(f"/api/fulltext/{aid}/images/a.png")).status_code == 403
    tok = signing.sign_image(aid, "a.png")
    # valid signature, but the file does not exist -> 404, not a 500 or a path leak
    assert (await client.get(f"/api/fulltext/{aid}/images/a.png?t={tok}")).status_code == 404


def test_production_refuses_development_defaults():
    # Ignore CI's test DATABASE_URL and verify the development default itself.
    s = Settings(
        app_env="production",
        database_url="postgresql+asyncpg://dama:dama_dev@localhost:5432/dama",
    )
    problems = s.production_problems()
    assert any("SECRET_KEY" in p for p in problems)
    assert any("DATABASE_URL" in p for p in problems)
    ok = Settings(
        app_env="production", secret_key="x" * 40, database_url="postgresql+asyncpg://u:p@db:5432/prod",
        allowed_origins=["https://dama.example.org"],
    )
    assert ok.production_problems() == []
