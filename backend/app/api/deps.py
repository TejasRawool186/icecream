"""
FastAPI dependencies — Auth0 JWT verification + user upsert.

Flow:
  1. Extract Bearer token from Authorization header
  2. Verify against Auth0 JWKS (RS256)
  3. Look up local User row by auth0_id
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
    Verify the Auth0 JWT and return the local User row.
    Auto-creates the user on first login.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        auth0_id = decode_access_token(credentials.credentials)
    except JWTError as exc:
        # Distinguish unverified email from invalid token
        if "not verified" in str(exc).lower() or "email" in str(exc).lower():
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Email not verified. Please complete OTP verification.",
            )
        raise credentials_exception

    # Look up by auth0_id
    result = await db.execute(
        select(User).where(User.auth0_id == auth0_id)
    )
    user = result.scalar_one_or_none()

    if user is None:
        # First login — auto-provision local user row
        # Extract email/name from the token if available
        try:
            from jose import jwt as jose_jwt
            # Decode without verification just to read claims (already verified above)
            payload = jose_jwt.get_unverified_claims(credentials.credentials)
            email = payload.get("email", f"{auth0_id}@auth0.user")
            name = payload.get("name") or payload.get("nickname") or email.split("@")[0]
            picture = payload.get("picture")
        except Exception:
            email = f"{auth0_id.replace('|', '_')}@auth0.user"
            name = "User"
            picture = None

        user = User(
            auth0_id=auth0_id,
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
                select(User).where(User.auth0_id == auth0_id)
            )
            user = result.scalar_one_or_none()
            if user is None:
                raise credentials_exception

    return user
