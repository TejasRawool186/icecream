"""
Knowledge organisation and search endpoints.

GET  /projects/{project_id}/knowledge    — paginated chunk listing
GET  /projects/{project_id}/topics       — extracted topics
GET  /projects/{project_id}/entities     — extracted entities (filterable by type)
POST /projects/{project_id}/search       — full-text search over chunks
GET  /sources/{source_id}/chunks         — chunks for a specific source
"""

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db
from app.core.fts import search_chunks
from app.models.knowledge import KnowledgeEntity, Topic
from app.models.source import ExtractedDocument, KnowledgeChunk, Source
from app.models.user import Project, ProjectMember, User

router = APIRouter(tags=["Knowledge"])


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


# ─── Schemas ──────────────────────────────────────────────────────────────────

class ChunkResponse(BaseModel):
    id: str
    document_id: str
    content: str
    heading: str | None
    page_number: int | None
    source_reference: str | None
    chunk_index: int
    token_count: int | None


class TopicResponse(BaseModel):
    id: str
    project_id: str
    name: str
    description: str | None
    chunk_count: int
    source_references: list[str]


class EntityResponse(BaseModel):
    id: str
    project_id: str
    entity_type: str
    name: str
    description: str | None
    source_reference: str | None
    confidence: float


class SearchRequest(BaseModel):
    query: str
    limit: int = 10


class SearchResult(BaseModel):
    chunk_id: str
    source_id: str
    snippet: str
    heading: str | None
    source_reference: str | None
    rank: float | None


class SearchResponse(BaseModel):
    query: str
    results: list[SearchResult]
    total: int


# ─── Endpoints ────────────────────────────────────────────────────────────────

@router.get("/projects/{project_id}/knowledge", response_model=list[ChunkResponse])
async def list_knowledge(
    project_id: str,
    offset: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return paginated knowledge chunks for a project."""
    await _require_project_access(project_id, current_user.id, db)

    result = await db.execute(
        select(KnowledgeChunk)
        .join(ExtractedDocument, KnowledgeChunk.document_id == ExtractedDocument.id)
        .join(Source, ExtractedDocument.source_id == Source.id)
        .where(Source.project_id == project_id)
        .order_by(Source.created_at.desc(), KnowledgeChunk.chunk_index)
        .offset(offset)
        .limit(limit)
    )
    chunks = result.scalars().all()
    return [
        ChunkResponse(
            id=c.id,
            document_id=c.document_id,
            content=c.content,
            heading=c.heading,
            page_number=c.page_number,
            source_reference=c.source_reference,
            chunk_index=c.chunk_index,
            token_count=c.token_count,
        )
        for c in chunks
    ]


@router.get("/projects/{project_id}/topics", response_model=list[TopicResponse])
async def list_topics(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return all extracted topics for a project, sorted by chunk count."""
    await _require_project_access(project_id, current_user.id, db)

    result = await db.execute(
        select(Topic)
        .where(Topic.project_id == project_id)
        .order_by(Topic.chunk_count.desc())
    )
    topics = result.scalars().all()

    import json
    return [
        TopicResponse(
            id=t.id,
            project_id=t.project_id,
            name=t.name,
            description=t.description,
            chunk_count=t.chunk_count,
            source_references=json.loads(t.source_references or "[]"),
        )
        for t in topics
    ]


@router.get("/projects/{project_id}/entities", response_model=list[EntityResponse])
async def list_entities(
    project_id: str,
    entity_type: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Return extracted entities for a project.
    Optionally filter by entity_type:
    technology | framework | language | tool | role | component |
    api | database | service | person | organization | other
    """
    await _require_project_access(project_id, current_user.id, db)

    stmt = (
        select(KnowledgeEntity)
        .where(KnowledgeEntity.project_id == project_id)
        .order_by(KnowledgeEntity.entity_type, KnowledgeEntity.name)
    )
    if entity_type:
        stmt = stmt.where(KnowledgeEntity.entity_type == entity_type)

    result = await db.execute(stmt)
    entities = result.scalars().all()
    return [
        EntityResponse(
            id=e.id,
            project_id=e.project_id,
            entity_type=e.entity_type,
            name=e.name,
            description=e.description,
            source_reference=e.source_reference,
            confidence=e.confidence,
        )
        for e in entities
    ]


@router.post("/projects/{project_id}/search", response_model=SearchResponse)
async def search_knowledge(
    project_id: str,
    payload: SearchRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Full-text search over project knowledge chunks using FTS5 BM25.
    Returns ranked snippets with source citations.
    """
    await _require_project_access(project_id, current_user.id, db)

    if not payload.query.strip():
        raise HTTPException(status_code=400, detail="Search query cannot be empty.")

    limit = min(payload.limit, 20)
    fts_rows = await search_chunks(db, project_id, payload.query, limit=limit)
    from app.ingestion.embeddings import vector_search
    vec_rows = await vector_search(db, project_id, payload.query, limit=limit)

    # Reciprocal Rank Fusion (k=60) combining FTS5 BM25 + vector cosine similarity
    rrf_scores: dict[str, float] = {}
    by_id: dict[str, dict] = {}
    for rank_idx, row in enumerate(fts_rows):
        cid = row["chunk_id"]
        by_id[cid] = row
        rrf_scores[cid] = rrf_scores.get(cid, 0.0) + 1.0 / (60 + rank_idx + 1)
    for rank_idx, row in enumerate(vec_rows):
        cid = row["chunk_id"]
        if cid not in by_id:
            by_id[cid] = row
        rrf_scores[cid] = rrf_scores.get(cid, 0.0) + 1.0 / (60 + rank_idx + 1)

    merged_ids = sorted(rrf_scores.keys(), key=lambda c: rrf_scores[c], reverse=True)[:limit]
    rows = [by_id[cid] for cid in merged_ids]

    return SearchResponse(
        query=payload.query,
        results=[
            SearchResult(
                chunk_id=r["chunk_id"],
                source_id=r["source_id"],
                snippet=r["snippet"],
                heading=r["heading"] or None,
                source_reference=r["source_reference"] or None,
                rank=r.get("rank"),
            )
            for r in rows
        ],
        total=len(rows),
    )


@router.get("/sources/{source_id}/chunks", response_model=list[ChunkResponse])
async def list_source_chunks(
    source_id: str,
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return all chunks for a specific source (for extraction review)."""
    # Verify source access via project membership
    src_result = await db.execute(select(Source).where(Source.id == source_id))
    source = src_result.scalar_one_or_none()
    if source is None:
        raise HTTPException(status_code=404, detail="Source not found.")

    member_result = await db.execute(
        select(ProjectMember).where(
            ProjectMember.project_id == source.project_id,
            ProjectMember.user_id == current_user.id,
        )
    )
    if member_result.scalar_one_or_none() is None:
        raise HTTPException(status_code=403, detail="Access denied.")

    result = await db.execute(
        select(KnowledgeChunk)
        .join(ExtractedDocument, KnowledgeChunk.document_id == ExtractedDocument.id)
        .where(ExtractedDocument.source_id == source_id)
        .order_by(KnowledgeChunk.chunk_index)
        .offset(offset)
        .limit(limit)
    )
    chunks = result.scalars().all()
    return [
        ChunkResponse(
            id=c.id,
            document_id=c.document_id,
            content=c.content,
            heading=c.heading,
            page_number=c.page_number,
            source_reference=c.source_reference,
            chunk_index=c.chunk_index,
            token_count=c.token_count,
        )
        for c in chunks
    ]
