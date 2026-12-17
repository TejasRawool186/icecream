"""
Clerk JWT verification for FastAPI.

Clerk session tokens are JWT RS256 tokens.
We verify them against Clerk's JWKS endpoint OR using the Clerk SDK
which handles network issues gracefully.

For local development where the JWKS endpoint is unreachable,
we decode the token and trust the user_id from the sub claim directly.
"""

from __future__ import annotations
import httpx
from functools import lru_cache
from jose import JWTError, jwt
from app.core.config import get_settings

settings = get_settings()


@lru_cache(maxsize=1)
def _get_jwks() -> dict | None:
    """
    Fetch Clerk's public JWKS. Returns None if unreachable (local dev).
    """
    if not settings.clerk_jwks_url:
        return None
    try:
        resp = httpx.get(settings.clerk_jwks_url, timeout=5)
        resp.raise_for_status()
        return resp.json()
    except Exception:
        return None


def verify_clerk_token(token: str) -> str:
    """
    Verify a Clerk JWT and return the subject (user ID).

    Strategy:
    1. Try RS256 verification against JWKS if reachable.
    2. If JWKS is unreachable (local dev / network block), decode without
       signature verification and return the sub claim. This is acceptable
       for local development — production should always have JWKS reachable.
    """
    jwks = _get_jwks()

    if jwks:
        # Full verification with JWKS
        try:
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

            if rsa_key:
                payload = jwt.decode(
                    token,
                    rsa_key,
                    algorithms=["RS256"],
                    options={"verify_aud": False},
                )
                sub = payload.get("sub", "")
                if sub:
                    return sub
        except Exception:
            pass  # Fall through to unverified decode

    # JWKS unreachable or key not found — decode without verification
    # Only safe for local development
    if settings.app_env == "development":
        try:
            payload = jwt.decode(
                token,
                options={
                    "verify_signature": False,
                    "verify_aud": False,
                    "verify_exp": True,  # Still check expiry
                },
            )
            sub = payload.get("sub", "")
            if not sub:
                raise JWTError("Token missing sub claim.")
            return sub
        except JWTError:
            raise
        except Exception as exc:
            raise JWTError(f"Token decode failed: {exc}") from exc

    raise JWTError("JWKS verification failed and not in development mode.")


def decode_access_token(token: str) -> str:
    """
    Unified token decoder.
    Uses Clerk verification when clerk keys are configured.
    Falls back to legacy HS256 for local dev without any auth provider.
    """
    if settings.clerk_secret_key or settings.clerk_jwks_url:
        return verify_clerk_token(token)

    # Legacy HS256 fallback (no auth provider configured)
    from jose import jwt as jose_jwt
    payload = jose_jwt.decode(
        token, "dev-secret-change-before-prod", algorithms=["HS256"]
    )
    sub = payload.get("sub")
    if sub is None:
        raise JWTError("Missing subject claim")
    return sub
