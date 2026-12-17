"""
GitHub public repository ingestion.
Fetches README, file tree, and dependency manifests via the GitHub REST API.
No authentication required for public repos. Respects rate limits.
"""

from __future__ import annotations
import base64
from urllib.parse import urlparse

import httpx

from app.ingestion.chunker import RawBlock

_GITHUB_API = "https://api.github.com"
_SUPPORTED_EXTENSIONS = {
    ".py", ".ts", ".tsx", ".js", ".jsx", ".go", ".java",
    ".md", ".txt", ".yaml", ".yml", ".toml", ".json"
}
_DEPENDENCY_FILES = {
    "requirements.txt", "package.json", "go.mod",
    "pyproject.toml", "Pipfile", "Cargo.toml", "pom.xml"
}
_MAX_FILE_SIZE_BYTES = 100_000  # 100 KB per file
_MAX_FILES = 50
_HEADERS = {
    "Accept": "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
}


def _parse_github_url(url: str) -> tuple[str, str]:
    """
    Extract owner and repo from a GitHub URL.
    Accepts: https://github.com/owner/repo or https://github.com/owner/repo.git
    Returns: (owner, repo)
    """
    parsed = urlparse(url.rstrip("/"))
    if parsed.netloc not in ("github.com", "www.github.com"):
        raise ValueError(f"Not a GitHub URL: {url!r}")
    parts = [p for p in parsed.path.split("/") if p]
    if len(parts) < 2:
        raise ValueError(f"Cannot extract owner/repo from: {url!r}")
    owner = parts[0]
    repo = parts[1].removesuffix(".git")
    return owner, repo


def _fetch_json(path: str, client: httpx.Client) -> dict | list | None:
    resp = client.get(f"{_GITHUB_API}{path}", headers=_HEADERS, timeout=20)
    if resp.status_code == 404:
        return None
    resp.raise_for_status()
    return resp.json()


def _fetch_file_content(owner: str, repo: str, path: str, client: httpx.Client) -> str | None:
    """Fetch a file's decoded text content via GitHub Contents API."""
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
    Returns RawBlocks from README, dependency files, and key source files.
    """
    owner, repo = _parse_github_url(repo_url)
    blocks: list[RawBlock] = []

    with httpx.Client() as client:
        # 1. Repository metadata
        repo_data = _fetch_json(f"/repos/{owner}/{repo}", client)
        if not repo_data or isinstance(repo_data, list):
            raise ValueError(f"Repository not found or not public: {repo_url!r}")

        description = repo_data.get("description") or ""
        language = repo_data.get("language") or "unknown"
        topics = ", ".join(repo_data.get("topics") or [])
        meta_text = (
            f"Repository: {owner}/{repo}\n"
            f"Description: {description}\n"
            f"Primary language: {language}\n"
            f"Topics: {topics}"
        )
        blocks.append(RawBlock(meta_text, heading="Repository Overview", page_number=None))

        # 2. README
        readme = _fetch_json(f"/repos/{owner}/{repo}/readme", client)
        if isinstance(readme, dict):
            encoded = readme.get("content", "")
            try:
                readme_text = base64.b64decode(
                    encoded.replace("\n", "")
                ).decode("utf-8", errors="replace")
                if readme_text.strip():
                    blocks.append(RawBlock(readme_text, heading="README", page_number=None))
            except Exception:
                pass

        # 3. File tree (recursive, default branch)
        default_branch = repo_data.get("default_branch", "main")
        tree_data = _fetch_json(
            f"/repos/{owner}/{repo}/git/trees/{default_branch}?recursive=1", client
        )
        if isinstance(tree_data, dict):
            tree_items = tree_data.get("tree", [])
            file_paths = [
                item["path"]
                for item in tree_items
                if item.get("type") == "blob"
                and item.get("size", 0) <= _MAX_FILE_SIZE_BYTES
            ]

            # Build directory tree text
            tree_lines = [f"  {p}" for p in file_paths[:200]]
            tree_text = "Directory structure:\n" + "\n".join(tree_lines)
            blocks.append(RawBlock(tree_text, heading="File Structure", page_number=None))

            # 4. Dependency files
            for path in file_paths:
                filename = path.split("/")[-1]
                if filename in _DEPENDENCY_FILES:
                    content = _fetch_file_content(owner, repo, path, client)
                    if content:
                        blocks.append(
                            RawBlock(
                                f"File: {path}\n\n{content}",
                                heading=f"Dependency: {filename}",
                                page_number=None,
                            )
                        )

            # 5. Source files (limited sample)
            source_files_fetched = 0
            for path in file_paths:
                if source_files_fetched >= _MAX_FILES:
                    break
                ext = "." + path.rsplit(".", 1)[-1] if "." in path else ""
                if ext not in _SUPPORTED_EXTENSIONS:
                    continue
                filename = path.split("/")[-1]
                if filename in _DEPENDENCY_FILES:
                    continue
                content = _fetch_file_content(owner, repo, path, client)
                if content:
                    blocks.append(
                        RawBlock(
                            f"File: {path}\n\n{content}",
                            heading=f"Source: {path}",
                            page_number=None,
                        )
                    )
                    source_files_fetched += 1

    if not blocks:
        raise ValueError(f"No content extracted from {repo_url!r}")

    return blocks
