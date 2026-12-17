"""
Quiz generation and management endpoints.

POST /projects/{project_id}/quizzes/generate  — generate a new quiz
GET  /projects/{project_id}/quizzes           — list quizzes for a project
GET  /quizzes/{quiz_id}                       — get quiz with questions
POST /quizzes/{quiz_id}/publish               — mark quiz as published
"""

from __future__ import annotations
import json

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.quiz import Question, Quiz
from app.models.user import Project, ProjectMember, User
from app.quiz.engine import generate_quiz
from app.quiz.schemas import QuizConfig

router = APIRouter(tags=["Quiz"])


# ─── Auth helper ──────────────────────────────────────────────────────────────

async def _require_project_member(
    project_id: str, user_id: str, db: AsyncSession
) -> None:
    result = await db.execute(
        select(ProjectMember).where(
            ProjectMember.project_id == project_id,
            ProjectMember.user_id == user_id,
        )
    )
    if result.scalar_one_or_none() is None:
        raise HTTPException(status_code=403, detail="Access denied.")


# ─── Schemas ──────────────────────────────────────────────────────────────────

class GenerateQuizRequest(BaseModel):
    title: str = "Knowledge Quiz"
    difficulty: str = "beginner"
    question_count: int = Field(default=10, ge=1, le=50)
    activity_types: list[str] = Field(
        default=[
            "multiple_choice", "true_false", "fill_blank",
            "single_word", "yes_no",
        ]
    )
    topic_filter: str | None = None


class QuestionResponse(BaseModel):
    id: str
    activity_type: str
    question_text: str
    options: list[str] | None
    correct_answer: str
    explanation: str
    source_reference: str
    difficulty: str
    evaluation_rubric: dict | None


class QuizResponse(BaseModel):
    id: str
    project_id: str
    title: str
    description: str | None
    difficulty: str
    question_count: int
    created_at: str


class QuizDetailResponse(QuizResponse):
    questions: list[QuestionResponse]


def _question_to_response(q: Question) -> QuestionResponse:
    opts = None
    if q.options_json:
        try:
            opts = json.loads(q.options_json)
        except Exception:
            opts = None

    rubric = None
    if q.evaluation_rubric:
        try:
            rubric = json.loads(q.evaluation_rubric)
        except Exception:
            rubric = None

    return QuestionResponse(
        id=q.id,
        activity_type=q.activity_type,
        question_text=q.question_text,
        options=opts,
        correct_answer=q.correct_answer,
        explanation=q.explanation,
        source_reference=q.source_reference,
        difficulty=q.difficulty,
        evaluation_rubric=rubric,
    )


# ─── Endpoints ────────────────────────────────────────────────────────────────

@router.post(
    "/projects/{project_id}/quizzes/generate",
    response_model=QuizDetailResponse,
    status_code=status.HTTP_201_CREATED,
)
async def generate_quiz_endpoint(
    project_id: str,
    payload: GenerateQuizRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Generate a new quiz from project knowledge.
    Returns the quiz with all generated questions attached.
    """
    await _require_project_member(project_id, current_user.id, db)

    proj_result = await db.execute(
        select(Project).where(Project.id == project_id)
    )
    if proj_result.scalar_one_or_none() is None:
        raise HTTPException(status_code=404, detail="Project not found.")

    config = QuizConfig(
        project_id=project_id,
        title=payload.title,
        difficulty=payload.difficulty,
        question_count=payload.question_count,
        activity_types=payload.activity_types,
        topic_filter=payload.topic_filter,
    )

    generated = await generate_quiz(config, db)

    if not generated:
        raise HTTPException(
            status_code=422,
            detail=(
                "Could not generate any questions. "
                "Make sure the project has processed sources with extracted content."
            ),
        )

    # Persist quiz
    quiz = Quiz(
        project_id=project_id,
        title=payload.title,
        difficulty=payload.difficulty,
        activity_configuration=json.dumps(payload.activity_types),
        created_by=current_user.id,
    )
    db.add(quiz)
    await db.flush()

    # Persist questions
    question_rows: list[Question] = []
    for gq in generated:
        q = Question(
            quiz_id=quiz.id,
            activity_type=gq.activity_type,
            question_text=gq.question_text,
            options_json=json.dumps(gq.options) if gq.options else None,
            correct_answer=gq.correct_answer,
            explanation=gq.explanation,
            source_reference=gq.source_reference,
            difficulty=gq.difficulty,
            evaluation_rubric=(
                json.dumps(gq.evaluation_rubric) if gq.evaluation_rubric else None
            ),
        )
        db.add(q)
        question_rows.append(q)

    await db.commit()
    await db.refresh(quiz)

    return QuizDetailResponse(
        id=quiz.id,
        project_id=quiz.project_id,
        title=quiz.title,
        description=quiz.description,
        difficulty=quiz.difficulty,
        question_count=len(question_rows),
        created_at=quiz.created_at.isoformat(),
        questions=[_question_to_response(q) for q in question_rows],
    )


@router.get(
    "/projects/{project_id}/quizzes",
    response_model=list[QuizResponse],
)
async def list_quizzes(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all quizzes for a project."""
    await _require_project_member(project_id, current_user.id, db)

    result = await db.execute(
        select(Quiz)
        .where(Quiz.project_id == project_id)
        .order_by(Quiz.created_at.desc())
    )
    quizzes = result.scalars().all()

    # Get question counts
    quiz_responses = []
    for quiz in quizzes:
        q_result = await db.execute(
            select(Question).where(Question.quiz_id == quiz.id)
        )
        q_count = len(q_result.scalars().all())
        quiz_responses.append(
            QuizResponse(
                id=quiz.id,
                project_id=quiz.project_id,
                title=quiz.title,
                description=quiz.description,
                difficulty=quiz.difficulty,
                question_count=q_count,
                created_at=quiz.created_at.isoformat(),
            )
        )
    return quiz_responses


@router.get("/quizzes/{quiz_id}", response_model=QuizDetailResponse)
async def get_quiz(
    quiz_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a quiz with all its questions."""
    result = await db.execute(select(Quiz).where(Quiz.id == quiz_id))
    quiz = result.scalar_one_or_none()
    if quiz is None:
        raise HTTPException(status_code=404, detail="Quiz not found.")

    await _require_project_member(quiz.project_id, current_user.id, db)

    q_result = await db.execute(
        select(Question)
        .where(Question.quiz_id == quiz_id)
        .order_by(Question.id)
    )
    questions = q_result.scalars().all()

    return QuizDetailResponse(
        id=quiz.id,
        project_id=quiz.project_id,
        title=quiz.title,
        description=quiz.description,
        difficulty=quiz.difficulty,
        question_count=len(questions),
        created_at=quiz.created_at.isoformat(),
        questions=[_question_to_response(q) for q in questions],
    )
