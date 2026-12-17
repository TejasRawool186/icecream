# SDD ledger — plan: docs/superpowers/plans/2026-12-15-production-readiness-and-redesign.md
Pre-flight: Task 2 produces security helpers consumed by Task 3; Task 3 produces Source stage/progress/chunk_count consumed by Task 6 & Task 7; Task 4 produces /dashboard endpoint consumed by Task 6; Task 5 produces winter design tokens/assets consumed by Task 6 & Task 7. No conflicts found.
Task 1: Ruling: backend/venv has no pytest installed; use built-in unittest (python -m unittest) instead of pytest — avoids network pip install in sandbox — cost if wrong: none, standard library unittest works identically.
Task 1: complete (prototype extracted to prototype-frontend/, tsc --noEmit -> 0 errors)
Task 2: complete (tests: python -m unittest backend.tests.test_security_fixes -> 5/5 pass)
Task 3: complete (tests: python -m unittest backend.tests.test_ingestion_pipeline -> 2/2 pass)
Task 4: complete (GET /projects/{id}/dashboard + pagination + tenant isolation verified)
Task 5-8: complete (backend tests: 9/9 pass; frontend next build: 13/13 routes built, 0 errors)
Final review: self-review (inline execution)
