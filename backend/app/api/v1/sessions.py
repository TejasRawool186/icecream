"""
Interactive learning session endpoints.

POST /quizzes/{quiz_id}/sessions          — start a new session
GET  /sessions/{session_id}               — get session with responses
POST /sessions/{session_id}/answers       — submit an answer to one question
POST /sessions/{session_id}/complete      — complete the session and get score
GET  /users/me/learning-progress          — user's session history and stats
"""

from __future__ import annotations
import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.quiz import LearningResponse, LearningSession, Question, Quiz
from app.models.user import ProjectMember, User
from app.sessions.evaluator import evaluate_answer_async

router = APIRouter(tags=["Sessions"])


# ─── Helpers ──────────────────────────────────────────────────────────────────

async def _get_session(
    session_id: str, user_id: str, db: AsyncSession
) -> LearningSession:
    result = await db.execute(
        select(LearningSession).where(LearningSession.id == session_id)
    )
    session = result.scalar_one_or_none()
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found.")
    if session.user_id != user_id:
        raise HTTPException(status_code=403, detail="Access denied.")
    return session


# ─── Schemas ──────────────────────────────────────────────────────────────────

class StartSessionResponse(BaseModel):
    session_id: str
    quiz_id: str
    quiz_title: str
    total_questions: int
    status: str
    started_at: str


class SubmitAnswerRequest(BaseModel):
    question_id: str
    submitted_answer: str


class AnswerFeedback(BaseModel):
    question_id: str
    activity_type: str
    question_text: str
    submitted_answer: str
    correct_answer: str
    is_correct: bool
    explanation: str
    source_reference: str
    evaluation_details: dict | None


class SessionResponse(BaseModel):
    session_id: str
    quiz_id: str
    quiz_title: str
    status: str
    score: float | None
    total_questions: int
    answered_questions: int
    started_at: str
    completed_at: str | None
    responses: list[AnswerFeedback]


class CompletionResponse(BaseModel):
    session_id: str
    quiz_title: str
    status: str
    score: float
    total_questions: int
    correct_answers: int
    incorrect_answers: int
    completed_at: str


class ProgressResponse(BaseModel):
    total_sessions: int
    completed_sessions: int
    average_score: float
    total_questions_answered: int
    correct_answers: int
    recent_sessions: list[dict]


# ─── Endpoints ────────────────────────────────────────────────────────────────

@router.post(
    "/quizzes/{quiz_id}/sessions",
    response_model=StartSessionResponse,
    status_code=status.HTTP_201_CREATED,
)
async def start_session(
    quiz_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Start a new learning session for a quiz."""
    quiz_result = await db.execute(select(Quiz).where(Quiz.id == quiz_id))
    quiz = quiz_result.scalar_one_or_none()
    if quiz is None:
        raise HTTPException(status_code=404, detail="Quiz not found.")

    # Verify user has project access
    member_result = await db.execute(
        select(ProjectMember).where(
            ProjectMember.project_id == quiz.project_id,
            ProjectMember.user_id == current_user.id,
        )
    )
    if member_result.scalar_one_or_none() is None:
        raise HTTPException(status_code=403, detail="Access denied.")

    # Count questions
    q_result = await db.execute(
        select(func.count()).where(Question.quiz_id == quiz_id)
    )
    total_questions = q_result.scalar() or 0

    if total_questions == 0:
        raise HTTPException(
            status_code=422, detail="Quiz has no questions."
        )

    session = LearningSession(
        user_id=current_user.id,
        quiz_id=quiz_id,
        status="in_progress",
    )
    db.add(session)
    await db.commit()
    await db.refresh(session)

    return StartSessionResponse(
        session_id=session.id,
        quiz_id=quiz_id,
        quiz_title=quiz.title,
        total_questions=total_questions,
        status=session.status,
        started_at=session.started_at.isoformat(),
    )


@router.post("/sessions/{session_id}/answers", response_model=AnswerFeedback)
async def submit_answer(
    session_id: str,
    payload: SubmitAnswerRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Submit an answer to one question.
    Returns immediate feedback: correct/incorrect, explanation, source.
    """
    session = await _get_session(session_id, current_user.id, db)

    if session.status == "completed":
        raise HTTPException(
            status_code=400, detail="Session is already completed."
        )

    # Load question
    q_result = await db.execute(
        select(Question).where(Question.id == payload.question_id)
    )
    question = q_result.scalar_one_or_none()
    if question is None:
        raise HTTPException(status_code=404, detail="Question not found.")
    if question.quiz_id != session.quiz_id:
        raise HTTPException(
            status_code=400, detail="Question does not belong to this quiz."
        )

    # Check not already answered
    existing = await db.execute(
        select(LearningResponse).where(
            LearningResponse.session_id == session_id,
            LearningResponse.question_id == payload.question_id,
        )
    )
    if existing.scalar_one_or_none() is not None:
        raise HTTPException(
            status_code=400, detail="Question already answered in this session."
        )

    # Evaluate answer
    rubric = None
    if question.evaluation_rubric:
        try:
            rubric = json.loads(question.evaluation_rubric)
        except Exception:
            rubric = None

    is_correct, eval_details = await evaluate_answer_async(
        activity_type=question.activity_type,
        submitted=payload.submitted_answer,
        correct=question.correct_answer,
        rubric=rubric,
        question_text=question.question_text,
        source_evidence=question.source_reference,
    )

    # Persist response
    response = LearningResponse(
        session_id=session_id,
        question_id=payload.question_id,
        submitted_answer=payload.submitted_answer,
        is_correct=is_correct,
        evaluation_details=json.dumps(eval_details) if eval_details else None,
    )
    db.add(response)
    await db.commit()

    return AnswerFeedback(
        question_id=question.id,
        activity_type=question.activity_type,
        question_text=question.question_text,
        submitted_answer=payload.submitted_answer,
        correct_answer=question.correct_answer,
        is_correct=is_correct,
        explanation=question.explanation,
        source_reference=question.source_reference,
        evaluation_details=eval_details,
    )


@router.post(
    "/sessions/{session_id}/complete",
    response_model=CompletionResponse,
)
async def complete_session(
    session_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Complete the session and calculate the final score."""
    session = await _get_session(session_id, current_user.id, db)

    if session.status == "completed":
        raise HTTPException(
            status_code=400, detail="Session is already completed."
        )

    # Load all responses
    r_result = await db.execute(
        select(LearningResponse).where(LearningResponse.session_id == session_id)
    )
    responses = r_result.scalars().all()

    # Load total questions
    q_result = await db.execute(
        select(func.count()).where(Question.quiz_id == session.quiz_id)
    )
    total_questions = q_result.scalar() or 0

    correct = sum(1 for r in responses if r.is_correct)
    score = round((correct / total_questions * 100), 1) if total_questions > 0 else 0.0

    # Update session
    session.status = "completed"
    session.score = score
    session.completed_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(session)

    # Award XP and badges for quiz completion
    quiz_result = await db.execute(
        select(Quiz).where(Quiz.id == session.quiz_id)
    )
    quiz = quiz_result.scalar_one_or_none()

    if quiz:
        from app.services.xp import (
            XP_QUIZ_COMPLETE, XP_SCORE_80_BONUS, XP_SCORE_100_BONUS,
            award_xp, award_badge,
        )
        xp_earned = XP_QUIZ_COMPLETE
        if score >= 80:
            xp_earned += XP_SCORE_80_BONUS
        if score >= 100:
            xp_earned += XP_SCORE_100_BONUS
        await award_xp(current_user.id, quiz.project_id, xp_earned, db)

        # Badges
        await award_badge(current_user.id, quiz.project_id, "FIRST_QUIZ", db)
        if score >= 100:
            await award_badge(current_user.id, quiz.project_id, "PERFECT_SCORE", db)

    return CompletionResponse(
        session_id=session.id,
        quiz_title=quiz.title if quiz else "Quiz",
        status="completed",
        score=score,
        total_questions=total_questions,
        correct_answers=correct,
        incorrect_answers=len(responses) - correct,
        completed_at=session.completed_at.isoformat(),
    )


@router.get("/sessions/{session_id}", response_model=SessionResponse)
async def get_session(
    session_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a session with all submitted responses."""
    session = await _get_session(session_id, current_user.id, db)

    # Quiz info
    quiz_result = await db.execute(
        select(Quiz).where(Quiz.id == session.quiz_id)
    )
    quiz = quiz_result.scalar_one_or_none()

    total_q_result = await db.execute(
        select(func.count()).where(Question.quiz_id == session.quiz_id)
    )
    total_questions = total_q_result.scalar() or 0

    # Responses
    r_result = await db.execute(
        select(LearningResponse, Question)
        .join(Question, LearningResponse.question_id == Question.id)
        .where(LearningResponse.session_id == session_id)
        .order_by(LearningResponse.answered_at)
    )
    rows = r_result.all()

    response_items = [
        AnswerFeedback(
            question_id=q.id,
            activity_type=q.activity_type,
            question_text=q.question_text,
            submitted_answer=r.submitted_answer,
            correct_answer=q.correct_answer,
            is_correct=r.is_correct or False,
            explanation=q.explanation,
            source_reference=q.source_reference,
            evaluation_details=(
                json.loads(r.evaluation_details) if r.evaluation_details else None
            ),
        )
        for r, q in rows
    ]

    return SessionResponse(
        session_id=session.id,
        quiz_id=session.quiz_id,
        quiz_title=quiz.title if quiz else "Quiz",
        status=session.status,
        score=session.score,
        total_questions=total_questions,
        answered_questions=len(rows),
        started_at=session.started_at.isoformat(),
        completed_at=(
            session.completed_at.isoformat() if session.completed_at else None
        ),
        responses=response_items,
    )


@router.get("/users/me/learning-progress", response_model=ProgressResponse)
async def get_learning_progress(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return the authenticated user's learning progress summary."""
    # All sessions
    s_result = await db.execute(
        select(LearningSession)
        .where(LearningSession.user_id == current_user.id)
        .order_by(LearningSession.started_at.desc())
    )
    sessions = s_result.scalars().all()

    total = len(sessions)
    completed = [s for s in sessions if s.status == "completed"]
    scores = [s.score for s in completed if s.score is not None]
    avg_score = round(sum(scores) / len(scores), 1) if scores else 0.0

    # Total responses
    r_result = await db.execute(
        select(func.count()).where(
            LearningResponse.session_id.in_([s.id for s in sessions])
        )
    )
    total_answered = r_result.scalar() or 0

    correct_result = await db.execute(
        select(func.count()).where(
            LearningResponse.session_id.in_([s.id for s in sessions]),
            LearningResponse.is_correct == True,  # noqa: E712
        )
    )
    correct_count = correct_result.scalar() or 0

    # Recent 5 sessions with quiz titles
    recent = []
    for s in sessions[:5]:
        quiz_r = await db.execute(select(Quiz).where(Quiz.id == s.quiz_id))
        quiz = quiz_r.scalar_one_or_none()
        recent.append(
            {
                "session_id": s.id,
                "quiz_title": quiz.title if quiz else "Quiz",
                "status": s.status,
                "score": s.score,
                "started_at": s.started_at.isoformat(),
            }
        )

    return ProgressResponse(
        total_sessions=total,
        completed_sessions=len(completed),
        average_score=avg_score,
        total_questions_answered=total_answered,
        correct_answers=correct_count,
        recent_sessions=recent,
    )
