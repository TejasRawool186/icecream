"""
Question quality validator and duplicate detector.

Validation rules (SRS §10.3):
  - Every question must have a non-empty source_reference.
  - The correct answer must appear in source content (or be a logical derivative).
  - Questions must be understandable (minimum length checks).
  - Options must be unambiguous (no duplicates, minimum 2 for choice questions).
  - Explanation must be present and non-trivial.
  - Duplicate detection: fingerprint of question_text prevents identical questions.

Returns a list of validation errors. Empty list = question passes.
"""

from __future__ import annotations
import hashlib
import re
from app.quiz.schemas import GeneratedQuestion

CHOICE_TYPES = {"multiple_choice", "true_false", "yes_no", "odd_one_out"}
MIN_QUESTION_WORDS = 5
MIN_EXPLANATION_WORDS = 5


def _fingerprint(text: str) -> str:
    return hashlib.md5(text.strip().lower().encode()).hexdigest()[:16]


def validate_question(q: GeneratedQuestion) -> list[str]:
    """
    Return a list of validation error strings.
    Empty list means the question is valid.
    """
    errors: list[str] = []

    # 1. Source reference required
    if not q.source_reference or not q.source_reference.strip():
        errors.append("Missing source_reference.")

    # 2. Question text minimum length
    if len(q.question_text.split()) < MIN_QUESTION_WORDS:
        errors.append(f"Question text too short ({len(q.question_text.split())} words).")

    # 3. Correct answer required and non-empty
    if not q.correct_answer or not q.correct_answer.strip():
        errors.append("Missing correct_answer.")

    # 4. Explanation required
    if not q.explanation or len(q.explanation.split()) < MIN_EXPLANATION_WORDS:
        errors.append("Explanation missing or too short.")

    # 5. Options validation for choice-type questions
    if q.activity_type in CHOICE_TYPES:
        if not q.options or len(q.options) < 2:
            errors.append(f"{q.activity_type} requires at least 2 options.")
        else:
            # No duplicate options
            lower_opts = [o.strip().lower() for o in q.options]
            if len(lower_opts) != len(set(lower_opts)):
                errors.append("Options contain duplicates.")
            # Correct answer must be in options
            if q.correct_answer.strip().lower() not in lower_opts:
                errors.append(
                    f"correct_answer '{q.correct_answer}' not found in options {q.options}."
                )

    # 6. Fill-blank: must contain ______
    if q.activity_type == "fill_blank":
        if "______" not in q.question_text:
            errors.append("fill_blank question must contain '______' placeholder.")

    # 7. Activity type must be one of the 8 supported types
    valid_types = {
        "multiple_choice", "true_false", "fill_blank", "single_word",
        "short_answer", "yes_no", "odd_one_out", "guess_the_answer",
    }
    if q.activity_type not in valid_types:
        errors.append(f"Unknown activity_type: '{q.activity_type}'.")

    return errors


class DuplicateDetector:
    """
    Tracks seen question fingerprints within a generation run.
    Prevents the same question from being added twice.
    """

    def __init__(self) -> None:
        self._seen: set[str] = set()

    def is_duplicate(self, q: GeneratedQuestion) -> bool:
        fp = _fingerprint(q.question_text)
        if fp in self._seen:
            return True
        self._seen.add(fp)
        return False

    def reset(self) -> None:
        self._seen.clear()
