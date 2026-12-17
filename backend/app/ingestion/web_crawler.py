"""
Website extraction with SSRF protection, robots.txt respect, and sitemap discovery.

Security requirements (SRS FR-04):
- Block localhost and private network addresses
- Block cloud metadata endpoint (169.254.169.254)
- Validate resolved IP before connecting
- Revalidate redirect targets
- Restrict to HTTP/HTTPS
- Enforce request timeouts
- Limit response sizes
"""

from __future__ import annotations
import ipaddress
import socket
from collections import deque
from urllib.parse import urljoin, urlparse, urlunparse
from urllib.robotparser import RobotFileParser

import httpx
import trafilatura
from bs4 import BeautifulSoup

from app.ingestion.chunker import RawBlock
from app.core.config import get_settings

settings = get_settings()

# Private/reserved IP blocks that must be blocked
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
_REQUEST_TIMEOUT = 15  # seconds
_USER_AGENT = "ICECREAMBot/1.0 (knowledge extraction; +https://icecream.app)"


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
    """
    Validate a URL for safety:
    - Must be http or https
    - Host must not resolve to a private/reserved IP
    Returns the normalised URL.
    """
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
    # Strip fragment
    clean = urlunparse(parsed._replace(fragment=""))
    return clean


def _fetch_page(url: str, client: httpx.Client) -> str | None:
    """
    Fetch a single page. Returns HTML text or None on failure.
    Validates redirect targets for SSRF.
    """
    try:
        resp = client.get(url, timeout=_REQUEST_TIMEOUT, follow_redirects=False)

        # Follow redirects manually to validate each hop
        hops = 0
        while resp.is_redirect and hops < 5:
            location = resp.headers.get("location", "")
            redirect_url = _canonicalize_url(location, url)
            if not redirect_url:
                return None
            _validate_url(redirect_url)  # SSRF check on redirect target
            url = redirect_url
            resp = client.get(url, timeout=_REQUEST_TIMEOUT, follow_redirects=False)
            hops += 1

        if resp.status_code != 200:
            return None

        content_type = resp.headers.get("content-type", "")
        if "text/html" not in content_type and "text/plain" not in content_type:
            return None

        # Enforce response size limit
        content = resp.content
        if len(content) > _MAX_RESPONSE_BYTES:
            content = content[:_MAX_RESPONSE_BYTES]

        return content.decode("utf-8", errors="replace")

    except (httpx.RequestError, SSRFError, ValueError):
        return None


def _extract_internal_links(html: str, base_url: str) -> list[str]:
    """Extract and canonicalize all internal links from HTML."""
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
    """Try to fetch sitemap.xml and extract URLs."""
    parsed = urlparse(base_url)
    sitemap_url = f"{parsed.scheme}://{parsed.netloc}/sitemap.xml"
    try:
        resp = client.get(sitemap_url, timeout=_REQUEST_TIMEOUT)
        if resp.status_code != 200:
            return []
        soup = BeautifulSoup(resp.text, "lxml-xml")
        return [loc.get_text() for loc in soup.find_all("loc")]
    except Exception:
        return []


def _fetch_robots(base_url: str, client: httpx.Client) -> RobotFileParser:
    """Fetch and parse robots.txt for the given base URL."""
    parsed = urlparse(base_url)
    robots_url = f"{parsed.scheme}://{parsed.netloc}/robots.txt"
    rp = RobotFileParser()
    rp.set_url(robots_url)
    try:
        resp = client.get(robots_url, timeout=_REQUEST_TIMEOUT)
        if resp.status_code == 200:
            rp.parse(resp.text.splitlines())
    except Exception:
        pass  # No robots.txt — allow all
    return rp


def _html_to_text(html: str, url: str) -> str | None:
    """Extract main content from HTML using trafilatura."""
    text = trafilatura.extract(
        html,
        url=url,
        include_links=False,
        include_tables=True,
        no_fallback=False,
    )
    return text


def crawl_url(url: str, max_pages: int | None = None) -> list[RawBlock]:
    """
    Crawl a website starting from url.
    Returns RawBlock list from all successfully extracted pages.
    max_pages defaults to settings.max_crawl_pages.
    """
    max_pages = max_pages or settings.max_crawl_pages
    _validate_url(url)

    base_domain = urlparse(url).netloc
    headers = {"User-Agent": _USER_AGENT}

    with httpx.Client(headers=headers) as client:
        robots = _fetch_robots(url, client)
        sitemap_urls = _fetch_sitemap_urls(url, client)

        visited: set[str] = set()
        queue: deque[str] = deque([url])

        # Seed with sitemap URLs (domain-restricted)
        for su in sitemap_urls:
            if urlparse(su).netloc == base_domain:
                queue.append(su)

        all_blocks: list[RawBlock] = []

        while queue and len(visited) < max_pages:
            current = queue.popleft()
            if current in visited:
                continue

            # Robots.txt check
            if not robots.can_fetch(_USER_AGENT, current):
                continue

            visited.add(current)

            html = _fetch_page(current, client)
            if not html:
                continue

            text = _html_to_text(html, current)
            if text and text.strip():
                for para in text.split("\n\n"):
                    para = para.strip()
                    if para:
                        all_blocks.append(RawBlock(para, heading=None, page_number=None))

            # Discover more links (BFS)
            links = _extract_internal_links(html, current)
            for link in links:
                if link not in visited:
                    queue.append(link)

    if not all_blocks:
        raise ValueError(f"No content extracted from {url!r}")

    return all_blocks
