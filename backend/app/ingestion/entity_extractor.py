"""
Rule-based entity and topic extractor.

Extracts:
  - Topics: from section headings and high-frequency noun phrases
  - Entities: technology names, frameworks, languages, tools, roles,
              databases, APIs, services identified by pattern matching
              against curated vocabulary lists

This is a deterministic, LLM-free approach suitable for the t3.micro MVP.
Every extraction is traceable to its source chunk.
"""

from __future__ import annotations
import re
from collections import Counter, defaultdict
from dataclasses import dataclass, field

# ─── Vocabulary lists ──────────────────────────────────────────────────────────
# Maps lowercase name → (canonical_name, entity_type)

_TECH_VOCAB: dict[str, tuple[str, str]] = {
    # Languages
    "python": ("Python", "language"),
    "typescript": ("TypeScript", "language"),
    "javascript": ("JavaScript", "language"),
    "java": ("Java", "language"),
    "go": ("Go", "language"),
    "rust": ("Rust", "language"),
    "c#": ("C#", "language"),
    "ruby": ("Ruby", "language"),
    "php": ("PHP", "language"),
    "swift": ("Swift", "language"),
    "kotlin": ("Kotlin", "language"),
    "sql": ("SQL", "language"),

    # Web frameworks
    "fastapi": ("FastAPI", "framework"),
    "flask": ("Flask", "framework"),
    "django": ("Django", "framework"),
    "express": ("Express", "framework"),
    "next.js": ("Next.js", "framework"),
    "nextjs": ("Next.js", "framework"),
    "react": ("React", "framework"),
    "vue": ("Vue.js", "framework"),
    "vue.js": ("Vue.js", "framework"),
    "angular": ("Angular", "framework"),
    "svelte": ("Svelte", "framework"),
    "fastify": ("Fastify", "framework"),
    "spring": ("Spring", "framework"),
    "rails": ("Ruby on Rails", "framework"),
    "laravel": ("Laravel", "framework"),

    # Databases
    "postgresql": ("PostgreSQL", "database"),
    "postgres": ("PostgreSQL", "database"),
    "mysql": ("MySQL", "database"),
    "sqlite": ("SQLite", "database"),
    "mongodb": ("MongoDB", "database"),
    "redis": ("Redis", "database"),
    "elasticsearch": ("Elasticsearch", "database"),
    "opensearch": ("OpenSearch", "database"),
    "qdrant": ("Qdrant", "database"),
    "pinecone": ("Pinecone", "database"),
    "supabase": ("Supabase", "database"),
    "dynamodb": ("DynamoDB", "database"),

    # Cloud / infra
    "aws": ("AWS", "service"),
    "amazon web services": ("AWS", "service"),
    "ec2": ("Amazon EC2", "service"),
    "s3": ("Amazon S3", "service"),
    "lambda": ("AWS Lambda", "service"),
    "cloudwatch": ("CloudWatch", "service"),
    "vercel": ("Vercel", "service"),
    "netlify": ("Netlify", "service"),
    "docker": ("Docker", "tool"),
    "kubernetes": ("Kubernetes", "tool"),
    "nginx": ("Nginx", "tool"),
    "uvicorn": ("Uvicorn", "tool"),
    "gunicorn": ("Gunicorn", "tool"),

    # Tools
    "git": ("Git", "tool"),
    "github": ("GitHub", "tool"),
    "gitlab": ("GitLab", "tool"),
    "jira": ("Jira", "tool"),
    "linear": ("Linear", "tool"),
    "figma": ("Figma", "tool"),
    "postman": ("Postman", "tool"),
    "vscode": ("VS Code", "tool"),
    "webpack": ("Webpack", "tool"),
    "vite": ("Vite", "tool"),

    # Auth / security
    "jwt": ("JWT", "technology"),
    "oauth": ("OAuth", "technology"),
    "oauth2": ("OAuth 2.0", "technology"),
    "openid": ("OpenID Connect", "technology"),
    "auth0": ("Auth0", "service"),

    # AI / ML
    "openai": ("OpenAI", "service"),
    "langchain": ("LangChain", "framework"),
    "faiss": ("FAISS", "technology"),
    "hugging face": ("Hugging Face", "service"),

    # Protocols / standards
    "rest": ("REST API", "technology"),
    "graphql": ("GraphQL", "technology"),
    "grpc": ("gRPC", "technology"),
    "websocket": ("WebSocket", "technology"),
    "http": ("HTTP", "technology"),
    "https": ("HTTPS", "technology"),
}

# Common role/responsibility patterns
_ROLE_PATTERNS = [
    r"\b(frontend|front-end)\s+(developer|engineer|dev)\b",
    r"\b(backend|back-end)\s+(developer|engineer|dev)\b",
    r"\b(full[- ]stack)\s+(developer|engineer|dev)\b",
    r"\b(devops|sre|site reliability)\s*(engineer)?\b",
    r"\b(product\s+manager|pm)\b",
    r"\b(tech\s+lead|technical\s+lead|team\s+lead)\b",
    r"\b(data\s+engineer|data\s+scientist|ml\s+engineer)\b",
    r"\b(qa\s+engineer|quality\s+assurance)\b",
    r"\b(security\s+engineer|infosec)\b",
    r"\b(architect|solution\s+architect|cloud\s+architect)\b",
    r"\b(cto|ceo|cpo|vp\s+of\s+engineering)\b",
]

# API endpoint patterns
_API_PATTERNS = [
    r"\b(GET|POST|PUT|PATCH|DELETE)\s+(/[\w/{}/\-]+)",
    r"\b/api/v\d+/[\w/{}/\-]+",
]


@dataclass
class ExtractedEntity:
    name: str
    entity_type: str
    source_references: list[str] = field(default_factory=list)
    confidence: float = 1.0
    description: str | None = None


@dataclass
class ExtractedTopic:
    name: str
    source_references: list[str] = field(default_factory=list)
    chunk_count: int = 0
    description: str | None = None


def _normalise(text: str) -> str:
    return " ".join(text.lower().split())


def extract_entities_from_chunks(
    chunks: list[dict],
) -> tuple[list[ExtractedTopic], list[ExtractedEntity]]:
    """
    Extract topics and entities from a list of chunk dicts.
    Each chunk dict must have: content, heading, source_reference, id.

    Returns:
        topics: list of ExtractedTopic
        entities: list of ExtractedEntity (deduplicated by type+name)
    """
    # ── 1. Topics from headings ────────────────────────────────────────────
    heading_counts: Counter[str] = Counter()
    heading_refs: dict[str, list[str]] = defaultdict(list)

    for chunk in chunks:
        heading = chunk.get("heading")
        ref = chunk.get("source_reference", "")
        if heading:
            key = heading.strip()
            heading_counts[key] += 1
            heading_refs[key].append(ref)

    topics: list[ExtractedTopic] = []
    seen_topics: set[str] = set()
    for heading, count in heading_counts.most_common(50):
        norm = _normalise(heading)
        if norm in seen_topics or len(norm) < 3:
            continue
        seen_topics.add(norm)
        topics.append(
            ExtractedTopic(
                name=heading,
                source_references=list(set(heading_refs[heading]))[:10],
                chunk_count=count,
            )
        )

    # ── 2. Entities from vocabulary matching ──────────────────────────────
    entity_map: dict[tuple[str, str], ExtractedEntity] = {}

    for chunk in chunks:
        text = (chunk.get("content") or "").lower()
        heading = (chunk.get("heading") or "").lower()
        combined = f"{heading} {text}"
        ref = chunk.get("source_reference", "")

        for keyword, (canonical, etype) in _TECH_VOCAB.items():
            # Match as whole word / phrase
            pattern = r"(?<!\w)" + re.escape(keyword) + r"(?!\w)"
            if re.search(pattern, combined, re.IGNORECASE):
                key = (etype, canonical)
                if key not in entity_map:
                    entity_map[key] = ExtractedEntity(
                        name=canonical, entity_type=etype
                    )
                if ref and ref not in entity_map[key].source_references:
                    entity_map[key].source_references.append(ref)

        # Role extraction
        for role_pattern in _ROLE_PATTERNS:
            matches = re.findall(role_pattern, combined, re.IGNORECASE)
            for match in matches:
                role_name = " ".join(match).strip().title() if isinstance(match, tuple) else match.title()
                role_name = re.sub(r"\s+", " ", role_name)
                if not role_name:
                    continue
                key = ("role", role_name)
                if key not in entity_map:
                    entity_map[key] = ExtractedEntity(
                        name=role_name, entity_type="role"
                    )
                if ref and ref not in entity_map[key].source_references:
                    entity_map[key].source_references.append(ref)

        # API endpoint extraction
        for api_pattern in _API_PATTERNS:
            matches = re.findall(api_pattern, combined, re.IGNORECASE)
            for match in matches:
                endpoint = " ".join(match).strip() if isinstance(match, tuple) else match
                endpoint = endpoint.strip()
                if len(endpoint) < 5:
                    continue
                key = ("api", endpoint)
                if key not in entity_map:
                    entity_map[key] = ExtractedEntity(
                        name=endpoint, entity_type="api"
                    )
                if ref and ref not in entity_map[key].source_references:
                    entity_map[key].source_references.append(ref)

    # Sort entities: documented first (more source refs = higher confidence)
    entities = sorted(
        entity_map.values(),
        key=lambda e: len(e.source_references),
        reverse=True,
    )

    return topics, entities
