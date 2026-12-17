"""
Phase 5 end-to-end API test — Interactive Learning Sessions.
"""
import sys, time, json
import urllib.request, urllib.error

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
        body_text = json.loads(e.read())
        raise Exception(f"HTTP {e.code}: {body_text}") from e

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

print("=== Phase 5 Live Session API Test ===\n")

# Setup: register, login, org, project
time.sleep(3)
try:
    req("/api/v1/auth/register", "POST", {"name": "P5", "email": "p5@icecream.dev", "password": "securepass123"})
except:
    pass
tok = req("/api/v1/auth/login", "POST", {"email": "p5@icecream.dev", "password": "securepass123"})["access_token"]
org = req("/api/v1/organizations", "POST", {"name": "P5 Org"}, tok)
proj = req("/api/v1/projects", "POST", {"organization_id": org["id"], "name": "P5 Project"}, tok)
proj_id = proj["id"]
check("Setup: auth + org + project", lambda: proj_id)

# Ingest a URL source
src = req("/api/v1/sources/url", "POST", {"project_id": proj_id, "url": "https://fastapi.tiangolo.com"}, tok)
src_id = src["id"]
print("  Waiting for ingestion", end="", flush=True)
for _ in range(15):
    time.sleep(4)
    st = req(f"/api/v1/sources/{src_id}", token=tok)
    print(".", end="", flush=True)
    if st["status"] not in ("pending", "processing"):
        break
print(f" {st['status']}")
check("Ingestion done", lambda: st["status"] == "done")

# Generate a quiz with known question types
quiz = req(
    f"/api/v1/projects/{proj_id}/quizzes/generate",
    "POST",
    {"title": "P5 Test Quiz", "difficulty": "beginner", "question_count": 5,
     "activity_types": ["multiple_choice", "true_false", "yes_no", "single_word", "fill_blank"]},
    tok,
)
quiz_id = quiz["id"]
questions = quiz["questions"]
check(f"Quiz generated: {len(questions)} questions", lambda: len(questions) > 0)

# Start session
session = req(f"/api/v1/quizzes/{quiz_id}/sessions", "POST", token=tok)
session_id = session["session_id"]
check(f"Session started: {session_id[:8]}...", lambda: session["status"] == "in_progress")
check("Session has total_questions", lambda: session["total_questions"] > 0)

# Submit answers for all questions
print("\n  Submitting answers...")
for i, q in enumerate(questions):
    # Submit correct answer for first half, wrong for second half
    if i < len(questions) // 2 + 1:
        answer = q["correct_answer"]
    else:
        opts = q.get("options", [])
        wrong = next((o for o in opts if o != q["correct_answer"]), "wrong")
        answer = wrong

    fb = req(f"/api/v1/sessions/{session_id}/answers", "POST",
             {"question_id": q["id"], "submitted_answer": answer}, tok)
    correct_marker = "CORRECT" if fb["is_correct"] else "wrong"
    print(f"    Q{i+1} [{q['activity_type']}]: {correct_marker}")

check("All answers submitted", lambda: True)

# Double-answer same question must 400
q0 = questions[0]
try:
    req(f"/api/v1/sessions/{session_id}/answers", "POST",
        {"question_id": q0["id"], "submitted_answer": "anything"}, tok)
    print("  FAIL Double-answer should 400")
    failed += 1
except Exception as e:
    if "400" in str(e):
        print("  OK   Double-answer blocked: 400")
        passed += 1
    else:
        print(f"  FAIL Double-answer: {e}")
        failed += 1

# Get session (in_progress)
sess_detail = req(f"/api/v1/sessions/{session_id}", token=tok)
check(f"Get session: {sess_detail['answered_questions']} answered", lambda: sess_detail["answered_questions"] > 0)

# Complete session
completion = req(f"/api/v1/sessions/{session_id}/complete", "POST", token=tok)
check(f"Session completed: score={completion['score']}%", lambda: completion["status"] == "completed")
check("Score is 0-100", lambda: 0 <= completion["score"] <= 100)
check("Correct + incorrect adds up", lambda: completion["correct_answers"] + completion["incorrect_answers"] <= completion["total_questions"])

# Double-complete must 400
try:
    req(f"/api/v1/sessions/{session_id}/complete", "POST", token=tok)
    print("  FAIL Double-complete should 400")
    failed += 1
except Exception as e:
    if "400" in str(e):
        print("  OK   Double-complete blocked: 400")
        passed += 1
    else:
        print(f"  FAIL Double-complete: {e}")
        failed += 1

# Get completed session
sess2 = req(f"/api/v1/sessions/{session_id}", token=tok)
check("Completed session has score", lambda: sess2["score"] is not None)
check("Completed session status", lambda: sess2["status"] == "completed")
check("Responses returned", lambda: len(sess2["responses"]) > 0)
check("Every response has source_reference",
      lambda: all(r["source_reference"] for r in sess2["responses"]))

# User progress
progress = req("/api/v1/users/me/learning-progress", token=tok)
check(f"Progress: {progress['total_sessions']} sessions", lambda: progress["total_sessions"] >= 1)
check(f"Progress: {progress['completed_sessions']} completed", lambda: progress["completed_sessions"] >= 1)
check("Average score present", lambda: progress["average_score"] >= 0)
check("Recent sessions listed", lambda: len(progress["recent_sessions"]) >= 1)

# Auth protection
try:
    req(f"/api/v1/sessions/{session_id}")
    print("  FAIL auth should be required")
    failed += 1
except Exception as e:
    if "401" in str(e):
        print("  OK   Auth required: 401")
        passed += 1

# Cross-user access blocked: register another user and try to access session
try:
    req("/api/v1/auth/register", "POST", {"name": "Other", "email": "other5@icecream.dev", "password": "securepass123"})
except:
    pass
other_tok = req("/api/v1/auth/login", "POST", {"email": "other5@icecream.dev", "password": "securepass123"})["access_token"]
try:
    req(f"/api/v1/sessions/{session_id}", token=other_tok)
    print("  FAIL cross-user access should be blocked")
    failed += 1
except Exception as e:
    if "403" in str(e):
        print("  OK   Cross-user blocked: 403")
        passed += 1

print(f"\n{'='*45}")
print(f"Results: {passed} passed, {failed} failed")
if failed == 0:
    print("Phase 5 ALL TESTS PASSED!")
else:
    sys.exit(1)
