"""
XP (experience points) and achievement badge service.

XP rules:
  - Quiz completed:           +20 XP base
  - Score >= 80%:             +10 XP bonus
  - Score == 100%:            +20 XP bonus (perfect)
  - Source ingested:          +5 XP
  - Onboarding stage done:    +15 XP
  - Achievement unlocked:     +10 to +120 XP bonus per badge tier
"""

from __future__ import annotations

import json
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.onboarding import UserXP
from app.models.quiz import LearningResponse, LearningSession, Question, Quiz
from app.models.source import Source

# ─── XP values ──────────────────────────────────────────────────────────────

XP_QUIZ_COMPLETE = 20
XP_SCORE_80_BONUS = 10
XP_SCORE_100_BONUS = 20
XP_SOURCE_INGESTED = 5
XP_STAGE_COMPLETE = 15

# ─── Achievement Badge Catalog (32 Badges) ───────────────────────────────────

BADGES: dict[str, dict] = {
    # ── Ingestion & Knowledge (8) ────────────────────────────────────────────
    "FIRST_SOURCE": {
        "id": "FIRST_SOURCE",
        "label": "Icebreaker",
        "description": "Processed your first knowledge source in a project.",
        "criteria": "Index 1 knowledge source",
        "category": "Ingestion",
        "tier": "Bronze",
        "xp_bonus": 10,
        "icon": "🧊",
        "color": "sky",
        "inspiration": "Reddit",
    },
    "KNOWLEDGE_SEEKER": {
        "id": "KNOWLEDGE_SEEKER",
        "label": "Knowledge Seeker",
        "description": "Processed 3 or more knowledge sources in a project.",
        "criteria": "Index 3+ knowledge sources",
        "category": "Ingestion",
        "tier": "Silver",
        "xp_bonus": 20,
        "icon": "📚",
        "color": "purple",
        "inspiration": "ICYCREAM",
    },
    "LIBRARIAN": {
        "id": "LIBRARIAN",
        "label": "Arctic Code Vault",
        "description": "Built a rich knowledge base with 5 or more indexed sources.",
        "criteria": "Index 5+ knowledge sources",
        "category": "Ingestion",
        "tier": "Gold",
        "xp_bonus": 40,
        "icon": "🏛️",
        "color": "sky",
        "inspiration": "GitHub",
    },
    "GRAND_ARCHIVE": {
        "id": "GRAND_ARCHIVE",
        "label": "Grand Archive",
        "description": "Curated a massive repository of 10 or more indexed sources.",
        "criteria": "Index 10+ knowledge sources",
        "category": "Ingestion",
        "tier": "Platinum",
        "xp_bonus": 75,
        "icon": "❄️",
        "color": "mint",
        "inspiration": "GitHub",
    },
    "REPO_MASTER": {
        "id": "REPO_MASTER",
        "label": "Pull Shark",
        "description": "Connected and indexed a live GitHub repository.",
        "criteria": "Index 1+ GitHub repository",
        "category": "Ingestion",
        "tier": "Silver",
        "xp_bonus": 25,
        "icon": "🦈",
        "color": "sky",
        "inspiration": "GitHub",
    },
    "WEB_CRAWLER": {
        "id": "WEB_CRAWLER",
        "label": "Web Pathfinder",
        "description": "Extracted structured knowledge from a live website URL.",
        "criteria": "Index 1+ Website URL",
        "category": "Ingestion",
        "tier": "Silver",
        "xp_bonus": 20,
        "icon": "🌐",
        "color": "sky",
        "inspiration": "AWS Builder",
    },
    "DOC_SCHOLAR": {
        "id": "DOC_SCHOLAR",
        "label": "Paper Trail",
        "description": "Processed a PDF or DOCX technical document or paper.",
        "criteria": "Index 1+ PDF or DOCX file",
        "category": "Ingestion",
        "tier": "Silver",
        "xp_bonus": 20,
        "icon": "📄",
        "color": "orange",
        "inspiration": "ICYCREAM",
    },
    "POLYGLOT_INGEST": {
        "id": "POLYGLOT_INGEST",
        "label": "Multi-Source Architect",
        "description": "Combined documents, websites, and GitHub repositories together.",
        "criteria": "Index file + URL + GitHub repo",
        "category": "Ingestion",
        "tier": "Gold",
        "xp_bonus": 50,
        "icon": "🧩",
        "color": "mint",
        "inspiration": "AWS Builder",
    },

    # ── Quizzes & Assessments (8) ────────────────────────────────────────────
    "FIRST_QUIZ": {
        "id": "FIRST_QUIZ",
        "label": "First Quiz",
        "description": "Completed your very first adaptive assessment.",
        "criteria": "Complete 1 quiz",
        "category": "Quizzes",
        "tier": "Bronze",
        "xp_bonus": 15,
        "icon": "🎯",
        "color": "orange",
        "inspiration": "ICYCREAM",
    },
    "QUIZ_APPRENTICE": {
        "id": "QUIZ_APPRENTICE",
        "label": "Quiz Apprentice",
        "description": "Completed 3 assessments in this project.",
        "criteria": "Complete 3 quizzes",
        "category": "Quizzes",
        "tier": "Bronze",
        "xp_bonus": 20,
        "icon": "📝",
        "color": "orange",
        "inspiration": "LeetCode",
    },
    "QUIZ_VETERAN": {
        "id": "QUIZ_VETERAN",
        "label": "Quiz Veteran",
        "description": "Completed 10 assessments across your project sources.",
        "criteria": "Complete 10 quizzes",
        "category": "Quizzes",
        "tier": "Silver",
        "xp_bonus": 35,
        "icon": "🛡️",
        "color": "purple",
        "inspiration": "LeetCode",
    },
    "QUIZ_CENTURION": {
        "id": "QUIZ_CENTURION",
        "label": "Guardian",
        "description": "Completed 25 assessments with relentless consistency.",
        "criteria": "Complete 25 quizzes",
        "category": "Quizzes",
        "tier": "Platinum",
        "xp_bonus": 80,
        "icon": "⚔️",
        "color": "mint",
        "inspiration": "LeetCode",
    },
    "QUICK_LEARNER": {
        "id": "QUICK_LEARNER",
        "label": "Quickdraw",
        "description": "Completed a Quick Quiz for rapid concept revision.",
        "criteria": "Complete a Quick Quiz",
        "category": "Quizzes",
        "tier": "Bronze",
        "xp_bonus": 15,
        "icon": "⚡",
        "color": "orange",
        "inspiration": "GitHub",
    },
    "STANDARD_BEARER": {
        "id": "STANDARD_BEARER",
        "label": "Solutions Architect",
        "description": "Completed a Standard Assessment covering core architecture.",
        "criteria": "Complete a Standard Assessment",
        "category": "Quizzes",
        "tier": "Silver",
        "xp_bonus": 30,
        "icon": "🏗️",
        "color": "sky",
        "inspiration": "AWS Builder",
    },
    "DEEP_DIVER": {
        "id": "DEEP_DIVER",
        "label": "Deep Diver",
        "description": "Completed an advanced Deep Assessment across sources.",
        "criteria": "Complete a Deep Assessment",
        "category": "Quizzes",
        "tier": "Gold",
        "xp_bonus": 50,
        "icon": "🤿",
        "color": "purple",
        "inspiration": "AWS Builder",
    },
    "CENTURY_QUESTIONS": {
        "id": "CENTURY_QUESTIONS",
        "label": "100 Questions Club",
        "description": "Answered 100 or more assessment questions.",
        "criteria": "Answer 100+ questions",
        "category": "Quizzes",
        "tier": "Gold",
        "xp_bonus": 45,
        "icon": "💯",
        "color": "orange",
        "inspiration": "LeetCode",
    },

    # ── Mastery & Accuracy (7) ───────────────────────────────────────────────
    "SHARP_SHOOTER": {
        "id": "SHARP_SHOOTER",
        "label": "Sharp Shooter",
        "description": "Scored 80% or higher on an assessment.",
        "criteria": "Score 80%+ on any quiz",
        "category": "Mastery",
        "tier": "Silver",
        "xp_bonus": 25,
        "icon": "🏹",
        "color": "mint",
        "inspiration": "ICYCREAM",
    },
    "PERFECT_SCORE": {
        "id": "PERFECT_SCORE",
        "label": "Perfect Score",
        "description": "Achieved a flawless 100% score on an assessment.",
        "criteria": "Score 100% on a quiz",
        "category": "Mastery",
        "tier": "Gold",
        "xp_bonus": 50,
        "icon": "⭐",
        "color": "orange",
        "inspiration": "LeetCode",
    },
    "TRIPLE_PERFECTION": {
        "id": "TRIPLE_PERFECTION",
        "label": "Hat Trick",
        "description": "Achieved 100% accuracy on 3 separate assessments.",
        "criteria": "Score 100% on 3 quizzes",
        "category": "Mastery",
        "tier": "Platinum",
        "xp_bonus": 75,
        "icon": "🎩",
        "color": "purple",
        "inspiration": "LeetCode",
    },
    "DEEP_MASTER": {
        "id": "DEEP_MASTER",
        "label": "Galaxy Brain",
        "description": "Scored 90% or higher on an advanced Deep Assessment.",
        "criteria": "Score 90%+ on Deep Assessment",
        "category": "Mastery",
        "tier": "Mythic",
        "xp_bonus": 100,
        "icon": "🧠",
        "color": "purple",
        "inspiration": "GitHub",
    },
    "ALL_FORMATS": {
        "id": "ALL_FORMATS",
        "label": "Polymath",
        "description": "Answered questions across all 8 interactive activity types.",
        "criteria": "Answer all 8 quiz formats",
        "category": "Mastery",
        "tier": "Gold",
        "xp_bonus": 45,
        "icon": "🎭",
        "color": "sky",
        "inspiration": "LeetCode",
    },
    "SHORT_ANSWER_PRO": {
        "id": "SHORT_ANSWER_PRO",
        "label": "Articulate",
        "description": "Passed 5 semantic Short Answer questions with full clarity.",
        "criteria": "5+ correct Short Answers",
        "category": "Mastery",
        "tier": "Silver",
        "xp_bonus": 25,
        "icon": "✍️",
        "color": "mint",
        "inspiration": "Reddit",
    },
    "ZERO_TO_HERO": {
        "id": "ZERO_TO_HERO",
        "label": "Comeback Kid",
        "description": "Improved your quiz score by 20% or more on a new attempt.",
        "criteria": "Improve score by +20%",
        "category": "Mastery",
        "tier": "Silver",
        "xp_bonus": 25,
        "icon": "📈",
        "color": "mint",
        "inspiration": "ICYCREAM",
    },

    # ── Streaks & Consistency (5) ────────────────────────────────────────────
    "STREAK_3": {
        "id": "STREAK_3",
        "label": "3-Day Streak",
        "description": "Maintained active learning for 3 consecutive days.",
        "criteria": "3-day activity streak",
        "category": "Streaks",
        "tier": "Bronze",
        "xp_bonus": 20,
        "icon": "🔥",
        "color": "orange",
        "inspiration": "LeetCode",
    },
    "STREAK_7": {
        "id": "STREAK_7",
        "label": "7-Day Blizzard",
        "description": "Maintained active learning for 7 consecutive days.",
        "criteria": "7-day activity streak",
        "category": "Streaks",
        "tier": "Silver",
        "xp_bonus": 40,
        "icon": "🌨️",
        "color": "sky",
        "inspiration": "LeetCode",
    },
    "STREAK_14": {
        "id": "STREAK_14",
        "label": "Fortnight Frost",
        "description": "Maintained active learning for 14 consecutive days.",
        "criteria": "14-day activity streak",
        "category": "Streaks",
        "tier": "Gold",
        "xp_bonus": 70,
        "icon": "💎",
        "color": "sky",
        "inspiration": "LeetCode",
    },
    "STREAK_30": {
        "id": "STREAK_30",
        "label": "Eternal Winter",
        "description": "Unstoppable 30-day learning streak.",
        "criteria": "30-day activity streak",
        "category": "Streaks",
        "tier": "Mythic",
        "xp_bonus": 120,
        "icon": "👑",
        "color": "purple",
        "inspiration": "LeetCode",
    },
    "NIGHT_OWL": {
        "id": "NIGHT_OWL",
        "label": "Night Owl",
        "description": "Completed an assessment during late-night hours (UTC).",
        "criteria": "Complete quiz 23:00–05:00 UTC",
        "category": "Streaks",
        "tier": "Bronze",
        "xp_bonus": 15,
        "icon": "🦉",
        "color": "purple",
        "inspiration": "Reddit",
    },

    # ── Exploration & Milestones (4) ─────────────────────────────────────────
    "EXPLORER": {
        "id": "EXPLORER",
        "label": "Trailblazer",
        "description": "Started your onboarding trail and explored the workspace.",
        "criteria": "Explore project & sources",
        "category": "Exploration",
        "tier": "Silver",
        "xp_bonus": 25,
        "icon": "🗺️",
        "color": "sky",
        "inspiration": "AWS Builder",
    },
    "HALF_WAY": {
        "id": "HALF_WAY",
        "label": "Halfway There",
        "description": "Reached 50% completion on your onboarding journey.",
        "criteria": "50% onboarding progress",
        "category": "Exploration",
        "tier": "Silver",
        "xp_bonus": 30,
        "icon": "🏔️",
        "color": "mint",
        "inspiration": "ICYCREAM",
    },
    "SUMMIT": {
        "id": "SUMMIT",
        "label": "Summit",
        "description": "Reached 100% completion on your onboarding journey.",
        "criteria": "100% onboarding progress",
        "category": "Exploration",
        "tier": "Gold",
        "xp_bonus": 60,
        "icon": "⛰️",
        "color": "mint",
        "inspiration": "ICYCREAM",
    },
    "XP_1000": {
        "id": "XP_1000",
        "label": "Starstruck",
        "description": "Earned 1,000+ total XP in a single project.",
        "criteria": "Reach 1,000+ total XP",
        "category": "Exploration",
        "tier": "Mythic",
        "xp_bonus": 100,
        "icon": "🌟",
        "color": "orange",
        "inspiration": "GitHub",
    },
}

ALL_ACTIVITY_TYPES = {
    "multiple_choice",
    "true_false",
    "fill_blank",
    "single_word",
    "short_answer",
    "yes_no",
    "odd_one_out",
    "guess_the_answer",
}


async def _get_or_create_xp(
    user_id: str, project_id: str, db: AsyncSession
) -> UserXP:
    result = await db.execute(
        select(UserXP).where(
            UserXP.user_id == user_id,
            UserXP.project_id == project_id,
        )
    )
    xp = result.scalar_one_or_none()
    if xp is None:
        xp = UserXP(user_id=user_id, project_id=project_id, total_xp=0, badges_json="[]")
        db.add(xp)
        await db.flush()
    return xp


def _as_utc(dt: datetime) -> datetime:
    """Ensure naive datetimes (e.g. from SQLite) are treated as UTC."""
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt.astimezone(timezone.utc)


async def award_xp(
    user_id: str,
    project_id: str,
    amount: int,
    db: AsyncSession,
) -> int:
    """Add XP to a user's project total and update daily streak. Returns new total."""
    xp = await _get_or_create_xp(user_id, project_id, db)
    now = datetime.now(timezone.utc)

    if xp.last_activity_at is not None:
        last_date = _as_utc(xp.last_activity_at).date()
        today = now.date()
        delta_days = (today - last_date).days
        if delta_days == 1:
            xp.streak_days = (xp.streak_days or 0) + 1
        elif delta_days > 1 or (xp.streak_days or 0) == 0:
            xp.streak_days = 1
    else:
        xp.streak_days = 1

    xp.total_xp += amount
    xp.last_activity_at = now
    await db.commit()
    return xp.total_xp


async def award_badge(
    user_id: str,
    project_id: str,
    badge_id: str,
    db: AsyncSession,
) -> bool:
    """Award a badge if not already earned. Returns True if newly awarded."""
    if badge_id not in BADGES:
        return False
    xp = await _get_or_create_xp(user_id, project_id, db)
    earned: list[str] = json.loads(xp.badges_json or "[]")
    if badge_id in earned:
        return False
    earned.append(badge_id)
    xp.badges_json = json.dumps(earned)
    xp.total_xp += BADGES[badge_id].get("xp_bonus", 0)
    await db.commit()
    return True


async def evaluate_and_award_achievements(
    user_id: str,
    project_id: str,
    db: AsyncSession,
) -> list[str]:
    """
    Evaluate all source, quiz, mastery, and streak criteria for user+project
    and unlock any newly earned badges. Returns list of newly unlocked badge IDs.
    """
    xp = await _get_or_create_xp(user_id, project_id, db)
    earned: list[str] = json.loads(xp.badges_json or "[]")
    earned_set = set(earned)
    newly_unlocked: list[str] = []

    def _unlock(badge_id: str) -> None:
        if badge_id in BADGES and badge_id not in earned_set:
            earned_set.add(badge_id)
            earned.append(badge_id)
            newly_unlocked.append(badge_id)
            xp.total_xp += BADGES[badge_id].get("xp_bonus", 0)

    # 1. Source-based achievements
    src_result = await db.execute(
        select(Source).where(
            Source.project_id == project_id,
            Source.status == "done",
        )
    )
    done_sources = src_result.scalars().all()
    src_count = len(done_sources)
    src_types = {s.source_type for s in done_sources}

    if src_count >= 1:
        _unlock("FIRST_SOURCE")
    if src_count >= 3:
        _unlock("KNOWLEDGE_SEEKER")
    if src_count >= 5:
        _unlock("LIBRARIAN")
    if src_count >= 10:
        _unlock("GRAND_ARCHIVE")
    if "github" in src_types:
        _unlock("REPO_MASTER")
    if "url" in src_types:
        _unlock("WEB_CRAWLER")
    if "pdf" in src_types or "docx" in src_types:
        _unlock("DOC_SCHOLAR")
    if ("github" in src_types) and ("url" in src_types) and bool(
        src_types & {"pdf", "docx", "markdown", "txt"}
    ):
        _unlock("POLYGLOT_INGEST")
    if src_count >= 1:
        _unlock("EXPLORER")

    # 2. Quiz & Session achievements
    sess_result = await db.execute(
        select(LearningSession, Quiz)
        .join(Quiz, LearningSession.quiz_id == Quiz.id)
        .where(
            LearningSession.user_id == user_id,
            Quiz.project_id == project_id,
            LearningSession.status == "completed",
        )
        .order_by(LearningSession.completed_at.asc())
    )
    completed_rows = sess_result.all()
    quiz_count = len(completed_rows)

    if quiz_count >= 1:
        _unlock("FIRST_QUIZ")
    if quiz_count >= 3:
        _unlock("QUIZ_APPRENTICE")
    if quiz_count >= 10:
        _unlock("QUIZ_VETERAN")
    if quiz_count >= 25:
        _unlock("QUIZ_CENTURION")

    perfect_count = 0
    scores: list[float] = []
    for session_obj, quiz_obj in completed_rows:
        mode = (quiz_obj.generation_mode or "").lower()
        diff = (quiz_obj.difficulty or "").lower()
        score = float(session_obj.score or 0.0)
        scores.append(score)

        if mode == "quick" or diff == "beginner":
            _unlock("QUICK_LEARNER")
        if mode == "standard" or diff == "intermediate":
            _unlock("STANDARD_BEARER")
        if mode == "deep" or diff == "advanced":
            _unlock("DEEP_DIVER")
            if score >= 90.0:
                _unlock("DEEP_MASTER")

        if score >= 80.0:
            _unlock("SHARP_SHOOTER")
        if score >= 100.0:
            perfect_count += 1
            _unlock("PERFECT_SCORE")

        if session_obj.completed_at is not None:
            hour = _as_utc(session_obj.completed_at).hour
            if hour >= 23 or hour < 5:
                _unlock("NIGHT_OWL")

    if perfect_count >= 3:
        _unlock("TRIPLE_PERFECTION")

    if len(scores) >= 2:
        min_prev = scores[0]
        for s in scores[1:]:
            if s - min_prev >= 20.0:
                _unlock("ZERO_TO_HERO")
                break
            if s < min_prev:
                min_prev = s

    # 3. Question / Response achievements
    resp_result = await db.execute(
        select(LearningResponse, Question)
        .join(Question, LearningResponse.question_id == Question.id)
        .join(LearningSession, LearningResponse.session_id == LearningSession.id)
        .join(Quiz, LearningSession.quiz_id == Quiz.id)
        .where(
            LearningSession.user_id == user_id,
            Quiz.project_id == project_id,
        )
    )
    resp_rows = resp_result.all()
    if len(resp_rows) >= 100:
        _unlock("CENTURY_QUESTIONS")

    answered_types = {q.activity_type for _, q in resp_rows}
    if ALL_ACTIVITY_TYPES.issubset(answered_types):
        _unlock("ALL_FORMATS")

    short_correct = sum(
        1 for r, q in resp_rows if q.activity_type == "short_answer" and r.is_correct
    )
    if short_correct >= 5:
        _unlock("SHORT_ANSWER_PRO")

    # 4. Streak & XP milestones
    streak = xp.streak_days or 0
    if streak >= 3:
        _unlock("STREAK_3")
    if streak >= 7:
        _unlock("STREAK_7")
    if streak >= 14:
        _unlock("STREAK_14")
    if streak >= 30:
        _unlock("STREAK_30")

    if xp.total_xp >= 1000:
        _unlock("XP_1000")

    if newly_unlocked:
        xp.badges_json = json.dumps(earned)
        await db.commit()
    elif xp.id is None:
        await db.commit()

    return newly_unlocked


async def get_xp_summary(
    user_id: str,
    project_id: str,
    db: AsyncSession,
) -> dict:
    """Return full XP and achievement badge summary for a user+project."""
    await evaluate_and_award_achievements(user_id, project_id, db)

    result = await db.execute(
        select(UserXP).where(
            UserXP.user_id == user_id,
            UserXP.project_id == project_id,
        )
    )
    xp = result.scalar_one_or_none()
    earned_ids: list[str] = json.loads(xp.badges_json or "[]") if xp else []
    earned_set = set(earned_ids)

    total_xp = xp.total_xp if xp else 0
    streak_days = xp.streak_days if xp else 0

    # Compute live measurable progress for countable badges
    src_rows = (
        await db.execute(
            select(Source.id).where(
                Source.project_id == project_id,
                Source.status == "done",
            )
        )
    ).all()
    src_count = len(src_rows)

    sess_rows = (
        await db.execute(
            select(LearningSession.score)
            .join(Quiz, LearningSession.quiz_id == Quiz.id)
            .where(
                LearningSession.user_id == user_id,
                Quiz.project_id == project_id,
                LearningSession.status == "completed",
            )
        )
    ).all()
    quiz_count = len(sess_rows)
    perfect_count = sum(1 for (s,) in sess_rows if float(s or 0) >= 100.0)

    resp_rows = (
        await db.execute(
            select(LearningResponse.is_correct, Question.activity_type)
            .join(Question, LearningResponse.question_id == Question.id)
            .join(LearningSession, LearningResponse.session_id == LearningSession.id)
            .join(Quiz, LearningSession.quiz_id == Quiz.id)
            .where(
                LearningSession.user_id == user_id,
                Quiz.project_id == project_id,
            )
        )
    ).all()
    resp_count = len(resp_rows)
    formats_count = len({atype for _, atype in resp_rows})
    short_correct = sum(
        1 for is_corr, atype in resp_rows if atype == "short_answer" and is_corr
    )

    progress_targets: dict[str, tuple[int, int]] = {
        "FIRST_SOURCE": (src_count, 1),
        "KNOWLEDGE_SEEKER": (src_count, 3),
        "LIBRARIAN": (src_count, 5),
        "GRAND_ARCHIVE": (src_count, 10),
        "FIRST_QUIZ": (quiz_count, 1),
        "QUIZ_APPRENTICE": (quiz_count, 3),
        "QUIZ_VETERAN": (quiz_count, 10),
        "QUIZ_CENTURION": (quiz_count, 25),
        "CENTURY_QUESTIONS": (resp_count, 100),
        "TRIPLE_PERFECTION": (perfect_count, 3),
        "ALL_FORMATS": (formats_count, 8),
        "SHORT_ANSWER_PRO": (short_correct, 5),
        "STREAK_3": (streak_days, 3),
        "STREAK_7": (streak_days, 7),
        "STREAK_14": (streak_days, 14),
        "STREAK_30": (streak_days, 30),
        "XP_1000": (total_xp, 1000),
    }

    def _with_progress(badge_id: str, unlocked: bool) -> dict:
        data = {**BADGES[badge_id], "unlocked": unlocked}
        if badge_id in progress_targets:
            cur, tgt = progress_targets[badge_id]
            data["progress"] = {"current": min(cur, tgt), "target": tgt}
        return data

    earned_badges = [_with_progress(b, True) for b in earned_ids if b in BADGES]
    all_badges = [
        _with_progress(badge_id, badge_id in earned_set)
        for badge_id in BADGES
    ]

    return {
        "total_xp": total_xp,
        "badges": earned_badges,
        "all_badges": all_badges,
        "streak_days": streak_days,
        "level": _xp_to_level(total_xp),
        "level_label": _xp_to_level_label(total_xp),
    }


def _xp_to_level(xp: int) -> int:
    if xp < 50:
        return 1
    if xp < 150:
        return 2
    if xp < 300:
        return 3
    if xp < 500:
        return 4
    if xp < 750:
        return 5
    if xp < 1100:
        return 6
    if xp < 1600:
        return 7
    return 8


def _xp_to_level_label(xp: int) -> str:
    labels = {
        1: "Snowflake",
        2: "Frost",
        3: "Blizzard",
        4: "Glacier",
        5: "Avalanche",
        6: "Summit",
        7: "Aurora",
        8: "Arctic Legend",
    }
    return labels.get(_xp_to_level(xp), "Arctic Legend")
