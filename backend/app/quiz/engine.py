"""
Quiz generation engine.

Workflow (SRS §10.1):
  1. Load knowledge chunks for the project (optionally filtered by topic).
  2. Load all extracted entities for the project.
  3. Shuffle chunks to get varied questions.
  4. For each requested activity type, attempt to generate a question
     from successive chunks until the target count is reached.
  5. Validate every question before accepting it.
  6. Deduplicate.
  7. Return the validated question set.

This engine is LLM-free — it uses template generators in generators.py.
"""

from __future__ import annotations
import logging
import random
from collections import defaultdict

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.knowledge import KnowledgeEntity, Topic
from app.models.source import ExtractedDocument, KnowledgeChunk, Source
from app.quiz.generators import (
    gen_fill_blank,
    gen_guess_the_answer,
    gen_multiple_choice,
    gen_odd_one_out,
    gen_short_answer,
    gen_single_word,
    gen_true_false,
    gen_yes_no,
)
from app.quiz.schemas import GeneratedQuestion, QuizConfig
from app.quiz.validator import DuplicateDetector, validate_question

logger = logging.getLogger("icecream.quiz")

# Maps activity_type → generator function
_GENERATORS = {
    "multiple_choice":  gen_multiple_choice,
    "true_false":       gen_true_false,
    "fill_blank":       gen_fill_blank,
    "single_word":      gen_single_word,
    "short_answer":     gen_short_answer,
    "yes_no":           gen_yes_no,
    "odd_one_out":      gen_odd_one_out,
    "guess_the_answer": gen_guess_the_answer,
}

# Max attempts per question slot before giving up
_MAX_ATTEMPTS = 20


async def generate_quiz(
    config: QuizConfig,
    db: AsyncSession,
) -> list[GeneratedQuestion]:
    """
    Generate a quiz for the given project using the provided configuration.
    Returns a list of validated GeneratedQuestion objects (may be fewer than
    requested if insufficient source material exists).
    """
    project_id = config.project_id

    # ── 1. Load chunks ─────────────────────────────────────────────────────
    stmt = (
        select(KnowledgeChunk)
        .join(ExtractedDocument, KnowledgeChunk.document_id == ExtractedDocument.id)
        .join(Source, ExtractedDocument.source_id == Source.id)
        .where(Source.project_id == project_id)
        .order_by(KnowledgeChunk.chunk_index)
    )

    # Topic filter
    if config.topic_filter:
        topic_result = await db.execute(
            select(Topic).where(
                Topic.project_id == project_id,
                Topic.name == config.topic_filter,
            )
        )
        topic = topic_result.scalar_one_or_none()
        if topic:
            stmt = stmt.where(KnowledgeChunk.heading == config.topic_filter)

    result = await db.execute(stmt)
    chunks_orm = result.scalars().all()

    if not chunks_orm:
        logger.warning("No chunks found for project %s — cannot generate quiz", project_id)
        return []

    # Convert to plain dicts for generators
    chunks = [
        {
            "id": c.id,
            "content": c.content,
            "heading": c.heading,
            "source_reference": c.source_reference,
            "page_number": c.page_number,
        }
        for c in chunks_orm
    ]
    random.shuffle(chunks)

    # ── 2. Load entities ────────────────────────────────────────────────────
    ent_result = await db.execute(
        select(KnowledgeEntity).where(KnowledgeEntity.project_id == project_id)
    )
    entities = [
        {
            "id": e.id,
            "name": e.name,
            "entity_type": e.entity_type,
            "source_reference": e.source_reference,
        }
        for e in ent_result.scalars().all()
    ]

    if not entities:
        logger.warning("No entities found for project %s — quiz quality may be low", project_id)

    # ── 3. Generate questions ───────────────────────────────────────────────
    deduper = DuplicateDetector()
    questions: list[GeneratedQuestion] = []

    # Distribute requested count across requested activity types
    types = [t for t in config.activity_types if t in _GENERATORS]
    if not types:
        logger.error("No valid activity types in config: %s", config.activity_types)
        return []

    per_type = max(1, config.question_count // len(types))
    remainder = config.question_count - per_type * len(types)

    slots: dict[str, int] = {t: per_type for t in types}
    # Give remainder to first types
    for i, t in enumerate(types):
        if i < remainder:
            slots[t] += 1

    for activity_type, target_count in slots.items():
        generator = _GENERATORS[activity_type]
        generated_for_type = 0
        chunk_idx = 0
        attempts = 0

        while generated_for_type < target_count and attempts < _MAX_ATTEMPTS * target_count:
            if chunk_idx >= len(chunks):
                chunk_idx = 0  # wrap around

            chunk = chunks[chunk_idx]
            chunk_idx += 1
            attempts += 1

            # Pass relevant entities (prefer those mentioned in this chunk)
            relevant_entities = _rank_entities_for_chunk(chunk, entities)

            q = generator(chunk, relevant_entities, config.difficulty)

            if q is None:
                continue

            errors = validate_question(q)
            if errors:
                logger.debug("Question rejected %s: %s", activity_type, errors)
                continue

            if deduper.is_duplicate(q):
                logger.debug("Duplicate question skipped: %s", activity_type)
                continue

            questions.append(q)
            generated_for_type += 1

        if generated_for_type < target_count:
            logger.warning(
                "Only generated %d/%d %s questions for project %s",
                generated_for_type, target_count, activity_type, project_id,
            )

    # Shuffle final set
    random.shuffle(questions)

    logger.info(
        "Quiz generation complete for project %s: %d questions requested, %d produced",
        project_id, config.question_count, len(questions),
    )
    return questions


def _rank_entities_for_chunk(
    chunk: dict,
    all_entities: list[dict],
) -> list[dict]:
    """
    Return entities sorted so those mentioned in this chunk come first.
    This gives generators the best chance of finding a matching entity.
    """
    import re
    content = (chunk.get("content") or "").lower()

    def score(e: dict) -> int:
        name = (e.get("name") or "").lower()
        return 1 if name and re.search(r"\b" + re.escape(name) + r"\b", content) else 0

    return sorted(all_entities, key=score, reverse=True)
