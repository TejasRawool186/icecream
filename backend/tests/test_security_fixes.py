"""Security tests for JWT verification, local upload auth, path traversal, and limits."""

import base64
import os
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

from jose import JWTError, jwt
from starlette.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core import security  # noqa: E402
from app.main import app  # noqa: E402


class SecurityFixesTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_local_upload_rejects_missing_signature(self):
        key = "orgs/o1/projects/p1/sources/s1/test.pdf"
        encoded = base64.urlsafe_b64encode(key.encode()).decode()
        resp = self.client.put(
            f"/api/v1/local-upload/{encoded}",
            content=b"%PDF-1.4\n%test",
        )
        self.assertIn(resp.status_code, (401, 403))

    def test_local_upload_rejects_path_traversal(self):
        key = "../../etc/passwd"
        encoded = base64.urlsafe_b64encode(key.encode()).decode()
        token = security.sign_local_upload_token(key)
        resp = self.client.put(
            f"/api/v1/local-upload/{encoded}?token={token}",
            content=b"bad",
        )
        self.assertEqual(resp.status_code, 400)

    def test_local_upload_rejects_oversized_payload(self):
        key = "orgs/o1/projects/p1/sources/s1/big.pdf"
        encoded = base64.urlsafe_b64encode(key.encode()).decode()
        token = security.sign_local_upload_token(key)
        with patch.object(security.settings, "max_upload_size_mb", 1):
            # Also patch app.main.settings if needed
            import app.main as main_mod
            with patch.object(main_mod.settings, "max_upload_size_mb", 1):
                resp = self.client.put(
                    f"/api/v1/local-upload/{encoded}?token={token}",
                    content=b"%PDF-" + (b"0" * (1024 * 1024 + 10)),
                )
        self.assertEqual(resp.status_code, 413)

    def test_local_upload_rejects_invalid_pdf_magic_bytes(self):
        key = "orgs/o1/projects/p1/sources/s1/fake.pdf"
        encoded = base64.urlsafe_b64encode(key.encode()).decode()
        token = security.sign_local_upload_token(key)
        resp = self.client.put(
            f"/api/v1/local-upload/{encoded}?token={token}",
            content=b"<html>not a pdf</html>",
        )
        self.assertEqual(resp.status_code, 400)

    def test_verify_clerk_token_rejects_invalid_when_jwks_configured(self):
        fake_jwks = {
            "keys": [
                {
                    "kty": "RSA",
                    "kid": "test-kid",
                    "use": "sig",
                    "n": "xGOr-H7A-PW_f3z8z2s5u9xGOr-H7A-PW_f3z8z2s5u9",
                    "e": "AQAB",
                }
            ]
        }
        fake_token = jwt.encode(
            {"sub": "user_attacker"},
            "wrong-secret",
            algorithm="HS256",
            headers={"kid": "test-kid"},
        )
        with patch.object(security, "_get_jwks", return_value=fake_jwks):
            with patch.object(security.settings, "app_env", "development"):
                with self.assertRaises(JWTError):
                    security.verify_clerk_token(fake_token)


if __name__ == "__main__":
    unittest.main()

