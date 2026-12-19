"""
Ingestion pipeline orchestrator.

Lifecycle:
  queued -> validating -> extracting -> preprocessing -> chunking -> embedding -> indexing -> completed
On failure:
  status = "error", stage = "failed", error_message = <details>
"""

from __future__ import annotations

import asyncio
import json
import logging
import re

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import SessionLocal
from app.core.fts import delete_chunks_for_source
from app.ingestion.chunker import RawBlock, chunk_blocks
from app.ingestion.embeddings import persist_chunk_embeddings
from app.models.source import ChunkEmbedding, ExtractedDocument, KnowledgeChunk, Source

logger = logging.getLogger("icecream.ingestion")
settings = get_settings()


async def _update_source_stage(
    db: AsyncSession,
    source_id: str,
    *,
    status: str | None = None,
    stage: str | None = None,
    progress_pct: int | None = None,
    stage_detail: str | None = None,
    chunk_count: int | None = None,
    error: str | None = None,
    clear_error: bool = False,
) -> None:
    result = await db.execute(select(Source).where(Source.id == source_id))
    source = result.scalar_one_or_none()
    if not source:
        return
    if status is not None:
        source.status = status
    if stage is not None:
        source.stage = stage
    if progress_pct is not None:
        source.progress_pct = progress_pct
    if stage_detail is not None:
        source.stage_detail = stage_detail[:500]
    if chunk_count is not None:
        source.chunk_count = chunk_count
    if clear_error:
        source.error_message = None
    elif error is not None:
        source.error_message = error[:2000]
    await db.commit()


def _preprocess_blocks(blocks: list[RawBlock]) -> list[RawBlock]:
    """Clean control characters, normalize whitespace, and drop empty blocks."""
    cleaned: list[RawBlock] = []
    for blk in blocks:
        text = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", " ", blk.text)
        text = " ".join(text.split()).strip()
        if len(text) < 3:
            continue
        heading = " ".join(blk.heading.split()).strip() if blk.heading else None
        cleaned.append(RawBlock(text=text, heading=heading, page_number=blk.page_number))
    if not cleaned:
        raise ValueError("Document contained no usable text after preprocessing.")
    return cleaned


async def _cleanup_previous_artifacts(db: AsyncSession, source_id: str) -> None:
    """Remove prior documents, chunks, embeddings, and FTS entries before re-ingestion."""
    await delete_chunks_for_source(db, source_id)
    await db.execute(delete(ChunkEmbedding).where(ChunkEmbedding.source_id == source_id))
    await db.execute(delete(ExtractedDocument).where(ExtractedDocument.source_id == source_id))
    await db.commit()


async def _persist_chunks(
    db: AsyncSession,
    document: ExtractedDocument,
    blocks: list[RawBlock],
    source_name: str,
) -> list[KnowledgeChunk]:
    chunks = chunk_blocks(blocks, source_name)
    orm_chunks: list[KnowledgeChunk] = []
    for chunk in chunks:
        orm_chunk = KnowledgeChunk(
            document_id=document.id,
            content=chunk.content,
            heading=chunk.heading,
            page_number=chunk.page_number,
            source_reference=chunk.source_reference,
            token_count=chunk.token_count,
            chunk_index=chunk.chunk_index,
            metadata_json=json.dumps(chunk.metadata) if chunk.metadata else None,
        )
        db.add(orm_chunk)
        orm_chunks.append(orm_chunk)
    await db.commit()
    for c in orm_chunks:
        await db.refresh(c)
    logger.info("Persisted %d chunks for document %s", len(orm_chunks), document.id)
    return orm_chunks


async def run_ingestion(source_id: str) -> None:
    """
    Background worker entry point. Creates its own independent AsyncSession
    so it never depends on a request-scoped DB session.
    """
    async with SessionLocal() as db:
        result = await db.execute(select(Source).where(Source.id == source_id))
        source = result.scalar_one_or_none()
        if source is None:
            logger.error("Source %s not found", source_id)
            return

        source_type = source.source_type
        source_name = source.source_name
        source_url = source.source_url
        storage_key = source.storage_key
        project_id = source.project_id

        try:
            await _update_source_stage(
                db, source_id,
                status="processing",
                stage="validating",
                progress_pct=15,
                stage_detail="Validating source and cleaning prior artifacts",
                clear_error=True,
            )
            await _cleanup_previous_artifacts(db, source_id)

            raw_bytes: bytes | None = None
            if source_type in ("pdf", "docx", "markdown", "txt"):
                if not storage_key:
                    raise ValueError(f"Source {source_id} has no storage_key.")
                from app.services.s3 import download_object_bytes
                raw_bytes = await asyncio.to_thread(download_object_bytes, storage_key)
                if not raw_bytes:
                    raise ValueError("Uploaded file is empty.")
                if source_type == "pdf" and not raw_bytes.lstrip().startswith(b"%PDF-"):
                    raise ValueError("Invalid PDF file: missing %PDF- header.")

            await _update_source_stage(
                db, source_id,
                stage="extracting",
                progress_pct=35,
                stage_detail=f"Extracting text from {source_type.upper()}",
            )
            quality_meta: dict = {"source_type": source_type}
            if source_type == "pdf":
                assert raw_bytes is not None
                from app.ingestion.pdf_parser import extract_pdf_with_quality
                raw_blocks, quality_report = await asyncio.to_thread(
                    extract_pdf_with_quality, raw_bytes, source_name
                )
                quality_meta["pdf_quality"] = quality_report.to_dict()
            else:
                raw_blocks = await asyncio.to_thread(
                    _dispatch_sync, source_type, source_name, source_url, raw_bytes
                )

            await _update_source_stage(
                db, source_id,
                stage="preprocessing",
                progress_pct=50,
                stage_detail=f"Cleaning and normalizing {len(raw_blocks)} extracted blocks",
            )
            cleaned_blocks = _preprocess_blocks(raw_blocks)

            await _update_source_stage(
                db, source_id,
                stage="chunking",
                progress_pct=65,
                stage_detail="Splitting document into semantic chunks",
            )
            doc = ExtractedDocument(
                source_id=source_id,
                title=source_name,
                extraction_status="done",
                metadata_json=json.dumps(quality_meta),
            )
            db.add(doc)
            await db.flush()
            orm_chunks = await _persist_chunks(db, doc, cleaned_blocks, source_name)

            await _update_source_stage(
                db, source_id,
                stage="embedding",
                progress_pct=80,
                stage_detail=f"Generating vector embeddings for {len(orm_chunks)} chunks",
                chunk_count=len(orm_chunks),
            )
            await persist_chunk_embeddings(db, project_id, source_id, orm_chunks)

            await _update_source_stage(
                db, source_id,
                stage="indexing",
                progress_pct=92,
                stage_detail="Building full-text search index and knowledge graph",
            )
            from app.ingestion.knowledge_processor import process_knowledge
            await process_knowledge(source_id, project_id, db)

            await _update_source_stage(
                db, source_id,
                status="done",
                stage="completed",
                progress_pct=100,
                stage_detail=f"Completed ({len(orm_chunks)} chunks indexed)",
                chunk_count=len(orm_chunks),
            )
            logger.info("Ingestion complete for source %s (%s)", source_id, source_name)

        except Exception as exc:
            logger.exception("Ingestion failed for source %s: %s", source_id, exc)
            await _update_source_stage(
                db, source_id,
                status="error",
                stage="failed",
                stage_detail="Ingestion failed",
                error=str(exc),
            )


def _dispatch_sync(
    stype: str,
    source_name: str,
    source_url: str | None,
    file_bytes: bytes | None,
) -> list[RawBlock]:
    """Synchronous parser/crawler dispatcher (executed inside asyncio.to_thread)."""
    if stype in ("pdf", "docx", "markdown", "txt"):
        assert file_bytes is not None
        return _parse_file(file_bytes, stype, source_name)
    if stype == "url":
        if not source_url:
            raise ValueError("URL source is missing source_url.")
        from app.ingestion.web_crawler import crawl_url
        return crawl_url(source_url)
    if stype == "github":
        if not source_url:
            raise ValueError("GitHub source is missing source_url.")
        from app.ingestion.github_ingester import ingest_github
        return ingest_github(source_url)
    raise ValueError(f"Unsupported source type: {stype!r}")


def _parse_file(file_bytes: bytes, source_type: str, source_name: str) -> list[RawBlock]:
    if source_type == "pdf":
        from app.ingestion.pdf_parser import parse_pdf
        return parse_pdf(file_bytes, source_name)
    if source_type == "docx":
        from app.ingestion.docx_parser import parse_docx
        return parse_docx(file_bytes, source_name)
    if source_type == "markdown":
        from app.ingestion.text_parser import parse_markdown
        return parse_markdown(file_bytes.decode("utf-8", errors="replace"), source_name)
    if source_type == "txt":
        from app.ingestion.text_parser import parse_text
        return parse_text(file_bytes.decode("utf-8", errors="replace"), source_name)
    raise ValueError(f"No file parser for type: {source_type!r}")
