"""
AI-powered source understanding and structured knowledge caching service.

Builds structured knowledge representations for documents (PDF, DOCX, Markdown, TXT, URL)
and GitHub repositories using Gemini Flash, caches them by SHA-256 content_hash in
`source_knowledge_cache`, and synthesizes multi-source knowledge maps when multiple
sources are selected.
"""

from __future__ import annotations

import hashlib
import json
import logging
from typing import Any

from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.prompts import (
    SYSTEM_GUARDRAIL,
    combined_synthesis_prompt,
    document_understanding_prompt,
    repository_understanding_prompt,
)
from app.ai.provider import AIProvider, TokenUsage
from app.models.source import SourceKnowledgeCache

logger = logging.getLogger("icecream.knowledge")

KNOWLEDGE_VERSION = "v2-gemini"
_MAX_EXCERPT_CHARS = 48_000


# ─── Structured Knowledge Schemas ─────────────────────────────────────────────

class SectionSummary(BaseModel):
    heading: str = ""
    page: int | None = None
    summary: str = ""
    key_points: list[str] = Field(default_factory=list)


class ConceptDefinition(BaseModel):
    term: str
    definition: str
    evidence_ref: str = ""


class DocumentKnowledge(BaseModel):
    source_id: str
    source_type: str
    title: str
    document_purpose: str = ""
    main_topic: str = ""
    summary: str = ""
    sections: list[SectionSummary] = Field(default_factory=list)
    key_concepts: list[ConceptDefinition] = Field(default_factory=list)
    methodologies: list[str] = Field(default_factory=list)
    algorithms: list[str] = Field(default_factory=list)
    models: list[str] = Field(default_factory=list)
    datasets: list[str] = Field(default_factory=list)
    numerical_values: list[str] = Field(default_factory=list)
    key_findings: list[str] = Field(default_factory=list)
    advantages_limitations: list[str] = Field(default_factory=list)
    relationships: list[str] = Field(default_factory=list)
    knowledge_gaps: list[str] = Field(default_factory=list)


class ImplementedFeature(BaseModel):
    feature: str
    file_path: str
    evidence: str = ""


class RepositoryKnowledge(BaseModel):
    source_id: str
    source_type: str = "github"
    repository: str
    summary: str = ""
    languages: list[str] = Field(default_factory=list)
    frameworks: list[str] = Field(default_factory=list)
    dependencies: list[str] = Field(default_factory=list)
    architecture: str = ""
    entry_points: list[str] = Field(default_factory=list)
    important_modules: list[str] = Field(default_factory=list)
    important_functions: list[str] = Field(default_factory=list)
    api_routes: list[str] = Field(default_factory=list)
    implemented_features: list[ImplementedFeature] = Field(default_factory=list)
    unverified_or_missing: list[str] = Field(default_factory=list)
    key_concepts: list[ConceptDefinition] = Field(default_factory=list)
    relationships: list[str] = Field(default_factory=list)


class CrossSourceRelationship(BaseModel):
    description: str
    classification: str = Field(description="'documented' or 'inferred'")
    source_ids: list[str] = Field(default_factory=list)


class PaperVsRepoAlignment(BaseModel):
    concept_or_method: str
    paper_status: str
    repo_status: str
    evidence: str = ""


class CombinedKnowledge(BaseModel):
    knowledge_topics: list[str] = Field(default_factory=list)
    cross_source_relationships: list[CrossSourceRelationship] = Field(default_factory=list)
    paper_vs_repo_alignments: list[PaperVsRepoAlignment] = Field(default_factory=list)
    unavailable_information: list[str] = Field(default_factory=list)


# ─── Helpers ──────────────────────────────────────────────────────────────────

def compute_chunks_hash(chunks: list[dict[str, Any]]) -> str:
    h = hashlib.sha256()
    for c in chunks:
        h.update(str(c.get("id", "")).encode("utf-8"))
        h.update(b"|")
        h.update(str(c.get("content", "")).encode("utf-8"))
        h.update(b"\n")
    return h.hexdigest()


def _format_chunks_for_understanding(chunks: list[dict[str, Any]], max_chars: int = _MAX_EXCERPT_CHARS) -> str:
    """Build a representative, evenly sampled excerpt across the entire source."""
    if not chunks:
        return ""

    # Sample evenly if total exceeds budget so we don't only read page 1
    parts: list[str] = []
    total_chars = sum(len(c.get("content", "")) for c in chunks)
    step = 1
    if total_chars > max_chars and len(chunks) > 8:
        step = max(1, total_chars // max_chars)

    used = 0
    selected = chunks[::step] if step > 1 else chunks
    for c in selected:
        ref = c.get("source_reference") or ""
        page = c.get("page_number")
        heading = c.get("heading") or ""
        header = f"[ref={ref}" + (f", page={page}" if page else "") + (f", section={heading}" if heading else "") + "]"
        block = f"{header}\n{c.get('content', '').strip()}\n"
        if used + len(block) > max_chars:
            break
        parts.append(block)
        used += len(block)

    return "\n".join(parts)


async def get_or_build_source_knowledge(
    *,
    source_id: str,
    source_type: str,
    source_name: str,
    source_url: str | None,
    chunks: list[dict[str, Any]],
    provider: AIProvider,
    db: AsyncSession,
) -> tuple[dict[str, Any], TokenUsage, bool]:
    """
    Return cached structured knowledge for `source_id` if its `content_hash` matches,
    otherwise invoke Gemini Flash to extract and cache it.
    """
    content_hash = compute_chunks_hash(chunks)
    result = await db.execute(
        select(SourceKnowledgeCache).where(SourceKnowledgeCache.source_id == source_id)
    )
    cached = result.scalar_one_or_none()

    if (
        cached is not None
        and cached.content_hash == content_hash
        and cached.knowledge_version == KNOWLEDGE_VERSION
    ):
        try:
            data = json.loads(cached.structured_json)
            logger.info("Knowledge cache HIT for source %s (%s)", source_id, source_name)
            return data, TokenUsage(model=cached.model_name), True
        except json.JSONDecodeError:
            pass

    excerpt = _format_chunks_for_understanding(chunks)
    if source_type == "github":
        prompt = repository_understanding_prompt(
            source_id=source_id,
            repo_name=source_name,
            repo_url=source_url or "",
            content_excerpt=excerpt,
        )
        parsed, usage = await provider.generate_structured(
            prompt,
            RepositoryKnowledge,
            system_instruction=SYSTEM_GUARDRAIL,
            temperature=0.15,
        )
    else:
        prompt = document_understanding_prompt(
            source_id=source_id,
            source_type=source_type,
            source_name=source_name,
            content_excerpt=excerpt,
        )
        parsed, usage = await provider.generate_structured(
            prompt,
            DocumentKnowledge,
            system_instruction=SYSTEM_GUARDRAIL,
            temperature=0.15,
        )

    data = parsed.model_dump()
    data["source_id"] = source_id
    data["source_type"] = source_type

    serialized = json.dumps(data)
    usage_json = json.dumps(
        {
            "input_tokens": usage.input_tokens,
            "output_tokens": usage.output_tokens,
            "total_tokens": usage.total_tokens,
        }
    )

    if cached is None:
        db.add(
            SourceKnowledgeCache(
                source_id=source_id,
                content_hash=content_hash,
                knowledge_version=KNOWLEDGE_VERSION,
                model_name=usage.model,
                structured_json=serialized,
                token_usage_json=usage_json,
            )
        )
    else:
        cached.content_hash = content_hash
        cached.knowledge_version = KNOWLEDGE_VERSION
        cached.model_name = usage.model
        cached.structured_json = serialized
        cached.token_usage_json = usage_json

    await db.flush()
    logger.info(
        "Knowledge cache STORED for source %s (%s), tokens=%d",
        source_id,
        source_name,
        usage.total_tokens,
    )
    return data, usage, False


async def synthesize_combined_knowledge(
    project_id: str,
    source_knowledges: list[dict[str, Any]],
    provider: AIProvider,
) -> tuple[dict[str, Any], TokenUsage]:
    """Build unified cross-source knowledge map when multiple sources are selected."""
    if len(source_knowledges) == 1:
        single = source_knowledges[0]
        topics: list[str] = []
        if single.get("main_topic"):
            topics.append(single["main_topic"])
        for sec in single.get("sections", [])[:12]:
            if sec.get("heading"):
                topics.append(sec["heading"])
        for mod in single.get("important_modules", [])[:8]:
            topics.append(mod)
        return {
            "project_id": project_id,
            "sources": source_knowledges,
            "knowledge_topics": list(dict.fromkeys(topics)) or [single.get("title", "Core Concepts")],
            "cross_source_relationships": [],
            "paper_vs_repo_alignments": [],
            "unavailable_information": single.get("knowledge_gaps", []),
        }, TokenUsage()

    compact_json = json.dumps(source_knowledges)[:42_000]
    prompt = combined_synthesis_prompt(compact_json)
    combined, usage = await provider.generate_structured(
        prompt,
        CombinedKnowledge,
        system_instruction=SYSTEM_GUARDRAIL,
        temperature=0.15,
    )
    payload = combined.model_dump()
    payload["project_id"] = project_id
    payload["sources"] = source_knowledges
    return payload, usage

