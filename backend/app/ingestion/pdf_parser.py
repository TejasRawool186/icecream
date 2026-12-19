"""
PDF extraction using pdfplumber with layout/column awareness, table preservation,
and extraction-quality diagnostics.

Improvements over naive word dumping:
  - Filters out words inside table bounding boxes so tables are not duplicated as prose.
  - Detects two-column academic paper layouts and reads left column then right column.
  - Preserves Markdown table headers + row-column relationships.
  - Detects empty/scanned pages, suspicious concatenated tokens, and abnormal whitespace.
"""

from __future__ import annotations

import io
import re
from dataclasses import dataclass, field

import pdfplumber

from app.ingestion.chunker import RawBlock


@dataclass
class PdfQualityReport:
    page_count: int = 0
    empty_pages: list[int] = field(default_factory=list)
    low_text_pages: list[int] = field(default_factory=list)
    table_count: int = 0
    suspicious_concat_count: int = 0
    duplicate_block_count: int = 0

    def to_dict(self) -> dict:
        return {
            "page_count": self.page_count,
            "empty_pages": self.empty_pages,
            "low_text_pages": self.low_text_pages,
            "table_count": self.table_count,
            "suspicious_concat_count": self.suspicious_concat_count,
            "duplicate_block_count": self.duplicate_block_count,
            "has_scanned_warning": len(self.low_text_pages) > 0,
        }


def _clean_text(text: str) -> str:
    """Normalize whitespace and de-hyphenate line breaks."""
    text = re.sub(r"(\w)-\s+(\w)", r"\1\2", text)
    # Insert space between lowercase->Uppercase camel-glued words if not a known identifier
    text = re.sub(r"\s+", " ", text).strip()
    return text


def _table_to_markdown(table: list[list[str | None]]) -> str:
    """Convert a pdfplumber table into a structured Markdown table preserving headers."""
    cleaned_rows: list[list[str]] = []
    for row in table:
        cells = [_clean_text(str(c or "")) for c in row]
        if any(cells):
            cleaned_rows.append(cells)

    if not cleaned_rows:
        return ""

    col_count = max(len(r) for r in cleaned_rows)
    padded = [r + [""] * (col_count - len(r)) for r in cleaned_rows]

    lines = ["| " + " | ".join(padded[0]) + " |"]
    if len(padded) > 1:
        lines.append("| " + " | ".join(["---"] * col_count) + " |")
        for row in padded[1:]:
            lines.append("| " + " | ".join(row) + " |")
    return "\n".join(lines)


def _in_any_bbox(word: dict, bboxes: list[tuple[float, float, float, float]]) -> bool:
    wx0, wtop, wx1, wbottom = word["x0"], word["top"], word["x1"], word["bottom"]
    cx = (wx0 + wx1) / 2
    cy = (wtop + wbottom) / 2
    for x0, top, x1, bottom in bboxes:
        if x0 <= cx <= x1 and top <= cy <= bottom:
            return True
    return False


def _detect_two_column_split(words: list[dict], page_width: float) -> float | None:
    """Return the X midpoint if the page clearly uses a two-column layout."""
    if len(words) < 40 or page_width <= 0:
        return None
    mid = page_width / 2
    gutter_half = page_width * 0.035
    crossing = sum(
        1
        for w in words
        if w["x0"] < (mid - gutter_half) and w["x1"] > (mid + gutter_half)
    )
    left_count = sum(1 for w in words if w["x1"] <= mid + gutter_half)
    right_count = sum(1 for w in words if w["x0"] >= mid - gutter_half)
    if left_count >= 15 and right_count >= 15 and crossing <= max(2, len(words) * 0.03):
        return mid
    return None


def _words_to_blocks(
    words: list[dict],
    page_num: int,
    initial_heading: str | None,
) -> tuple[list[RawBlock], str | None]:
    """Group ordered words into heading and paragraph RawBlocks."""
    if not words:
        return [], initial_heading

    # Estimate body font size using median
    sizes = sorted(float(w.get("size", 10) or 10) for w in words)
    median_size = sizes[len(sizes) // 2] if sizes else 10.0
    heading_threshold = max(12.5, median_size * 1.18)

    # Sort into visual lines (tolerance ~ 3pt), then left-to-right
    lines: list[list[dict]] = []
    sorted_words = sorted(words, key=lambda w: (round(w["top"] / 3.0), w["x0"]))
    current_line: list[dict] = []
    current_top: float | None = None
    for w in sorted_words:
        if current_top is None or abs(w["top"] - current_top) <= 3.5:
            current_line.append(w)
            if current_top is None:
                current_top = w["top"]
        else:
            lines.append(sorted(current_line, key=lambda item: item["x0"]))
            current_line = [w]
            current_top = w["top"]
    if current_line:
        lines.append(sorted(current_line, key=lambda item: item["x0"]))

    blocks: list[RawBlock] = []
    para_lines: list[str] = []
    current_heading = initial_heading

    def _join_line(line_words: list[dict]) -> str:
        parts: list[str] = []
        for idx, item in enumerate(line_words):
            txt = item["text"]
            if idx > 0:
                prev = line_words[idx - 1]
                gap = item["x0"] - prev["x1"]
                if gap > 0.8 and not parts[-1].endswith("-"):
                    parts.append(" ")
                elif gap > 0.8 and parts[-1].endswith("-"):
                    # Keep hyphenation for _clean_text to resolve cleanly
                    pass
            parts.append(txt)
        return "".join(parts)

    for line_words in lines:
        avg_size = sum(float(w.get("size", median_size) or median_size) for w in line_words) / len(line_words)
        line_text = _clean_text(_join_line(line_words))
        if not line_text:
            continue

        is_heading_line = (
            avg_size >= heading_threshold
            and len(line_text.split()) <= 16
            and not line_text.endswith(".")
        )

        if is_heading_line:
            if para_lines:
                merged = _clean_text(" ".join(para_lines))
                if merged:
                    blocks.append(RawBlock(merged, heading=current_heading, page_number=page_num))
                para_lines = []
            current_heading = line_text
            blocks.append(RawBlock(current_heading, heading=current_heading, page_number=page_num))
        else:
            para_lines.append(line_text)

    if para_lines:
        merged = _clean_text(" ".join(para_lines))
        if merged:
            blocks.append(RawBlock(merged, heading=current_heading, page_number=page_num))

    return blocks, current_heading


def extract_pdf_with_quality(
    file_bytes: bytes, source_name: str
) -> tuple[list[RawBlock], PdfQualityReport]:
    """
    Parse a PDF from bytes with layout awareness and return (blocks, quality_report).
    Raises ValueError for invalid, password-protected, or unreadable files.
    """
    if not file_bytes or not file_bytes.lstrip().startswith(b"%PDF-"):
        raise ValueError("Invalid PDF file: missing %PDF- header.")

    blocks: list[RawBlock] = []
    report = PdfQualityReport()
    seen_texts: set[str] = set()

    try:
        with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
            if not pdf.pages:
                raise ValueError("PDF has no pages.")

            report.page_count = len(pdf.pages)
            running_heading: str | None = None

            for page_num, page in enumerate(pdf.pages, start=1):
                found_tables = page.find_tables() or []
                table_bboxes = [t.bbox for t in found_tables]
                tables_data = [t.extract() for t in found_tables]

                words = page.extract_words(
                    extra_attrs=["size"],
                    x_tolerance=2.5,
                    y_tolerance=3.0,
                ) or []

                # Exclude words inside table bboxes so tables aren't duplicated as prose
                prose_words = [
                    w for w in words if not _in_any_bbox(w, table_bboxes)
                ]

                if not prose_words and not tables_data:
                    report.empty_pages.append(page_num)
                    continue

                split_x = _detect_two_column_split(prose_words, float(page.width or 0))
                page_blocks: list[RawBlock] = []

                if split_x is not None:
                    left_words = [w for w in prose_words if (w["x0"] + w["x1"]) / 2 <= split_x]
                    right_words = [w for w in prose_words if (w["x0"] + w["x1"]) / 2 > split_x]
                    left_blocks, running_heading = _words_to_blocks(left_words, page_num, running_heading)
                    right_blocks, running_heading = _words_to_blocks(right_words, page_num, running_heading)
                    page_blocks.extend(left_blocks)
                    page_blocks.extend(right_blocks)
                else:
                    col_blocks, running_heading = _words_to_blocks(prose_words, page_num, running_heading)
                    page_blocks.extend(col_blocks)

                for table in tables_data:
                    md_table = _table_to_markdown(table)
                    if md_table:
                        report.table_count += 1
                        page_blocks.append(
                            RawBlock(
                                f"[TABLE]\n{md_table}",
                                heading=running_heading,
                                page_number=page_num,
                            )
                        )

                total_chars = sum(len(b.text) for b in page_blocks)
                if total_chars < 30:
                    report.low_text_pages.append(page_num)

                for b in page_blocks:
                    # Check suspicious long concatenated tokens (ignoring URLs)
                    for tok in b.text.split():
                        if len(tok) > 45 and "http" not in tok and "/" not in tok:
                            report.suspicious_concat_count += 1

                    norm = b.text.strip().lower()
                    if len(norm) > 40 and norm in seen_texts:
                        report.duplicate_block_count += 1
                        continue
                    seen_texts.add(norm)
                    blocks.append(b)

    except Exception as exc:
        raise ValueError(f"PDF extraction failed: {exc}") from exc

    if not blocks:
        raise ValueError(
            "PDF produced no extractable text (it may be a scanned image PDF without OCR text)."
        )

    return blocks, report


def parse_pdf(file_bytes: bytes, source_name: str) -> list[RawBlock]:
    """
    Parse a PDF from bytes.
    Returns a list of RawBlock objects, one per meaningful text segment.
    """
    blocks, _ = extract_pdf_with_quality(file_bytes, source_name)
    return blocks
