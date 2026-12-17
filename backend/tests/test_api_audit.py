"""API audit tests for dashboard stats, pagination, and cross-user isolation."""

import os
import sys
import tempfile
import unittest
from pathlib import Path

from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api.deps import get_current_user  # noqa: E402
from app.core.database import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.models.onboarding import UserXP  # noqa: E402
from app.models.quiz import LearningSession, Quiz  # noqa: E402
from app.models.source import Source  # noqa: E402
from app.models.user import Organization, OrganizationMember, Project, ProjectMember, User  # noqa: E402


class ApiAuditTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self._tmpdir = tempfile.TemporaryDirectory()
        self.db_path = os.path.join(self._tmpdir.name, "test_audit.db")
        self.engine = create_async_engine(f"sqlite+aiosqlite:///{self.db_path}")
        self.Session = async_sessionmaker(bind=self.engine, class_=AsyncSession, expire_on_commit=False)
        async with self.engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)

        async with self.Session() as db:
            self.user_a = User(id="uA", auth0_id="clerk_a", name="Alice", email="a@example.com")
            self.user_b = User(id="uB", auth0_id="clerk_b", name="Bob", email="b@example.com")
            org = Organization(id="org1", name="Org One")
            proj = Project(id="proj1", organization_id="org1", name="Project One")
            db.add_all([
                self.user_a, self.user_b, org, proj,
                OrganizationMember(organization_id="org1", user_id="uA", role="admin"),
                ProjectMember(project_id="proj1", user_id="uA", role="project_admin"),
                Source(
                    id="src1", organization_id="org1", project_id="proj1",
                    source_type="pdf", source_name="guide.pdf",
                    status="done", stage="completed", progress_pct=100, chunk_count=12,
                ),
                Quiz(id="q1", project_id="proj1", title="Basics", difficulty="easy"),
                LearningSession(id="ls1", user_id="uA", quiz_id="q1", status="completed", score=100.0),
                UserXP(user_id="uA", project_id="proj1", total_xp=150, badges_json='["first_quiz"]'),
            ])
            await db.commit()

        self.active_user = self.user_a

        async def _override_db():
            async with self.Session() as s:
                yield s

        async def _override_user():
            return self.active_user

        app.dependency_overrides[get_db] = _override_db
        app.dependency_overrides[get_current_user] = _override_user
        self.client = TestClient(app)

    async def asyncTearDown(self):
        app.dependency_overrides.clear()
        await self.engine.dispose()
        self._tmpdir.cleanup()

    def test_project_dashboard_returns_real_counts(self):
        resp = self.client.get("/api/v1/projects/proj1/dashboard")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["sources_total"], 1)
        self.assertEqual(data["sources_done"], 1)
        self.assertEqual(data["chunks_total"], 12)
        self.assertEqual(data["quizzes_completed"], 1)
        self.assertEqual(data["xp_total"], 150)
        self.assertEqual(data["badges_count"], 1)
        self.assertEqual(len(data["recent_sources"]), 1)

    def test_cross_user_isolation_sources_and_projects(self):
        self.active_user = self.user_b
        self.assertEqual(self.client.get("/api/v1/projects/proj1").status_code, 403)
        self.assertEqual(self.client.get("/api/v1/projects/proj1/dashboard").status_code, 403)
        self.assertEqual(self.client.get("/api/v1/sources?project_id=proj1").status_code, 403)
        self.assertEqual(self.client.get("/api/v1/sources/src1").status_code, 403)
        self.assertEqual(self.client.delete("/api/v1/sources/src1").status_code, 403)


if __name__ == "__main__":
    unittest.main()

