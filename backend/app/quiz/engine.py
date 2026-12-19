"""
AI-powered adaptive quiz generation engine using Gemini Flash.

Workflow:
  1. Load knowledge chunks for the selected project/sources.
  2. Build or reuse cached structured knowledge per source (DocumentKnowledge / RepositoryKnowledge).
  3. Synthesize combined multi-source knowledge (if >= 2 sources).
  4. Estimate adaptive question count for the selected mode:
       - quick_quiz (beginner, internal target 10-15)
       - standard_assessment (intermediate, internal target 20-30)
       - deep_assessment (advanced, internal target 35-50)
  5. Generate evidence-grounded questions in controlled batches across topics & all 8 types.
  6. Run deterministic validation + independent Gemini validation + bounded regeneration.
  7. Deduplicate and return validated questions + token usage + sufficiency note.

Never silently falls back to rule-based generation on AI failure.
"""

from __future__ import annotations

import json
import logging
from dataclasses import dataclass, field
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.knowledge_service import (
    get_or_build_source_knowledge,
    synthesize_combined_knowledge,
)
from app.ai.prompts import (
    SYSTEM_GUARDRAIL,
    question_count_estimation_prompt,
    question_generation_prompt,
    question_regeneration_prompt,
    question_validation_prompt,
)
from app.ai.provider import AIProvider, AIProviderError, TokenUsage, get_ai_provider
from app.models.knowledge import Topic
from app.models.source import ExtractedDocument, KnowledgeChunk, Source
from app.quiz.schemas import (
    ALL_ACTIVITY_TYPES,
    QUIZ_MODE_CONFIG,
    AIQuestionBatch,
    AIQuestionItem,
    GeneratedQuestion,
    QuestionCountEstimate,
    QuestionValidationMeta,
    QuizConfig,
    ValidationAuditBatch,
    ValidationAuditItem,
    resolve_mode,
)
from app.quiz.validator import DuplicateDetector, validate_question

logger = logging.getLogger("icecream.quiz")

_MAX_BATCH_SIZE = 15
_MAX_REGEN_ATTEMPTS = 5
_MAX_EVIDENCE_CHARS = 38_000


@dataclass
class QuizGenerationResult:
    questions: list[GeneratedQuestion] = field(default_factory=list)
    mode: str = "quick_quiz"
    difficulty: str = "beginner"
    model_name: str = ""
    token_usage: TokenUsage = field(default_factory=TokenUsage)
    sufficiency_note: str = ""
    validation_stats: dict[str, int] = field(default_factory=dict)


def _format_source_reference(item: AIQuestionItem) -> str:
    if not item.sources:
        return "Uploaded source"
    refs: list[str] = []
    for s in item.sources[:2]:
        parts: list[str] = []
        if s.file_path:
            parts.append(s.file_path)
            if s.line_range:
                parts.append(f"L{s.line_range}")
            if s.commit_sha:
                parts.append(f"@{s.commit_sha[:7]}")
        else:
            if s.section:
                parts.append(s.section)
            if s.page:
                parts.append(f"p.{s.page}")
        if not parts and s.source_id:
            parts.append(s.source_id)
        refs.append(" ".join(parts) if parts else "Source evidence")
    return " · ".join(dict.fromkeys(refs))


def _ai_item_to_generated(
    item: AIQuestionItem,
    default_difficulty: str,
    validation: QuestionValidationMeta | None = None,
) -> GeneratedQuestion:
    q_type = item.type.strip().lower()
    options = item.options
    if q_type == "true_false":
        options = ["True", "False"]
    elif q_type == "yes_no":
        options = ["Yes", "No"]

    rubric: dict[str, Any] | None = None
    if q_type == "short_answer":
        rubric = {
            "required_points": item.required_points or [item.correct_answer],
            "expected_answer": item.correct_answer,
            "source_evidence": " ".join(s.evidence for s in item.sources if s.evidence)[:600],
        }
    elif q_type in ("fill_blank", "single_word", "guess_the_answer") and item.acceptable_answers:
        rubric = {"acceptable_answers": item.acceptable_answers}

    return GeneratedQuestion(
        activity_type=q_type,
        question_text=item.question.strip(),
        options=options,
        correct_answer=item.correct_answer.strip(),
        explanation=item.explanation.strip(),
        source_reference=_format_source_reference(item),
        difficulty=item.difficulty if item.difficulty in ("beginner", "intermediate", "advanced") else default_difficulty,
        topic=item.topic.strip(),
        evaluation_rubric=rubric,
        sources=item.sources,
        validation=validation or QuestionValidationMeta(),
    )


def _select_evidence_excerpts(
    chunks: list[dict[str, Any]],
    max_chars: int = _MAX_EVIDENCE_CHARS,
) -> str:
    """Evenly sample chunks across all selected sources/pages so coverage is never front-loaded."""
    if not chunks:
        return ""
    total = sum(len(c["content"]) for c in chunks)
    step = max(1, total // max_chars) if total > max_chars and len(chunks) > 10 else 1
    sampled = chunks[::step] if step > 1 else chunks

    lines: list[str] = []
    used = 0
    for c in sampled:
        meta = f"[source_id={c['source_id']}, type={c['source_type']}, name={c['source_name']}"
        if c.get("page_number"):
            meta += f", page={c['page_number']}"
        if c.get("heading"):
            meta += f", section={c['heading']}"
        meta += "]"
        block = f"{meta}\n{c['content'].strip()}\n"
        if used + len(block) > max_chars:
            break
        lines.append(block)
        used += len(block)
    return "\n".join(lines)


async def generate_quiz_ai(
    config: QuizConfig,
    db: AsyncSession,
    provider: AIProvider | None = None,
) -> QuizGenerationResult:
    """
    Execute the full AI-powered adaptive quiz generation pipeline.
    Raises AIProviderError on AI failures (never falls back silently).
    """
    ai = provider or get_ai_provider()
    mode = resolve_mode(config.mode, config.difficulty)
    mode_spec = QUIZ_MODE_CONFIG[mode]
    difficulty = mode_spec["difficulty"]
    target_min = mode_spec["target_min"]
    target_max = mode_spec["target_max"]

    # ── 1. Load sources & chunks ──────────────────────────────────────────
    src_stmt = select(Source).where(
        Source.project_id == config.project_id,
        Source.status == "done",
    )
    if config.source_ids:
        src_stmt = src_stmt.where(Source.id.in_(config.source_ids))
    src_result = await db.execute(src_stmt)
    selected_sources = src_result.scalars().all()

    if not selected_sources:
        logger.warning("No processed sources found for project %s", config.project_id)
        return QuizGenerationResult(
            mode=mode,
            difficulty=difficulty,
            sufficiency_note="No processed sources were found for the current selection.",
        )

    source_map = {s.id: s for s in selected_sources}

    chunk_stmt = (
        select(KnowledgeChunk, ExtractedDocument.source_id)
        .join(ExtractedDocument, KnowledgeChunk.document_id == ExtractedDocument.id)
        .where(ExtractedDocument.source_id.in_(list(source_map.keys())))
        .order_by(ExtractedDocument.source_id, KnowledgeChunk.chunk_index)
    )
    if config.topic_filter:
        topic_result = await db.execute(
            select(Topic).where(
                Topic.project_id == config.project_id,
                Topic.name == config.topic_filter,
            )
        )
        if topic_result.scalar_one_or_none():
            chunk_stmt = chunk_stmt.where(KnowledgeChunk.heading == config.topic_filter)

    chunk_rows = (await db.execute(chunk_stmt)).all()
    if not chunk_rows:
        return QuizGenerationResult(
            mode=mode,
            difficulty=difficulty,
            sufficiency_note="Selected sources contain no extracted knowledge chunks.",
        )

    chunks_by_source: dict[str, list[dict[str, Any]]] = {sid: [] for sid in source_map}
    all_chunks: list[dict[str, Any]] = []
    for chunk_orm, sid in chunk_rows:
        src = source_map[sid]
        entry = {
            "id": chunk_orm.id,
            "source_id": sid,
            "source_type": src.source_type,
            "source_name": src.source_name,
            "content": chunk_orm.content,
            "heading": chunk_orm.heading,
            "source_reference": chunk_orm.source_reference or src.source_name,
            "page_number": chunk_orm.page_number,
        }
        chunks_by_source[sid].append(entry)
        all_chunks.append(entry)

    total_usage = TokenUsage()

    # ── 2. AI Document & Repository Understanding (cached per source) ─────
    source_knowledges: list[dict[str, Any]] = []
    for sid, src in source_map.items():
        s_chunks = chunks_by_source.get(sid, [])
        if not s_chunks:
            continue
        k_data, k_usage, _ = await get_or_build_source_knowledge(
            source_id=sid,
            source_type=src.source_type,
            source_name=src.source_name,
            source_url=src.source_url,
            chunks=s_chunks,
            provider=ai,
            db=db,
        )
        total_usage.add(k_usage)
        source_knowledges.append(k_data)

    # ── 3. Combined Knowledge Synthesis ───────────────────────────────────
    combined_knowledge, synth_usage = await synthesize_combined_knowledge(
        config.project_id,
        source_knowledges,
        ai,
    )
    total_usage.add(synth_usage)
    compact_knowledge_json = json.dumps(combined_knowledge)[:32_000]

    # ── 4. Adaptive Question-Count Estimation ─────────────────────────────
    est_prompt = question_count_estimation_prompt(
        mode=mode,
        target_min=target_min,
        target_max=target_max,
        knowledge_json=compact_knowledge_json,
    )
    estimate, est_usage = await ai.generate_structured(
        est_prompt,
        QuestionCountEstimate,
        system_instruction=SYSTEM_GUARDRAIL,
        temperature=0.1,
    )
    total_usage.add(est_usage)

    desired_count = config.question_count or estimate.recommended_count
    target_count = max(1, min(desired_count, estimate.max_supported_count, target_max))
    topic_plan = estimate.topic_distribution or combined_knowledge.get("knowledge_topics", []) or ["Core Concepts"]
    sufficiency_note = estimate.sufficiency_note.strip()
    if target_count < target_min and not sufficiency_note:
        sufficiency_note = (
            f"Generated {target_count} evidence-grounded questions; the selected sources "
            f"did not contain enough distinct verified facts for {target_min}+ questions."
        )

    # ── 5. Batched Evidence-Grounded Question Generation ──────────────────
    allowed_types = [t for t in config.activity_types if t in ALL_ACTIVITY_TYPES] or list(ALL_ACTIVITY_TYPES)
    evidence_excerpts = _select_evidence_excerpts(all_chunks)

    raw_items: list[AIQuestionItem] = []
    remaining = target_count
    batch_num = 0
    while remaining > 0 and batch_num < 4:
        batch_size = min(_MAX_BATCH_SIZE, remaining)
        # Rotate topic slice per batch for broad coverage
        rotated_topics = topic_plan[batch_num:] + topic_plan[:batch_num]
        gen_prompt = question_generation_prompt(
            mode=mode,
            difficulty=difficulty,
            target_count=batch_size,
            activity_types=allowed_types,
            topic_plan=rotated_topics[:10],
            knowledge_json=compact_knowledge_json,
            evidence_excerpts=evidence_excerpts,
        )
        batch, gen_usage = await ai.generate_structured(
            gen_prompt,
            AIQuestionBatch,
            system_instruction=SYSTEM_GUARDRAIL,
            temperature=0.25,
        )
        total_usage.add(gen_usage)
        for idx, item in enumerate(batch.questions):
            if not item.question_id:
                item.question_id = f"q_{batch_num}_{idx}"
            raw_items.append(item)
        remaining -= batch_size
        batch_num += 1

    if not raw_items:
        return QuizGenerationResult(
            mode=mode,
            difficulty=difficulty,
            model_name=total_usage.model,
            token_usage=total_usage,
            sufficiency_note=sufficiency_note or "No reliable questions could be generated from the selected sources.",
        )

    # ── 6. Independent Gemini Validation + Deterministic Checks ───────────
    compact_items = json.dumps([i.model_dump() for i in raw_items])[:32_000]
    val_prompt = question_validation_prompt(compact_items, evidence_excerpts[:28_000])
    audit_batch, val_usage = await ai.generate_structured(
        val_prompt,
        ValidationAuditBatch,
        system_instruction=SYSTEM_GUARDRAIL,
        temperature=0.1,
    )
    total_usage.add(val_usage)

    audit_map: dict[str, ValidationAuditItem] = {
        r.question_id: r for r in audit_batch.results
    }

    deduper = DuplicateDetector()
    accepted: list[GeneratedQuestion] = []
    failed_for_regen: list[tuple[AIQuestionItem, str]] = []
    rejected_count = 0

    for item in raw_items:
        audit = audit_map.get(item.question_id)
        val_meta = QuestionValidationMeta(
            source_supported=audit.source_supported if audit else True,
            answer_consistent=audit.answer_consistent if audit else True,
            explanation_supported=audit.explanation_supported if audit else True,
            distractors_valid=audit.distractors_valid if audit else True,
            unambiguous=audit.unambiguous if audit else True,
            citation_valid=audit.citation_valid if audit else True,
            numerical_consistent=audit.numerical_consistent if audit else True,
            passed=audit.passed if audit else True,
            failure_reason=audit.failure_reason if audit else "",
        )
        candidate = _ai_item_to_generated(item, difficulty, val_meta)
        det_errors = validate_question(candidate)

        if det_errors or not val_meta.passed:
            reason = "; ".join(det_errors) if det_errors else val_meta.failure_reason
            failed_for_regen.append((item, reason or "Failed validation"))
            continue

        if deduper.is_duplicate(candidate):
            rejected_count += 1
            continue

        accepted.append(candidate)

    # Bounded regeneration for failed questions
    regen_count = 0
    for item, reason in failed_for_regen[:_MAX_REGEN_ATTEMPTS]:
        if len(accepted) >= target_count:
            break
        regen_prompt = question_regeneration_prompt(
            json.dumps(item.model_dump()),
            reason,
            evidence_excerpts[:24_000],
        )
        try:
            regen_batch, regen_usage = await ai.generate_structured(
                regen_prompt,
                AIQuestionBatch,
                system_instruction=SYSTEM_GUARDRAIL,
                temperature=0.2,
            )
            total_usage.add(regen_usage)
            regen_count += 1
            for r_item in regen_batch.questions[:1]:
                r_cand = _ai_item_to_generated(r_item, difficulty)
                if not validate_question(r_cand) and not deduper.is_duplicate(r_cand):
                    accepted.append(r_cand)
        except AIProviderError:
            rejected_count += 1

    return QuizGenerationResult(
        questions=accepted[:target_count],
        mode=mode,
        difficulty=difficulty,
        model_name=total_usage.model,
        token_usage=total_usage,
        sufficiency_note=sufficiency_note,
        validation_stats={
            "generated_raw": len(raw_items),
            "accepted": len(accepted[:target_count]),
            "regenerated": regen_count,
            "rejected": rejected_count + max(0, len(failed_for_regen) - regen_count),
        },
    )


async def generate_quiz(
    config: QuizConfig,
    db: AsyncSession,
    provider: AIProvider | None = None,
) -> list[GeneratedQuestion]:
    """Backwards-compatible wrapper returning just the list of GeneratedQuestions."""
    res = await generate_quiz_ai(config, db, provider=provider)
    return res.questions
