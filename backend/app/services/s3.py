"""
S3 operations — presigned upload URLs and object deletion.

When AWS_S3_BUCKET is not configured (local dev), falls back to
local file storage in data/uploads/.
"""

import os
import uuid
import base64
from pathlib import Path

from app.core.config import get_settings
from app.core.security import sign_local_upload_token

settings = get_settings()

# Local storage directory for dev (when S3 not configured)
_LOCAL_UPLOAD_DIR = Path("data/uploads")


def safe_local_path(storage_key: str) -> Path:
    """Resolve storage_key inside _LOCAL_UPLOAD_DIR and block path traversal."""
    if not storage_key or storage_key.startswith(("/", "\\")):
        raise ValueError("Invalid storage key.")
    base = _LOCAL_UPLOAD_DIR.resolve()
    target = (base / storage_key).resolve()
    if not target.is_relative_to(base) or target == base:
        raise ValueError("Path traversal detected in storage key.")
    return target


def _use_local() -> bool:
    """Return True if S3 is not configured — use local storage instead."""
    return not settings.aws_s3_bucket or not settings.aws_access_key_id


def _s3_client():
    import boto3
    kwargs: dict = {"region_name": settings.aws_region}
    if settings.aws_access_key_id and settings.aws_secret_access_key:
        kwargs["aws_access_key_id"] = settings.aws_access_key_id
        kwargs["aws_secret_access_key"] = settings.aws_secret_access_key
    return boto3.client("s3", **kwargs)


def generate_presigned_upload_url(storage_key: str, content_type: str, expires_in: int = 900) -> str:
    """
    Return a presigned PUT URL for direct browser upload.
    Falls back to a local upload endpoint when S3 is not configured.
    """
    if _use_local():
        encoded_key = base64.urlsafe_b64encode(storage_key.encode()).decode()
        token = sign_local_upload_token(storage_key, expires_in=expires_in)
        base_url = settings.backend_base_url.rstrip("/")
        return f"{base_url}{settings.api_prefix}/local-upload/{encoded_key}?token={token}"

    client = _s3_client()
    url = client.generate_presigned_url(
        "put_object",
        Params={
            "Bucket": settings.aws_s3_bucket,
            "Key": storage_key,
            "ContentType": content_type,
        },
        ExpiresIn=expires_in,
    )
    return url


def delete_object(storage_key: str) -> None:
    """Delete an object. Silently ignores 'not found'."""
    if _use_local():
        path = safe_local_path(storage_key)
        try:
            path.unlink(missing_ok=True)
        except Exception:
            pass
        return

    from botocore.exceptions import ClientError
    client = _s3_client()
    try:
        client.delete_object(Bucket=settings.aws_s3_bucket, Key=storage_key)
    except ClientError as e:
        code = e.response["Error"]["Code"]
        if code not in ("NoSuchKey", "404"):
            raise


def download_object_bytes(storage_key: str) -> bytes:
    """Download an object and return its bytes."""
    if _use_local():
        path = safe_local_path(storage_key)
        if not path.exists():
            raise FileNotFoundError(f"Local file not found: {storage_key}")
        return path.read_bytes()

    client = _s3_client()
    response = client.get_object(Bucket=settings.aws_s3_bucket, Key=storage_key)
    return response["Body"].read()


def save_local_upload(storage_key: str, data: bytes) -> None:
    """Save uploaded bytes to local storage (dev mode)."""
    path = safe_local_path(storage_key)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)
