"""
FastAPI dependencies — Clerk JWT verification + user upsert.

Flow:
  1. Extract Bearer token from Authorization header
  2. Verify against Clerk JWKS (RS256)
  3. Look up local User row by clerk_id (stored in auth0_id column)
  4. If not found, create it (first login auto-provision)
"""

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import JWTError
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import decode_access_token
from app.models.user import User

bearer_scheme = HTTPBearer()


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    """
    Verify the Clerk JWT and return the local User row.
    Auto-creates the user on first login.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        # clerk_id is the sub claim e.g. "user_2abc123"
        clerk_id = decode_access_token(credentials.credentials)
    except JWTError as exc:
        import logging
        logging.getLogger("icecream").error(
            "JWT decode failed: %s | token_prefix: %s",
            str(exc),
            credentials.credentials[:40] if credentials.credentials else "empty"
        )
        raise credentials_exception

    # Look up by clerk_id (stored in auth0_id for backwards compat)
    result = await db.execute(
        select(User).where(User.auth0_id == clerk_id)
    )
    user = result.scalar_one_or_none()

    if user is None:
        # First login — auto-provision local user row
        try:
            from jose import jwt as jose_jwt
            payload = jose_jwt.get_unverified_claims(credentials.credentials)
            # Clerk puts email in different claims depending on session type
            email = (
                payload.get("email")
                or f"{clerk_id}@clerk.user"
            )
            # Clerk may put name in various claims
            name = (
                payload.get("name")
                or payload.get("first_name", "")
                or email.split("@")[0]
            )
            picture = payload.get("image_url") or payload.get("picture")
        except Exception:
            email = f"{clerk_id}@clerk.user"
            name = "User"
            picture = None

        user = User(
            auth0_id=clerk_id,  # reusing column for Clerk ID
            name=name,
            email=email,
            picture=picture,
        )
        db.add(user)
        try:
            await db.commit()
            await db.refresh(user)
        except Exception:
            await db.rollback()
            # Race condition — another request created it first
            result = await db.execute(
                select(User).where(User.auth0_id == clerk_id)
            )
            user = result.scalar_one_or_none()
            if user is None:
                raise credentials_exception

    return user
