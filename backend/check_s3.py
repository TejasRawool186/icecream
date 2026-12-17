import sys
sys.path.insert(0, '.')
from app.services.s3 import generate_presigned_upload_url, delete_object, download_object_bytes
print('S3 service import OK')
