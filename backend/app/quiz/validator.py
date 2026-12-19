"""
Deterministic question validator and semantic/lexical duplicate detector.

Every generated question must pass both:
  1. Deterministic structural, formatting, citation, and deduplication checks.
  2. Independent AI evidence validation (in engine.py).
"""

from __future__ import annotations

import hashlib
import re

from app.quiz.schemas import GeneratedQuestion

_VALID_TYPES = {
    "multiple_choice",
    "true_false",
    "fill_blank",
    "single_word",
    "short_answer",
    "yes_no",
    "odd_one_out",
    "guess_the_answer",
}

_VALID_DIFFICULTIES = {"beginner", "intermediate", "advanced"}
_STOPWORDS = {
    "the", "a", "an", "is", "are", "was", "were", "what", "which", "who",
    "in", "of", "to", "for", "and", "or", "on", "with", "that", "this",
    "from", "by", "as", "it", "how", "why", "when", "where", "does", "do",
}


def validate_question(q: GeneratedQuestion) -> list[str]:
    """Return a list of validation errors. Empty list means the question passed."""
    errors: list[str] = []

    if q.activity_type not in _VALID_TYPES:
        errors.append(f"Invalid activity_type: {q.activity_type!r}")

    if q.difficulty not in _VALID_DIFFICULTIES:
        errors.append(f"Invalid difficulty: {q.difficulty!r}")

    q_text = (q.question_text or "").strip()
    if len(q_text) < 12:
        errors.append("question_text too short (< 12 chars)")
    if len(q_text) > 700:
        errors.append("question_text too long (> 700 chars; avoid raw passage dumps)")

    if not q.correct_answer or not q.correct_answer.strip():
        errors.append("correct_answer is empty")

    if not q.explanation or len(q.explanation.strip()) < 10:
        errors.append("explanation is missing or too short")

    if not q.source_reference or not q.source_reference.strip():
        errors.append("source_reference is required")

    if not q.sources or not any((s.evidence or "").strip() for s in q.sources):
        errors.append("At least one source evidence passage is required")

    if q.activity_type in ("multiple_choice", "odd_one_out"):
        if not q.options or len(q.options) < 3:
            errors.append(f"{q.activity_type} requires at least 3 options")
        elif len({opt.strip().lower() for opt in q.options}) < len(q.options):
            errors.append(f"{q.activity_type} contains duplicate options")
        elif q.correct_answer.strip().lower() not in {o.strip().lower() for o in q.options}:
            errors.append("correct_answer must be present in options")

    elif q.activity_type == "true_false":
        if q.correct_answer.strip().lower() not in ("true", "false"):
            errors.append(f"true_false correct_answer must be True or False, got {q.correct_answer!r}")

    elif q.activity_type == "yes_no":
        if q.correct_answer.strip().lower() not in ("yes", "no"):
            errors.append(f"yes_no correct_answer must be Yes or No, got {q.correct_answer!r}")

    elif q.activity_type == "fill_blank":
        if "____" not in q_text:
            errors.append("fill_blank question_text must contain '______'")
        if len(q.correct_answer.split()) > 6:
            errors.append("fill_blank correct_answer should be a concise term/phrase")

    elif q.activity_type == "single_word":
        if len(q.correct_answer.split()) > 3:
            errors.append("single_word correct_answer must be 1-3 words")

    elif q.activity_type == "short_answer":
        rubric = q.evaluation_rubric or {}
        pts = rubric.get("required_points") or rubric.get("keywords") or []
        if not pts:
            errors.append("short_answer must include required_points for semantic grading")

    return errors


class DuplicateDetector:
    """Detects exact, normalized, and high-overlap near-duplicate questions."""

    def __init__(self) -> None:
        self._seen_hashes: set[str] = set()
        self._seen_token_sets: list[set[str]] = []

    def is_duplicate(self, q: GeneratedQuestion) -> bool:
        norm = re.sub(r"[^a-z0-9\s]", "", q.question_text.lower()).strip()
        h = hashlib.md5(norm.encode("utf-8")).hexdigest()
        if h in self._seen_hashes:
            return True

        tokens = {t for t in norm.split() if len(t) > 2 and t not in _STOPWORDS}
        for existing in self._seen_token_sets:
            if not tokens or not existing:
                continue
            union_len = len(tokens | existing)
            if union_len > 0 and (len(tokens & existing) / union_len) >= 0.78:
                return True

        self._seen_hashes.add(h)
        self._seen_token_sets.append(tokens)
        return False
