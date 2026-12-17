"""
Ingestion pipeline orchestrator.

Dispatches to the correct parser/ingester based on source_type,
then persists ExtractedDocument + KnowledgeChunk rows in the database.
Updates Source.status throughout.
"""

from __future__ import annotations
import json
import logging

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.models.source import Source, ExtractedDocument, KnowledgeChunk
from app.ingestion.chunker import chunk_blocks
from app.core.config import get_settings

logger = logging.getLogger("icecream.ingestion")
settings = get_settings()


async def _update_source_status(
    db: AsyncSession, source_id: str, status: str, error: str | None = None
) -> None:
    result = await db.execute(select(Source).where(Source.id == source_id))
    source = result.scalar_one_or_none()
    if source:
        source.status = status
        if error:
            source.error_message = error[:2000]
        await db.commit()


async def _persist_chunks(
    db: AsyncSession,
    document: ExtractedDocument,
    blocks: list,
    source_name: str,
) -> None:
    chunks = chunk_blocks(blocks, source_name)
    for chunk in chunks:
        db.add(
            KnowledgeChunk(
                document_id=document.id,
                content=chunk.content,
                heading=chunk.heading,
                page_number=chunk.page_number,
                source_reference=chunk.source_reference,
                token_count=chunk.token_count,
                chunk_index=chunk.chunk_index,
                metadata_json=json.dumps(chunk.metadata) if chunk.metadata else None,
            )
        )
    await db.commit()
    logger.info("Persisted %d chunks for document %s", len(chunks), document.id)


async def run_ingestion(source_id: str, db: AsyncSession) -> None:
    """
    Main entry point. Called from background task after source upload is confirmed.
    1. Loads the Source row.
    2. Downloads file from S3 or uses URL.
    3. Dispatches to correct parser.
    4. Persists ExtractedDocument + KnowledgeChunks.
    5. Updates Source.status to 'done' or 'error'.
    """
    result = await db.execute(select(Source).where(Source.id == source_id))
    source = result.scalar_one_or_none()
    if source is None:
        logger.error("Source %s not found", source_id)
        return

    await _update_source_status(db, source_id, "processing")

    try:
        blocks = await _dispatch(source)

        # Create ExtractedDocument
        doc = ExtractedDocument(
            source_id=source.id,
            title=source.source_name,
            extraction_status="done",
            metadata_json=json.dumps({"source_type": source.source_type}),
        )
        db.add(doc)
        await db.flush()

        await _persist_chunks(db, doc, blocks, source.source_name)

        # Phase 3: index chunks into FTS and extract topics/entities
        from app.ingestion.knowledge_processor import process_knowledge
        await process_knowledge(source_id, source.project_id, db)

        await _update_source_status(db, source_id, "done")
        logger.info(
            "Ingestion complete for source %s (%s)", source_id, source.source_name
        )

    except Exception as exc:
        logger.error("Ingestion failed for source %s: %s", source_id, exc)
        await _update_source_status(db, source_id, "error", str(exc))


async def _dispatch(source: Source) -> list:
    """Route source to the correct parser/ingester. Returns RawBlock list."""
    stype = source.source_type

    if stype in ("pdf", "docx", "markdown", "txt"):
        if not source.storage_key:
            raise ValueError(f"Source {source.id} has no storage_key.")
        from app.services.s3 import download_object_bytes
        file_bytes = download_object_bytes(source.storage_key)
        return _parse_file(file_bytes, stype, source.source_name)

    elif stype == "url":
        if not source.source_url:
            raise ValueError(f"Source {source.id} has no source_url.")
        from app.ingestion.web_crawler import crawl_url
        return crawl_url(source.source_url)

    elif stype == "github":
        if not source.source_url:
            raise ValueError(f"Source {source.id} has no source_url.")
        from app.ingestion.github_ingester import ingest_github
        return ingest_github(source.source_url)

    else:
        raise ValueError(f"Unsupported source type: {stype!r}")


def _parse_file(file_bytes: bytes, source_type: str, source_name: str) -> list:
    if source_type == "pdf":
        from app.ingestion.pdf_parser import parse_pdf
        return parse_pdf(file_bytes, source_name)
    elif source_type == "docx":
        from app.ingestion.docx_parser import parse_docx
        return parse_docx(file_bytes, source_name)
    elif source_type == "markdown":
        from app.ingestion.text_parser import parse_markdown
        return parse_markdown(
            file_bytes.decode("utf-8", errors="replace"), source_name
        )
    elif source_type == "txt":
        from app.ingestion.text_parser import parse_text
        return parse_text(
            file_bytes.decode("utf-8", errors="replace"), source_name
        )
    else:
        raise ValueError(f"No file parser for type: {source_type!r}")
