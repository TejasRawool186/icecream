"""
DOCX extraction using python-docx.
Preserves headings (Heading 1–6 styles), paragraphs, and tables.
"""

from __future__ import annotations
import io
from docx import Document
from app.ingestion.chunker import RawBlock


def _is_heading_style(style_name: str | None) -> bool:
    if style_name is None:
        return False
    return style_name.lower().startswith("heading")


def _table_to_text(table) -> str:
    rows = []
    for row in table.rows:
        cells = [cell.text.strip() for cell in row.cells]
        rows.append(" | ".join(cells))
    return "\n".join(rows)


def parse_docx(file_bytes: bytes, source_name: str) -> list[RawBlock]:
    """
    Parse a DOCX file from bytes.
    Returns RawBlock list. Raises ValueError on failure.
    """
    blocks: list[RawBlock] = []
    current_heading: str | None = None

    try:
        doc = Document(io.BytesIO(file_bytes))
    except Exception as exc:
        raise ValueError(f"DOCX extraction failed: {exc}") from exc

    for element in doc.element.body:
        tag = element.tag.split("}")[-1] if "}" in element.tag else element.tag

        if tag == "p":
            for para in doc.paragraphs:
                if para._element is element:
                    text = para.text.strip()
                    if not text:
                        break
                    style_name = para.style.name if para.style else None
                    if _is_heading_style(style_name):
                        current_heading = text
                        blocks.append(RawBlock(text, heading=current_heading, page_number=None))
                    else:
                        blocks.append(RawBlock(text, heading=current_heading, page_number=None))
                    break

        elif tag == "tbl":
            for table in doc.tables:
                if table._element is element:
                    table_text = _table_to_text(table)
                    if table_text.strip():
                        blocks.append(
                            RawBlock(
                                f"[TABLE]\n{table_text}",
                                heading=current_heading,
                                page_number=None,
                            )
                        )
                    break

    if not blocks:
        raise ValueError("DOCX produced no extractable text.")

    return blocks
