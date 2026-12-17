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
    # Ensure required directories exist
    import os
    os.makedirs("data", exist_ok=True)
    os.makedirs("data/uploads", exist_ok=True)
    await init_db()
    from app.core.database import SessionLocal
    from app.core.fts import ensure_fts_table
    async with SessionLocal() as db:
        await ensure_fts_table(db)
        # Recover any sources left in processing state from an unexpected shutdown
        from sqlalchemy import update
        from app.models.source import Source
        await db.execute(
            update(Source)
            .where(Source.status == "processing")
            .values(
                status="error",
                stage="failed",
                stage_detail="Interrupted by server restart",
                error_message="Ingestion was interrupted by a server restart. Click Retry to reprocess.",
            )
        )
        await db.commit()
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
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.middleware("http")
async def add_security_headers(request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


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


# ─── Local file upload (dev mode — replaces S3 presigned URL) ─────────────────

import base64
from fastapi import HTTPException, Query, Request, Response
from app.core.security import verify_local_upload_token
from app.services.s3 import save_local_upload

@app.put("/api/v1/local-upload/{encoded_key}", tags=["Dev"])
async def local_upload(
    encoded_key: str,
    request: Request,
    token: str | None = Query(default=None),
):
    """
    Dev-mode file upload endpoint (signed via HMAC token).
    Receives a file PUT from the browser (same interface as S3 presigned URL).
    """
    try:
        storage_key = base64.urlsafe_b64decode(encoded_key.encode()).decode("utf-8")
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid upload key.")

    if not verify_local_upload_token(storage_key, token):
        raise HTTPException(status_code=403, detail="Invalid or expired upload token.")

    max_bytes = settings.max_upload_size_mb * 1024 * 1024
    data = await request.body()
    if len(data) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(data) > max_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds maximum size of {settings.max_upload_size_mb} MB.",
        )

    if storage_key.lower().endswith(".pdf") and not data.lstrip().startswith(b"%PDF-"):
        raise HTTPException(status_code=400, detail="Invalid PDF file header.")

    try:
        save_local_upload(storage_key, data)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    logger.info("Local upload saved: %s (%d bytes)", storage_key, len(data))
    return Response(status_code=200)
