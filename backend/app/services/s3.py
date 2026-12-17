"""
S3 operations — presigned upload URLs and object deletion.
Credentials come from the environment via app.core.config.
"""

import boto3
from botocore.exceptions import ClientError
from app.core.config import get_settings

settings = get_settings()


def _s3_client():
    """Return a boto3 S3 client. Uses env credentials when set, instance profile otherwise."""
    kwargs: dict = {"region_name": settings.aws_region}
    if settings.aws_access_key_id and settings.aws_secret_access_key:
        kwargs["aws_access_key_id"] = settings.aws_access_key_id
        kwargs["aws_secret_access_key"] = settings.aws_secret_access_key
    return boto3.client("s3", **kwargs)


def generate_presigned_upload_url(storage_key: str, content_type: str, expires_in: int = 900) -> str:
    """
    Return a presigned PUT URL the browser can use to upload directly to S3.
    expires_in: seconds until URL expires (default 15 minutes).
    """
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
    """Delete an object from S3. Silently ignores 'not found' errors."""
    client = _s3_client()
    try:
        client.delete_object(Bucket=settings.aws_s3_bucket, Key=storage_key)
    except ClientError as e:
        code = e.response["Error"]["Code"]
        if code not in ("NoSuchKey", "404"):
            raise


def download_object_bytes(storage_key: str) -> bytes:
    """Download an S3 object and return its bytes."""
    client = _s3_client()
    response = client.get_object(Bucket=settings.aws_s3_bucket, Key=storage_key)
    return response["Body"].read()
