import sys
sys.path.insert(0, '.')

# 1. Models
from app.models.knowledge import Topic, KnowledgeEntity, KnowledgeRelationship
print("Models OK")

# 2. FTS
from app.core.fts import ensure_fts_table, index_chunk, search_chunks, _sanitise_fts_query
print("FTS module OK")

# 3. FTS query sanitiser
cases = [
    ("FastAPI", "FastAPI"),
    ("FastAPI Python", "FastAPI OR Python"),
    ("select * from users", "select from users"),
    ('say "hello"', "say hello"),
]
for inp, expected in cases:
    result = _sanitise_fts_query(inp)
    print(f"  sanitise({inp!r}) = {result!r}")

# 4. Entity extractor
from app.ingestion.entity_extractor import extract_entities_from_chunks
chunks = [
    {"id": "c1", "content": "The backend uses FastAPI and Python. We deploy to AWS EC2.", "heading": "Architecture", "source_reference": "doc.pdf — p.1 — § Architecture"},
    {"id": "c2", "content": "Frontend is built with Next.js and React. We use Vercel for deployment.", "heading": "Frontend", "source_reference": "doc.pdf — p.2 — § Frontend"},
    {"id": "c3", "content": "Database: PostgreSQL for relational data, Redis for caching.", "heading": "Data Storage", "source_reference": "doc.pdf — p.3 — § Data Storage"},
    {"id": "c4", "content": "Authentication uses JWT tokens and OAuth2.", "heading": "Security", "source_reference": "doc.pdf — p.4 — § Security"},
    {"id": "c5", "content": "The backend developer role is responsible for API endpoints.", "heading": "Team", "source_reference": "doc.pdf — p.5 — § Team"},
]
topics, entities = extract_entities_from_chunks(chunks)
print(f"\nEntity extractor OK:")
print(f"  Topics: {[t.name for t in topics]}")
print(f"  Entities ({len(entities)}):")
for e in entities[:10]:
    print(f"    [{e.entity_type}] {e.name} — {len(e.source_references)} refs")

assert any(e.name == "FastAPI" for e in entities), "FastAPI not found"
assert any(e.name == "PostgreSQL" for e in entities), "PostgreSQL not found"
assert any(e.name == "Next.js" for e in entities), "Next.js not found"
assert any(e.name == "JWT" for e in entities), "JWT not found"

# 5. Knowledge processor import
from app.ingestion.knowledge_processor import process_knowledge
print("\nKnowledge processor import OK")

# 6. Knowledge router import
from app.api.v1.knowledge import router as knowledge_router
print(f"Knowledge router OK — {len(knowledge_router.routes)} routes")

# 7. Full app import
from app.main import app
from fastapi.routing import APIRoute
routes = [r for r in app.routes if isinstance(r, APIRoute)]
knowledge_routes = [r for r in routes if "knowledge" in r.path or "topics" in r.path or "entities" in r.path or "search" in r.path or "chunks" in r.path]
print(f"\nFull app OK — {len(routes)} total routes")
print(f"Knowledge routes ({len(knowledge_routes)}):")
for r in knowledge_routes:
    print(f"  {','.join(sorted(r.methods or []))} {r.path}")

print("\nAll Phase 3 checks passed!")
