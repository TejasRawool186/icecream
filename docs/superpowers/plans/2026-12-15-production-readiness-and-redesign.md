# ICECREAM Production Readiness, Ingestion Pipeline Fix & Frontend Redesign Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix all broken backend/frontend functionality (especially the PDF upload & ingestion pipeline), harden authentication and security, optimize performance, and apply the `icecream-prototype-frontend.zip` design system to deliver a production-ready SaaS platform.

**Architecture:** FastAPI + SQLAlchemy (async SQLite/PostgreSQL) backend with an async-safe background ingestion pipeline (real stage tracking, SHA-256 deduplication, PDF/DOCX/text/URL/GitHub parsing offloaded via `asyncio.to_thread`, FTS5 + vector embedding hybrid search) paired with a Next.js 16 + TypeScript + Tailwind + Clerk frontend sharing the Winter/Arctic design system (`#07194D` navy, `#64C8EF` arctic, `#36D8C4` aurora, `#F5FCFF` snow, `Bricolage Grotesque` + `Plus Jakarta Sans` + `JetBrains Mono`).

**Tech Stack:** Python 3.12, FastAPI, SQLAlchemy 2, aiosqlite, pdfplumber, numpy, rank-bm25, Next.js 16, React 19, TypeScript, Tailwind CSS, Clerk (`@clerk/nextjs`), Lucide Icons, Framer Motion.

**Spec:** User prompt (`# Complete Codebase Audit, Bug Fixes, Frontend Redesign & Production Readiness`) + `icecream-prototype-frontend.zip` design reference.

## Global Constraints

- Work directly within the existing codebase (`backend/`, `frontend/`); preserve existing integrations (Clerk auth, SQLite/FTS5, S3/local storage) unless a security/correctness fix requires change.
- Do not use mock data, fake progress indicators, or silent error swallowing; processing status must reflect actual backend job states.
- Never expose API keys, tokens, or secrets in frontend code or logs.
- Extract `icecream-prototype-frontend.zip` into the project directory without overwriting existing files.
- Verify every critical workflow with real tests and builds before claiming completion.

## Review Focus

- **Closed DB session in background tasks:** `sources.py` currently passes request-scoped `db: AsyncSession` to `BackgroundTasks.add_task(run_ingestion, source.id, db)`, causing `run_ingestion` to operate on a closed session after the HTTP response returns. Must create a fresh `SessionLocal()` inside the worker and test async background execution end-to-end.
- **Unauthenticated / path-traversal `local-upload` endpoint:** `main.py` `/api/v1/local-upload/{encoded_key}` lacks auth, path-traversal checks, file-size limits, and magic-byte validation. Must enforce auth/signed token or HMAC, `resolve().is_relative_to(...)`, size cap, and PDF `%PDF-` header check.
- **JWT signature bypass in `security.py`:** `verify_clerk_token` catches all exceptions on JWKS decode and falls through to `verify_signature=False` in `development` mode, accepting expired or forged tokens. Must fail closed on invalid/expired signatures whenever JWKS is configured.
- **Hardcoded zeros on Dashboard & missing `/settings` page:** `dashboard/page.tsx` renders static `"0"` cards and `app/(app)/settings/` has no `page.tsx`. Must wire real aggregated stats and implement the settings page.
- **Large/corrupt/duplicate PDFs:** Uploading a non-PDF renamed `.pdf`, an empty/scanned PDF, a >25 MB file, or a duplicate PDF must return a clear validation error or deduplication notice without blocking the FastAPI event loop.

---

### Task 1: Extract Prototype Reference & Establish Baseline

**Files:**
- Extract: `icecream-prototype-frontend.zip` -> `prototype-frontend/`
- Verify: `backend/test_phase8_security.py`, `frontend/package.json`

**Interfaces:**
- Produces: Extracted reference files in `prototype-frontend/` for visual tokens, copy, and optimized `.webp` winter assets.

- [ ] **Step 1: Extract `icecream-prototype-frontend.zip` safely**

Run:
```powershell
Expand-Archive -Path "d:\Icecream\icecream-prototype-frontend.zip" -DestinationPath "d:\Icecream\prototype-frontend" -Force
```
Expected: `prototype-frontend/` created with `src/`, `public/winter/`, `index.html`, `package.json`. Existing `backend/` and `frontend/` untouched.

- [ ] **Step 2: Run existing backend tests and frontend typecheck to record baseline**

Run:
```powershell
.\backend\venv\Scripts\python.exe -m pytest backend\test_phase8_security.py -v
```
and
```powershell
cd frontend; npx tsc --noEmit
```
Expected: Baseline pass/fail status recorded before edits.

- [ ] **Step 3: Commit baseline extraction (or keep `prototype-frontend/` untracked/referenced)**

Run: `git status --short` to verify no unintended file modifications.

---

### Task 2: Fix Authentication, File Upload Security & CORS (Backend)

**Files:**
- Modify: `backend/app/core/config.py:1-49`
- Modify: `backend/app/core/security.py:1-121`
- Modify: `backend/app/services/s3.py:1-96`
- Modify: `backend/app/main.py:43-105`
- Test: `backend/tests/test_security_fixes.py`

**Interfaces:**
- Consumes: `Settings` from `app.core.config`
- Produces: `verify_clerk_token(token: str) -> str`, `sign_local_upload_token(storage_key: str, exp: int) -> str`, `verify_local_upload_token(token: str, storage_key: str) -> bool`, `safe_local_path(storage_key: str) -> Path`

- [ ] **Step 1: Write failing security tests**

Create `backend/tests/test_security_fixes.py` testing:
1. `test_local_upload_rejects_missing_signature`: `PUT /api/v1/local-upload/{encoded_key}` without valid `sig` query param returns `401` or `403`.
2. `test_local_upload_rejects_path_traversal`: base64-encoded `../../etc/passwd` returns `400`.
3. `test_local_upload_rejects_oversized_payload`: payload > `max_upload_size_mb` returns `413`.
4. `test_verify_clerk_token_rejects_invalid_when_jwks_configured`: mocked JWKS + invalid signature raises `JWTError` even when `app_env == "development"`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `.\backend\venv\Scripts\python.exe -m pytest backend\tests\test_security_fixes.py -v`
Expected: FAIL on all 4 tests.

- [ ] **Step 3: Harden `security.py`, `config.py`, `s3.py`, and `main.py`**

1. In `backend/app/core/config.py`: add `backend_base_url: str = "http://localhost:8000"` and `local_upload_secret: str = "dev-upload-secret-change-in-prod"`.
2. In `backend/app/core/security.py`:
   - Replace `@lru_cache(maxsize=1)` on `_get_jwks()` with a 5-minute TTL cache.
   - In `verify_clerk_token(token)`: when `jwks` is present, verify RS256 signature and `exp` strictly — NEVER fall through to `verify_signature=False` on `JWTError` or signature mismatch. Only allow unverified dev decode when `app_env == "development"` AND `clerk_jwks_url` is unset/unreachable.
   - Add `sign_local_upload_token(storage_key: str, expires_in: int = 900) -> str` and `verify_local_upload_token(storage_key: str, token: str) -> bool` using HMAC-SHA256.
3. In `backend/app/services/s3.py`:
   - Add `safe_local_path(storage_key: str) -> Path` that resolves `_LOCAL_UPLOAD_DIR / storage_key` and raises `ValueError` if not `is_relative_to(_LOCAL_UPLOAD_DIR.resolve())`.
   - Use `settings.backend_base_url` + signed `?token=...` in `generate_presigned_upload_url()`.
4. In `backend/app/main.py`:
   - In `local_upload`: verify `token` query param via `verify_local_upload_token`, validate `safe_local_path(storage_key)`, enforce `len(data) <= settings.max_upload_size_mb * 1024 * 1024` (return `413`), and if `.pdf` validate `data[:5] == b"%PDF-"` (return `400`).
   - Add security headers middleware (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`) and restrict CORS `allow_methods` and `allow_headers` cleanly.

- [ ] **Step 4: Run tests to verify they pass**

Run: `.\backend\venv\Scripts\python.exe -m pytest backend\tests\test_security_fixes.py -v`
Expected: PASS (4/4).

- [ ] **Step 5: Commit**

```bash
git add backend/app/core/config.py backend/app/core/security.py backend/app/services/s3.py backend/app/main.py backend/tests/test_security_fixes.py
git commit -m "fix(security): harden JWT verification, local upload auth, path traversal, and headers"
```

---

### Task 3: Fix PDF Upload & Complete Ingestion Pipeline (Stages, Embeddings, Vector Search, Recovery)

**Files:**
- Modify: `backend/app/models/source.py:18-93`
- Modify: `backend/app/core/database.py:49-52`
- Create: `backend/app/ingestion/embeddings.py`
- Modify: `backend/app/ingestion/pdf_parser.py:29-100`
- Modify: `backend/app/ingestion/pipeline.py:1-151`
- Modify: `backend/app/ingestion/knowledge_processor.py:25-142`
- Modify: `backend/app/api/v1/sources.py:129-347`
- Modify: `backend/app/api/v1/knowledge.py:170-288`
- Modify: `backend/app/main.py:24-38`
- Test: `backend/tests/test_ingestion_pipeline.py`

**Interfaces:**
- Produces:
  - `Source` columns: `stage` (`queued|validating|extracting|preprocessing|chunking|embedding|indexing|completed|failed`), `progress_pct` (`int 0-100`), `stage_detail` (`str | None`), `file_hash` (`str | None`), `chunk_count` (`int`)
  - `ChunkEmbedding` model in `source.py` (`chunk_id`, `project_id`, `source_id`, `vector_json`, `dimensions`)
  - `generate_embeddings(texts: list[str]) -> list[list[float]]` and `vector_search(db, project_id, query, limit) -> list[dict]` in `app/ingestion/embeddings.py`
  - `run_ingestion(source_id: str) -> None` (creates its own `SessionLocal()` session!)
  - `GET /api/v1/sources/{source_id}/status` returning `{id, status, stage, progress_pct, stage_detail, chunk_count, error_message}`

- [ ] **Step 1: Write failing ingestion pipeline tests**

Create `backend/tests/test_ingestion_pipeline.py` covering:
1. `test_run_ingestion_uses_own_session_and_completes_pdf`: creates a `Source` pointing to a real generated PDF bytes payload, runs `await run_ingestion(source.id)` with NO passed `db` session, asserts `source.status == "done"`, `source.stage == "completed"`, `source.progress_pct == 100`, `ExtractedDocument` + `KnowledgeChunk` + `ChunkEmbedding` rows exist, and FTS5 + vector search both return matching results.
2. `test_pdf_validation_rejects_corrupt_or_empty_pdf`: non-PDF bytes fail at `validating` stage with `status == "error"`, `stage == "failed"`, and clear `error_message`.
3. `test_duplicate_file_hash_detection`: uploading a file with identical SHA-256 in the same project returns conflict or links cleanly as configured.
4. `test_hybrid_search_combines_fts_and_vectors`: `POST /api/v1/projects/{project_id}/search` returns ranked results using both FTS5 BM25 and cosine similarity.

- [ ] **Step 2: Run tests to verify they fail**

Run: `.\backend\venv\Scripts\python.exe -m pytest backend\tests\test_ingestion_pipeline.py -v`
Expected: FAIL.

- [ ] **Step 3: Implement models, migrations, embeddings, parser, pipeline, and API endpoints**

1. `backend/app/models/source.py`: Add `stage`, `progress_pct`, `stage_detail`, `file_hash`, `chunk_count` to `Source`, and add `ChunkEmbedding` table (`id`, `chunk_id`, `project_id`, `source_id`, `vector_json`, `dimensions`).
2. `backend/app/core/database.py`: Add idempotent `ALTER TABLE sources ADD COLUMN ...` helper in `init_db()` for existing SQLite DBs so existing `data/icecream.db` upgrades cleanly without data loss.
3. `backend/app/ingestion/embeddings.py`: Implement deterministic, fast, zero-external-key-required dense vector embeddings (e.g., hashed n-gram + SVD/projection or normalized TF-IDF dense 256-dim `numpy` vectors, with optional OpenAI/Gemini provider hook if `OPENAI_API_KEY` / `GEMINI_API_KEY` is set) + `cosine_similarity` vector search over `ChunkEmbedding`.
4. `backend/app/ingestion/pdf_parser.py`: Validate `%PDF-` magic bytes, detect encrypted/password-protected PDFs cleanly, clean extracted whitespace/hyphenation, and extract text + tables page-by-page.
5. `backend/app/ingestion/pipeline.py`:
   - Change signature to `async def run_ingestion(source_id: str) -> None:` using `async with SessionLocal() as db:`.
   - Step through real stages with DB commits at each transition:
     - `queued` (5%) -> `validating` (15%) -> `extracting` (35%, via `await asyncio.to_thread(_dispatch_sync, ...)`) -> `preprocessing` (50%, text normalization) -> `chunking` (65%) -> `embedding` (80%) -> `indexing` (92%, FTS5 + entities/topics) -> `completed` (100%, `status="done"`).
     - On exception: set `status="error"`, `stage="failed"`, `error_message=str(exc)[:2000]`.
6. `backend/app/api/v1/sources.py`:
   - Remove `db` argument from `background_tasks.add_task(run_ingestion, source.id)`.
   - Add `file_hash` optional field on `UploadUrlRequest` for duplicate detection (`409 Conflict` if already `done`/`processing` in same project).
   - Add `stage`, `progress_pct`, `stage_detail`, `chunk_count` to `SourceResponse`.
   - Add `GET /sources/{source_id}/status` and `POST /sources/{source_id}/reprocess`.
7. `backend/app/api/v1/knowledge.py`: Update `POST /projects/{project_id}/search` to merge FTS5 BM25 results with `vector_search` cosine-similarity results (Reciprocal Rank Fusion).
8. `backend/app/main.py`: On startup `lifespan`, mark any stale `processing`/`queued` sources left from a previous crash as `error` with `"Interrupted by server restart — click Retry to reprocess."`.

- [ ] **Step 4: Run ingestion pipeline tests**

Run: `.\backend\venv\Scripts\python.exe -m pytest backend\tests\test_ingestion_pipeline.py -v`
Expected: PASS (4/4).

- [ ] **Step 5: Commit**

```bash
git add backend/app/models/source.py backend/app/core/database.py backend/app/ingestion/ backend/app/api/v1/sources.py backend/app/api/v1/knowledge.py backend/app/main.py backend/tests/test_ingestion_pipeline.py
git commit -m "fix(ingestion): async session isolation, staged pipeline, embeddings, and hybrid search"
```

---

### Task 4: Audit & Repair Backend Endpoints, Dashboard Stats & Tenant Isolation

**Files:**
- Modify: `backend/app/api/v1/projects.py`
- Modify: `backend/app/api/v1/explore.py`
- Modify: `backend/app/api/v1/quiz.py`
- Modify: `backend/app/api/v1/sessions.py`
- Modify: `backend/app/api/v1/onboarding.py`
- Test: `backend/tests/test_api_audit.py`

**Interfaces:**
- Produces: `GET /api/v1/projects/{project_id}/dashboard` returning `{sources_total, sources_done, sources_processing, sources_error, chunks_total, quizzes_completed, xp_total, level, badges_count, recent_sources}`

- [ ] **Step 1: Write failing tests for dashboard stats & cross-user isolation**

Create `backend/tests/test_api_audit.py` testing:
1. `test_project_dashboard_returns_real_counts`: returns accurate counts for sources, chunks, quizzes, XP, badges.
2. `test_cross_user_isolation_sources_and_projects`: User B cannot list, get, retry, or delete User A's project or source (`403`).
3. `test_pagination_on_sources_and_knowledge`: `limit` and `offset` work cleanly.

- [ ] **Step 2: Run tests to verify they fail**

Run: `.\backend\venv\Scripts\python.exe -m pytest backend\tests\test_api_audit.py -v`
Expected: FAIL on `test_project_dashboard_returns_real_counts`.

- [ ] **Step 3: Implement `/projects/{project_id}/dashboard` and fix any endpoint bugs found during audit**

1. Add `GET /api/v1/projects/{project_id}/dashboard` in `backend/app/api/v1/projects.py` (with `_require_project_member` check).
2. Add `limit`/`offset` pagination to `list_sources` in `sources.py` (default `limit=50, offset=0` preserving array response compatibility).
3. Audit `explore.py`, `quiz.py`, `sessions.py`, `onboarding.py` for missing project membership checks, unhandled exceptions, or N+1 queries and fix any found.

- [ ] **Step 4: Run tests to verify they pass**

Run: `.\backend\venv\Scripts\python.exe -m pytest backend\tests\test_api_audit.py -v`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add backend/app/api/v1/ backend/tests/test_api_audit.py
git commit -m "feat(api): add project dashboard aggregation and verify tenant isolation"
```

---

### Task 5: Frontend Design System & Prototype Landing Page Integration

**Files:**
- Copy assets: `prototype-frontend/public/winter/` -> `frontend/public/winter/`
- Modify: `frontend/app/layout.tsx`
- Modify: `frontend/app/globals.css`
- Modify: `frontend/tailwind.config.ts`
- Create: `frontend/components/landing/Snowfall.tsx`
- Create: `frontend/components/landing/TopNav.tsx`
- Create: `frontend/components/landing/WinterHero.tsx`
- Create: `frontend/components/landing/ScatteredScene.tsx`
- Create: `frontend/components/landing/ConvergenceScene.tsx`
- Create: `frontend/components/landing/UnderstandingScene.tsx`
- Create: `frontend/components/landing/FooterSection.tsx`
- Modify: `frontend/app/page.tsx`

**Interfaces:**
- Consumes: `@clerk/nextjs` (`useAuth` or `SignedIn`/`SignedOut`), `frontend/public/winter/hero/optimized/*.webp`, `frontend/public/winter/footer/snowy-fields.webp`
- Produces: Production SaaS landing page at `/` matching the prototype's visual identity, typography, and interactive storyline, wired to `/sign-in`, `/sign-up`, and `/dashboard`.

- [ ] **Step 1: Copy optimized winter assets from `prototype-frontend/public/winter` to `frontend/public/winter`**

Run:
```powershell
Copy-Item -Path "d:\Icecream\prototype-frontend\public\winter" -Destination "d:\Icecream\frontend\public\winter" -Recurse -Force
```

- [ ] **Step 2: Update `frontend/app/layout.tsx`, `frontend/app/globals.css`, and `frontend/tailwind.config.ts`**

- Configure `Bricolage_Grotesque`, `Plus_Jakarta_Sans`, and `JetBrains_Mono` via `next/font/google` in `layout.tsx`.
- Add the prototype's CSS variables (`--ice-navy: #07194D`, `--ice-royal: #153D8A`, `--ice-arctic: #64C8EF`, `--ice-cyan: #B8EDFF`, `--ice-snow: #F5FCFF`, `--ice-mist: #EDF7FC`, `--ice-aurora: #36D8C4`, `--ice-amber: #FFB84E`, `--ice-violet: #9F8BFF`) and GPU animations (`auroraDrift`, `dashStream`, `prefers-reduced-motion`) to `globals.css` while preserving existing internal app token names so internal pages upgrade seamlessly.

- [ ] **Step 3: Port and refine landing components into `frontend/components/landing/` and `frontend/app/page.tsx`**

- Convert prototype components cleanly to Next.js App Router (`"use client"` where interactive/motion is used, `next/link` for `/sign-in`, `/sign-up`, `/dashboard`, Clerk `<SignedIn>` / `<SignedOut>` in `TopNav` so signed-in users see "Open Workspace" -> `/dashboard`).
- Ensure `prefers-reduced-motion`, keyboard accessibility, and responsive layout on mobile/desktop.

- [ ] **Step 4: Verify TypeScript & Next.js build**

Run: `cd frontend; npx tsc --noEmit`
Expected: 0 TypeScript errors.

- [ ] **Step 5: Commit**

```bash
git add frontend/public/winter frontend/app/layout.tsx frontend/app/globals.css frontend/tailwind.config.ts frontend/components/landing frontend/app/page.tsx
git commit -m "feat(frontend): integrate prototype winter design system and SaaS landing page"
```

---

### Task 6: Redesign Authenticated App Shell, Dashboard & Missing Settings Page

**Files:**
- Modify: `frontend/lib/api.ts`
- Modify: `frontend/app/(app)/layout.tsx`
- Modify: `frontend/components/layout/Sidebar.tsx`
- Modify: `frontend/components/layout/TopBar.tsx`
- Modify: `frontend/app/(app)/dashboard/page.tsx`
- Create: `frontend/app/(app)/settings/page.tsx`

**Interfaces:**
- Consumes: `GET /api/v1/projects/{project_id}/dashboard`, `useApp()` from `@/lib/context`
- Produces: Cohesive Arctic SaaS shell with responsive mobile navigation, live Dashboard metrics & recent sources, and `/settings` workspace/profile page.

- [ ] **Step 1: Add `projects.dashboard(projectId)` and `sources.getStatus(sourceId)` / `sources.reprocess(sourceId)` to `frontend/lib/api.ts`**

- Update `Source` interface with `stage`, `progress_pct`, `stage_detail`, `chunk_count`.
- Add `DashboardStats` interface and `projects.dashboard(projectId)` method.

- [ ] **Step 2: Upgrade `Sidebar.tsx`, `TopBar.tsx`, and `(app)/layout.tsx`**

- Add responsive mobile sidebar toggle drawer so mobile users are not blocked by `ml-60`.
- Add `Settings` link (`/settings`) in `Sidebar.tsx`.
- Align surfaces, borders, typography, and active states with the `#07194D` / `#F5FCFF` / `#153D8A` / `#36D8C4` design system.

- [ ] **Step 3: Wire `(app)/dashboard/page.tsx` to real API data and create `(app)/settings/page.tsx`**

- `dashboard/page.tsx`: fetch `projects.dashboard(projectId)` and render live counts (`Sources Uploaded`, `Quizzes Completed`, `XP Earned`, `Achievements`), recent sources with status badges, and quick actions.
- `settings/page.tsx`: display user profile (from Clerk + `/api/v1/auth/me`), active organization & project details, and workspace creation form.

- [ ] **Step 4: Verify TypeScript**

Run: `cd frontend; npx tsc --noEmit`
Expected: 0 errors.

- [ ] **Step 5: Commit**

```bash
git add frontend/lib/api.ts frontend/app/\(app\)/layout.tsx frontend/components/layout/ frontend/app/\(app\)/dashboard/page.tsx frontend/app/\(app\)/settings/page.tsx
git commit -m "feat(app): redesign app shell, wire live dashboard stats, and add settings page"
```

---

### Task 7: Professional PDF Upload & Real-Time Processing UI

**Files:**
- Modify: `frontend/components/sources/UploadZone.tsx`
- Modify: `frontend/components/sources/SourceList.tsx`
- Modify: `frontend/components/sources/StatusBadge.tsx`

**Interfaces:**
- Consumes: `sources.getUploadUrl`, `sources.completeUpload`, `sources.list`, `sources.retry`, `sources.reprocess`, `sources.delete`
- Produces: Client-side SHA-256 hash computation for duplicate prevention, upload progress bar, multi-stage pipeline stepper (`Queued → Validating → Extracting → Preprocessing → Chunking → Embedding → Indexing → Completed`), real `progress_pct` bar, clear error alerts, and retry/reprocess controls.

- [ ] **Step 1: Upgrade `UploadZone.tsx`**

- Validate file extension, size (`<= 25 MB`), and compute SHA-256 (`crypto.subtle.digest`) before calling `getUploadUrl`.
- Show upload progress (`0–100%`) and clear inline error messages (including `409` duplicate file notice) without silent failures.

- [ ] **Step 2: Upgrade `StatusBadge.tsx` and `SourceList.tsx`**

- Render actual backend `stage` and `progress_pct` for any active source (`queued`, `validating`, `extracting`, `preprocessing`, `chunking`, `embedding`, `indexing`).
- Poll every 2s while any source is `pending` or `processing`; stop polling as soon as all sources reach `done` or `error`.
- Surface retry/reprocess/delete errors via an inline alert banner instead of `catch {}`.

- [ ] **Step 3: Verify TypeScript**

Run: `cd frontend; npx tsc --noEmit`
Expected: 0 errors.

- [ ] **Step 5: Commit**

```bash
git add frontend/components/sources/
git commit -m "feat(sources): real-time pipeline stage UI, progress tracking, and error surfacing"
```

---

### Task 8: Full Feature Audit, Production Build & End-to-End Verification

**Files:**
- Audit & fix as needed: `frontend/app/(app)/learn/page.tsx`, `frontend/app/(app)/explore/*`, `frontend/app/(app)/journey/page.tsx`, `backend/.env.example`, `frontend/next.config.ts`

- [ ] **Step 1: Audit remaining `(app)` pages (`learn`, `explore/*`, `journey`) for silent `.catch(() => {})` or broken states**

Fix any silent error swallowing or missing loading/empty states.

- [ ] **Step 2: Run full backend test suite**

Run: `.\backend\venv\Scripts\python.exe -m pytest backend\tests\ -v`
Expected: All tests PASS.

- [ ] **Step 3: Run frontend lint and production build**

Run: `cd frontend; npm run lint; npm run build`
Expected: `npm run lint` and `npm run build` succeed with 0 errors.

- [ ] **Step 4: Live integration smoke test (Backend + Frontend)**

Start FastAPI + Next.js, verify `/health`, upload a test PDF via API/UI, observe stage transitions to `completed`, run hybrid search, generate a quiz, and verify zero server/console errors.

- [ ] **Step 5: Commit final polish**

```bash
git add -A
git commit -m "chore: production readiness verification and polish"
```

