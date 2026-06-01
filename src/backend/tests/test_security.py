"""
Unit tests for JWT security utilities.
No database required.

Run with:  cd src/backend && pytest tests/test_security.py -v
"""

import uuid
import time

import pytest
from jose import JWTError

from app.core.security import (
    create_token,
    create_token_pair,
    decode_token,
    ACCESS_TOKEN_EXPIRE_MINUTES,
    REFRESH_TOKEN_EXPIRE_DAYS,
)


USER_ID = uuid.UUID("00000000-0000-0000-0000-000000000001")


def test_create_access_token_returns_string():
    token = create_token(USER_ID, "access")
    assert isinstance(token, str)
    assert len(token) > 20


def test_create_refresh_token_returns_string():
    token = create_token(USER_ID, "refresh")
    assert isinstance(token, str)


def test_decode_access_token_sub():
    token = create_token(USER_ID, "access")
    payload = decode_token(token)
    assert payload["sub"] == str(USER_ID)


def test_decode_access_token_type():
    token = create_token(USER_ID, "access")
    payload = decode_token(token)
    assert payload["type"] == "access"


def test_decode_refresh_token_type():
    token = create_token(USER_ID, "refresh")
    payload = decode_token(token)
    assert payload["type"] == "refresh"


def test_token_pair_has_both_keys():
    pair = create_token_pair(USER_ID)
    assert "access_token" in pair
    assert "refresh_token" in pair
    assert pair["token_type"] == "bearer"


def test_access_and_refresh_are_different():
    pair = create_token_pair(USER_ID)
    assert pair["access_token"] != pair["refresh_token"]


def test_tampered_token_raises():
    token = create_token(USER_ID, "access")
    tampered = token[:-4] + "XXXX"
    with pytest.raises(JWTError):
        decode_token(tampered)


def test_garbage_token_raises():
    with pytest.raises(JWTError):
        decode_token("not.a.token")


def test_different_users_get_different_tokens():
    user1 = uuid.uuid4()
    user2 = uuid.uuid4()
    t1 = create_token(user1, "access")
    t2 = create_token(user2, "access")
    assert t1 != t2
    assert decode_token(t1)["sub"] == str(user1)
    assert decode_token(t2)["sub"] == str(user2)
