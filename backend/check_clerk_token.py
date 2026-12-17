"""
Run this script passing a Clerk token to debug JWT verification.
Usage: python check_clerk_token.py <token>
"""
import sys
sys.path.insert(0, '.')

if len(sys.argv) < 2:
    print("Usage: python check_clerk_token.py <token>")
    sys.exit(1)

token = sys.argv[1]

# Step 1: Decode header
from jose import jwt
try:
    header = jwt.get_unverified_header(token)
    print(f"Header: {header}")
except Exception as e:
    print(f"Header decode failed: {e}")
    sys.exit(1)

# Step 2: Decode claims (no verification)
try:
    claims = jwt.decode(token, options={"verify_signature": False, "verify_aud": False, "verify_exp": False})
    print(f"Claims: sub={claims.get('sub')} iss={claims.get('iss')} exp={claims.get('exp')} azp={claims.get('azp')}")
except Exception as e:
    print(f"Claims decode failed: {e}")

# Step 3: Try JWKS fetch
import httpx
from app.core.config import get_settings
s = get_settings()
print(f"\nCLERK_JWKS_URL: {s.clerk_jwks_url}")
print(f"APP_ENV: {s.app_env}")

try:
    r = httpx.get(s.clerk_jwks_url, timeout=5)
    print(f"JWKS fetch: {r.status_code}")
    if r.status_code == 200:
        keys = r.json().get("keys", [])
        print(f"Keys in JWKS: {[k.get('kid') for k in keys]}")
except Exception as e:
    print(f"JWKS fetch failed: {e}")

# Step 4: Try dev-mode decode
print("\nTrying dev-mode decode...")
try:
    from app.core.security import decode_access_token
    sub = decode_access_token(token)
    print(f"SUCCESS: sub={sub}")
except Exception as e:
    print(f"FAILED: {e}")
