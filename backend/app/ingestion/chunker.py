"""
Splits extracted text into KnowledgeChunk-compatible dicts.

Each chunk carries:
  - content: the text
  - heading: nearest section heading (or None)
  - page_number: page the content came from (or None)
  - source_reference: human-readable citation string
  - chunk_index: position in document
  - token_count: rough word-count approximation

Chunks target ~400 words with 50-word overlap to stay within retrieval context limits
while keeping related sentences together.
"""

from __future__ import annotations
from dataclasses import dataclass, field


TARGET_WORDS = 400
OVERLAP_WORDS = 50


@dataclass
class RawBlock:
    """
    A unit of extracted content before chunking.
    page_number and heading are optional metadata.
    """
    text: str
    heading: str | None = None
    page_number: int | None = None


@dataclass
class Chunk:
    content: str
    heading: str | None
    page_number: int | None
    source_reference: str
    chunk_index: int
    token_count: int
    metadata: dict = field(default_factory=dict)


def _word_count(text: str) -> int:
    return len(text.split())


def _build_source_ref(source_name: str, page: int | None, heading: str | None) -> str:
    parts = [source_name]
    if page is not None:
        parts.append(f"p.{page}")
    if heading:
        parts.append(f"§ {heading}")
    return " — ".join(parts)


def chunk_blocks(blocks: list[RawBlock], source_name: str) -> list[Chunk]:
    """
    Merge RawBlocks into Chunks of ~TARGET_WORDS words with OVERLAP_WORDS overlap.
    Heading changes always start a new chunk to preserve section boundaries.
    """
    chunks: list[Chunk] = []
    buffer_words: list[str] = []
    current_heading: str | None = None
    current_page: int | None = None
    chunk_index = 0

    def flush(heading: str | None, page: int | None) -> None:
        nonlocal chunk_index
        if not buffer_words:
            return
        text = " ".join(buffer_words)
        ref = _build_source_ref(source_name, page, heading)
        chunks.append(
            Chunk(
                content=text,
                heading=heading,
                page_number=page,
                source_reference=ref,
                chunk_index=chunk_index,
                token_count=len(buffer_words),
            )
        )
        chunk_index += 1

    for block in blocks:
        words = block.text.split()
        if not words:
            continue

        # New heading → flush current buffer and start fresh
        if block.heading and block.heading != current_heading:
            flush(current_heading, current_page)
            # Keep overlap words from previous buffer for context continuity
            overlap = buffer_words[-OVERLAP_WORDS:] if buffer_words else []
            buffer_words = overlap
            current_heading = block.heading
            current_page = block.page_number

        if block.page_number is not None:
            current_page = block.page_number

        for word in words:
            buffer_words.append(word)
            if _word_count(" ".join(buffer_words)) >= TARGET_WORDS:
                flush(current_heading, current_page)
                buffer_words = buffer_words[-OVERLAP_WORDS:]

    flush(current_heading, current_page)
    return chunks
