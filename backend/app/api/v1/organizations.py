"""
Organization workspace endpoints.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User, Organization, OrganizationMember

router = APIRouter(prefix="/organizations", tags=["Organizations"])


# ─── Schemas ──────────────────────────────────────────────────────────────────

class CreateOrgRequest(BaseModel):
    name: str
    description: str | None = None
    website: str | None = None


class OrgResponse(BaseModel):
    id: str
    name: str
    description: str | None
    website: str | None
    created_at: str

    model_config = {"from_attributes": True}


# ─── Endpoints ────────────────────────────────────────────────────────────────

@router.post("", response_model=OrgResponse, status_code=status.HTTP_201_CREATED)
async def create_organization(
    payload: CreateOrgRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    org = Organization(
        name=payload.name.strip(),
        description=payload.description,
        website=payload.website,
    )
    db.add(org)
    await db.flush()

    # Creator becomes admin
    membership = OrganizationMember(
        organization_id=org.id,
        user_id=current_user.id,
        role="admin",
    )
    db.add(membership)
    await db.commit()
    await db.refresh(org)

    return OrgResponse(
        id=org.id,
        name=org.name,
        description=org.description,
        website=org.website,
        created_at=org.created_at.isoformat(),
    )


@router.get("", response_model=list[OrgResponse])
async def list_organizations(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Organization)
        .join(OrganizationMember, OrganizationMember.organization_id == Organization.id)
        .where(OrganizationMember.user_id == current_user.id)
    )
    orgs = result.scalars().all()
    return [
        OrgResponse(
            id=o.id,
            name=o.name,
            description=o.description,
            website=o.website,
            created_at=o.created_at.isoformat(),
        )
        for o in orgs
    ]


@router.get("/{organization_id}", response_model=OrgResponse)
async def get_organization(
    organization_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Organization).where(Organization.id == organization_id)
    )
    org = result.scalar_one_or_none()
    if org is None:
        raise HTTPException(status_code=404, detail="Organization not found.")

    # Verify membership
    member = await db.execute(
        select(OrganizationMember).where(
            OrganizationMember.organization_id == organization_id,
            OrganizationMember.user_id == current_user.id,
        )
    )
    if member.scalar_one_or_none() is None:
        raise HTTPException(status_code=403, detail="Access denied.")

    return OrgResponse(
        id=org.id,
        name=org.name,
        description=org.description,
        website=org.website,
        created_at=org.created_at.isoformat(),
    )
