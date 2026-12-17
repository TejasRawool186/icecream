"""
Local dense vector embeddings & cosine-similarity search for KnowledgeChunks.

Uses deterministic signed feature-hashing over word unigrams, bigrams, and
character 3-grams projected into a 256-dimensional L2-normalized float vector.
Zero external API keys required, sub-millisecond per chunk, and works offline.
"""

from __future__ import annotations

import hashlib
import json
import re
from typing import Iterable

import numpy as np
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.source import ChunkEmbedding, KnowledgeChunk

EMBEDDING_DIM = 256
_TOKEN_RE = re.compile(r"[a-z0-9_+#.-]{2,}")


def _hash_feature(feature: str) -> tuple[int, float]:
    digest = hashlib.blake2b(feature.encode("utf-8"), digest_size=8).digest()
    val = int.from_bytes(digest, "little")
    idx = val % EMBEDDING_DIM
    sign = 1.0 if ((val >> 16) & 1) == 0 else -1.0
    return idx, sign


def embed_text(text: str) -> list[float]:
    """Generate a 256-dim L2-normalized embedding vector for a text string."""
    vec = np.zeros(EMBEDDING_DIM, dtype=np.float32)
    tokens = _TOKEN_RE.findall(text.lower())
    if not tokens:
        return vec.tolist()

    for i, tok in enumerate(tokens):
        idx, sign = _hash_feature(f"w:{tok}")
        vec[idx] += sign * 1.5
        if i + 1 < len(tokens):
            b_idx, b_sign = _hash_feature(f"b:{tok}_{tokens[i + 1]}")
            vec[b_idx] += b_sign * 1.0
        if len(tok) >= 3:
            for j in range(len(tok) - 2):
                c_idx, c_sign = _hash_feature(f"c:{tok[j:j + 3]}")
                vec[c_idx] += c_sign * 0.4

    norm = float(np.linalg.norm(vec))
    if norm > 0.0:
        vec /= norm
    return [round(float(x), 6) for x in vec]


def embed_texts(texts: Iterable[str]) -> list[list[float]]:
    """Batch-embed multiple strings."""
    return [embed_text(t) for t in texts]


async def persist_chunk_embeddings(
    db: AsyncSession,
    project_id: str,
    source_id: str,
    chunks: list[KnowledgeChunk],
) -> int:
    """Compute and store embeddings for all chunks of a source."""
    await db.execute(
        delete(ChunkEmbedding).where(ChunkEmbedding.source_id == source_id)
    )
    for chunk in chunks:
        text_for_vec = f"{chunk.heading or ''} {chunk.content}".strip()
        vector = embed_text(text_for_vec)
        db.add(
            ChunkEmbedding(
                chunk_id=chunk.id,
                project_id=project_id,
                source_id=source_id,
                dimensions=EMBEDDING_DIM,
                vector_json=json.dumps(vector),
            )
        )
    await db.commit()
    return len(chunks)


async def vector_search(
    db: AsyncSession,
    project_id: str,
    query: str,
    limit: int = 10,
) -> list[dict]:
    """
    Search project chunks by cosine similarity against query embedding.
    Returns list of dicts matching FTS result shape + similarity score.
    """
    if not query.strip():
        return []

    q_vec = np.array(embed_text(query), dtype=np.float32)
    if float(np.linalg.norm(q_vec)) == 0.0:
        return []

    stmt = (
        select(ChunkEmbedding, KnowledgeChunk)
        .join(KnowledgeChunk, ChunkEmbedding.chunk_id == KnowledgeChunk.id)
        .where(ChunkEmbedding.project_id == project_id)
    )
    rows = (await db.execute(stmt)).all()
    if not rows:
        return []

    scored: list[tuple[float, ChunkEmbedding, KnowledgeChunk]] = []
    for emb, chunk in rows:
        try:
            c_vec = np.array(json.loads(emb.vector_json), dtype=np.float32)
            score = float(np.dot(q_vec, c_vec))
        except Exception:
            continue
        if score > 0.05:
            scored.append((score, emb, chunk))

    scored.sort(key=lambda item: item[0], reverse=True)
    results: list[dict] = []
    for score, emb, chunk in scored[:limit]:
        snippet = chunk.content[:260] + ("…" if len(chunk.content) > 260 else "")
        results.append(
            {
                "chunk_id": chunk.id,
                "source_id": emb.source_id,
                "snippet": snippet,
                "heading": chunk.heading,
                "source_reference": chunk.source_reference,
                "rank": round(-score, 4),
                "score": round(score, 4),
            }
        )
    return results

