"""
ICECREAM — FastAPI Application Entry Point
"""

import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.core.database import init_db

# Import all models so SQLAlchemy registers them before create_all
from app.models import user, source, quiz, knowledge, onboarding  # noqa: F401

from app.api.v1 import auth, organizations, projects, sources, knowledge as knowledge_router, quiz as quiz_router, sessions as sessions_router, explore as explore_router, onboarding as onboarding_router

settings = get_settings()
logger = logging.getLogger("icecream")


# ─── Lifespan ─────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("ICECREAM starting up...")
    await init_db()
    # Ensure FTS5 virtual table exists (created separately from SQLAlchemy models)
    from app.core.database import SessionLocal
    from app.core.fts import ensure_fts_table
    async with SessionLocal() as db:
        await ensure_fts_table(db)
    logger.info("Database and FTS index ready.")
    yield
    logger.info("ICECREAM shutting down.")


# ─── App ──────────────────────────────────────────────────────────────────────

app = FastAPI(
    title="ICECREAM API",
    description="Interactive knowledge extraction and onboarding platform.",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    lifespan=lifespan,
)

# CORS — allow the Next.js frontend origin
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin, "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── Routes ───────────────────────────────────────────────────────────────────

prefix = settings.api_prefix

app.include_router(auth.router, prefix=prefix)
app.include_router(organizations.router, prefix=prefix)
app.include_router(projects.router, prefix=prefix)
app.include_router(sources.router, prefix=prefix)
app.include_router(knowledge_router.router, prefix=prefix)
app.include_router(quiz_router.router, prefix=prefix)
app.include_router(sessions_router.router, prefix=prefix)
app.include_router(explore_router.router, prefix=prefix)
app.include_router(onboarding_router.router, prefix=prefix)


# ─── Health ───────────────────────────────────────────────────────────────────

@app.get("/health", tags=["Health"])
async def health_check():
    return {"status": "ok", "app": "ICECREAM", "version": "1.0.0"}
