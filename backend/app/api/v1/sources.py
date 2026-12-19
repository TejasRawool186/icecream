"""
Source management endpoints.

Upload flow:
  POST /sources/upload-url      → returns presigned S3 URL + source_id
  (browser uploads directly to S3)
  POST /sources/complete-upload → triggers background ingestion

URL/GitHub flow:
  POST /sources/url             → creates source + triggers ingestion
  POST /sources/github          → creates source + triggers ingestion
"""

import uuid

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.config import get_settings
from app.core.database import get_db
from app.ingestion.pipeline import run_ingestion
from app.models.source import Source
from app.models.user import Project, ProjectMember, User
from app.services.s3 import delete_object, generate_presigned_upload_url

router = APIRouter(prefix="/sources", tags=["Sources"])
settings = get_settings()

_ALLOWED_EXTENSIONS = {
    ".pdf": "pdf",
    ".docx": "docx",
    ".md": "markdown",
    ".markdown": "markdown",
    ".txt": "txt",
}


def _source_type_from_filename(filename: str) -> str:
    ext = "." + filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    source_type = _ALLOWED_EXTENSIONS.get(ext)
    if not source_type:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type: {ext!r}. Allowed: .pdf .docx .md .txt",
        )
    return source_type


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


async def _get_project(project_id: str, db: AsyncSession) -> Project:
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found.")
    return project


# ─── Schemas ──────────────────────────────────────────────────────────────────

class UploadUrlRequest(BaseModel):
    project_id: str
    file_name: str
    file_type: str
    file_hash: str | None = None


class UploadUrlResponse(BaseModel):
    upload_url: str
    source_id: str
    storage_key: str


class CompleteUploadRequest(BaseModel):
    source_id: str


class UrlSourceRequest(BaseModel):
    project_id: str
    url: str


class GithubSourceRequest(BaseModel):
    project_id: str
    repo_url: str


class SourceResponse(BaseModel):
    id: str
    project_id: str
    source_type: str
    source_name: str
    source_url: str | None
    status: str
    stage: str
    progress_pct: int
    stage_detail: str | None
    chunk_count: int
    error_message: str | None
    created_at: str
    updated_at: str


class SourceStatusResponse(BaseModel):
    id: str
    status: str
    stage: str
    progress_pct: int
    stage_detail: str | None
    chunk_count: int
    error_message: str | None


def _to_response(source: Source) -> SourceResponse:
    return SourceResponse(
        id=source.id,
        project_id=source.project_id,
        source_type=source.source_type,
        source_name=source.source_name,
        source_url=source.source_url,
        status=source.status,
        stage=getattr(source, "stage", None) or "queued",
        progress_pct=getattr(source, "progress_pct", 0) or 0,
        stage_detail=getattr(source, "stage_detail", None),
        chunk_count=getattr(source, "chunk_count", 0) or 0,
        error_message=source.error_message,
        created_at=source.created_at.isoformat(),
        updated_at=source.updated_at.isoformat(),
    )


# ─── Endpoints ────────────────────────────────────────────────────────────────

@router.post("/upload-url", response_model=UploadUrlResponse)
async def get_upload_url(
    payload: UploadUrlRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Step 1 of file upload: get a presigned S3 URL."""
    await _require_project_member(payload.project_id, current_user.id, db)
    project = await _get_project(payload.project_id, db)
    source_type = _source_type_from_filename(payload.file_name)

    if payload.file_hash:
        dup_result = await db.execute(
            select(Source).where(
                Source.project_id == payload.project_id,
                Source.file_hash == payload.file_hash,
                Source.status.in_(["pending", "processing", "done"]),
            )
        )
        existing_dup = dup_result.scalar_one_or_none()
        if existing_dup is not None:
            raise HTTPException(
                status_code=409,
                detail=f"Duplicate file detected: '{existing_dup.source_name}' is already in this project.",
            )

    safe_name = payload.file_name.replace("/", "_").replace("\\", "_")
    storage_key = (
        f"orgs/{project.organization_id}/projects/{payload.project_id}"
        f"/sources/{uuid.uuid4()}/{safe_name}"
    )

    source = Source(
        organization_id=project.organization_id,
        project_id=payload.project_id,
        source_type=source_type,
        source_name=payload.file_name,
        storage_key=storage_key,
        file_hash=payload.file_hash,
        status="pending",
        stage="queued",
        progress_pct=5,
        stage_detail="Awaiting file upload",
    )
    db.add(source)
    await db.commit()
    await db.refresh(source)

    upload_url = generate_presigned_upload_url(storage_key, payload.file_type)
    return UploadUrlResponse(
        upload_url=upload_url,
        source_id=source.id,
        storage_key=storage_key,
    )


@router.post("/complete-upload", response_model=SourceResponse)
async def complete_upload(
    payload: CompleteUploadRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Step 2 of file upload: confirm upload done and start ingestion."""
    result = await db.execute(select(Source).where(Source.id == payload.source_id))
    source = result.scalar_one_or_none()
    if source is None:
        raise HTTPException(status_code=404, detail="Source not found.")

    await _require_project_member(source.project_id, current_user.id, db)
    source.status = "pending"
    source.stage = "queued"
    source.progress_pct = 10
    source.stage_detail = "Queued for ingestion"
    source.error_message = None
    await db.commit()
    await db.refresh(source)
    background_tasks.add_task(run_ingestion, source.id)
    return _to_response(source)


@router.post("/url", response_model=SourceResponse, status_code=status.HTTP_201_CREATED)
async def add_url_source(
    payload: UrlSourceRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Submit a website URL for crawling."""
    parsed_url = payload.url.strip()
    if not parsed_url.startswith(("http://", "https://")):
        raise HTTPException(
            status_code=400,
            detail="URL must start with http:// or https://",
        )

    await _require_project_member(payload.project_id, current_user.id, db)
    project = await _get_project(payload.project_id, db)

    # SSRF pre-check
    from app.ingestion.web_crawler import SSRFError, _validate_url
    try:
        _validate_url(parsed_url)
    except (SSRFError, ValueError) as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    source = Source(
        organization_id=project.organization_id,
        project_id=payload.project_id,
        source_type="url",
        source_name=parsed_url,
        source_url=parsed_url,
        status="pending",
    )
    db.add(source)
    await db.commit()
    await db.refresh(source)

    background_tasks.add_task(run_ingestion, source.id)
    return _to_response(source)


@router.post(
    "/github", response_model=SourceResponse, status_code=status.HTTP_201_CREATED
)
async def add_github_source(
    payload: GithubSourceRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Submit a GitHub repository URL for ingestion."""
    from app.ingestion.github_ingester import _parse_github_url

    try:
        owner, repo = _parse_github_url(payload.repo_url)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    await _require_project_member(payload.project_id, current_user.id, db)
    project = await _get_project(payload.project_id, db)

    source = Source(
        organization_id=project.organization_id,
        project_id=payload.project_id,
        source_type="github",
        source_name=f"{owner}/{repo}",
        source_url=payload.repo_url,
        status="pending",
    )
    db.add(source)
    await db.commit()
    await db.refresh(source)

    background_tasks.add_task(run_ingestion, source.id)
    return _to_response(source)


@router.get("", response_model=list[SourceResponse])
async def list_sources(
    project_id: str = Query(...),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List sources for a project (paginated)."""
    await _require_project_member(project_id, current_user.id, db)
    result = await db.execute(
        select(Source)
        .where(Source.project_id == project_id)
        .order_by(Source.created_at.desc())
        .offset(offset)
        .limit(limit)
    )
    return [_to_response(s) for s in result.scalars().all()]


@router.get("/{source_id}/status", response_model=SourceStatusResponse)
async def get_source_status(
    source_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Source).where(Source.id == source_id))
    source = result.scalar_one_or_none()
    if source is None:
        raise HTTPException(status_code=404, detail="Source not found.")
    await _require_project_member(source.project_id, current_user.id, db)
    return SourceStatusResponse(
        id=source.id,
        status=source.status,
        stage=source.stage,
        progress_pct=source.progress_pct,
        stage_detail=source.stage_detail,
        chunk_count=source.chunk_count,
        error_message=source.error_message,
    )


@router.get("/{source_id}", response_model=SourceResponse)
async def get_source(
    source_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Source).where(Source.id == source_id))
    source = result.scalar_one_or_none()
    if source is None:
        raise HTTPException(status_code=404, detail="Source not found.")
    await _require_project_member(source.project_id, current_user.id, db)
    return _to_response(source)


@router.post("/{source_id}/process", response_model=SourceResponse)
async def process_source(
    source_id: str,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Manually trigger ingestion for a pending source."""
    result = await db.execute(select(Source).where(Source.id == source_id))
    source = result.scalar_one_or_none()
    if source is None:
        raise HTTPException(status_code=404, detail="Source not found.")
    await _require_project_member(source.project_id, current_user.id, db)
    source.status = "pending"
    source.stage = "queued"
    source.progress_pct = 5
    source.stage_detail = "Queued for processing"
    source.error_message = None
    await db.commit()
    await db.refresh(source)
    background_tasks.add_task(run_ingestion, source.id)
    return _to_response(source)


@router.post("/{source_id}/reprocess", response_model=SourceResponse)
async def reprocess_source(
    source_id: str,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Re-run ingestion for any source."""
    result = await db.execute(select(Source).where(Source.id == source_id))
    source = result.scalar_one_or_none()
    if source is None:
        raise HTTPException(status_code=404, detail="Source not found.")
    await _require_project_member(source.project_id, current_user.id, db)
    source.status = "pending"
    source.stage = "queued"
    source.progress_pct = 5
    source.stage_detail = "Queued for reprocessing"
    source.error_message = None
    await db.commit()
    await db.refresh(source)
    background_tasks.add_task(run_ingestion, source.id)
    return _to_response(source)


@router.post("/{source_id}/retry", response_model=SourceResponse)
async def retry_source(
    source_id: str,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retry a failed source ingestion."""
    result = await db.execute(select(Source).where(Source.id == source_id))
    source = result.scalar_one_or_none()
    if source is None:
        raise HTTPException(status_code=404, detail="Source not found.")
    if source.status != "error":
        raise HTTPException(
            status_code=400,
            detail="Only sources with 'error' status can be retried.",
        )
    await _require_project_member(source.project_id, current_user.id, db)
    source.status = "pending"
    source.stage = "queued"
    source.progress_pct = 5
    source.stage_detail = "Queued for retry"
    source.error_message = None
    await db.commit()
    await db.refresh(source)
    background_tasks.add_task(run_ingestion, source.id)
    return _to_response(source)


@router.delete("/{source_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_source(
    source_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a source, its FTS entries, and its S3/local object."""
    result = await db.execute(select(Source).where(Source.id == source_id))
    source = result.scalar_one_or_none()
    if source is None:
        raise HTTPException(status_code=404, detail="Source not found.")
    await _require_project_member(source.project_id, current_user.id, db)
    from app.core.fts import delete_chunks_for_source
    from app.models.source import ChunkEmbedding, SourceKnowledgeCache
    from sqlalchemy import delete as sql_delete
    await delete_chunks_for_source(db, source.id)
    await db.execute(sql_delete(ChunkEmbedding).where(ChunkEmbedding.source_id == source.id))
    await db.execute(sql_delete(SourceKnowledgeCache).where(SourceKnowledgeCache.source_id == source.id))
    if source.storage_key:
        delete_object(source.storage_key)
    await db.delete(source)
    await db.commit()
