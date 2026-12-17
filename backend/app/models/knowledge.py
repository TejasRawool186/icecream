"""
Knowledge organisation models — topics, entities, relationships, and FTS index.
"""

from __future__ import annotations
import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    String, DateTime, Enum, ForeignKey, Integer, Text, Float, Index, UniqueConstraint
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def _now() -> datetime:
    return datetime.now(timezone.utc)


class Topic(Base):
    """
    A named topic or concept identified within a project's knowledge base.
    Topics are extracted from headings and high-frequency terms.
    """
    __tablename__ = "topics"

    id: Mapped[str] = mapped_column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )
    project_id: Mapped[str] = mapped_column(
        String, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text)
    # JSON list of source_reference strings supporting this topic
    source_references: Mapped[str | None] = mapped_column(Text)
    chunk_count: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)

    __table_args__ = (
        UniqueConstraint("project_id", "name", name="uq_topic_project_name"),
    )

    entities: Mapped[list["KnowledgeEntity"]] = relationship(
        back_populates="topic", cascade="all, delete-orphan"
    )


class KnowledgeEntity(Base):
    """
    A named entity extracted from project sources.
    entity_type: technology | framework | language | tool | role | component |
                 api | database | service | person | organization | other
    """
    __tablename__ = "knowledge_entities"

    id: Mapped[str] = mapped_column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )
    project_id: Mapped[str] = mapped_column(
        String, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False
    )
    topic_id: Mapped[str | None] = mapped_column(
        String, ForeignKey("topics.id", ondelete="SET NULL")
    )
    entity_type: Mapped[str] = mapped_column(
        Enum(
            "technology", "framework", "language", "tool",
            "role", "component", "api", "database", "service",
            "person", "organization", "other",
            name="entity_type",
        ),
        default="other",
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text)
    # Comma-separated source references where this entity was found
    source_reference: Mapped[str | None] = mapped_column(Text)
    # 0.0–1.0 extraction confidence
    confidence: Mapped[float] = mapped_column(Float, default=1.0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)

    __table_args__ = (
        UniqueConstraint(
            "project_id", "entity_type", "name",
            name="uq_entity_project_type_name"
        ),
        Index("ix_entity_project_type", "project_id", "entity_type"),
    )

    topic: Mapped[Topic | None] = relationship(back_populates="entities")


class KnowledgeRelationship(Base):
    """
    A directed relationship between two entities, e.g. 'FastAPI uses Pydantic'.
    """
    __tablename__ = "knowledge_relationships"

    id: Mapped[str] = mapped_column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )
    source_entity_id: Mapped[str] = mapped_column(
        String, ForeignKey("knowledge_entities.id", ondelete="CASCADE"),
        nullable=False
    )
    target_entity_id: Mapped[str] = mapped_column(
        String, ForeignKey("knowledge_entities.id", ondelete="CASCADE"),
        nullable=False
    )
    relationship_type: Mapped[str] = mapped_column(
        String(100), nullable=False
    )  # e.g. "uses", "extends", "depends_on", "part_of"
    source_reference: Mapped[str | None] = mapped_column(Text)
    confidence: Mapped[float] = mapped_column(Float, default=1.0)
    # inferred vs documented
    is_inferred: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
