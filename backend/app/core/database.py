"""
Database engine and session factory.
Supports both SQLite (dev fallback) and PostgreSQL (Supabase).
"""

import os
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase

from app.core.config import get_settings

settings = get_settings()

# Build engine kwargs — SQLite needs check_same_thread, Postgres does not
_is_sqlite = settings.database_url.startswith("sqlite")

_engine_kwargs: dict = {
    "echo": settings.app_env == "development",
}
if _is_sqlite:
    os.makedirs("data", exist_ok=True)
    _engine_kwargs["connect_args"] = {"check_same_thread": False}

engine = create_async_engine(settings.database_url, **_engine_kwargs)

SessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


class Base(DeclarativeBase):
    pass


async def get_db() -> AsyncSession:  # type: ignore[misc]
    async with SessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()


async def init_db() -> None:
    """Create all tables and apply idempotent column migrations for existing DBs."""
    from sqlalchemy import text

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        if _is_sqlite:
            rows = (await conn.execute(text("PRAGMA table_info(sources)"))).fetchall()
            existing_cols = {r[1] for r in rows}
            migrations = [
                ("stage", "TEXT DEFAULT 'queued'"),
                ("progress_pct", "INTEGER DEFAULT 0"),
                ("stage_detail", "TEXT"),
                ("file_hash", "TEXT"),
                ("chunk_count", "INTEGER DEFAULT 0"),
            ]
            for col_name, col_def in migrations:
                if col_name not in existing_cols:
                    await conn.execute(
                        text(f"ALTER TABLE sources ADD COLUMN {col_name} {col_def}")
                    )

            for table_name, extra_cols in (
                (
                    "quizzes",
                    [
                        ("generation_mode", "TEXT"),
                        ("model_name", "TEXT"),
                        ("token_usage_json", "TEXT"),
                        ("sufficiency_note", "TEXT"),
                    ],
                ),
                (
                    "questions",
                    [
                        ("topic", "TEXT"),
                        ("evidence_json", "TEXT"),
                        ("validation_json", "TEXT"),
                    ],
                ),
            ):
                t_rows = (await conn.execute(text(f"PRAGMA table_info({table_name})"))).fetchall()
                t_existing = {r[1] for r in t_rows}
                for col_name, col_def in extra_cols:
                    if col_name not in t_existing:
                        await conn.execute(
                            text(f"ALTER TABLE {table_name} ADD COLUMN {col_name} {col_def}")
                        )
