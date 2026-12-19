"""
Onboarding journey and gamification endpoints.

GET  /projects/{project_id}/journeys          — list journeys for a project
POST /projects/{project_id}/journeys          — create/auto-generate a journey
GET  /journeys/{journey_id}                   — get journey with user progress
POST /journeys/{journey_id}/progress          — mark a stage complete
GET  /projects/{project_id}/xp               — get XP + badges for current user
"""

from __future__ import annotations
import json

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.onboarding import OnboardingJourney, OnboardingProgress
from app.models.user import Project, ProjectMember, User
from app.services.xp import (
    XP_STAGE_COMPLETE,
    award_badge,
    award_xp,
    get_xp_summary,
)

router = APIRouter(tags=["Onboarding"])

# ─── Default journey stages ───────────────────────────────────────────────────

_DEFAULT_STAGES = [
    {"id": "welcome",       "title": "Welcome",              "description": "Get introduced to the project and team.", "href": "/dashboard"},
    {"id": "organisation",  "title": "Understand the Org",   "description": "Learn about the organization, mission, and structure.", "href": "/explore/organization"},
    {"id": "product",       "title": "Explore the Project",  "description": "Understand the project's purpose, features, and goals.", "href": "/explore/project"},
    {"id": "architecture",  "title": "Learn the Architecture","description": "Discover the system architecture and technology stack.", "href": "/explore/technical"},
    {"id": "codebase",      "title": "Explore the Codebase", "description": "Navigate the repository and understand the code structure.", "href": "/explore/technical"},
    {"id": "apis",          "title": "Understand the APIs",  "description": "Review API endpoints and integration patterns.", "href": "/explore/technical"},
    {"id": "setup",         "title": "Set Up Your Environment","description": "Follow the developer setup guide to get running.", "href": "/explore/setup"},
    {"id": "first_quiz",    "title": "Take Your First Quiz", "description": "Test your understanding with a knowledge quiz.", "href": "/learn"},
    {"id": "assessment",    "title": "Complete Assessment",  "description": "Complete a full knowledge assessment.", "href": "/learn"},
    {"id": "contribution",  "title": "First Contribution",   "description": "Understand the contribution workflow and make your first change.", "href": "/explore/setup"},
]

_DEVELOPER_STAGES = _DEFAULT_STAGES  # same for MVP

_PM_STAGES = [
    {"id": "welcome",       "title": "Welcome",              "description": "Get introduced to the organization.", "href": "/dashboard"},
    {"id": "organisation",  "title": "Understand the Org",   "description": "Learn about the organization, mission, and teams.", "href": "/explore/organization"},
    {"id": "product",       "title": "Explore the Product",  "description": "Understand the product, features, and business goals.", "href": "/explore/project"},
    {"id": "first_quiz",    "title": "Knowledge Check",      "description": "Test your understanding.", "href": "/learn"},
    {"id": "assessment",    "title": "Complete Assessment",  "description": "Complete a full assessment.", "href": "/learn"},
]


def _stages_for_role(role: str) -> list[dict]:
    if role == "product_manager":
        return _PM_STAGES
    return _DEFAULT_STAGES


# ─── Auth helper ──────────────────────────────────────────────────────────────

async def _require_project_member(
    project_id: str, user_id: str, db: AsyncSession
) -> None:
    result = await db.execute(
        select(ProjectMember).where(
            ProjectMember.project_id == project_id,
            ProjectMember.user_id == user_id,
        )
    )
    if result.scalar_one_or_none() is None:
        raise HTTPException(status_code=403, detail="Access denied.")


# ─── Schemas ──────────────────────────────────────────────────────────────────

class StageStatus(BaseModel):
    id: str
    title: str
    description: str
    href: str
    status: str  # "locked" | "available" | "completed"
    is_current: bool


class JourneyResponse(BaseModel):
    id: str
    project_id: str
    name: str
    target_role: str
    total_stages: int
    completed_stages: int
    progress_percentage: float
    stages: list[StageStatus]


class CreateJourneyRequest(BaseModel):
    name: str = "My Onboarding Journey"
    target_role: str = "general"


class MarkStageRequest(BaseModel):
    stage_id: str


class XPResponse(BaseModel):
    total_xp: int
    level: int
    level_label: str
    streak_days: int
    badges: list[dict]
    all_badges: list[dict] = []


# ─── Helpers ──────────────────────────────────────────────────────────────────

def _build_stage_list(
    stages: list[dict], completed_ids: list[str]
) -> list[StageStatus]:
    """Build stage status list. Stages unlock sequentially."""
    result = []
    found_first_incomplete = False
    for stage in stages:
        done = stage["id"] in completed_ids
        if done:
            st = "completed"
            current = False
        elif not found_first_incomplete:
            st = "available"
            current = True
            found_first_incomplete = True
        else:
            st = "locked"
            current = False
        result.append(
            StageStatus(
                id=stage["id"],
                title=stage["title"],
                description=stage["description"],
                href=stage["href"],
                status=st,
                is_current=current,
            )
        )
    return result


# ─── Endpoints ────────────────────────────────────────────────────────────────

@router.get(
    "/projects/{project_id}/journeys",
    response_model=list[JourneyResponse],
)
async def list_journeys(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _require_project_member(project_id, current_user.id, db)

    result = await db.execute(
        select(OnboardingJourney).where(
            OnboardingJourney.project_id == project_id
        )
    )
    journeys = result.scalars().all()
    out = []
    for j in journeys:
        stages = json.loads(j.stages_json)
        prog = await db.execute(
            select(OnboardingProgress).where(
                OnboardingProgress.journey_id == j.id,
                OnboardingProgress.user_id == current_user.id,
            )
        )
        progress = prog.scalar_one_or_none()
        completed_ids = json.loads(progress.completed_stages) if progress else []
        pct = round(len(completed_ids) / len(stages) * 100, 1) if stages else 0.0

        out.append(
            JourneyResponse(
                id=j.id,
                project_id=j.project_id,
                name=j.name,
                target_role=j.target_role,
                total_stages=len(stages),
                completed_stages=len(completed_ids),
                progress_percentage=pct,
                stages=_build_stage_list(stages, completed_ids),
            )
        )
    return out


@router.post(
    "/projects/{project_id}/journeys",
    response_model=JourneyResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_journey(
    project_id: str,
    payload: CreateJourneyRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create an onboarding journey for a project. Auto-generates stages based on role."""
    await _require_project_member(project_id, current_user.id, db)

    proj_result = await db.execute(
        select(Project).where(Project.id == project_id)
    )
    if proj_result.scalar_one_or_none() is None:
        raise HTTPException(status_code=404, detail="Project not found.")

    stages = _stages_for_role(payload.target_role)
    journey = OnboardingJourney(
        project_id=project_id,
        name=payload.name,
        target_role=payload.target_role,
        stages_json=json.dumps(stages),
    )
    db.add(journey)
    await db.flush()

    # Create progress record for creator
    progress = OnboardingProgress(
        journey_id=journey.id,
        user_id=current_user.id,
        completed_stages="[]",
        progress_percentage=0.0,
    )
    db.add(progress)
    await db.commit()
    await db.refresh(journey)

    return JourneyResponse(
        id=journey.id,
        project_id=journey.project_id,
        name=journey.name,
        target_role=journey.target_role,
        total_stages=len(stages),
        completed_stages=0,
        progress_percentage=0.0,
        stages=_build_stage_list(stages, []),
    )


@router.get(
    "/journeys/{journey_id}",
    response_model=JourneyResponse,
)
async def get_journey(
    journey_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(OnboardingJourney).where(OnboardingJourney.id == journey_id)
    )
    journey = result.scalar_one_or_none()
    if journey is None:
        raise HTTPException(status_code=404, detail="Journey not found.")

    await _require_project_member(journey.project_id, current_user.id, db)

    stages = json.loads(journey.stages_json)

    prog_result = await db.execute(
        select(OnboardingProgress).where(
            OnboardingProgress.journey_id == journey_id,
            OnboardingProgress.user_id == current_user.id,
        )
    )
    progress = prog_result.scalar_one_or_none()

    # Auto-create progress record if missing
    if progress is None:
        progress = OnboardingProgress(
            journey_id=journey_id,
            user_id=current_user.id,
            completed_stages="[]",
            progress_percentage=0.0,
        )
        db.add(progress)
        await db.commit()

    completed_ids = json.loads(progress.completed_stages)
    pct = round(len(completed_ids) / len(stages) * 100, 1) if stages else 0.0

    return JourneyResponse(
        id=journey.id,
        project_id=journey.project_id,
        name=journey.name,
        target_role=journey.target_role,
        total_stages=len(stages),
        completed_stages=len(completed_ids),
        progress_percentage=pct,
        stages=_build_stage_list(stages, completed_ids),
    )


@router.post(
    "/journeys/{journey_id}/progress",
    response_model=JourneyResponse,
)
async def mark_stage_complete(
    journey_id: str,
    payload: MarkStageRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark an onboarding stage as complete and award XP."""
    result = await db.execute(
        select(OnboardingJourney).where(OnboardingJourney.id == journey_id)
    )
    journey = result.scalar_one_or_none()
    if journey is None:
        raise HTTPException(status_code=404, detail="Journey not found.")

    await _require_project_member(journey.project_id, current_user.id, db)

    stages = json.loads(journey.stages_json)
    stage_ids = [s["id"] for s in stages]
    if payload.stage_id not in stage_ids:
        raise HTTPException(status_code=400, detail=f"Stage '{payload.stage_id}' not in journey.")

    # Get/create progress
    prog_result = await db.execute(
        select(OnboardingProgress).where(
            OnboardingProgress.journey_id == journey_id,
            OnboardingProgress.user_id == current_user.id,
        )
    )
    progress = prog_result.scalar_one_or_none()
    if progress is None:
        progress = OnboardingProgress(
            journey_id=journey_id,
            user_id=current_user.id,
            completed_stages="[]",
            progress_percentage=0.0,
        )
        db.add(progress)
        await db.flush()

    completed_ids: list[str] = json.loads(progress.completed_stages)
    if payload.stage_id not in completed_ids:
        completed_ids.append(payload.stage_id)
        pct = round(len(completed_ids) / len(stages) * 100, 1)
        progress.completed_stages = json.dumps(completed_ids)
        progress.progress_percentage = pct
        await db.commit()

        # Award XP + badges
        await award_xp(current_user.id, journey.project_id, XP_STAGE_COMPLETE, db)

        if pct >= 50:
            await award_badge(current_user.id, journey.project_id, "HALF_WAY", db)
        if pct >= 100:
            await award_badge(current_user.id, journey.project_id, "SUMMIT", db)

    # Refresh
    completed_ids = json.loads(progress.completed_stages)
    pct = round(len(completed_ids) / len(stages) * 100, 1)

    return JourneyResponse(
        id=journey.id,
        project_id=journey.project_id,
        name=journey.name,
        target_role=journey.target_role,
        total_stages=len(stages),
        completed_stages=len(completed_ids),
        progress_percentage=pct,
        stages=_build_stage_list(stages, completed_ids),
    )


@router.get(
    "/projects/{project_id}/xp",
    response_model=XPResponse,
)
async def get_project_xp(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return the user's XP, level, and badges for a project."""
    await _require_project_member(project_id, current_user.id, db)
    summary = await get_xp_summary(current_user.id, project_id, db)
    return XPResponse(**summary)
