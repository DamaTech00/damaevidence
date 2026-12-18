"""
Short-lived signed links for full-text images.

An <img> tag cannot send an Authorization header, so these images used to be
served with no authentication at all, guarded only by an unguessable article
id. A figure from an unpublished paper is exactly the sort of thing that should
not be reachable by anyone holding a leaked URL. The API now hands out each
image link with an HMAC bound to that one file and an expiry time, minted only
for members who just fetched the document.
"""

import hashlib
import hmac
import re
import time
import uuid

from app.config import settings

_IMG_URL = re.compile(
    r"(?P<url>(?:https?://[^\s)\"']+)?/api/fulltext/(?P<aid>[0-9a-fA-F-]{36})/images/(?P<fn>[^\s)?\"']+))(?:\?t=[^\s)\"']*)?"
)


def _mac(article_id: uuid.UUID | str, filename: str, exp: int) -> str:
    msg = f"img:{article_id}:{filename}:{exp}".encode("utf-8")
    return hmac.new(settings.secret_key.encode("utf-8"), msg, hashlib.sha256).hexdigest()[:43]


def sign_image(article_id: uuid.UUID | str, filename: str, ttl: int | None = None) -> str:
    exp = int(time.time()) + (ttl if ttl is not None else settings.signed_url_ttl_seconds)
    return f"{exp}.{_mac(article_id, filename, exp)}"


def verify_image(article_id: uuid.UUID | str, filename: str, token: str) -> bool:
    try:
        exp_s, mac = token.split(".", 1)
        exp = int(exp_s)
    except (ValueError, AttributeError):
        return False
    if exp < int(time.time()):
        return False
    return hmac.compare_digest(mac, _mac(article_id, filename, exp))


def sign_markdown_images(markdown: str | None) -> str | None:
    """Append a fresh signature to every full-text image link in a markdown body."""
    if not markdown:
        return markdown

    def repl(m: re.Match) -> str:
        return f"{m.group('url')}?t={sign_image(m.group('aid'), m.group('fn'))}"

    return _IMG_URL.sub(repl, markdown)
