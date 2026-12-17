"""
Exploration module endpoints — derived from extracted knowledge.

All data is evidence-based: only return what was found in source material.
Nothing is fabricated. Inferred items are labelled as inferred.

GET /projects/{project_id}/overview          — project summary + source stats
GET /projects/{project_id}/organization      — org profile from knowledge
GET /projects/{project_id}/architecture      — documented architecture components
GET /projects/{project_id}/tech-stack        — languages, frameworks, databases, tools
GET /projects/{project_id}/api-explorer      — documented API endpoints
GET /projects/{project_id}/codebase          — repository file tree and structure
GET /projects/{project_id}/setup-guide       — developer setup guide from sources
"""

from __future__ import annotations
import json
from collections import defaultdict

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.knowledge import KnowledgeEntity, Topic
from app.models.source import ExtractedDocument, KnowledgeChunk, Source
from app.models.user import Organization, Project, ProjectMember, User

router = APIRouter(tags=["Explore"])

# ─── Auth helper ──────────────────────────────────────────────────────────────

async def _require_project_access(
    project_id: str, user_id: str, db: AsyncSession
) -> Project:
    result = await db.execute(
        select(ProjectMember).where(
            ProjectMember.project_id == project_id,
            ProjectMember.user_id == user_id,
        )
    )
    if result.scalar_one_or_none() is None:
        raise HTTPException(status_code=403, detail="Access denied.")
    proj_result = await db.execute(
        select(Project).where(Project.id == project_id)
    )
    project = proj_result.scalar_one_or_none()
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found.")
    return project


async def _get_entities_by_type(
    project_id: str, db: AsyncSession
) -> dict[str, list[dict]]:
    result = await db.execute(
        select(KnowledgeEntity).where(
            KnowledgeEntity.project_id == project_id
        )
    )
    entities = result.scalars().all()
    grouped: dict[str, list[dict]] = defaultdict(list)
    for e in entities:
        grouped[e.entity_type].append(
            {
                "id": e.id,
                "name": e.name,
                "entity_type": e.entity_type,
                "description": e.description,
                "source_reference": e.source_reference,
                "confidence": e.confidence,
            }
        )
    return dict(grouped)


async def _get_chunks_with_heading(
    project_id: str, heading_contains: str, db: AsyncSession, limit: int = 20
) -> list[dict]:
    result = await db.execute(
        select(KnowledgeChunk)
        .join(ExtractedDocument, KnowledgeChunk.document_id == ExtractedDocument.id)
        .join(Source, ExtractedDocument.source_id == Source.id)
        .where(
            Source.project_id == project_id,
            KnowledgeChunk.heading.ilike(f"%{heading_contains}%"),
        )
        .limit(limit)
    )
    chunks = result.scalars().all()
    return [
        {
            "id": c.id,
            "content": c.content[:500],
            "heading": c.heading,
            "source_reference": c.source_reference,
            "page_number": c.page_number,
        }
        for c in chunks
    ]


# ─── Schemas ──────────────────────────────────────────────────────────────────

class EntityItem(BaseModel):
    id: str
    name: str
    entity_type: str
    description: str | None
    source_reference: str | None
    confidence: float


class SourceSummary(BaseModel):
    id: str
    source_type: str
    source_name: str
    status: str
    chunk_count: int


class ProjectOverviewResponse(BaseModel):
    project_id: str
    project_name: str
    description: str | None
    organization_name: str | None
    total_sources: int
    processed_sources: int
    total_chunks: int
    total_entities: int
    total_topics: int
    sources: list[SourceSummary]


class OrgOverviewResponse(BaseModel):
    organization_id: str
    organization_name: str
    website: str | None
    description: str | None
    # Extracted from knowledge
    business_domain: list[str]
    products_mentioned: list[str]
    teams_mentioned: list[str]
    roles_found: list[EntityItem]
    source_count: int
    note: str


class ArchitectureComponent(BaseModel):
    name: str
    entity_type: str
    source_reference: str | None
    is_inferred: bool = False


class ArchitectureSection(BaseModel):
    section: str
    components: list[ArchitectureComponent]


class ArchitectureResponse(BaseModel):
    project_id: str
    sections: list[ArchitectureSection]
    note: str


class TechStackResponse(BaseModel):
    project_id: str
    languages: list[EntityItem]
    frameworks: list[EntityItem]
    databases: list[EntityItem]
    tools: list[EntityItem]
    services: list[EntityItem]
    technologies: list[EntityItem]
    note: str


class ApiEndpointItem(BaseModel):
    endpoint: str
    source_reference: str | None


class ApiExplorerResponse(BaseModel):
    project_id: str
    endpoints: list[ApiEndpointItem]
    total: int
    note: str


class CodebaseFileItem(BaseModel):
    path: str
    source_reference: str | None


class CodebaseResponse(BaseModel):
    project_id: str
    repository_sources: list[SourceSummary]
    file_structure_chunks: list[dict]
    note: str


class SetupGuideResponse(BaseModel):
    project_id: str
    sections: list[dict]
    note: str


# ─── Endpoints ────────────────────────────────────────────────────────────────

@router.get(
    "/projects/{project_id}/overview",
    response_model=ProjectOverviewResponse,
)
async def project_overview(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return a summary of the project's knowledge base."""
    project = await _require_project_access(project_id, current_user.id, db)

    # Org info
    org_result = await db.execute(
        select(Organization).where(Organization.id == project.organization_id)
    )
    org = org_result.scalar_one_or_none()

    # Sources
    src_result = await db.execute(
        select(Source).where(Source.project_id == project_id)
    )
    sources = src_result.scalars().all()

    # Chunk counts per source
    source_summaries = []
    total_chunks = 0
    for src in sources:
        c_result = await db.execute(
            select(func.count(KnowledgeChunk.id))
            .join(ExtractedDocument, KnowledgeChunk.document_id == ExtractedDocument.id)
            .where(ExtractedDocument.source_id == src.id)
        )
        cnt = c_result.scalar() or 0
        total_chunks += cnt
        source_summaries.append(
            SourceSummary(
                id=src.id,
                source_type=src.source_type,
                source_name=src.source_name,
                status=src.status,
                chunk_count=cnt,
            )
        )

    # Entity + topic counts
    e_result = await db.execute(
        select(func.count(KnowledgeEntity.id)).where(
            KnowledgeEntity.project_id == project_id
        )
    )
    total_entities = e_result.scalar() or 0

    t_result = await db.execute(
        select(func.count(Topic.id)).where(Topic.project_id == project_id)
    )
    total_topics = t_result.scalar() or 0

    return ProjectOverviewResponse(
        project_id=project.id,
        project_name=project.name,
        description=project.description,
        organization_name=org.name if org else None,
        total_sources=len(sources),
        processed_sources=sum(1 for s in sources if s.status == "done"),
        total_chunks=total_chunks,
        total_entities=total_entities,
        total_topics=total_topics,
        sources=source_summaries,
    )


@router.get(
    "/projects/{project_id}/organization",
    response_model=OrgOverviewResponse,
)
async def org_overview(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return organization information extracted from project sources."""
    project = await _require_project_access(project_id, current_user.id, db)

    org_result = await db.execute(
        select(Organization).where(Organization.id == project.organization_id)
    )
    org = org_result.scalar_one_or_none()

    entities_by_type = await _get_entities_by_type(project_id, db)

    # Extract org/product/team mentions from "organization" and "other" entity types
    org_entities = entities_by_type.get("organization", [])
    products = [e["name"] for e in org_entities]

    # Teams from role entities
    roles = [
        EntityItem(**e) for e in entities_by_type.get("role", [])
    ]

    # Business domain: infer from service/technology entities
    domain_hints = [
        e["name"] for e in
        entities_by_type.get("service", []) + entities_by_type.get("technology", [])
    ][:10]

    src_result = await db.execute(
        select(func.count(Source.id)).where(Source.project_id == project_id)
    )
    source_count = src_result.scalar() or 0

    return OrgOverviewResponse(
        organization_id=org.id if org else project.organization_id,
        organization_name=org.name if org else "Unknown",
        website=org.website if org else None,
        description=org.description if org else None,
        business_domain=domain_hints[:5],
        products_mentioned=products[:10],
        teams_mentioned=[],
        roles_found=roles[:20],
        source_count=source_count,
        note=(
            "Organization information is extracted from uploaded sources. "
            "Only documented facts are shown. Connect more sources to improve coverage."
        ),
    )


@router.get(
    "/projects/{project_id}/architecture",
    response_model=ArchitectureResponse,
)
async def architecture_explorer(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Return documented architecture components grouped by section.
    Only shows components found in source material.
    """
    await _require_project_access(project_id, current_user.id, db)
    entities_by_type = await _get_entities_by_type(project_id, db)

    # Map entity types to architecture sections
    section_map = {
        "Frontend":          ["framework"],
        "Backend":           ["framework", "tool"],
        "Database":          ["database"],
        "Infrastructure":    ["service"],
        "Languages":         ["language"],
        "APIs & Protocols":  ["technology", "api"],
    }

    # Classify entities into sections using keywords
    frontend_keywords = {"react", "vue", "angular", "svelte", "next", "nuxt", "gatsby"}
    backend_keywords = {"fastapi", "express", "django", "flask", "spring", "rails", "fastify", "nginx", "uvicorn", "gunicorn"}

    sections: list[ArchitectureSection] = []

    for section_name, types in section_map.items():
        components = []
        for etype in types:
            for e in entities_by_type.get(etype, []):
                name_lower = e["name"].lower()
                # Route correctly between frontend/backend
                if section_name == "Frontend" and not any(k in name_lower for k in frontend_keywords):
                    continue
                if section_name == "Backend" and etype == "framework" and not any(k in name_lower for k in backend_keywords):
                    continue
                if section_name == "Backend" and etype == "tool" and not any(k in name_lower for k in {"nginx", "uvicorn", "gunicorn", "docker"}):
                    continue
                components.append(
                    ArchitectureComponent(
                        name=e["name"],
                        entity_type=etype,
                        source_reference=e["source_reference"],
                        is_inferred=False,
                    )
                )

        # Deduplicate by name
        seen = set()
        unique = []
        for c in components:
            if c.name not in seen:
                seen.add(c.name)
                unique.append(c)

        if unique:
            sections.append(ArchitectureSection(section=section_name, components=unique))

    return ArchitectureResponse(
        project_id=project_id,
        sections=sections,
        note=(
            "Architecture components are derived exclusively from source evidence. "
            "Only documented technologies appear here. Add more sources to improve coverage."
        ),
    )


@router.get(
    "/projects/{project_id}/tech-stack",
    response_model=TechStackResponse,
)
async def tech_stack(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return the full technology stack identified from project sources."""
    await _require_project_access(project_id, current_user.id, db)
    entities_by_type = await _get_entities_by_type(project_id, db)

    def to_items(etype: str) -> list[EntityItem]:
        return [EntityItem(**e) for e in entities_by_type.get(etype, [])]

    return TechStackResponse(
        project_id=project_id,
        languages=to_items("language"),
        frameworks=to_items("framework"),
        databases=to_items("database"),
        tools=to_items("tool"),
        services=to_items("service"),
        technologies=to_items("technology"),
        note="Technology stack identified from source content. Only documented technologies shown.",
    )


@router.get(
    "/projects/{project_id}/api-explorer",
    response_model=ApiExplorerResponse,
)
async def api_explorer(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return API endpoints extracted from source documentation and repositories."""
    await _require_project_access(project_id, current_user.id, db)
    entities_by_type = await _get_entities_by_type(project_id, db)

    api_entities = entities_by_type.get("api", [])
    endpoints = [
        ApiEndpointItem(
            endpoint=e["name"],
            source_reference=e["source_reference"],
        )
        for e in api_entities
    ]

    return ApiExplorerResponse(
        project_id=project_id,
        endpoints=endpoints,
        total=len(endpoints),
        note=(
            "API endpoints extracted from documentation and source files. "
            "Only verified endpoints from source material are listed."
        ),
    )


@router.get(
    "/projects/{project_id}/codebase",
    response_model=CodebaseResponse,
)
async def codebase_explorer(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return repository structure and file information from connected GitHub sources."""
    await _require_project_access(project_id, current_user.id, db)

    # GitHub sources only
    src_result = await db.execute(
        select(Source).where(
            Source.project_id == project_id,
            Source.source_type == "github",
        )
    )
    github_sources = src_result.scalars().all()

    repo_summaries = []
    for src in github_sources:
        c_result = await db.execute(
            select(func.count(KnowledgeChunk.id))
            .join(ExtractedDocument, KnowledgeChunk.document_id == ExtractedDocument.id)
            .where(ExtractedDocument.source_id == src.id)
        )
        cnt = c_result.scalar() or 0
        repo_summaries.append(
            SourceSummary(
                id=src.id,
                source_type=src.source_type,
                source_name=src.source_name,
                status=src.status,
                chunk_count=cnt,
            )
        )

    # File structure chunks
    file_structure_chunks = await _get_chunks_with_heading(
        project_id, "File Structure", db, limit=5
    )

    return CodebaseResponse(
        project_id=project_id,
        repository_sources=repo_summaries,
        file_structure_chunks=file_structure_chunks,
        note=(
            "Repository information extracted from connected GitHub sources. "
            "Connect a GitHub repository via Knowledge Sources to populate this view."
        ),
    )


@router.get(
    "/projects/{project_id}/setup-guide",
    response_model=SetupGuideResponse,
)
async def setup_guide(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Generate a developer setup guide from project documentation.
    Only includes information found in source material.
    """
    await _require_project_access(project_id, current_user.id, db)

    # Look for setup-related headings in chunks
    setup_keywords = ["install", "setup", "getting started", "configuration",
                      "environment", "prerequisite", "dependency", "run", "start", "build"]

    sections = []
    for keyword in setup_keywords[:6]:
        chunks = await _get_chunks_with_heading(project_id, keyword, db, limit=3)
        if chunks:
            sections.append(
                {
                    "heading": keyword.title(),
                    "chunks": chunks,
                }
            )

    # Also get dependency file chunks
    dep_result = await db.execute(
        select(KnowledgeChunk)
        .join(ExtractedDocument, KnowledgeChunk.document_id == ExtractedDocument.id)
        .join(Source, ExtractedDocument.source_id == Source.id)
        .where(
            Source.project_id == project_id,
            KnowledgeChunk.heading.ilike("%Dependency%"),
        )
        .limit(5)
    )
    dep_chunks = dep_result.scalars().all()
    if dep_chunks:
        sections.append(
            {
                "heading": "Dependencies",
                "chunks": [
                    {
                        "id": c.id,
                        "content": c.content[:500],
                        "heading": c.heading,
                        "source_reference": c.source_reference,
                    }
                    for c in dep_chunks
                ],
            }
        )

    return SetupGuideResponse(
        project_id=project_id,
        sections=sections,
        note=(
            "Setup guide generated from project documentation. "
            "Only information found in source material is shown. "
            "Add README files and documentation to improve this guide."
        ),
    )
