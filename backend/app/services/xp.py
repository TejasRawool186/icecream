"""
XP (experience points) and badge award service.

XP rules:
  - Quiz completed:           +20 XP base
  - Score >= 80%:             +10 XP bonus
  - Score == 100%:            +20 XP bonus (perfect)
  - Source ingested:          +5 XP
  - Onboarding stage done:    +15 XP

Badges (awarded once per user/project):
  FIRST_QUIZ       — completed first quiz
  PERFECT_SCORE    — scored 100% on a quiz
  KNOWLEDGE_SEEKER — processed 3+ sources
  EXPLORER         — visited all 4 explore sections
  HALF_WAY         — 50% onboarding complete
  SUMMIT           — 100% onboarding complete
  STREAK_3         — 3-day activity streak
"""

from __future__ import annotations
import json
from datetime import datetime, timezone, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.onboarding import UserXP

# ─── XP values ──────────────────────────────────────────────────────────────

XP_QUIZ_COMPLETE = 20
XP_SCORE_80_BONUS = 10
XP_SCORE_100_BONUS = 20
XP_SOURCE_INGESTED = 5
XP_STAGE_COMPLETE = 15

# ─── Badge definitions ──────────────────────────────────────────────────────

BADGES: dict[str, dict] = {
    "FIRST_QUIZ": {
        "id": "FIRST_QUIZ",
        "label": "First Quiz",
        "description": "Completed your first quiz.",
        "icon": "🎯",
        "color": "orange",
    },
    "PERFECT_SCORE": {
        "id": "PERFECT_SCORE",
        "label": "Perfect Score",
        "description": "Scored 100% on a quiz.",
        "icon": "⭐",
        "color": "orange",
    },
    "KNOWLEDGE_SEEKER": {
        "id": "KNOWLEDGE_SEEKER",
        "label": "Knowledge Seeker",
        "description": "Processed 3 or more sources.",
        "icon": "📚",
        "color": "purple",
    },
    "EXPLORER": {
        "id": "EXPLORER",
        "label": "Explorer",
        "description": "Visited all exploration sections.",
        "icon": "🗺",
        "color": "sky",
    },
    "HALF_WAY": {
        "id": "HALF_WAY",
        "label": "Halfway There",
        "description": "Reached 50% onboarding completion.",
        "icon": "🏔",
        "color": "mint",
    },
    "SUMMIT": {
        "id": "SUMMIT",
        "label": "Summit",
        "description": "Completed 100% of onboarding.",
        "icon": "⛰",
        "color": "mint",
    },
    "STREAK_3": {
        "id": "STREAK_3",
        "label": "3-Day Streak",
        "description": "Active for 3 days in a row.",
        "icon": "❄️",
        "color": "sky",
    },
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
        xp = UserXP(user_id=user_id, project_id=project_id)
        db.add(xp)
        await db.flush()
    return xp


async def award_xp(
    user_id: str,
    project_id: str,
    amount: int,
    db: AsyncSession,
) -> int:
    """Add XP to a user's project total. Returns new total."""
    xp = await _get_or_create_xp(user_id, project_id, db)
    xp.total_xp += amount
    xp.last_activity_at = datetime.now(timezone.utc)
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
    await db.commit()
    return True


async def get_xp_summary(
    user_id: str,
    project_id: str,
    db: AsyncSession,
) -> dict:
    """Return full XP/badge summary for a user+project."""
    result = await db.execute(
        select(UserXP).where(
            UserXP.user_id == user_id,
            UserXP.project_id == project_id,
        )
    )
    xp = result.scalar_one_or_none()
    if xp is None:
        return {
            "total_xp": 0,
            "badges": [],
            "streak_days": 0,
            "level": 1,
            "level_label": "Snowflake",
        }

    earned_ids: list[str] = json.loads(xp.badges_json or "[]")
    earned_badges = [BADGES[b] for b in earned_ids if b in BADGES]

    return {
        "total_xp": xp.total_xp,
        "badges": earned_badges,
        "streak_days": xp.streak_days,
        "level": _xp_to_level(xp.total_xp),
        "level_label": _xp_to_level_label(xp.total_xp),
    }


def _xp_to_level(xp: int) -> int:
    if xp < 50:   return 1
    if xp < 150:  return 2
    if xp < 300:  return 3
    if xp < 500:  return 4
    if xp < 750:  return 5
    return 6


def _xp_to_level_label(xp: int) -> str:
    labels = {
        1: "Snowflake",
        2: "Frost",
        3: "Blizzard",
        4: "Glacier",
        5: "Avalanche",
        6: "Summit",
    }
    return labels.get(_xp_to_level(xp), "Summit")
