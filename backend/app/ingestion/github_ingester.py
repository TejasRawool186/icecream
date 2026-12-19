"""
GitHub public repository ingestion with manifest construction and smart prioritization.

Improvements:
  - Excludes node_modules, .git, build outputs, lockfiles, caches, and binary/media files.
  - Builds a structured Repository Manifest (owner/repo, branch, commit SHA, languages,
    dependencies, prioritized file paths).
  - Prioritizes README, docs, package manifests, entry points, API routes, models, and core code.
  - Tags each block with branch, commit SHA, file path, and line ranges for evidence citations.
"""

from __future__ import annotations

import base64
from urllib.parse import urlparse

import httpx

from app.ingestion.chunker import RawBlock

_GITHUB_API = "https://api.github.com"
_SUPPORTED_EXTENSIONS = {
    ".py", ".ts", ".tsx", ".js", ".jsx", ".go", ".java", ".rs",
    ".md", ".txt", ".yaml", ".yml", ".toml", ".json",
}
_DEPENDENCY_FILES = {
    "requirements.txt", "package.json", "go.mod",
    "pyproject.toml", "Pipfile", "Cargo.toml", "pom.xml",
}
_EXCLUDED_DIRS = {
    "node_modules", ".git", "dist", "build", ".next", "out",
    "__pycache__", ".venv", "venv", "env", ".pytest_cache",
    "coverage", ".turbo", ".cache", "target", "vendor",
}
_EXCLUDED_FILES = {
    "package-lock.json", "yarn.lock", "pnpm-lock.yaml", "bun.lock",
    "bun.lockb", "poetry.lock", "Cargo.lock", "Pipfile.lock",
}
_EXCLUDED_SUFFIXES = (
    ".min.js", ".min.css", ".map", ".svg", ".png", ".jpg", ".jpeg",
    ".webp", ".gif", ".ico", ".woff", ".woff2", ".ttf", ".eot",
    ".pdf", ".zip", ".tar", ".gz", ".exe", ".dll", ".so", ".pyc",
)
_MAX_FILE_SIZE_BYTES = 100_000  # 100 KB per file
_MAX_FILES = 45
_HEADERS = {
    "Accept": "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
}


def _parse_github_url(url: str) -> tuple[str, str]:
    parsed = urlparse(url.rstrip("/"))
    if parsed.netloc not in ("github.com", "www.github.com"):
        raise ValueError(f"Not a GitHub URL: {url!r}")
    parts = [p for p in parsed.path.split("/") if p]
    if len(parts) < 2:
        raise ValueError(f"Cannot extract owner/repo from: {url!r}")
    owner = parts[0]
    repo = parts[1].removesuffix(".git")
    return owner, repo


def _is_excluded(path: str) -> bool:
    lower = path.lower()
    parts = lower.split("/")
    if any(p in _EXCLUDED_DIRS for p in parts[:-1]):
        return True
    filename = parts[-1]
    if filename in _EXCLUDED_FILES or filename.startswith(".") and filename not in (".env.example",):
        if not lower.startswith(".github/workflows/"):
            return True
    if lower.endswith(_EXCLUDED_SUFFIXES):
        return True
    return False


def _priority_score(path: str) -> tuple[int, int, str]:
    """Lower score = higher priority for repository understanding."""
    lower = path.lower()
    filename = lower.split("/")[-1]
    depth = lower.count("/")

    if filename.startswith("readme"):
        return (0, depth, path)
    if filename in {f.lower() for f in _DEPENDENCY_FILES}:
        return (1, depth, path)
    if lower.startswith("docs/") or "/docs/" in lower:
        return (2, depth, path)
    if filename in ("main.py", "app.py", "index.ts", "index.tsx", "server.ts", "app.tsx"):
        return (3, depth, path)
    if any(k in lower for k in ("/api/", "/routes/", "/models/", "/schemas/", "/services/", "/core/")):
        return (4, depth, path)
    if lower.startswith(".github/workflows/"):
        return (5, depth, path)
    if any(k in lower for k in ("test_", "_test.", ".test.", ".spec.")):
        return (7, depth, path)
    return (6, depth, path)


def _fetch_json(path: str, client: httpx.Client) -> dict | list | None:
    resp = client.get(f"{_GITHUB_API}{path}", headers=_HEADERS, timeout=20)
    if resp.status_code == 404:
        return None
    resp.raise_for_status()
    return resp.json()


def _fetch_file_content(owner: str, repo: str, path: str, client: httpx.Client) -> str | None:
    data = _fetch_json(f"/repos/{owner}/{repo}/contents/{path}", client)
    if not isinstance(data, dict):
        return None
    if data.get("size", 0) > _MAX_FILE_SIZE_BYTES:
        return None
    encoded = data.get("content", "")
    try:
        return base64.b64decode(encoded.replace("\n", "")).decode("utf-8", errors="replace")
    except Exception:
        return None


def ingest_github(repo_url: str) -> list[RawBlock]:
    """
    Ingest a public GitHub repository.
    Returns RawBlocks with a structured Repository Manifest, README, dependency files,
    and prioritized source files annotated with branch, commit SHA, and line ranges.
    """
    owner, repo = _parse_github_url(repo_url)
    blocks: list[RawBlock] = []

    with httpx.Client() as client:
        repo_data = _fetch_json(f"/repos/{owner}/{repo}", client)
        if not repo_data or isinstance(repo_data, list):
            raise ValueError(f"Repository not found or not public: {repo_url!r}")

        description = repo_data.get("description") or ""
        language = repo_data.get("language") or "unknown"
        topics = ", ".join(repo_data.get("topics") or [])
        default_branch = repo_data.get("default_branch", "main")

        tree_data = _fetch_json(
            f"/repos/{owner}/{repo}/git/trees/{default_branch}?recursive=1", client
        )
        commit_sha = ""
        all_blobs: list[str] = []
        included_paths: list[str] = []

        if isinstance(tree_data, dict):
            commit_sha = str(tree_data.get("sha") or "")
            tree_items = tree_data.get("tree", [])
            for item in tree_items:
                if item.get("type") != "blob":
                    continue
                p = item.get("path", "")
                all_blobs.append(p)
                if item.get("size", 0) <= _MAX_FILE_SIZE_BYTES and not _is_excluded(p):
                    ext = "." + p.rsplit(".", 1)[-1].lower() if "." in p else ""
                    if ext in _SUPPORTED_EXTENSIONS or p.split("/")[-1] in _DEPENDENCY_FILES:
                        included_paths.append(p)

        included_paths.sort(key=_priority_score)
        excluded_count = max(0, len(all_blobs) - len(included_paths))
        short_sha = commit_sha[:7] if commit_sha else default_branch

        manifest_text = (
            f"[REPOSITORY MANIFEST]\n"
            f"Repository: {owner}/{repo}\n"
            f"URL: {repo_url}\n"
            f"Branch: {default_branch}\n"
            f"Commit SHA: {commit_sha or 'unknown'}\n"
            f"Primary Language: {language}\n"
            f"Topics: {topics or 'none'}\n"
            f"Description: {description or 'none'}\n"
            f"Total Files: {len(all_blobs)} (Relevant: {len(included_paths)}, Excluded: {excluded_count})\n"
            f"Prioritized Tree:\n"
            + "\n".join(f"  {p}" for p in included_paths[:150])
        )
        blocks.append(RawBlock(manifest_text, heading="Repository Manifest", page_number=None))

        # README
        readme = _fetch_json(f"/repos/{owner}/{repo}/readme", client)
        if isinstance(readme, dict):
            encoded = readme.get("content", "")
            try:
                readme_text = base64.b64decode(
                    encoded.replace("\n", "")
                ).decode("utf-8", errors="replace")
                if readme_text.strip():
                    line_count = len(readme_text.splitlines())
                    blocks.append(
                        RawBlock(
                            f"File: README.md (repo: {owner}/{repo}, sha: {short_sha}, lines: 1-{line_count})\n\n{readme_text}",
                            heading="README",
                            page_number=None,
                        )
                    )
            except Exception:
                pass

        # Dependency & prioritized source files
        fetched = 0
        for path in included_paths:
            if fetched >= _MAX_FILES:
                break
            filename = path.split("/")[-1]
            if filename.lower().startswith("readme"):
                continue  # already fetched above
            content = _fetch_file_content(owner, repo, path, client)
            if content:
                line_count = len(content.splitlines())
                heading = (
                    f"Dependency: {filename}"
                    if filename in _DEPENDENCY_FILES
                    else f"Source: {path} (sha:{short_sha} L1-{line_count})"
                )
                blocks.append(
                    RawBlock(
                        f"File: {path} (repo: {owner}/{repo}, sha: {short_sha}, lines: 1-{line_count})\n\n{content}",
                        heading=heading,
                        page_number=None,
                    )
                )
                fetched += 1

    if not blocks:
        raise ValueError(f"No content extracted from {repo_url!r}")

    return blocks
