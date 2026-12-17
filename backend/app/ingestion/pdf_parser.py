"""
PDF extraction using pdfplumber.
Extracts text page-by-page, preserving page numbers.
Attempts heading detection via font-size heuristics.
Tables are extracted as pipe-delimited Markdown rows.
"""

from __future__ import annotations
import io
import pdfplumber
from app.ingestion.chunker import RawBlock


def _is_heading(word_dict: dict) -> bool:
    """Heuristic: treat words with font size >= 13 as headings."""
    size = word_dict.get("size", 0)
    return size >= 13


def _table_to_text(table: list[list[str | None]]) -> str:
    """Convert a pdfplumber table (list of rows) to a Markdown-style string."""
    rows = []
    for row in table:
        cells = [str(c or "").strip() for c in row]
        rows.append(" | ".join(cells))
    return "\n".join(rows)


def _clean_text(text: str) -> str:
    """Normalize whitespace and de-hyphenate line breaks."""
    import re
    text = re.sub(r"(\w)-\s+(\w)", r"\1\2", text)
    return " ".join(text.split()).strip()


def parse_pdf(file_bytes: bytes, source_name: str) -> list[RawBlock]:
    """
    Parse a PDF from bytes.
    Returns a list of RawBlock objects, one per meaningful text segment.
    Raises ValueError for invalid, password-protected, or unreadable files.
    """
    if not file_bytes or not file_bytes.lstrip().startswith(b"%PDF-"):
        raise ValueError("Invalid PDF file: missing %PDF- header.")

    blocks: list[RawBlock] = []

    try:
        with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
            if not pdf.pages:
                raise ValueError("PDF has no pages.")

            for page_num, page in enumerate(pdf.pages, start=1):
                current_heading: str | None = None

                # Extract tables first
                tables = page.extract_tables() or []

                # Extract words with font metadata for heading detection
                words = page.extract_words(extra_attrs=["size"]) or []

                line_buffer: list[str] = []
                is_heading_line = False

                for word in words:
                    if _is_heading(word):
                        if line_buffer and not is_heading_line:
                            # Flush regular text as a block
                            text = " ".join(line_buffer).strip()
                            if text:
                                blocks.append(
                                    RawBlock(text, heading=current_heading, page_number=page_num)
                                )
                            line_buffer = []
                        is_heading_line = True
                        line_buffer.append(word["text"])
                    else:
                        if is_heading_line and line_buffer:
                            # Flush heading
                            current_heading = _clean_text(" ".join(line_buffer))
                            if current_heading:
                                blocks.append(
                                    RawBlock(current_heading, heading=current_heading, page_number=page_num)
                                )
                            line_buffer = []
                            is_heading_line = False
                        line_buffer.append(word["text"])

                # Flush remaining regular text
                text = _clean_text(" ".join(line_buffer))
                if text:
                    blocks.append(RawBlock(text, heading=current_heading, page_number=page_num))

                # Append extracted tables
                for table in tables:
                    table_text = _table_to_text(table)
                    if table_text.strip():
                        blocks.append(
                            RawBlock(
                                f"[TABLE]\n{table_text}",
                                heading=current_heading,
                                page_number=page_num,
                            )
                        )

    except Exception as exc:
        raise ValueError(f"PDF extraction failed: {exc}") from exc

    if not blocks:
        raise ValueError("PDF produced no extractable text.")

    return blocks
