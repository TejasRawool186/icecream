"""
Pydantic schemas shared by the quiz generation engine and API layer.
"""

from __future__ import annotations
from typing import Any
from pydantic import BaseModel, Field


class GeneratedQuestion(BaseModel):
    """
    One fully-validated question produced by a generator.
    Maps directly to the Question ORM model.
    """
    activity_type: str
    question_text: str
    options: list[str] | None = None          # MCQ, true_false, yes_no, odd_one_out
    correct_answer: str                        # always a string (JSON-serialised for lists)
    explanation: str
    source_reference: str
    difficulty: str = "beginner"
    evaluation_rubric: dict[str, Any] | None = None   # for short_answer


class QuizConfig(BaseModel):
    """
    Configuration submitted by the user when requesting quiz generation.
    """
    project_id: str
    title: str = "Knowledge Quiz"
    difficulty: str = "beginner"
    question_count: int = Field(default=10, ge=1, le=50)
    activity_types: list[str] = Field(
        default=[
            "multiple_choice", "true_false", "fill_blank",
            "single_word", "yes_no", "odd_one_out",
        ]
    )
    topic_filter: str | None = None   # restrict to a specific topic name
