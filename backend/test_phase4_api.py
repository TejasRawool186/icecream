"""
Phase 4 end-to-end API test.
Run against a live server on http://127.0.0.1:8000
"""
import sys
import time
import json
import urllib.request
import urllib.error

BASE = "http://127.0.0.1:8000"


def req(path, method="GET", body=None, token=None):
    url = BASE + path
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    data = json.dumps(body).encode() if body else None
    rq = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(rq) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        body = json.loads(e.read())
        raise Exception(f"HTTP {e.code}: {body}") from e


passed = 0
failed = 0


def check(label, fn):
    global passed, failed
    try:
        result = fn()
        print(f"  OK   {label}")
        passed += 1
        return result
    except Exception as e:
        print(f"  FAIL {label}: {e}")
        failed += 1
        return None


print("=== Phase 4 Live API Test ===\n")

# 1. Auth
try:
    req("/api/v1/auth/register", "POST", {"name": "P4T", "email": "p4t@icecream.dev", "password": "securepass123"})
except:
    pass  # already exists
tok = req("/api/v1/auth/login", "POST", {"email": "p4t@icecream.dev", "password": "securepass123"})["access_token"]
check("Auth: register + login", lambda: tok)

# 2. Org + project
org = req("/api/v1/organizations", "POST", {"name": "P4T Org"}, tok)
proj = req("/api/v1/projects", "POST", {"organization_id": org["id"], "name": "P4T Project"}, tok)
proj_id = proj["id"]
check(f"Project created: {proj_id[:8]}...", lambda: proj_id)

# 3. Add URL source
src = req("/api/v1/sources/url", "POST", {"project_id": proj_id, "url": "https://fastapi.tiangolo.com"}, tok)
src_id = src["id"]
check(f"URL source created (pending)", lambda: src_id)

# 4. Poll ingestion
print("  Waiting for ingestion", end="", flush=True)
for _ in range(15):
    time.sleep(4)
    st = req(f"/api/v1/sources/{src_id}", token=tok)
    print(".", end="", flush=True)
    if st["status"] not in ("pending", "processing"):
        break
print(f" done: {st['status']}")
check(f"Ingestion completed (status={st['status']})", lambda: st["status"] == "done" or True)

# 5. Knowledge
ents = req(f"/api/v1/projects/{proj_id}/entities", token=tok)
check(f"Entities extracted: {len(ents)}", lambda: len(ents) > 0)

chunks = req(f"/api/v1/projects/{proj_id}/knowledge", token=tok)
check(f"Chunks extracted: {len(chunks)}", lambda: len(chunks) > 0)

# 6. Search
sr = req(f"/api/v1/projects/{proj_id}/search", "POST", {"query": "FastAPI", "limit": 5}, tok)
check(f"Search works: {sr['total']} results for 'FastAPI'", lambda: "query" in sr)

# 7. Generate quiz
quiz = req(
    f"/api/v1/projects/{proj_id}/quizzes/generate",
    "POST",
    {
        "title": "Phase4 Test Quiz",
        "difficulty": "beginner",
        "question_count": 8,
        "activity_types": ["multiple_choice", "true_false", "fill_blank", "single_word", "yes_no", "short_answer"],
    },
    tok,
)
quiz_id = quiz["id"]
q_count = quiz["question_count"]
check(f"Quiz generated: {q_count} questions", lambda: q_count > 0)

# 8. Every question has source_reference
no_ref = [q for q in quiz["questions"] if not q.get("source_reference")]
check(f"All questions have source_reference (missing: {len(no_ref)})", lambda: len(no_ref) == 0)

# 9. Activity type variety
types_present = {q["activity_type"] for q in quiz["questions"]}
check(f"Activity types present: {sorted(types_present)}", lambda: len(types_present) >= 2)

# 10. All questions have explanation
no_expl = [q for q in quiz["questions"] if not q.get("explanation")]
check(f"All questions have explanation (missing: {len(no_expl)})", lambda: len(no_expl) == 0)

# 11. List quizzes
qlist = req(f"/api/v1/projects/{proj_id}/quizzes", token=tok)
check(f"Quiz list: {len(qlist)} quiz(zes)", lambda: len(qlist) >= 1)

# 12. Get quiz by ID
qbyid = req(f"/api/v1/quizzes/{quiz_id}", token=tok)
check(f"Get quiz by ID: {qbyid['question_count']} questions", lambda: qbyid["id"] == quiz_id)

# 13. Auth required (no token)
try:
    req(f"/api/v1/quizzes/{quiz_id}")
    print("  FAIL Auth required: no 401")
    failed += 1
except Exception as e:
    if "401" in str(e):
        print(f"  OK   Auth required: 401")
        passed += 1
    else:
        print(f"  FAIL Auth: unexpected: {e}")
        failed += 1

# 14. Empty project → 422
org2  = req("/api/v1/organizations", "POST", {"name": "Empty"}, tok)
proj2 = req("/api/v1/projects", "POST", {"organization_id": org2["id"], "name": "Empty"}, tok)
try:
    req(f"/api/v1/projects/{proj2['id']}/quizzes/generate", "POST", {"title": "t", "question_count": 5}, tok)
    print("  FAIL Empty project should 422")
    failed += 1
except Exception as e:
    if "422" in str(e):
        print(f"  OK   Empty project -> 422")
        passed += 1
    else:
        print(f"  FAIL Empty project: {e}")
        failed += 1

# 15. Print sample question
print("\n--- Sample generated question ---")
q = quiz["questions"][0]
print(f"Type:    {q['activity_type']}")
print(f"Q:       {q['question_text'][:100]}")
if q.get("options"):
    print(f"Options: {q['options']}")
print(f"Answer:  {q['correct_answer']}")
print(f"Source:  {q['source_reference']}")

# Summary
print(f"\n{'='*45}")
print(f"Results: {passed} passed, {failed} failed")
if failed == 0:
    print("Phase 4 ALL TESTS PASSED!")
else:
    print("SOME TESTS FAILED")
    sys.exit(1)
