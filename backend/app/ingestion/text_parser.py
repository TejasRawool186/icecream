"""
Plain text and Markdown extraction.
Markdown: uses markdown-it-py to extract tokens and preserve heading structure.
Plain text: splits on double-newlines into paragraphs.
"""

from __future__ import annotations
from markdown_it import MarkdownIt
from app.ingestion.chunker import RawBlock


def parse_markdown(content: str, source_name: str) -> list[RawBlock]:
    """
    Parse Markdown text into RawBlocks.
    ATX headings (# ## ###) become heading markers.
    Code blocks are preserved as single blocks.
    """
    md = MarkdownIt()
    tokens = md.parse(content)
    blocks: list[RawBlock] = []
    current_heading: str | None = None

    i = 0
    while i < len(tokens):
        token = tokens[i]

        if token.type == "heading_open":
            # Next inline token contains the heading text
            if i + 1 < len(tokens) and tokens[i + 1].type == "inline":
                current_heading = tokens[i + 1].content.strip()
                blocks.append(RawBlock(current_heading, heading=current_heading, page_number=None))
                i += 2  # skip heading_close too
            i += 1
            continue

        if token.type == "inline" and token.content.strip():
            blocks.append(RawBlock(token.content.strip(), heading=current_heading, page_number=None))

        if token.type == "fence":  # code block
            code = f"```\n{token.content.strip()}\n```"
            blocks.append(RawBlock(code, heading=current_heading, page_number=None))

        i += 1

    if not blocks:
        # Fallback: treat as plain text
        return parse_text(content, source_name)

    return blocks


def parse_text(content: str, source_name: str) -> list[RawBlock]:
    """
    Parse plain text into RawBlocks by splitting on double newlines.
    """
    paragraphs = [p.strip() for p in content.split("\n\n") if p.strip()]
    if not paragraphs:
        raise ValueError("Text file produced no extractable content.")
    return [RawBlock(p, heading=None, page_number=None) for p in paragraphs]
