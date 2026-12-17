"""
Auth0 JWT verification for FastAPI.

Auth0 issues RS256 JWTs. We verify them against Auth0's JWKS endpoint.
The token sub claim is the Auth0 user ID (e.g. "auth0|abc123").

We also keep bcrypt for any legacy local passwords during transition.
"""

from __future__ import annotations
import httpx
from functools import lru_cache
from jose import JWTError, jwt
from app.core.config import get_settings

settings = get_settings()


@lru_cache(maxsize=1)
def _get_jwks() -> dict:
    """Fetch Auth0's public JWKS (cached). Used to verify RS256 tokens."""
    url = f"https://{settings.auth0_domain}/.well-known/jwks.json"
    resp = httpx.get(url, timeout=10)
    resp.raise_for_status()
    return resp.json()


def verify_auth0_token(token: str) -> str:
    """
    Verify an Auth0 JWT and return the subject (user ID).
    Raises JWTError on any verification failure.
    """
    jwks = _get_jwks()

    # Decode header to find kid
    unverified_header = jwt.get_unverified_header(token)

    # Find matching key
    rsa_key = {}
    for key in jwks.get("keys", []):
        if key.get("kid") == unverified_header.get("kid"):
            rsa_key = {
                "kty": key["kty"],
                "kid": key["kid"],
                "use": key["use"],
                "n":   key["n"],
                "e":   key["e"],
            }
            break

    if not rsa_key:
        raise JWTError("Unable to find appropriate key in JWKS.")

    audience = settings.auth0_audience or None

    payload = jwt.decode(
        token,
        rsa_key,
        algorithms=["RS256"],
        audience=audience,
        issuer=f"https://{settings.auth0_domain}/",
    )

    sub = payload.get("sub")
    if not sub:
        raise JWTError("Token missing sub claim.")

    return sub  # e.g. "auth0|6abc123def456"


def decode_access_token(token: str) -> str:
    """
    Unified token decoder.
    Tries Auth0 RS256 first. Falls back to legacy HS256 if Auth0 is not configured.
    """
    if settings.auth0_domain:
        return verify_auth0_token(token)

    # Legacy HS256 fallback (for local dev without Auth0)
    from jose import jwt as jose_jwt
    payload = jose_jwt.decode(token, "dev-secret-change-before-prod", algorithms=["HS256"])
    sub = payload.get("sub")
    if sub is None:
        raise JWTError("Missing subject claim")
    return sub
