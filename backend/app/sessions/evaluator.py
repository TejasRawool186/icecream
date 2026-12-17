"""
Answer evaluator for all 8 activity types.

Evaluation strategies by type:
  - multiple_choice : exact match (case-insensitive strip)
  - true_false      : exact match ("True"/"False", case-insensitive)
  - fill_blank      : case-insensitive strip match
  - single_word     : case-insensitive strip match, allows partial prefix
  - short_answer    : keyword rubric — score based on fraction of keywords present
  - yes_no          : exact match ("Yes"/"No", case-insensitive)
  - odd_one_out     : exact match (case-insensitive strip)
  - guess_the_answer: case-insensitive strip match

Returns (is_correct: bool, evaluation_details: dict | None).
evaluation_details carries extra grading information for the UI.
"""

from __future__ import annotations
import re


def evaluate_answer(
    activity_type: str,
    submitted: str,
    correct: str,
    rubric: dict | None = None,
) -> tuple[bool, dict | None]:
    """
    Evaluate a submitted answer against the expected correct answer.

    Returns:
        is_correct: bool
        evaluation_details: optional dict with grading breakdown
    """
    submitted_clean = (submitted or "").strip()
    correct_clean = (correct or "").strip()

    if not submitted_clean:
        return False, {"reason": "Empty answer submitted."}

    if activity_type in ("multiple_choice", "true_false", "yes_no", "odd_one_out"):
        return _exact_match(submitted_clean, correct_clean), None

    if activity_type == "fill_blank":
        return _exact_match(submitted_clean, correct_clean), None

    if activity_type == "single_word":
        return _single_word_match(submitted_clean, correct_clean), None

    if activity_type == "short_answer":
        return _keyword_match(submitted_clean, rubric)

    if activity_type == "guess_the_answer":
        return _exact_match(submitted_clean, correct_clean), None

    # Fallback: exact match
    return _exact_match(submitted_clean, correct_clean), None


def _exact_match(submitted: str, correct: str) -> bool:
    return submitted.lower() == correct.lower()


def _single_word_match(submitted: str, correct: str) -> bool:
    """
    Accept exact match or submitted being a leading prefix of correct
    (e.g. "Postgres" matches "PostgreSQL").
    """
    s = submitted.lower()
    c = correct.lower()
    if s == c:
        return True
    # Prefix match for common abbreviations (min 4 chars)
    if len(s) >= 4 and c.startswith(s):
        return True
    # Correct is prefix of submitted (e.g. "FastAPI" vs "FastAPI framework")
    if len(c) >= 4 and s.startswith(c):
        return True
    return False


def _keyword_match(
    submitted: str, rubric: dict | None
) -> tuple[bool, dict]:
    """
    Score short answers based on presence of rubric keywords.
    Returns correct=True if at least min_keywords are present.
    """
    if not rubric:
        # No rubric — cannot auto-grade; mark for self-assessment
        return False, {
            "auto_graded": False,
            "reason": "No rubric available. Please self-assess against the expected answer.",
        }

    keywords: list[str] = rubric.get("keywords", [])
    min_required: int = rubric.get("min_keywords", 1)

    if not keywords:
        return False, {
            "auto_graded": False,
            "reason": "No keywords in rubric. Please self-assess.",
        }

    submitted_lower = submitted.lower()
    found = []
    missing = []
    for kw in keywords:
        pattern = r"\b" + re.escape(kw.lower()) + r"\b"
        if re.search(pattern, submitted_lower):
            found.append(kw)
        else:
            missing.append(kw)

    is_correct = len(found) >= min_required
    details = {
        "auto_graded": True,
        "keywords_found": found,
        "keywords_missing": missing,
        "keywords_required": min_required,
        "keywords_total": len(keywords),
        "score_fraction": f"{len(found)}/{len(keywords)}",
    }
    return is_correct, details
