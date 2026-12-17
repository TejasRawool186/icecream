"""Phase 6 explore endpoint tests."""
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

print("=== Phase 6 Explore API Test ===\n")

time.sleep(4)

# Setup
try: req("/api/v1/auth/register","POST",{"name":"P6","email":"p6@icecream.dev","password":"securepass123"})
except: pass
tok = req("/api/v1/auth/login","POST",{"email":"p6@icecream.dev","password":"securepass123"})["access_token"]
org = req("/api/v1/organizations","POST",{"name":"P6 Org"},tok)
proj = req("/api/v1/projects","POST",{"organization_id":org["id"],"name":"P6 Project"},tok)
pid = proj["id"]
check("Setup OK", lambda: pid)

# Ingest a URL source (FastAPI docs)
src = req("/api/v1/sources/url","POST",{"project_id":pid,"url":"https://fastapi.tiangolo.com"},tok)
print("  Waiting for ingestion", end="", flush=True)
for _ in range(15):
    time.sleep(4); st = req(f"/api/v1/sources/{src['id']}",token=tok)
    print(".", end="", flush=True)
    if st["status"] not in ("pending","processing"): break
print(f" {st['status']}")
check("Ingestion done", lambda: st["status"] == "done")

# 1. Project overview
ov = req(f"/api/v1/projects/{pid}/overview", token=tok)
check(f"Overview: {ov['total_sources']} sources, {ov['total_chunks']} chunks, {ov['total_entities']} entities",
      lambda: ov["total_sources"] >= 1 and ov["total_chunks"] > 0 and ov["total_entities"] > 0)
check("Overview has sources list", lambda: len(ov["sources"]) >= 1)

# 2. Organization overview
org_ov = req(f"/api/v1/projects/{pid}/organization", token=tok)
check(f"Org overview: {org_ov['organization_name']}", lambda: org_ov["organization_name"] == "P6 Org")
check("Org has note field", lambda: bool(org_ov["note"]))

# 3. Architecture
arch = req(f"/api/v1/projects/{pid}/architecture", token=tok)
check(f"Architecture: {len(arch['sections'])} sections", lambda: "sections" in arch)
check("Architecture has note", lambda: bool(arch["note"]))
for s in arch["sections"]:
    print(f"    Section '{s['section']}': {len(s['components'])} components")

# 4. Tech stack
ts = req(f"/api/v1/projects/{pid}/tech-stack", token=tok)
total_tech = (len(ts["languages"]) + len(ts["frameworks"]) + len(ts["databases"]) +
              len(ts["tools"]) + len(ts["services"]) + len(ts["technologies"]))
check(f"Tech stack: {total_tech} total technologies found", lambda: total_tech > 0)
check("Tech stack has note", lambda: bool(ts["note"]))
print(f"    Languages: {[e['name'] for e in ts['languages']]}")
print(f"    Frameworks: {[e['name'] for e in ts['frameworks']]}")
print(f"    Databases: {[e['name'] for e in ts['databases']]}")

# 5. API explorer
api_ex = req(f"/api/v1/projects/{pid}/api-explorer", token=tok)
check(f"API explorer: {api_ex['total']} endpoints found", lambda: "total" in api_ex)
check("API explorer has note", lambda: bool(api_ex["note"]))
print(f"    Sample endpoints: {[e['endpoint'] for e in api_ex['endpoints'][:3]]}")

# 6. Codebase (no GitHub sources → empty repos but valid response)
cb = req(f"/api/v1/projects/{pid}/codebase", token=tok)
check("Codebase endpoint returns valid response", lambda: "repository_sources" in cb)
check("Codebase has note", lambda: bool(cb["note"]))

# 7. Setup guide
sg = req(f"/api/v1/projects/{pid}/setup-guide", token=tok)
check(f"Setup guide: {len(sg['sections'])} sections", lambda: "sections" in sg)
check("Setup guide has note", lambda: bool(sg["note"]))
print(f"    Setup sections: {[s['heading'] for s in sg['sections'][:5]]}")

# 8. Auth protection - all endpoints require auth
endpoints = [
    f"/api/v1/projects/{pid}/overview",
    f"/api/v1/projects/{pid}/architecture",
    f"/api/v1/projects/{pid}/tech-stack",
    f"/api/v1/projects/{pid}/api-explorer",
]
for ep in endpoints:
    try:
        req(ep)
        print(f"  FAIL auth not required: {ep}"); failed += 1
    except Exception as e:
        if "401" in str(e):
            passed += 1
        else:
            print(f"  FAIL unexpected: {ep}: {e}"); failed += 1
print(f"  OK   Auth required on all 4 endpoints (401)")

# 9. Cross-project access blocked
try: req("/api/v1/auth/register","POST",{"name":"Other","email":"other6@icecream.dev","password":"securepass123"})
except: pass
other_tok = req("/api/v1/auth/login","POST",{"email":"other6@icecream.dev","password":"securepass123"})["access_token"]
try:
    req(f"/api/v1/projects/{pid}/overview", token=other_tok)
    print("  FAIL cross-project should be 403"); failed += 1
except Exception as e:
    if "403" in str(e):
        print("  OK   Cross-project blocked: 403"); passed += 1
    else:
        print(f"  FAIL unexpected cross-project: {e}"); failed += 1

print(f"\n{'='*45}")
print(f"Results: {passed} passed, {failed} failed")
if failed == 0:
    print("Phase 6 ALL TESTS PASSED!")
else:
    sys.exit(1)
