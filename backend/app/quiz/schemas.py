"""
Pydantic schemas shared by the AI quiz generation engine, validator, and API layer.
"""

from __future__ import annotations

from typing import Any, Literal
from pydantic import BaseModel, Field

QuizMode = Literal["quick_quiz", "standard_assessment", "deep_assessment"]

QUIZ_MODE_CONFIG: dict[str, dict[str, Any]] = {
    "quick_quiz": {
        "label": "Quick Quiz",
        "difficulty": "beginner",
        "target_min": 10,
        "target_max": 15,
        "description": (
            "Quickly revise the most important concepts and key information "
            "from your uploaded sources."
        ),
    },
    "standard_assessment": {
        "label": "Standard Assessment",
        "difficulty": "intermediate",
        "target_min": 20,
        "target_max": 30,
        "description": (
            "Test your understanding across the major topics, concepts, "
            "methodologies and important details."
        ),
    },
    "deep_assessment": {
        "label": "Deep Assessment",
        "difficulty": "advanced",
        "target_min": 35,
        "target_max": 50,
        "description": (
            "Perform an in-depth assessment covering technical details, reasoning, "
            "practical implementation and relationships between sources."
        ),
    },
}

ALL_ACTIVITY_TYPES: list[str] = [
    "multiple_choice",
    "true_false",
    "fill_blank",
    "single_word",
    "short_answer",
    "yes_no",
    "odd_one_out",
    "guess_the_answer",
]


def resolve_mode(mode: str | None, difficulty: str | None = None) -> QuizMode:
    if mode in QUIZ_MODE_CONFIG:
        return mode  # type: ignore[return-value]
    if difficulty == "intermediate":
        return "standard_assessment"
    if difficulty == "advanced":
        return "deep_assessment"
    return "quick_quiz"


class SourceEvidence(BaseModel):
    source_id: str = ""
    source_type: str = ""
    page: int | None = None
    section: str = ""
    file_path: str = ""
    commit_sha: str = ""
    line_range: str = ""
    evidence: str = ""


class QuestionValidationMeta(BaseModel):
    source_supported: bool = True
    answer_consistent: bool = True
    explanation_supported: bool = True
    distractors_valid: bool = True
    unambiguous: bool = True
    citation_valid: bool = True
    numerical_consistent: bool = True
    passed: bool = True
    failure_reason: str = ""


class GeneratedQuestion(BaseModel):
    """
    One fully-validated question produced by the AI engine.
    Maps directly to the Question ORM model.
    """

    activity_type: str
    question_text: str
    options: list[str] | None = None
    correct_answer: str
    explanation: str
    source_reference: str
    difficulty: str = "beginner"
    topic: str = ""
    evaluation_rubric: dict[str, Any] | None = None
    sources: list[SourceEvidence] = Field(default_factory=list)
    validation: QuestionValidationMeta = Field(default_factory=QuestionValidationMeta)


class QuizConfig(BaseModel):
    """Configuration submitted by the user when requesting quiz generation."""

    project_id: str
    title: str = "Knowledge Quiz"
    mode: QuizMode = "quick_quiz"
    difficulty: str = "beginner"
    question_count: int | None = Field(default=None, ge=1, le=50)
    activity_types: list[str] = Field(default_factory=lambda: list(ALL_ACTIVITY_TYPES))
    topic_filter: str | None = None
    source_ids: list[str] | None = None


# ─── Gemini Structured Output Schemas ─────────────────────────────────────────

class QuestionCountEstimate(BaseModel):
    recommended_count: int = Field(ge=1, le=50)
    max_supported_count: int = Field(ge=1, le=50)
    topic_distribution: list[str] = Field(default_factory=list)
    sufficiency_note: str = ""


class AIQuestionItem(BaseModel):
    question_id: str = ""
    type: str
    difficulty: str = "beginner"
    topic: str = ""
    question: str
    options: list[str] | None = None
    correct_answer: str
    acceptable_answers: list[str] = Field(default_factory=list)
    required_points: list[str] = Field(default_factory=list)
    explanation: str
    sources: list[SourceEvidence] = Field(default_factory=list)


class AIQuestionBatch(BaseModel):
    questions: list[AIQuestionItem] = Field(default_factory=list)


class ValidationAuditItem(BaseModel):
    question_id: str
    source_supported: bool = True
    answer_consistent: bool = True
    explanation_supported: bool = True
    distractors_valid: bool = True
    unambiguous: bool = True
    citation_valid: bool = True
    numerical_consistent: bool = True
    passed: bool = True
    failure_reason: str = ""


class ValidationAuditBatch(BaseModel):
    results: list[ValidationAuditItem] = Field(default_factory=list)
