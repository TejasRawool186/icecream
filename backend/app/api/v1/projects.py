"""
Project management endpoints.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User, Project, ProjectMember, OrganizationMember

router = APIRouter(prefix="/projects", tags=["Projects"])


# ─── Schemas ──────────────────────────────────────────────────────────────────

class CreateProjectRequest(BaseModel):
    organization_id: str
    name: str
    description: str | None = None


class ProjectResponse(BaseModel):
    id: str
    organization_id: str
    name: str
    description: str | None
    status: str
    created_at: str


# ─── Endpoints ────────────────────────────────────────────────────────────────

@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
async def create_project(
    payload: CreateProjectRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Must be org admin or project_admin
    member = await db.execute(
        select(OrganizationMember).where(
            OrganizationMember.organization_id == payload.organization_id,
            OrganizationMember.user_id == current_user.id,
            OrganizationMember.role.in_(["admin", "project_admin"]),
        )
    )
    if member.scalar_one_or_none() is None:
        raise HTTPException(status_code=403, detail="Admin access required.")

    project = Project(
        organization_id=payload.organization_id,
        name=payload.name.strip(),
        description=payload.description,
    )
    db.add(project)
    await db.flush()

    # Creator becomes project_admin
    db.add(ProjectMember(
        project_id=project.id,
        user_id=current_user.id,
        role="project_admin",
    ))
    await db.commit()
    await db.refresh(project)

    return ProjectResponse(
        id=project.id,
        organization_id=project.organization_id,
        name=project.name,
        description=project.description,
        status=project.status,
        created_at=project.created_at.isoformat(),
    )


@router.get("", response_model=list[ProjectResponse])
async def list_projects(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Project)
        .join(ProjectMember, ProjectMember.project_id == Project.id)
        .where(ProjectMember.user_id == current_user.id)
    )
    projects = result.scalars().all()
    return [
        ProjectResponse(
            id=p.id,
            organization_id=p.organization_id,
            name=p.name,
            description=p.description,
            status=p.status,
            created_at=p.created_at.isoformat(),
        )
        for p in projects
    ]


@router.get("/{project_id}", response_model=ProjectResponse)
async def get_project(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found.")

    member = await db.execute(
        select(ProjectMember).where(
            ProjectMember.project_id == project_id,
            ProjectMember.user_id == current_user.id,
        )
    )
    if member.scalar_one_or_none() is None:
        raise HTTPException(status_code=403, detail="Access denied.")

    return ProjectResponse(
        id=project.id,
        organization_id=project.organization_id,
        name=project.name,
        description=project.description,
        status=project.status,
        created_at=project.created_at.isoformat(),
    )


@router.get("/{project_id}/dashboard")
async def get_project_dashboard(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return aggregated real-time stats for the project dashboard."""
    import json
    from sqlalchemy import func
    from app.models.source import Source
    from app.models.quiz import Quiz, LearningSession
    from app.models.onboarding import UserXP

    member = await db.execute(
        select(ProjectMember).where(
            ProjectMember.project_id == project_id,
            ProjectMember.user_id == current_user.id,
        )
    )
    if member.scalar_one_or_none() is None:
        raise HTTPException(status_code=403, detail="Access denied.")

    sources_rows = (
        await db.execute(
            select(Source)
            .where(Source.project_id == project_id)
            .order_by(Source.created_at.desc())
        )
    ).scalars().all()

    sources_total = len(sources_rows)
    sources_done = sum(1 for s in sources_rows if s.status == "done")
    sources_processing = sum(1 for s in sources_rows if s.status in ("pending", "processing"))
    sources_error = sum(1 for s in sources_rows if s.status == "error")
    chunks_total = sum(getattr(s, "chunk_count", 0) or 0 for s in sources_rows)

    quizzes_completed = (
        await db.execute(
            select(func.count(LearningSession.id))
            .join(Quiz, LearningSession.quiz_id == Quiz.id)
            .where(
                Quiz.project_id == project_id,
                LearningSession.user_id == current_user.id,
                LearningSession.status == "completed",
            )
        )
    ).scalar() or 0

    xp_row = (
        await db.execute(
            select(UserXP).where(
                UserXP.project_id == project_id,
                UserXP.user_id == current_user.id,
            )
        )
    ).scalar_one_or_none()

    xp_total = xp_row.total_xp if xp_row else 0
    badges = json.loads(xp_row.badges_json or "[]") if xp_row else []
    level = max(1, (xp_total // 100) + 1)

    return {
        "sources_total": sources_total,
        "sources_done": sources_done,
        "sources_processing": sources_processing,
        "sources_error": sources_error,
        "chunks_total": chunks_total,
        "quizzes_completed": quizzes_completed,
        "xp_total": xp_total,
        "level": level,
        "badges_count": len(badges),
        "recent_sources": [
            {
                "id": s.id,
                "source_name": s.source_name,
                "source_type": s.source_type,
                "status": s.status,
                "stage": getattr(s, "stage", None) or "queued",
                "progress_pct": getattr(s, "progress_pct", 0) or 0,
                "chunk_count": getattr(s, "chunk_count", 0) or 0,
                "created_at": s.created_at.isoformat(),
            }
            for s in sources_rows[:5]
        ],
    }
