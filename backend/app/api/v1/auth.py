"""
Auth endpoints — Auth0 handles login/logout/signup.
We only expose /me to return the local user profile.
"""

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.api.deps import get_current_user
from app.models.user import User

router = APIRouter(prefix="/auth", tags=["Authentication"])


class UserResponse(BaseModel):
    id: str
    auth0_id: str | None
    name: str
    email: str
    picture: str | None
    created_at: str

    model_config = {"from_attributes": True}


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    """Return the authenticated user's profile."""
    return UserResponse(
        id=current_user.id,
        auth0_id=current_user.auth0_id,
        name=current_user.name,
        email=current_user.email,
        picture=current_user.picture,
        created_at=current_user.created_at.isoformat(),
    )
