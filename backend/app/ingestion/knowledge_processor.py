"""
Knowledge processor — runs after ingestion pipeline to:
  1. Index all chunks into the FTS5 search table
  2. Extract topics and entities from chunks
  3. Persist Topic and KnowledgeEntity rows

Called automatically at the end of run_ingestion() in pipeline.py.
"""

from __future__ import annotations
import json
import logging

from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.fts import ensure_fts_table, index_chunk
from app.ingestion.entity_extractor import extract_entities_from_chunks
from app.models.knowledge import KnowledgeEntity, Topic
from app.models.source import ExtractedDocument, KnowledgeChunk, Source

logger = logging.getLogger("icecream.knowledge")


async def process_knowledge(
    source_id: str,
    project_id: str,
    db: AsyncSession,
) -> None:
    """
    Entry point called after chunks are persisted.
    Runs FTS indexing + entity/topic extraction for all chunks of this source.
    """
    # Ensure FTS table exists
    await ensure_fts_table(db)

    # Load all chunks for this source
    result = await db.execute(
        select(KnowledgeChunk, ExtractedDocument)
        .join(ExtractedDocument, KnowledgeChunk.document_id == ExtractedDocument.id)
        .where(ExtractedDocument.source_id == source_id)
    )
    rows = result.all()

    if not rows:
        logger.warning("No chunks found for source %s — skipping knowledge processing", source_id)
        return

    # Build chunk dicts for entity extractor
    chunk_dicts: list[dict] = []
    for chunk, doc in rows:
        chunk_dicts.append({
            "id": chunk.id,
            "content": chunk.content,
            "heading": chunk.heading,
            "source_reference": chunk.source_reference,
            "page_number": chunk.page_number,
        })

    # 1. FTS indexing
    source_result = await db.execute(select(Source).where(Source.id == source_id))
    source = source_result.scalar_one_or_none()

    for chunk_dict in chunk_dicts:
        await index_chunk(
            db=db,
            chunk_id=chunk_dict["id"],
            project_id=project_id,
            source_id=source_id,
            content=chunk_dict["content"],
            heading=chunk_dict.get("heading"),
            source_reference=chunk_dict.get("source_reference"),
        )

    await db.commit()
    logger.info("FTS indexed %d chunks for source %s", len(chunk_dicts), source_id)

    # 2. Entity + topic extraction
    topics, entities = extract_entities_from_chunks(chunk_dicts)

    # 3. Persist topics (upsert by project_id + name)
    for topic_data in topics:
        existing = await db.execute(
            select(Topic).where(
                Topic.project_id == project_id,
                Topic.name == topic_data.name,
            )
        )
        existing_topic = existing.scalar_one_or_none()

        if existing_topic:
            # Merge: increment chunk count, add new source refs
            existing_topic.chunk_count += topic_data.chunk_count
            existing_refs = json.loads(existing_topic.source_references or "[]")
            merged = list(set(existing_refs + topic_data.source_references))
            existing_topic.source_references = json.dumps(merged[:20])
        else:
            db.add(
                Topic(
                    project_id=project_id,
                    name=topic_data.name,
                    source_references=json.dumps(topic_data.source_references[:20]),
                    chunk_count=topic_data.chunk_count,
                )
            )

    await db.flush()

    # 4. Persist entities (upsert by project_id + entity_type + name)
    for entity_data in entities:
        existing = await db.execute(
            select(KnowledgeEntity).where(
                KnowledgeEntity.project_id == project_id,
                KnowledgeEntity.entity_type == entity_data.entity_type,
                KnowledgeEntity.name == entity_data.name,
            )
        )
        existing_entity = existing.scalar_one_or_none()

        if existing_entity:
            # Merge source references
            existing_refs = (existing_entity.source_reference or "").split("|")
            new_refs = entity_data.source_references
            merged = list(set(existing_refs + new_refs))
            existing_entity.source_reference = "|".join(merged[:20])
        else:
            db.add(
                KnowledgeEntity(
                    project_id=project_id,
                    entity_type=entity_data.entity_type,
                    name=entity_data.name,
                    description=entity_data.description,
                    source_reference="|".join(entity_data.source_references[:20]),
                    confidence=entity_data.confidence,
                )
            )

    await db.commit()
    logger.info(
        "Knowledge processed for source %s: %d topics, %d entities",
        source_id, len(topics), len(entities),
    )
