import sys
sys.path.insert(0, '.')
from app.ingestion.github_ingester import _parse_github_url

cases = [
    ("https://github.com/owner/repo", ("owner", "repo")),
    ("https://github.com/owner/repo.git", ("owner", "repo")),
    ("https://github.com/owner/repo/", ("owner", "repo")),
]
for url, expected in cases:
    result = _parse_github_url(url)
    assert result == expected, f"Expected {expected}, got {result} for {url}"
    print(f"OK: {url!r} -> {result}")

try:
    _parse_github_url("https://gitlab.com/owner/repo")
    print("FAIL: gitlab should be rejected")
except ValueError as e:
    print(f"OK gitlab blocked: {e}")

print("GitHub URL parsing OK")
