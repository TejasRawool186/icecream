import sys
sys.path.insert(0, '.')
from app.ingestion.docx_parser import parse_docx
from app.ingestion.text_parser import parse_markdown, parse_text

# Test markdown
md = "# Introduction\n\nFastAPI is a modern web framework.\n\n## Installation\n\nRun pip install fastapi."
blocks = parse_markdown(md, "readme.md")
assert any(b.heading == "Introduction" for b in blocks), f"Missing Introduction heading. Blocks: {[(b.text, b.heading) for b in blocks]}"
assert any(b.heading == "Installation" for b in blocks), f"Missing Installation heading. Blocks: {[(b.text, b.heading) for b in blocks]}"
print(f"Markdown parser OK — {len(blocks)} blocks")
for b in blocks:
    print(f"  heading={b.heading!r} text={b.text[:40]!r}")

# Test plain text
txt = "First paragraph.\n\nSecond paragraph.\n\nThird paragraph."
blocks = parse_text(txt, "notes.txt")
assert len(blocks) == 3, f"Expected 3 blocks, got {len(blocks)}"
print(f"Text parser OK — {len(blocks)} blocks")

# Test DOCX error path
try:
    parse_docx(b"not a docx", "test.docx")
    print("ERROR: should have raised")
except ValueError as e:
    print(f"DOCX error path OK: {e}")

print("All text parsers OK")
