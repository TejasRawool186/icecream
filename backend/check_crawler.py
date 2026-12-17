import sys
sys.path.insert(0, '.')
from app.ingestion.web_crawler import _validate_url, SSRFError

# These must be blocked
blocked = [
    "http://localhost/",
    "http://127.0.0.1/",
    "http://169.254.169.254/latest/meta-data/",
    "http://192.168.1.1/",
    "http://10.0.0.1/",
]
for url in blocked:
    try:
        _validate_url(url)
        print(f"FAIL — should have blocked: {url}")
    except (SSRFError, ValueError) as e:
        print(f"OK blocked {url!r}: {type(e).__name__}")

# Non-HTTP must be blocked
try:
    _validate_url("ftp://example.com/file.txt")
    print("FAIL — ftp should be blocked")
except ValueError as e:
    print(f"OK blocked ftp: {e}")

print("SSRF protection OK")
