import sys
sys.path.insert(0, '.')
from app.ingestion.chunker import RawBlock, chunk_blocks

blocks = [
    RawBlock("Introduction to FastAPI. " * 20, heading="Intro", page_number=1),
    RawBlock("Advanced routing patterns. " * 20, heading="Routing", page_number=2),
    RawBlock("Short note.", heading="Routing", page_number=2),
]
chunks = chunk_blocks(blocks, "test_doc.pdf")
assert len(chunks) >= 2, f"Expected >=2 chunks, got {len(chunks)}"
assert all(c.source_reference for c in chunks), "Missing source_reference"
assert chunks[0].heading == "Intro"
assert chunks[1].heading == "Routing"
print(f"Chunker OK — {len(chunks)} chunks produced")
for c in chunks:
    print(f"  [{c.chunk_index}] heading={c.heading!r} page={c.page_number} words={c.token_count} ref={c.source_reference!r}")
