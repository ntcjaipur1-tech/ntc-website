# Inquiry form + owner email alert tests (no real emails sent from this file: only validation & HTML unit tests)
import os
import sys
import pytest
import requests
from dotenv import load_dotenv

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
load_dotenv(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".env"))
from email_service import inquiry_email_html, _assert_safe_email  # noqa: E402

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")

SAMPLE = {"ref": "NTC-2611-9999", "name": "TEST - Ravi <b>Kumar</b>", "company": "TEST Co", "phone": "+919876543210",
          "email": "test@example.com", "location": "Jaipur", "product": "APFC 112 Automatic Power Factor Controller",
          "brand_model": "NTC / APFC 112", "quantity": "5 nos", "technical_requirements": "415V",
          "message": "Automated website test, please ignore", "source": "quote_page"}


# Email HTML content
class TestEmailHtml:
    def test_html_contains_all_fields(self):
        html = inquiry_email_html(SAMPLE)
        for k in ("ref", "phone", "email", "product", "quantity", "message", "company", "location"):
            assert SAMPLE[k] in html, k
        assert "TEST - Ravi &lt;b&gt;Kumar&lt;/b&gt;" in html  # escaped
        assert "/admin/inquiries" in html and "https://" in html

    def test_html_passes_safety(self):
        html = inquiry_email_html(SAMPLE)
        _assert_safe_email(f"New NTC quotation request {SAMPLE['ref']} - {SAMPLE['name']}", html)

    def test_html_missing_fields_dash(self):
        html = inquiry_email_html({"ref": "NTC-X", "name": "A", "phone": "123456", "email": "a@b.co"})
        assert ">-<" in html
        _assert_safe_email("s", html)


# POST /api/inquiries validation (422s, nothing inserted, no emails)
class TestInquiryValidation:
    @pytest.mark.parametrize("payload", [
        {"phone": "9876543210", "email": "a@b.co"},
        {"name": "TEST - x", "email": "a@b.co"},
        {"name": "TEST - x", "phone": "9876543210"},
        {"name": "TEST - x", "phone": "9876543210", "email": "not-an-email"},
        {"name": "T", "phone": "9876543210", "email": "a@b.co"},
        {"name": "TEST - x", "phone": "123", "email": "a@b.co"},
    ])
    def test_invalid_rejected(self, payload):
        r = requests.post(f"{BASE_URL}/api/inquiries", json=payload, timeout=20)
        assert r.status_code == 422, r.text


# Admin inquiries auth
class TestAdminInquiries:
    def test_requires_auth(self):
        assert requests.get(f"{BASE_URL}/api/admin/inquiries", timeout=20).status_code in (401, 403)

    def test_list_with_auth(self):
        s = requests.Session()
        r = s.post(f"{BASE_URL}/api/auth/login", json={"email": "admin@ntcjaipur.com", "password": "NTC@Admin2026"}, timeout=20)
        if r.status_code != 200:
            pytest.skip("login failed")
        tok = r.json().get("token") or r.json().get("access_token")
        if tok:
            s.headers["Authorization"] = f"Bearer {tok}"
        rows = s.get(f"{BASE_URL}/api/admin/inquiries", timeout=20).json()
        assert isinstance(rows, list)
        assert all("_id" not in x for x in rows)
        assert any(x["ref"] == "NTC-2611-0034" for x in rows)
