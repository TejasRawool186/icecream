import sys
sys.path.insert(0, '.')
from app.main import app
from fastapi.routing import APIRoute
for r in app.routes:
    if isinstance(r, APIRoute):
        methods = sorted(r.methods or [])
        print(f"{','.join(methods):10} {r.path}")
