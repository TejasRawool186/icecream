"""Tests for the staged PDF ingestion pipeline, embeddings, and hybrid search."""

import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy import select

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.database import Base  # noqa: E402
from app.core.fts import ensure_fts_table  # noqa: E402
from app.models.user import Organization, Project  # noqa: E402
from app.models.source import ExtractedDocument, KnowledgeChunk, Source  # noqa: E402
from app.models import knowledge as _knowledge_models  # noqa: E402, F401


def _make_minimal_pdf(text: str = "FastAPI powers the Icecream knowledge engine.") -> bytes:
    """Build a minimal valid single-page PDF with extractable text."""
    stream = f"BT /F1 14 Tf 72 720 Td ({text}) Tj ET".encode("latin-1")
    objs = [
        b"1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
        b"2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
        b"3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n",
        f"4 0 obj << /Length {len(stream)} >> stream\n".encode("latin-1") + stream + b"\nendstream endobj\n",
        b"5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
    ]
    out = bytearray(b"%PDF-1.4\n")
    offsets = []
    for obj in objs:
        offsets.append(len(out))
        out.extend(obj)
    xref_pos = len(out)
    out.extend(f"xref\n0 {len(objs) + 1}\n0000000000 65535 f \n".encode("latin-1"))
    for off in offsets:
        out.extend(f"{off:010d} 00000 n \n".encode("latin-1"))
    out.extend(
        f"trailer << /Size {len(objs) + 1} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n".encode("latin-1")
    )
    return bytes(out)


class IngestionPipelineTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self._tmpdir = tempfile.TemporaryDirectory()
        self.db_path = os.path.join(self._tmpdir.name, "test_ingest.db")
        self.engine = create_async_engine(f"sqlite+aiosqlite:///{self.db_path}")
        self.Session = async_sessionmaker(bind=self.engine, class_=AsyncSession, expire_on_commit=False)
        async with self.engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        async with self.Session() as db:
            await ensure_fts_table(db)
            org = Organization(id="org1", name="Test Org")
            proj = Project(id="proj1", organization_id="org1", name="Test Proj")
            db.add_all([org, proj])
            await db.commit()

    async def asyncTearDown(self):
        await self.engine.dispose()
        self._tmpdir.cleanup()

    async def test_run_ingestion_uses_own_session_and_completes_pdf(self):
        from app.ingestion import pipeline
        from app.ingestion.embeddings import vector_search
        from app.models.source import ChunkEmbedding

        pdf_bytes = _make_minimal_pdf("FastAPI and SQLite FTS5 power Icecream search.")
        async with self.Session() as db:
            src = Source(
                id="src1",
                organization_id="org1",
                project_id="proj1",
                source_type="pdf",
                source_name="architecture.pdf",
                storage_key="orgs/org1/projects/proj1/sources/src1/architecture.pdf",
                status="pending",
            )
            db.add(src)
            await db.commit()

        with patch.object(pipeline, "SessionLocal", self.Session), \
             patch("app.services.s3.download_object_bytes", return_value=pdf_bytes):
            await pipeline.run_ingestion("src1")

        async with self.Session() as db:
            src = (await db.execute(select(Source).where(Source.id == "src1"))).scalar_one()
            self.assertEqual(src.status, "done")
            self.assertEqual(src.stage, "completed")
            self.assertEqual(src.progress_pct, 100)
            self.assertGreater(src.chunk_count, 0)

            chunks = (await db.execute(select(KnowledgeChunk))).scalars().all()
            self.assertGreater(len(chunks), 0)

            embeddings = (await db.execute(select(ChunkEmbedding))).scalars().all()
            self.assertEqual(len(embeddings), len(chunks))

            vec_hits = await vector_search(db, "proj1", "Icecream search", limit=5)
            self.assertGreater(len(vec_hits), 0)

    async def test_pdf_validation_rejects_corrupt_pdf(self):
        from app.ingestion import pipeline

        async with self.Session() as db:
            src = Source(
                id="src_bad",
                organization_id="org1",
                project_id="proj1",
                source_type="pdf",
                source_name="bad.pdf",
                storage_key="orgs/org1/projects/proj1/sources/src_bad/bad.pdf",
                status="pending",
            )
            db.add(src)
            await db.commit()

        with patch.object(pipeline, "SessionLocal", self.Session), \
             patch("app.services.s3.download_object_bytes", return_value=b"NOT A PDF"):
            await pipeline.run_ingestion("src_bad")

        async with self.Session() as db:
            src = (await db.execute(select(Source).where(Source.id == "src_bad"))).scalar_one()
            self.assertEqual(src.status, "error")
            self.assertEqual(src.stage, "failed")
            self.assertIsNotNone(src.error_message)


if __name__ == "__main__":
    unittest.main()
