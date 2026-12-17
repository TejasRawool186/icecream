"""
Clerk JWT verification for FastAPI.

Clerk issues RS256 JWTs. We verify them against Clerk's JWKS endpoint:
  https://api.clerk.com/v1/jwks  (global)
  or via the well-known endpoint on your Clerk frontend API domain.

The token sub claim is the Clerk user ID (e.g. "user_2abc123").
"""

from __future__ import annotations
import httpx
from functools import lru_cache
from jose import JWTError, jwt
from app.core.config import get_settings

settings = get_settings()


@lru_cache(maxsize=1)
def _get_jwks() -> dict:
    """Fetch Clerk's public JWKS (cached). Used to verify RS256 tokens."""
    if settings.clerk_jwks_url:
        url = settings.clerk_jwks_url
    else:
        # Derive from publishable key: pk_live_xxx or pk_test_xxx
        # Clerk JWKS is always at https://<frontend-api>/v1/jwks
        # For development: https://clerk.dev.clerkapis.com/v1/jwks
        url = "https://api.clerk.com/v1/jwks"

    resp = httpx.get(url, timeout=10)
    resp.raise_for_status()
    return resp.json()


def verify_clerk_token(token: str) -> str:
    """
    Verify a Clerk JWT and return the subject (user ID).
    Raises JWTError on any verification failure.
    """
    jwks = _get_jwks()

    unverified_header = jwt.get_unverified_header(token)

    rsa_key = {}
    for key in jwks.get("keys", []):
        if key.get("kid") == unverified_header.get("kid"):
            rsa_key = {
                "kty": key["kty"],
                "kid": key["kid"],
                "use": key.get("use", "sig"),
                "n":   key["n"],
                "e":   key["e"],
            }
            break

    if not rsa_key:
        raise JWTError("Unable to find appropriate key in Clerk JWKS.")

    payload = jwt.decode(
        token,
        rsa_key,
        algorithms=["RS256"],
        options={"verify_aud": False},  # Clerk tokens don't require audience claim
    )

    sub = payload.get("sub", "")
    if not sub:
        raise JWTError("Token missing sub claim.")

    return sub  # e.g. "user_2abc123def456"


def decode_access_token(token: str) -> str:
    """
    Unified token decoder.
    Uses Clerk RS256 verification when CLERK_JWKS_URL is configured.
    Falls back to legacy HS256 for local dev without Clerk.
    """
    if settings.clerk_jwks_url or settings.clerk_secret_key:
        return verify_clerk_token(token)

    # Legacy HS256 fallback (local dev without any auth provider)
    from jose import jwt as jose_jwt
    payload = jose_jwt.decode(token, "dev-secret-change-before-prod", algorithms=["HS256"])
    sub = payload.get("sub")
    if sub is None:
        raise JWTError("Missing subject claim")
    return sub
