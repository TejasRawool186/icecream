"""Phase 7 onboarding + gamification API test."""
import sys, time, json
import urllib.request, urllib.error

BASE = "http://127.0.0.1:8000"

def req(path, method="GET", body=None, token=None):
    url = BASE + path
    headers = {"Content-Type": "application/json"}
    if token: headers["Authorization"] = f"Bearer {token}"
    data = json.dumps(body).encode() if body else None
    rq = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(rq) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        raise Exception(f"HTTP {e.code}: {json.loads(e.read())}") from e

passed = 0; failed = 0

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

print("=== Phase 7 Onboarding + Gamification API Test ===\n")
time.sleep(4)

# Setup
try: req("/api/v1/auth/register","POST",{"name":"P7","email":"p7@icecream.dev","password":"securepass123"})
except: pass
tok = req("/api/v1/auth/login","POST",{"email":"p7@icecream.dev","password":"securepass123"})["access_token"]
org = req("/api/v1/organizations","POST",{"name":"P7 Org"},tok)
proj = req("/api/v1/projects","POST",{"organization_id":org["id"],"name":"P7 Project"},tok)
pid = proj["id"]
check("Setup OK", lambda: pid)

# 1. XP starts at 0
xp = req(f"/api/v1/projects/{pid}/xp", token=tok)
check(f"Initial XP=0 level={xp['level']} ({xp['level_label']})",
      lambda: xp["total_xp"] == 0 and xp["level"] == 1)
check("No badges initially", lambda: len(xp["badges"]) == 0)

# 2. Create onboarding journey (general)
journey = req(f"/api/v1/projects/{pid}/journeys","POST",{"name":"My Onboarding","target_role":"general"},tok)
jid = journey["id"]
check(f"Journey created: {journey['total_stages']} stages", lambda: journey["total_stages"] == 10)
check("Journey 0% complete", lambda: journey["progress_percentage"] == 0.0)
check("First stage available", lambda: journey["stages"][0]["status"] == "available")
check("Rest locked", lambda: all(s["status"] == "locked" for s in journey["stages"][1:]))

# 3. List journeys
journeys = req(f"/api/v1/projects/{pid}/journeys", token=tok)
check(f"Journeys list: {len(journeys)}", lambda: len(journeys) == 1)

# 4. Get journey by ID
j_detail = req(f"/api/v1/journeys/{jid}", token=tok)
check("Get journey by ID", lambda: j_detail["id"] == jid)

# 5. Mark first stage complete
j_prog = req(f"/api/v1/journeys/{jid}/progress","POST",{"stage_id":"welcome"},tok)
check("Stage marked complete", lambda: j_prog["completed_stages"] == 1)
check("Second stage now available", lambda: j_prog["stages"][1]["status"] == "available")
check("First stage done", lambda: j_prog["stages"][0]["status"] == "completed")

# 6. XP increased after stage
xp2 = req(f"/api/v1/projects/{pid}/xp", token=tok)
check(f"XP after stage: {xp2['total_xp']}", lambda: xp2["total_xp"] == 15)

# 7. Complete 5 stages to reach 50%
for stage_id in ["organisation","product","architecture","codebase"]:
    req(f"/api/v1/journeys/{jid}/progress","POST",{"stage_id":stage_id},tok)

j_half = req(f"/api/v1/journeys/{jid}", token=tok)
check(f"50% progress: {j_half['progress_percentage']}%",
      lambda: j_half["progress_percentage"] == 50.0)

# 8. HALF_WAY badge awarded
xp3 = req(f"/api/v1/projects/{pid}/xp", token=tok)
badge_ids = [b["id"] for b in xp3["badges"]]
check(f"HALF_WAY badge awarded", lambda: "HALF_WAY" in badge_ids)
check(f"XP after 5 stages: {xp3['total_xp']}", lambda: xp3["total_xp"] == 75)

# 9. Ingest source + generate quiz + complete session to earn FIRST_QUIZ badge
src = req("/api/v1/sources/url","POST",{"project_id":pid,"url":"https://fastapi.tiangolo.com"},tok)
print("  Waiting for ingestion", end="", flush=True)
for _ in range(15):
    time.sleep(4); st = req(f"/api/v1/sources/{src['id']}",token=tok)
    print(".", end="", flush=True)
    if st["status"] not in ("pending","processing"): break
print(f" {st['status']}")
check("Ingestion done", lambda: st["status"] == "done")

quiz = req(f"/api/v1/projects/{pid}/quizzes/generate","POST",
           {"title":"P7 Quiz","question_count":3,"activity_types":["multiple_choice","yes_no","true_false"]},tok)
session = req(f"/api/v1/quizzes/{quiz['id']}/sessions","POST",token=tok)
sid = session["session_id"]

# Submit all answers correctly
for q in quiz["questions"]:
    req(f"/api/v1/sessions/{sid}/answers","POST",
        {"question_id":q["id"],"submitted_answer":q["correct_answer"]},tok)

completion = req(f"/api/v1/sessions/{sid}/complete","POST",token=tok)
check(f"Session score: {completion['score']}%", lambda: completion["score"] == 100.0)

# 10. FIRST_QUIZ + PERFECT_SCORE badges
xp4 = req(f"/api/v1/projects/{pid}/xp", token=tok)
badge_ids4 = [b["id"] for b in xp4["badges"]]
check("FIRST_QUIZ badge", lambda: "FIRST_QUIZ" in badge_ids4)
check("PERFECT_SCORE badge", lambda: "PERFECT_SCORE" in badge_ids4)
check(f"XP increased for quiz completion: {xp4['total_xp']}", lambda: xp4["total_xp"] > 75)
print(f"    XP: {xp4['total_xp']} | Level: {xp4['level']} ({xp4['level_label']})")
print(f"    Badges: {[b['label'] for b in xp4['badges']]}")

# 11. Auth protection
try:
    req(f"/api/v1/projects/{pid}/xp")
    print("  FAIL auth required"); failed += 1
except Exception as e:
    if "401" in str(e):
        print("  OK   Auth required: 401"); passed += 1

# 12. Cross-user journey access blocked
try: req("/api/v1/auth/register","POST",{"name":"O7","email":"o7@icecream.dev","password":"securepass123"})
except: pass
other_tok = req("/api/v1/auth/login","POST",{"email":"o7@icecream.dev","password":"securepass123"})["access_token"]
try:
    req(f"/api/v1/journeys/{jid}", token=other_tok)
    print("  FAIL cross-user blocked"); failed += 1
except Exception as e:
    if "403" in str(e):
        print("  OK   Cross-user journey 403"); passed += 1

# 13. Invalid stage ID
try:
    req(f"/api/v1/journeys/{jid}/progress","POST",{"stage_id":"nonexistent"},tok)
    print("  FAIL bad stage should 400"); failed += 1
except Exception as e:
    if "400" in str(e):
        print("  OK   Bad stage ID -> 400"); passed += 1

# 14. PM journey has fewer stages
pm_j = req(f"/api/v1/projects/{pid}/journeys","POST",{"name":"PM Journey","target_role":"product_manager"},tok)
check(f"PM journey: {pm_j['total_stages']} stages (less than 10)",
      lambda: pm_j["total_stages"] < 10)

print(f"\n{'='*48}")
print(f"Results: {passed} passed, {failed} failed")
if failed == 0:
    print("Phase 7 ALL TESTS PASSED!")
else:
    sys.exit(1)
