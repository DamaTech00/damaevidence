"""
Encryption for secrets users hand to Dama (AI provider keys).

Keys are encrypted with Fernet (AES-128-CBC + HMAC-SHA256) under
DATA_ENCRYPTION_KEY, a key kept separate from the database. A database dump on
its own therefore does not reveal anyone's provider key.

In development, when DATA_ENCRYPTION_KEY is unset, a key is derived from
SECRET_KEY so the feature works out of the box. Outside development a missing
key is an error: the server refuses to store a provider key it cannot protect.
"""

import base64
import hashlib

from cryptography.fernet import Fernet, InvalidToken

from app.config import settings


class EncryptionUnavailable(RuntimeError):
    pass


def _fernet() -> Fernet:
    key = settings.data_encryption_key
    if key:
        return Fernet(key.encode("utf-8"))
    if settings.is_dev:
        digest = hashlib.sha256(("dev-fernet:" + settings.secret_key).encode("utf-8")).digest()
        return Fernet(base64.urlsafe_b64encode(digest))
    raise EncryptionUnavailable(
        "DATA_ENCRYPTION_KEY is not set; refusing to store provider keys unencrypted"
    )


def encrypt(plaintext: str) -> str:
    return _fernet().encrypt(plaintext.encode("utf-8")).decode("ascii")


def decrypt(ciphertext: str) -> str:
    try:
        return _fernet().decrypt(ciphertext.encode("ascii")).decode("utf-8")
    except InvalidToken as exc:
        raise EncryptionUnavailable(
            "Stored key cannot be decrypted (was DATA_ENCRYPTION_KEY changed?)"
        ) from exc
