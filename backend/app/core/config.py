"""
Application configuration loaded from environment variables.
Never commit real secrets — use .env or environment variables.
"""

from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
    )

    # App
    app_env: str = "development"
    api_prefix: str = "/api/v1"

    # Database (SQLite for MVP)
    database_url: str = "sqlite+aiosqlite:///./data/icecream.db"

    # JWT
    jwt_secret: str = "CHANGE-THIS-IN-PRODUCTION"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60 * 24 * 7  # 7 days

    # AWS
    aws_region: str = "ap-south-1"
    aws_s3_bucket: str = "icecream-dev-bucket"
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
