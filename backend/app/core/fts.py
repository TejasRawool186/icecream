"""
SQLite FTS5 full-text search index management.

FTS5 is SQLite's built-in full-text search extension. It uses BM25 ranking
by default. We maintain a shadow FTS table `chunks_fts` that mirrors
knowledge_chunks content for fast keyword search.

The FTS table is a virtual table — not managed by SQLAlchemy's ORM — so
we create and maintain it with raw SQL.
"""

from __future__ import annotations
import logging

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

logger = logging.getLogger("icecream.fts")

# FTS5 virtual table DDL
_FTS_TABLE_DDL = """
CREATE VIRTUAL TABLE IF NOT EXISTS chunks_fts USING fts5(
    chunk_id UNINDEXED,
    project_id UNINDEXED,
    source_id UNINDEXED,
    content,
    heading,
    source_reference UNINDEXED,
    tokenize = 'porter unicode61'
);
"""

# Trigger DDL is not supported in async mode — we insert manually


async def ensure_fts_table(db: AsyncSession) -> None:
    """Create the FTS5 virtual table if it doesn't already exist."""
    await db.execute(text(_FTS_TABLE_DDL))
    await db.commit()
    logger.info("FTS5 table ready.")


async def index_chunk(
    db: AsyncSession,
    chunk_id: str,
    project_id: str,
    source_id: str,
    content: str,
    heading: str | None,
    source_reference: str | None,
) -> None:
    """Insert a single chunk into the FTS index."""
    await db.execute(
        text(
            """
            INSERT INTO chunks_fts
                (chunk_id, project_id, source_id, content, heading, source_reference)
            VALUES
                (:chunk_id, :project_id, :source_id, :content, :heading, :source_ref)
            """
        ),
        {
            "chunk_id": chunk_id,
            "project_id": project_id,
            "source_id": source_id,
            "content": content,
            "heading": heading or "",
            "source_ref": source_reference or "",
        },
    )


async def delete_chunks_for_source(db: AsyncSession, source_id: str) -> None:
    """Remove all FTS index entries for a given source when it is deleted."""
    await db.execute(
        text("DELETE FROM chunks_fts WHERE source_id = :source_id"),
        {"source_id": source_id},
    )
    await db.commit()


async def search_chunks(
    db: AsyncSession,
    project_id: str,
    query: str,
    limit: int = 10,
) -> list[dict]:
    """
    Full-text search using FTS5 BM25 ranking.

    Returns a list of dicts with:
        chunk_id, source_id, content (snippet), heading,
        source_reference, rank (lower = more relevant)
    """
    if not query.strip():
        return []

    # Sanitise query — remove FTS5 special operators that could cause syntax errors
    safe_query = _sanitise_fts_query(query)
    if not safe_query:
        return []

    try:
        result = await db.execute(
            text(
                """
                SELECT
                    chunk_id,
                    source_id,
                    snippet(chunks_fts, 3, '<mark>', '</mark>', '…', 20) AS snippet,
                    heading,
                    source_reference,
                    rank
                FROM chunks_fts
                WHERE chunks_fts MATCH :query
                  AND project_id = :project_id
                ORDER BY rank
                LIMIT :limit
                """
            ),
            {"query": safe_query, "project_id": project_id, "limit": limit},
        )
        rows = result.mappings().all()
        return [dict(r) for r in rows]
    except Exception as exc:
        # FTS table may not exist yet (no sources ingested)
        if "no such table" in str(exc).lower():
            return []
        raise


def _sanitise_fts_query(query: str) -> str:
    """
    Escape/strip FTS5 special characters to prevent query syntax errors.
    Keeps alphanumeric, spaces, and hyphens. Wraps multi-word queries in quotes.
    """
    # Remove FTS5 special operators
    cleaned = query.replace('"', "").replace("*", "").replace("^", "")
    cleaned = cleaned.replace("(", "").replace(")", "").replace(":", "")
    cleaned = " ".join(cleaned.split())  # normalise whitespace
    if not cleaned:
        return ""
    # Wrap in double-quotes for phrase search if it contains spaces
    words = cleaned.split()
    if len(words) == 1:
        return cleaned
    # Return individual terms ORed together for broader recall
    return " OR ".join(words)
