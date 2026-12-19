"""
Application configuration loaded from environment variables.
"""

from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # App
    app_env: str = "development"
    api_prefix: str = "/api/v1"
    backend_base_url: str = "http://localhost:8000"
    local_upload_secret: str = "dev-upload-secret-change-in-prod"

    # Database
    database_url: str = "sqlite+aiosqlite:///./data/icecream.db"

    # ── Clerk Authentication ──────────────────────────────────────────────────
    # Set CLERK_SECRET_KEY and CLERK_JWKS_URL in .env
    clerk_secret_key: str = ""
    clerk_jwks_url: str = ""   # e.g. https://<your-clerk-frontend-api>/v1/jwks

    # ── Gemini Flash AI ───────────────────────────────────────────────────────
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"
    gemini_timeout: int = 60
    gemini_max_retries: int = 2

    # ── Supabase Storage ──────────────────────────────────────────────────────
    supabase_url: str = ""
    supabase_service_role_key: str = ""

    # ── AWS (kept for fallback) ───────────────────────────────────────────────
    aws_region: str = "ap-south-1"
    aws_s3_bucket: str = ""
    aws_access_key_id: str = ""
    aws_secret_access_key: str = ""

    # Upload limits
    max_upload_size_mb: int = 25
    max_crawl_pages: int = 30
    max_crawl_concurrency: int = 2

    # CORS
    frontend_origin: str = "http://localhost:3000"


@lru_cache
def get_settings() -> Settings:
    return Settings()
