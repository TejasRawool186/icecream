"""
Quiz, question, and learning session models.
"""

import uuid
from datetime import datetime, timezone

from sqlalchemy import String, DateTime, Enum, ForeignKey, Integer, Text, Float
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def _now() -> datetime:
    return datetime.now(timezone.utc)


class Quiz(Base):
    __tablename__ = "quizzes"

    id: Mapped[str] = mapped_column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )
    project_id: Mapped[str] = mapped_column(
        String, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False
    )
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    description: Mapped[str | None] = mapped_column(String(1000))
    difficulty: Mapped[str] = mapped_column(
        Enum("beginner", "intermediate", "advanced", name="difficulty"),
        default="beginner",
    )
    activity_configuration: Mapped[str | None] = mapped_column(Text)  # JSON
    generation_mode: Mapped[str | None] = mapped_column(String(40))
    model_name: Mapped[str | None] = mapped_column(String(100))
    token_usage_json: Mapped[str | None] = mapped_column(Text)
    sufficiency_note: Mapped[str | None] = mapped_column(Text)
    created_by: Mapped[str | None] = mapped_column(
        String, ForeignKey("users.id", ondelete="SET NULL")
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)

    questions: Mapped[list["Question"]] = relationship(back_populates="quiz")
    sessions: Mapped[list["LearningSession"]] = relationship(back_populates="quiz")


class Question(Base):
    __tablename__ = "questions"

    id: Mapped[str] = mapped_column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )
    quiz_id: Mapped[str] = mapped_column(
        String, ForeignKey("quizzes.id", ondelete="CASCADE"), nullable=False
    )
    activity_type: Mapped[str] = mapped_column(
        Enum(
            "multiple_choice",
            "true_false",
            "fill_blank",
            "single_word",
            "short_answer",
            "yes_no",
            "odd_one_out",
            "guess_the_answer",
            name="activity_type",
        ),
        nullable=False,
    )
    question_text: Mapped[str] = mapped_column(Text, nullable=False)
    options_json: Mapped[str | None] = mapped_column(Text)        # JSON array
    correct_answer: Mapped[str] = mapped_column(Text, nullable=False)
    explanation: Mapped[str] = mapped_column(Text, nullable=False)
    evaluation_rubric: Mapped[str | None] = mapped_column(Text)   # JSON for short_answer
    source_reference: Mapped[str] = mapped_column(Text, nullable=False)
    topic: Mapped[str | None] = mapped_column(String(255))
    evidence_json: Mapped[str | None] = mapped_column(Text)       # JSON list of source citations
    validation_json: Mapped[str | None] = mapped_column(Text)     # Internal validation metadata
    difficulty: Mapped[str] = mapped_column(
        Enum("beginner", "intermediate", "advanced", name="q_difficulty"),
        default="beginner",
    )

    quiz: Mapped[Quiz] = relationship(back_populates="questions")
    responses: Mapped[list["LearningResponse"]] = relationship(back_populates="question")


class LearningSession(Base):
    __tablename__ = "learning_sessions"

    id: Mapped[str] = mapped_column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )
    user_id: Mapped[str] = mapped_column(
        String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    quiz_id: Mapped[str] = mapped_column(
        String, ForeignKey("quizzes.id", ondelete="CASCADE"), nullable=False
    )
    status: Mapped[str] = mapped_column(
        Enum("in_progress", "completed", name="session_status"),
        default="in_progress",
    )
    score: Mapped[float | None] = mapped_column(Float)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    quiz: Mapped[Quiz] = relationship(back_populates="sessions")
    responses: Mapped[list["LearningResponse"]] = relationship(back_populates="session")


class LearningResponse(Base):
    __tablename__ = "learning_responses"

    id: Mapped[str] = mapped_column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )
    session_id: Mapped[str] = mapped_column(
        String, ForeignKey("learning_sessions.id", ondelete="CASCADE"), nullable=False
    )
    question_id: Mapped[str] = mapped_column(
        String, ForeignKey("questions.id", ondelete="CASCADE"), nullable=False
    )
    submitted_answer: Mapped[str] = mapped_column(Text, nullable=False)
    is_correct: Mapped[bool | None] = mapped_column()
    evaluation_details: Mapped[str | None] = mapped_column(Text)  # JSON
    answered_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)

    session: Mapped[LearningSession] = relationship(back_populates="responses")
    question: Mapped[Question] = relationship(back_populates="responses")
