"""
Onboarding journey, progress, and gamification models.
"""

from __future__ import annotations
import uuid
from datetime import datetime, timezone

from sqlalchemy import String, DateTime, Enum, ForeignKey, Integer, Text, Float, Boolean
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def _now() -> datetime:
    return datetime.now(timezone.utc)


class OnboardingJourney(Base):
    """
    A named onboarding journey template for a project.
    Contains the ordered list of stages as JSON.
    """
    __tablename__ = "onboarding_journeys"

    id: Mapped[str] = mapped_column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )
    project_id: Mapped[str] = mapped_column(
        String, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    target_role: Mapped[str] = mapped_column(
        Enum("developer", "product_manager", "designer", "general", name="journey_role"),
        default="general",
    )
    # JSON: list of stage dicts {id, title, description, href}
    stages_json: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)

    progress_records: Mapped[list["OnboardingProgress"]] = relationship(
        back_populates="journey", cascade="all, delete-orphan"
    )


class OnboardingProgress(Base):
    """
    Tracks a user's progress through an onboarding journey.
    completed_stages: JSON list of stage IDs the user has completed.
    """
    __tablename__ = "onboarding_progress"

    id: Mapped[str] = mapped_column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )
    journey_id: Mapped[str] = mapped_column(
        String, ForeignKey("onboarding_journeys.id", ondelete="CASCADE"), nullable=False
    )
    user_id: Mapped[str] = mapped_column(
        String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    completed_stages: Mapped[str] = mapped_column(Text, default="[]")  # JSON list
    progress_percentage: Mapped[float] = mapped_column(Float, default=0.0)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_now, onupdate=_now
    )

    journey: Mapped[OnboardingJourney] = relationship(back_populates="progress_records")


class UserXP(Base):
    """
    Tracks a user's experience points (XP) and gamification state per project.
    """
    __tablename__ = "user_xp"

    id: Mapped[str] = mapped_column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )
    user_id: Mapped[str] = mapped_column(
        String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    project_id: Mapped[str] = mapped_column(
        String, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False
    )
    total_xp: Mapped[int] = mapped_column(Integer, default=0)
    # JSON list of earned badge IDs
    badges_json: Mapped[str] = mapped_column(Text, default="[]")
    streak_days: Mapped[int] = mapped_column(Integer, default=0)
    last_activity_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_now, onupdate=_now
    )
