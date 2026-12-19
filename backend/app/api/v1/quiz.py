"""
Quiz generation and management endpoints.

POST /projects/{project_id}/quizzes/generate  — generate an AI-powered adaptive quiz
GET  /projects/{project_id}/quizzes           — list quizzes for a project
GET  /quizzes/{quiz_id}                       — get quiz with questions
"""

from __future__ import annotations

import json

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.provider import AIProviderError
from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.quiz import Question, Quiz
from app.models.user import Project, ProjectMember, User
from app.quiz.engine import generate_quiz_ai
from app.quiz.schemas import ALL_ACTIVITY_TYPES, QuizConfig, resolve_mode

router = APIRouter(tags=["Quiz"])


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
    mode: str | None = None  # "quick_quiz" | "standard_assessment" | "deep_assessment"
    difficulty: str = "beginner"
    question_count: int | None = Field(default=None, ge=1, le=50)
    activity_types: list[str] = Field(default_factory=lambda: list(ALL_ACTIVITY_TYPES))
    topic_filter: str | None = None
    source_ids: list[str] | None = None


class SourceCitationResponse(BaseModel):
    source_id: str = ""
    source_type: str = ""
    page: int | None = None
    section: str = ""
    file_path: str = ""
    commit_sha: str = ""
    line_range: str = ""
    evidence: str = ""


class QuestionResponse(BaseModel):
    id: str
    activity_type: str
    question_text: str
    options: list[str] | None
    correct_answer: str
    explanation: str
    source_reference: str
    difficulty: str
    topic: str | None = None
    sources: list[SourceCitationResponse] = []
    evaluation_rubric: dict | None


class QuizResponse(BaseModel):
    id: str
    project_id: str
    title: str
    description: str | None
    difficulty: str
    generation_mode: str | None = None
    sufficiency_note: str | None = None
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

    sources_list: list[SourceCitationResponse] = []
    if getattr(q, "evidence_json", None):
        try:
            raw_sources = json.loads(q.evidence_json)
            if isinstance(raw_sources, list):
                sources_list = [SourceCitationResponse(**s) for s in raw_sources if isinstance(s, dict)]
        except Exception:
            sources_list = []

    return QuestionResponse(
        id=q.id,
        activity_type=q.activity_type,
        question_text=q.question_text,
        options=opts,
        correct_answer=q.correct_answer,
        explanation=q.explanation,
        source_reference=q.source_reference,
        difficulty=q.difficulty,
        topic=getattr(q, "topic", None),
        sources=sources_list,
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
    Generate an AI-powered, source-grounded adaptive quiz from selected project sources.
    """
    await _require_project_member(project_id, current_user.id, db)

    proj_result = await db.execute(
        select(Project).where(Project.id == project_id)
    )
    if proj_result.scalar_one_or_none() is None:
        raise HTTPException(status_code=404, detail="Project not found.")

    resolved_mode = resolve_mode(payload.mode, payload.difficulty)
    config = QuizConfig(
        project_id=project_id,
        title=payload.title,
        mode=resolved_mode,
        difficulty=payload.difficulty,
        question_count=payload.question_count,
        activity_types=payload.activity_types,
        topic_filter=payload.topic_filter,
        source_ids=payload.source_ids,
    )

    try:
        result = await generate_quiz_ai(config, db)
    except AIProviderError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    if not result.questions:
        raise HTTPException(
            status_code=422,
            detail=result.sufficiency_note or (
                "Could not generate any validated questions from the selected sources. "
                "Make sure the sources are processed and contain clear technical content."
            ),
        )

    quiz = Quiz(
        project_id=project_id,
        title=payload.title,
        difficulty=result.difficulty,
        generation_mode=result.mode,
        model_name=result.model_name,
        token_usage_json=json.dumps({
            "input_tokens": result.token_usage.input_tokens,
            "output_tokens": result.token_usage.output_tokens,
            "total_tokens": result.token_usage.total_tokens,
        }),
        sufficiency_note=result.sufficiency_note or None,
        activity_configuration=json.dumps(payload.activity_types),
        created_by=current_user.id,
    )
    db.add(quiz)
    await db.flush()

    question_rows: list[Question] = []
    for gq in result.questions:
        q = Question(
            quiz_id=quiz.id,
            activity_type=gq.activity_type,
            question_text=gq.question_text,
            options_json=json.dumps(gq.options) if gq.options else None,
            correct_answer=gq.correct_answer,
            explanation=gq.explanation,
            source_reference=gq.source_reference,
            topic=gq.topic or None,
            evidence_json=json.dumps([s.model_dump() for s in gq.sources]) if gq.sources else None,
            validation_json=json.dumps(gq.validation.model_dump()),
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
        generation_mode=quiz.generation_mode,
        sufficiency_note=quiz.sufficiency_note,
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
                generation_mode=getattr(quiz, "generation_mode", None),
                sufficiency_note=getattr(quiz, "sufficiency_note", None),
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
        generation_mode=getattr(quiz, "generation_mode", None),
        sufficiency_note=getattr(quiz, "sufficiency_note", None),
        question_count=len(questions),
        created_at=quiz.created_at.isoformat(),
        questions=[_question_to_response(q) for q in questions],
    )
