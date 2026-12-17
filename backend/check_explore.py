import sys
sys.path.insert(0, '.')
from app.api.v1.explore import router
from fastapi.routing import APIRoute
routes = [r for r in router.routes if isinstance(r, APIRoute)]
print(f"Explore router: {len(routes)} routes")
for r in routes:
    print(f"  {','.join(sorted(r.methods or []))} {r.path}")
print("Explore import OK")
