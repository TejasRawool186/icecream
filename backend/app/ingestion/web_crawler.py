"""
Website extraction with SSRF protection, fast root-first crawling, and BeautifulSoup fallback.

Security requirements (SRS FR-04):
- Block localhost and private network addresses
- Block cloud metadata endpoint (169.254.169.254)
- Validate resolved IP before connecting
- Revalidate redirect targets
- Restrict to HTTP/HTTPS
- Enforce request timeouts and total crawl time budget
- Limit response sizes
"""

from __future__ import annotations

import ipaddress
import socket
import time
from collections import deque
from urllib.parse import urljoin, urlparse, urlunparse
from urllib.robotparser import RobotFileParser

import httpx
import trafilatura
from bs4 import BeautifulSoup

from app.core.config import get_settings
from app.ingestion.chunker import RawBlock

settings = get_settings()

_PRIVATE_NETWORKS = [
    ipaddress.ip_network("127.0.0.0/8"),
    ipaddress.ip_network("10.0.0.0/8"),
    ipaddress.ip_network("172.16.0.0/12"),
    ipaddress.ip_network("192.168.0.0/16"),
    ipaddress.ip_network("169.254.0.0/16"),  # link-local / AWS metadata
    ipaddress.ip_network("::1/128"),
    ipaddress.ip_network("fc00::/7"),
]

_MAX_RESPONSE_BYTES = 5 * 1024 * 1024  # 5 MB per page
_REQUEST_TIMEOUT = 10  # seconds per request
_MAX_CRAWL_SECONDS = 35  # total crawl budget so jobs never hang at 35%
_MAX_PAGES_CAP = 10
_USER_AGENT = (
    "Mozilla/5.0 (compatible; ICYCREAMBot/1.0; +https://icycream.vercel.app)"
)


class SSRFError(ValueError):
    pass


def _resolve_and_validate_host(host: str) -> None:
    """Resolve host to IP and block private/reserved ranges."""
    try:
        ip_str = socket.gethostbyname(host)
    except socket.gaierror as exc:
        raise ValueError(f"Cannot resolve host {host!r}: {exc}") from exc

    ip = ipaddress.ip_address(ip_str)
    for net in _PRIVATE_NETWORKS:
        if ip in net:
            raise SSRFError(f"Blocked: {host!r} resolves to private IP {ip_str}")


def _validate_url(url: str) -> str:
    """Validate a URL for HTTP/HTTPS and non-private IP."""
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https"):
        raise ValueError(f"Only HTTP/HTTPS URLs are allowed. Got: {parsed.scheme!r}")
    if not parsed.netloc:
        raise ValueError("URL has no host.")
    _resolve_and_validate_host(parsed.hostname or "")
    return url


def _canonicalize_url(url: str, base: str) -> str | None:
    """Resolve relative URLs and strip fragments. Returns None for non-http/https."""
    full = urljoin(base, url)
    parsed = urlparse(full)
    if parsed.scheme not in ("http", "https"):
        return None
    return urlunparse(parsed._replace(fragment=""))


def _fetch_page(url: str, client: httpx.Client) -> str | None:
    """
    Fetch a single page. Returns HTML text or None on failure.
    Validates every redirect target for SSRF.
    """
    try:
        resp = client.get(url, timeout=_REQUEST_TIMEOUT, follow_redirects=False)

        hops = 0
        while resp.is_redirect and hops < 5:
            location = resp.headers.get("location", "")
            redirect_url = _canonicalize_url(location, url)
            if not redirect_url:
                return None
            _validate_url(redirect_url)
            url = redirect_url
            resp = client.get(url, timeout=_REQUEST_TIMEOUT, follow_redirects=False)
            hops += 1

        if resp.status_code != 200:
            return None

        content_type = resp.headers.get("content-type", "").lower()
        if "text/html" not in content_type and "text/plain" not in content_type:
            return None

        content = resp.content
        if len(content) > _MAX_RESPONSE_BYTES:
            content = content[:_MAX_RESPONSE_BYTES]

        return content.decode("utf-8", errors="replace")

    except (httpx.RequestError, SSRFError, ValueError):
        return None


def _extract_internal_links(html: str, base_url: str) -> list[str]:
    """Extract and canonicalize internal links from HTML."""
    soup = BeautifulSoup(html, "lxml")
    base_domain = urlparse(base_url).netloc
    links = []
    for tag in soup.find_all("a", href=True):
        href = tag["href"]
        full = _canonicalize_url(href, base_url)
        if full and urlparse(full).netloc == base_domain:
            links.append(full)
    return links


def _fetch_sitemap_urls(base_url: str, client: httpx.Client) -> list[str]:
    """Try to fetch sitemap.xml and extract up to 20 URLs."""
    parsed = urlparse(base_url)
    sitemap_url = f"{parsed.scheme}://{parsed.netloc}/sitemap.xml"
    try:
        resp = client.get(sitemap_url, timeout=5)
        if resp.status_code != 200:
            return []
        soup = BeautifulSoup(resp.text, "lxml-xml")
        return [loc.get_text().strip() for loc in soup.find_all("loc")[:20]]
    except Exception:
        return []


def _fetch_robots(base_url: str, client: httpx.Client) -> RobotFileParser:
    """Fetch and parse robots.txt for the given base URL."""
    parsed = urlparse(base_url)
    robots_url = f"{parsed.scheme}://{parsed.netloc}/robots.txt"
    rp = RobotFileParser()
    rp.set_url(robots_url)
    try:
        resp = client.get(robots_url, timeout=5)
        if resp.status_code == 200 and "<html" not in resp.text[:200].lower():
            rp.parse(resp.text.splitlines())
    except Exception:
        pass
    return rp


def _extract_page_title(html: str) -> str | None:
    try:
        soup = BeautifulSoup(html, "lxml")
        if soup.title and soup.title.string:
            t = " ".join(soup.title.string.split()).strip()
            return t[:180] if t else None
    except Exception:
        pass
    return None


def _html_to_text(html: str, url: str) -> str | None:
    """Extract main content from HTML using trafilatura with BeautifulSoup fallback."""
    text = trafilatura.extract(
        html,
        url=url,
        include_links=False,
        include_tables=True,
        no_fallback=False,
    )
    if text and len(text.strip()) >= 80:
        return text

    # Fallback for modern marketing/SPA/landing pages where trafilatura returns little/None
    try:
        soup = BeautifulSoup(html, "lxml")
        parts: list[str] = []
        if soup.title and soup.title.string:
            parts.append(" ".join(soup.title.string.split()))
        meta_desc = soup.find("meta", attrs={"name": "description"})
        if meta_desc and meta_desc.get("content"):
            parts.append(" ".join(str(meta_desc["content"]).split()))

        for tag in soup(["script", "style", "noscript", "svg", "iframe"]):
            tag.decompose()

        for el in soup.find_all(["h1", "h2", "h3", "h4", "p", "li"]):
            line = " ".join(el.get_text(" ").split()).strip()
            if len(line) >= 15 and line not in parts:
                parts.append(line)

        combined = "\n\n".join(parts).strip()
        if combined:
            return combined
    except Exception:
        pass

    return text


def crawl_url(url: str, max_pages: int | None = None) -> list[RawBlock]:
    """
    Crawl a website starting from url within a bounded page and time budget.
    Always extracts the explicitly requested root URL first.
    """
    limit = min(max_pages or settings.max_crawl_pages, _MAX_PAGES_CAP)
    _validate_url(url)

    base_domain = urlparse(url).netloc
    headers = {
        "User-Agent": _USER_AGENT,
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
    }

    started = time.monotonic()
    all_blocks: list[RawBlock] = []

    with httpx.Client(headers=headers) as client:
        robots = _fetch_robots(url, client)
        sitemap_urls = _fetch_sitemap_urls(url, client)

        visited: set[str] = set()
        queue: deque[str] = deque([url])

        for su in sitemap_urls:
            if urlparse(su).netloc == base_domain and su != url:
                queue.append(su)

        while queue and len(visited) < limit:
            if time.monotonic() - started > _MAX_CRAWL_SECONDS and all_blocks:
                break

            current = queue.popleft()
            if current in visited:
                continue

            # Always allow the explicitly requested root URL; respect robots.txt for secondary links
            if current != url and not robots.can_fetch(_USER_AGENT, current):
                continue

            visited.add(current)

            html = _fetch_page(current, client)
            if not html:
                continue

            page_title = _extract_page_title(html) or current
            text = _html_to_text(html, current)
            if text and text.strip():
                for para in text.split("\n\n"):
                    para = para.strip()
                    if para:
                        all_blocks.append(RawBlock(para, heading=page_title, page_number=None))

            if len(visited) < limit and (time.monotonic() - started) < _MAX_CRAWL_SECONDS:
                for link in _extract_internal_links(html, current):
                    if link not in visited:
                        queue.append(link)

    if not all_blocks:
        raise ValueError(f"No content extracted from {url!r}")

    return all_blocks
