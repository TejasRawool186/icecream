"""
Clerk JWT verification and local upload token signing for FastAPI.

Clerk session tokens are RS256 JWTs verified against Clerk's JWKS endpoint.
"""

from __future__ import annotations

import hashlib
import hmac
import time
import httpx
from jose import JWTError, jwt
from app.core.config import get_settings

settings = get_settings()

_JWKS_CACHE: dict[str, object] = {"data": None, "fetched_at": 0.0}
_JWKS_TTL_SECONDS = 300.0


def _get_jwks() -> dict | None:
    """Fetch Clerk's public JWKS with a 5-minute TTL cache. Returns None if unreachable."""
    if not settings.clerk_jwks_url:
        return None
    now = time.monotonic()
    cached = _JWKS_CACHE.get("data")
    fetched_at = float(_JWKS_CACHE.get("fetched_at") or 0.0)
    if cached is not None and (now - fetched_at) < _JWKS_TTL_SECONDS:
        return cached  # type: ignore[return-value]
    try:
        resp = httpx.get(settings.clerk_jwks_url, timeout=5)
        resp.raise_for_status()
        data = resp.json()
        _JWKS_CACHE["data"] = data
        _JWKS_CACHE["fetched_at"] = now
        return data
    except Exception:
        return cached  # type: ignore[return-value]


def verify_clerk_token(token: str) -> str:
    """
    Verify a Clerk JWT and return the subject (user ID).

    When JWKS is available, RS256 signature and expiration are strictly enforced
    in all environments. Unverified decode is only permitted in local development
    when JWKS is not configured or unreachable.
    """
    jwks = _get_jwks()

    if jwks:
        unverified_header = jwt.get_unverified_header(token)
        rsa_key = {}
        for key in jwks.get("keys", []):
            if key.get("kid") == unverified_header.get("kid"):
                rsa_key = {
                    "kty": key["kty"],
                    "kid": key["kid"],
                    "use": key.get("use", "sig"),
                    "n": key["n"],
                    "e": key["e"],
                }
                break

        if not rsa_key:
            raise JWTError("Matching JWKS key not found for token.")

        payload = jwt.decode(
            token,
            rsa_key,
            algorithms=["RS256"],
            options={"verify_aud": False},
        )
        sub = payload.get("sub", "")
        if not sub:
            raise JWTError("Token missing sub claim.")
        return sub

    # JWKS not configured or unreachable — only allowed in development
    if settings.app_env == "development":
        payload = jwt.decode(
            token,
            key="",
            algorithms=["RS256"],
            options={
                "verify_signature": False,
                "verify_aud": False,
            },
        )
        sub = payload.get("sub", "")
        if not sub:
            raise JWTError("Token missing sub claim.")
        return sub

    raise JWTError("JWKS verification failed and not in development mode.")


def decode_access_token(token: str) -> str:
    """
    Unified token decoder.
    Uses Clerk verification when clerk keys are configured.
    Falls back to legacy HS256 for local dev without any auth provider.
    """
    if settings.clerk_secret_key or settings.clerk_jwks_url:
        return verify_clerk_token(token)

    from jose import jwt as jose_jwt

    payload = jose_jwt.decode(
        token, "dev-secret-change-before-prod", algorithms=["HS256"]
    )
    sub = payload.get("sub")
    if sub is None:
        raise JWTError("Missing subject claim")
    return sub


def _upload_secret() -> bytes:
    secret = settings.local_upload_secret or settings.clerk_secret_key or "dev-upload-secret"
    return secret.encode("utf-8")


def sign_local_upload_token(storage_key: str, expires_in: int = 900) -> str:
    """Create an HMAC-SHA256 signed token authorizing a single local upload key."""
    exp = int(time.time()) + expires_in
    msg = f"{storage_key}:{exp}".encode("utf-8")
    sig = hmac.new(_upload_secret(), msg, hashlib.sha256).hexdigest()
    return f"{exp}.{sig}"


def verify_local_upload_token(storage_key: str, token: str | None) -> bool:
    """Verify an HMAC-SHA256 local upload token and its expiration."""
    if not token or "." not in token:
        return False
    exp_str, sig = token.split(".", 1)
    try:
        exp = int(exp_str)
    except ValueError:
        return False
    if exp < int(time.time()):
        return False
    msg = f"{storage_key}:{exp}".encode("utf-8")
    expected = hmac.new(_upload_secret(), msg, hashlib.sha256).hexdigest()
    return hmac.compare_digest(sig, expected)
