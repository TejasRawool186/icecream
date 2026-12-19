"""
Comprehensive verification that all 32 achievement badges are unlockable
according to their exact backend criteria in app/services/xp.py.
"""

from __future__ import annotations

import os
import sys
import unittest
from datetime import datetime, timedelta, timezone

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

# Ensure backend root is importable
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import app.models  # noqa: F401 - registers all ORM tables on Base.metadata
from app.core.database import Base
from app.models.quiz import LearningResponse, LearningSession, Question, Quiz
from app.models.source import Source
from app.models.user import Organization, Project, User
from app.services.xp import (
    ALL_ACTIVITY_TYPES,
    BADGES,
    award_badge,
    award_xp,
    evaluate_and_award_achievements,
    get_xp_summary,
)


class TestAll32Achievements(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self) -> None:
        self.engine = create_async_engine("sqlite+aiosqlite:///:memory:")
        async with self.engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        self.session_factory = async_sessionmaker(
            self.engine, class_=AsyncSession, expire_on_commit=False
        )
        self.db = self.session_factory()

        self.user = User(
            id="user_1",
            auth0_id="clerk_1",
            email="test@icycream.dev",
            name="Test Learner",
        )
        self.org = Organization(id="org_1", name="Test Org")
        self.project = Project(
            id="proj_1",
            organization_id="org_1",
            name="Test Project",
        )
        self.db.add_all([self.user, self.org, self.project])
        await self.db.commit()

    async def asyncTearDown(self) -> None:
        await self.db.close()
        await self.engine.dispose()

    async def _add_source(self, idx: int, source_type: str, status: str = "done") -> Source:
        src = Source(
            id=f"src_{idx}",
            organization_id=self.org.id,
            project_id=self.project.id,
            source_type=source_type,
            source_name=f"Source {idx}",
            status=status,
            stage="completed" if status == "done" else "queued",
        )
        self.db.add(src)
        await self.db.commit()
        return src

    async def _add_completed_quiz(
        self,
        idx: int,
        *,
        mode: str = "quick",
        difficulty: str = "beginner",
        score: float = 70.0,
        completed_at: datetime | None = None,
        activity_types: list[str] | None = None,
        short_correct: int = 0,
    ) -> None:
        quiz = Quiz(
            id=f"quiz_{idx}",
            project_id=self.project.id,
            title=f"Quiz {idx}",
            difficulty=difficulty,
            generation_mode=mode,
            created_by=self.user.id,
        )
        self.db.add(quiz)
        await self.db.flush()

        session = LearningSession(
            id=f"sess_{idx}",
            user_id=self.user.id,
            quiz_id=quiz.id,
            status="completed",
            score=score,
            completed_at=completed_at or datetime(2026, 12, 19, 14, 0, tzinfo=timezone.utc),
        )
        self.db.add(session)
        await self.db.flush()

        types_to_create = activity_types or []
        for q_i, atype in enumerate(types_to_create):
            q = Question(
                id=f"q_{idx}_{q_i}",
                quiz_id=quiz.id,
                activity_type=atype,
                question_text=f"Question {idx}-{q_i}",
                correct_answer="answer",
                explanation="explanation",
                source_reference="source",
                difficulty=difficulty,
            )
            self.db.add(q)
            await self.db.flush()
            is_corr = True if atype != "short_answer" else (q_i < short_correct)
            resp = LearningResponse(
                id=f"resp_{idx}_{q_i}",
                session_id=session.id,
                question_id=q.id,
                submitted_answer="answer",
                is_correct=is_corr,
            )
            self.db.add(resp)

        await self.db.commit()

    async def test_initial_state_all_locked(self) -> None:
        summary = await get_xp_summary(self.user.id, self.project.id, self.db)
        self.assertEqual(summary["total_xp"], 0)
        self.assertEqual(summary["badges"], [])
        self.assertEqual(len(summary["all_badges"]), 32)
        self.assertTrue(all(not b["unlocked"] for b in summary["all_badges"]))

    async def test_ingestion_badges_unlock_accurately(self) -> None:
        # Pending source must NOT unlock anything
        await self._add_source(0, "pdf", status="pending")
        summary = await get_xp_summary(self.user.id, self.project.id, self.db)
        self.assertEqual(summary["badges"], [])

        # 1 done PDF -> FIRST_SOURCE, DOC_SCHOLAR, EXPLORER
        await self._add_source(1, "pdf", status="done")
        summary = await get_xp_summary(self.user.id, self.project.id, self.db)
        earned = {b["id"] for b in summary["badges"]}
        self.assertEqual(earned, {"FIRST_SOURCE", "DOC_SCHOLAR", "EXPLORER"})

        # Add URL + GitHub -> KNOWLEDGE_SEEKER (3), WEB_CRAWLER, REPO_MASTER, POLYGLOT_INGEST
        await self._add_source(2, "url", status="done")
        await self._add_source(3, "github", status="done")
        summary = await get_xp_summary(self.user.id, self.project.id, self.db)
        earned = {b["id"] for b in summary["badges"]}
        self.assertTrue(
            {
                "KNOWLEDGE_SEEKER",
                "WEB_CRAWLER",
                "REPO_MASTER",
                "POLYGLOT_INGEST",
            }.issubset(earned)
        )

        # Add up to 5 -> LIBRARIAN
        await self._add_source(4, "markdown", status="done")
        await self._add_source(5, "docx", status="done")
        summary = await get_xp_summary(self.user.id, self.project.id, self.db)
        earned = {b["id"] for b in summary["badges"]}
        self.assertIn("LIBRARIAN", earned)
        self.assertNotIn("GRAND_ARCHIVE", earned)

        # Add up to 10 -> GRAND_ARCHIVE
        for i in range(6, 11):
            await self._add_source(i, "txt", status="done")
        summary = await get_xp_summary(self.user.id, self.project.id, self.db)
        earned = {b["id"] for b in summary["badges"]}
        self.assertIn("GRAND_ARCHIVE", earned)

    async def test_all_32_badges_unlockable_and_idempotent(self) -> None:
        # 1. Ingestion (10 sources covering pdf, url, github)
        await self._add_source(1, "pdf")
        await self._add_source(2, "url")
        await self._add_source(3, "github")
        for i in range(4, 11):
            await self._add_source(i, "markdown")

        # 2. Quizzes, Modes, Mastery, Night Owl, 100 Questions, Short Answer, Comeback
        # Quiz 1: quick, 60%, all 8 formats
        await self._add_completed_quiz(
            1,
            mode="quick",
            difficulty="beginner",
            score=60.0,
            activity_types=sorted(ALL_ACTIVITY_TYPES),
        )
        # Quiz 2: standard, 85% (+25% comeback -> ZERO_TO_HERO + SHARP_SHOOTER)
        await self._add_completed_quiz(
            2,
            mode="standard",
            difficulty="intermediate",
            score=85.0,
            activity_types=["short_answer"] * 5,
            short_correct=5,
        )
        # Quiz 3: deep, 100%, night owl (02:00 UTC) -> DEEP_DIVER, DEEP_MASTER, PERFECT_SCORE, NIGHT_OWL
        await self._add_completed_quiz(
            3,
            mode="deep",
            difficulty="advanced",
            score=100.0,
            completed_at=datetime(2026, 12, 19, 2, 0, tzinfo=timezone.utc),
            activity_types=["multiple_choice"] * 20,
        )
        # Quizzes 4..5: 2 more 100% scores -> TRIPLE_PERFECTION
        await self._add_completed_quiz(
            4, score=100.0, activity_types=["multiple_choice"] * 20
        )
        await self._add_completed_quiz(
            5, score=100.0, activity_types=["multiple_choice"] * 20
        )
        # Quizzes 6..25: reach 25 quizzes and >100 questions -> QUIZ_VETERAN, QUIZ_CENTURION, CENTURY_QUESTIONS
        for idx in range(6, 26):
            await self._add_completed_quiz(
                idx,
                score=80.0,
                activity_types=["true_false", "yes_no"],
            )

        # 3. Streaks: simulate 30 consecutive days via UserXP + award_xp
        xp_row = await award_xp(self.user.id, self.project.id, 10, self.db)
        self.assertGreater(xp_row, 0)
        # Set streak_days to 30 and last_activity_at to today to test streak thresholds
        from sqlalchemy import select
        from app.models.onboarding import UserXP

        res = await self.db.execute(
            select(UserXP).where(
                UserXP.user_id == self.user.id,
                UserXP.project_id == self.project.id,
            )
        )
        xp_obj = res.scalar_one()
        xp_obj.streak_days = 30
        await self.db.commit()

        # 4. Onboarding stage milestones (awarded by onboarding.py at 50% and 100%)
        await award_badge(self.user.id, self.project.id, "HALF_WAY", self.db)
        await award_badge(self.user.id, self.project.id, "SUMMIT", self.db)

        # 5. Evaluate everything
        newly = await evaluate_and_award_achievements(
            self.user.id, self.project.id, self.db
        )
        self.assertGreater(len(newly), 0)

        summary = await get_xp_summary(self.user.id, self.project.id, self.db)
        earned_ids = {b["id"] for b in summary["badges"]}
        missing_from_earned = set(BADGES.keys()) - earned_ids

        self.assertEqual(
            missing_from_earned,
            set(),
            f"Expected all 32 badges unlocked, missing: {missing_from_earned}",
        )
        self.assertEqual(len(summary["badges"]), 32)
        self.assertTrue(all(b["unlocked"] for b in summary["all_badges"]))
        self.assertGreaterEqual(summary["total_xp"], 1000)

        # 6. Idempotency: re-running evaluation must NOT duplicate badges or XP
        xp_before = summary["total_xp"]
        newly_again = await evaluate_and_award_achievements(
            self.user.id, self.project.id, self.db
        )
        self.assertEqual(newly_again, [])
        summary_again = await get_xp_summary(self.user.id, self.project.id, self.db)
        self.assertEqual(summary_again["total_xp"], xp_before)
        self.assertEqual(len(summary_again["badges"]), 32)


if __name__ == "__main__":
    unittest.main()
