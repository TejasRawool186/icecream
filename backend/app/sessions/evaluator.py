"""
Answer evaluator for all 8 activity types.

Evaluation strategies:
  - multiple_choice  : deterministic exact match (case-insensitive)
  - true_false       : deterministic boolean match
  - yes_no           : deterministic boolean match
  - odd_one_out      : deterministic exact match
  - fill_blank       : normalized match + configured acceptable_answers aliases
  - single_word      : normalized match + acceptable_answers + prefix abbreviation match
  - guess_the_answer : normalized match + acceptable_answers aliases
  - short_answer     : AI-assisted semantic evaluation via Gemini Flash (with keyword fallback)
"""

from __future__ import annotations

import logging
import re

from pydantic import BaseModel, Field

from app.ai.prompts import SYSTEM_GUARDRAIL, short_answer_evaluation_prompt
from app.ai.provider import AIProvider, AIProviderError, get_ai_provider

logger = logging.getLogger("icecream.evaluator")


class ShortAnswerEvalResult(BaseModel):
    is_correct: bool
    score_fraction: str = Field(description="e.g. '2/3' or '3/3'")
    correct_concepts: list[str] = Field(default_factory=list)
    missing_points: list[str] = Field(default_factory=list)
    contradictions: list[str] = Field(default_factory=list)
    feedback: str = ""


def _normalize(text: str) -> str:
    return re.sub(r"\s+", " ", (text or "").strip().lower())


def _exact_match(submitted: str, correct: str, aliases: list[str] | None = None) -> bool:
    s = _normalize(submitted)
    candidates = [_normalize(correct)] + [_normalize(a) for a in (aliases or [])]
    return s in [c for c in candidates if c]


def _single_word_match(submitted: str, correct: str, aliases: list[str] | None = None) -> bool:
    s = _normalize(submitted)
    candidates = [_normalize(correct)] + [_normalize(a) for a in (aliases or [])]
    for c in candidates:
        if not c:
            continue
        if s == c:
            return True
        if len(s) >= 4 and c.startswith(s):
            return True
        if len(c) >= 4 and s.startswith(c):
            return True
    return False


def _keyword_match(submitted: str, rubric: dict | None) -> tuple[bool, dict]:
    if not rubric:
        return False, {
            "auto_graded": False,
            "reason": "No rubric available. Please self-assess against the expected answer.",
        }

    keywords: list[str] = rubric.get("required_points") or rubric.get("keywords") or []
    min_required: int = int(rubric.get("min_keywords", max(1, len(keywords) // 2)))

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
    return is_correct, {
        "auto_graded": True,
        "keywords_found": found,
        "keywords_missing": missing,
        "keywords_required": min_required,
        "score_fraction": f"{len(found)}/{len(keywords)}",
    }


def evaluate_answer(
    activity_type: str,
    submitted: str,
    correct: str,
    rubric: dict | None = None,
) -> tuple[bool, dict | None]:
    """Synchronous deterministic evaluator (also used as fallback for short_answer)."""
    submitted_clean = (submitted or "").strip()
    correct_clean = (correct or "").strip()
    aliases = (rubric or {}).get("acceptable_answers") if rubric else None

    if not submitted_clean:
        return False, {"reason": "Empty answer submitted."}

    if activity_type in ("multiple_choice", "true_false", "yes_no", "odd_one_out"):
        return _exact_match(submitted_clean, correct_clean), None

    if activity_type in ("fill_blank", "guess_the_answer"):
        return _exact_match(submitted_clean, correct_clean, aliases), None

    if activity_type == "single_word":
        return _single_word_match(submitted_clean, correct_clean, aliases), None

    if activity_type == "short_answer":
        return _keyword_match(submitted_clean, rubric)

    return _exact_match(submitted_clean, correct_clean), None


async def evaluate_answer_async(
    activity_type: str,
    submitted: str,
    correct: str,
    rubric: dict | None = None,
    *,
    question_text: str = "",
    source_evidence: str = "",
    provider: AIProvider | None = None,
) -> tuple[bool, dict | None]:
    """
    Evaluate a submitted answer. Uses AI semantic grading for `short_answer`,
    and deterministic evaluation for all other 7 activity types.
    """
    if activity_type != "short_answer" or not (submitted or "").strip():
        return evaluate_answer(activity_type, submitted, correct, rubric)

    required_points = (rubric or {}).get("required_points") or (rubric or {}).get("keywords") or [correct]
    evidence = source_evidence or (rubric or {}).get("source_evidence", "")

    try:
        ai = provider or get_ai_provider()
        prompt = short_answer_evaluation_prompt(
            question_text=question_text,
            expected_answer=correct,
            required_points=required_points,
            source_evidence=evidence,
            user_answer=submitted,
        )
        res, _ = await ai.generate_structured(
            prompt,
            ShortAnswerEvalResult,
            system_instruction=SYSTEM_GUARDRAIL,
            temperature=0.1,
        )
        return res.is_correct, {
            "auto_graded": True,
            "semantic_graded": True,
            "score_fraction": res.score_fraction,
            "keywords_found": res.correct_concepts,
            "keywords_missing": res.missing_points,
            "contradictions": res.contradictions,
            "feedback": res.feedback,
        }
    except AIProviderError as exc:
        logger.warning("Semantic short-answer grading unavailable (%s); using rubric fallback", exc.code)
        return _keyword_match(submitted.strip(), rubric)
