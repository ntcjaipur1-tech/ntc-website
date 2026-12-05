# Iteration 12: email verification, lockout XFF fix, forgot-password cap, logout header, document auth, reset-token edge case
import os
import uuid
import secrets
from datetime import datetime, timezone, timedelta

import pytest
import requests
from pymongo import MongoClient

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL")
if not BASE_URL:
    for line in open("/app/frontend/.env"):
        if line.startswith("REACT_APP_BACKEND_URL="):
            BASE_URL = line.split("=", 1)[1].strip()
BASE_URL = BASE_URL.rstrip("/")
API = f"{BASE_URL}/api"
ORIGIN = BASE_URL


def _env(key):
    for line in open("/app/backend/.env"):
        if line.startswith(key + "="):
            return line.split("=", 1)[1].strip().strip('"')


db = MongoClient(_env("MONGO_URL"))[_env("DB_NAME")]
RUN = uuid.uuid4().hex[:8]
CREATED_EMAILS = []
CREATED_FILES = []


def rand_ip():
    return ".".join(str(secrets.randbelow(250) + 1) for _ in range(4))


def register(email, name="TEST Verify User", pw="Secret#123"):
    s = requests.Session()
    r = s.post(f"{API}/customer/register", json={"name": name, "email": email, "password": pw, "origin": ORIGIN},
               headers={"X-Forwarded-For": rand_ip()})
    CREATED_EMAILS.append(email)
    return s, r


@pytest.fixture(scope="session")
def admin_token():
    r = requests.post(f"{API}/auth/login", json={"email": "admin@ntcjaipur.com", "password": "NTC@Admin2026"})
    if r.status_code != 200:
        pytest.skip(f"admin login failed {r.status_code}")
    return r.json()["access_token"]


@pytest.fixture(scope="session", autouse=True)
def cleanup():
    yield
    for e in CREATED_EMAILS:
        c = db.customers.find_one({"email": e})
        if c:
            db.customer_sessions.delete_many({"user_id": c["user_id"]})
            db.email_verify_tokens.delete_many({"user_id": c["user_id"]})
            db.password_reset_tokens.delete_many({"user_id": c["user_id"]})
            db.customers.delete_one({"user_id": c["user_id"]})
        db.login_attempts.delete_many({"identifier": {"$regex": f":{e.replace('.', '[.]')}$"}})
    for p in CREATED_FILES:
        db.documents.delete_many({"path": p})
        db.files.delete_many({"storage_path": p})


# --- Email verification ---
class TestEmailVerification:
    def test_register_requires_origin(self):
        r = requests.post(f"{API}/customer/register", json={"name": "TEST x", "email": f"test.noorigin.{RUN}@example.com", "password": "Secret#123"})
        assert r.status_code == 422

    def test_register_bad_origin(self):
        r = requests.post(f"{API}/customer/register", json={"name": "TEST x", "email": f"test.badorigin.{RUN}@example.com", "password": "Secret#123", "origin": "http://evil.com"})
        assert r.status_code == 400
        assert db.customers.find_one({"email": f"test.badorigin.{RUN}@example.com"}) is None

    def test_verify_flow(self):
        email = f"test.verify.{RUN}@example.com"
        s, r = register(email)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["email_verified"] is False and d["email"] == email
        assert "password_hash" not in d
        assert s.get(f"{API}/customer/inquiries").status_code == 403
        user = db.customers.find_one({"email": email})
        toks = list(db.email_verify_tokens.find({"user_id": user["user_id"]}))
        assert len(toks) == 1
        # resend: 2 more ok, 4th total -> 429
        assert s.post(f"{API}/customer/resend-verification", json={"origin": ORIGIN}).status_code == 200
        assert s.post(f"{API}/customer/resend-verification", json={"origin": ORIGIN}).status_code == 200
        r4 = s.post(f"{API}/customer/resend-verification", json={"origin": ORIGIN})
        assert r4.status_code == 429
        assert db.email_verify_tokens.count_documents({"user_id": user["user_id"]}) == 3
        tok = toks[0]["token"]
        v = requests.post(f"{API}/customer/verify-email", json={"token": tok})
        assert v.status_code == 200 and v.json()["email_verified"] is True
        assert db.customers.find_one({"email": email})["email_verified"] is True
        assert s.get(f"{API}/customer/inquiries").status_code == 200
        # reused token
        assert requests.post(f"{API}/customer/verify-email", json={"token": tok}).status_code == 400
        # resend when verified -> ok no-op
        assert s.post(f"{API}/customer/resend-verification", json={"origin": ORIGIN}).status_code == 200

    def test_expired_verify_token(self):
        tok = secrets.token_urlsafe(32)
        db.email_verify_tokens.insert_one({"token": tok, "user_id": "user_nonexist_TEST", "created_at": datetime.now(timezone.utc),
                                           "expires_at": datetime.now(timezone.utc) - timedelta(hours=1)})
        assert requests.post(f"{API}/customer/verify-email", json={"token": tok}).status_code == 400
        db.email_verify_tokens.delete_many({"token": tok})

    def test_reset_marks_verified_and_cap(self):
        email = f"test.reset.{RUN}@example.com"
        s, r = register(email)
        assert r.status_code == 200
        uid = r.json()["user_id"]
        for _ in range(4):
            fr = requests.post(f"{API}/customer/forgot-password", json={"email": email, "origin": ORIGIN})
            assert fr.status_code == 200 and fr.json()["ok"] is True
        assert db.password_reset_tokens.count_documents({"user_id": uid}) == 3
        tok = db.password_reset_tokens.find_one({"user_id": uid})["token"]
        rr = requests.post(f"{API}/customer/reset-password", json={"token": tok, "password": "NewSecret#456"})
        assert rr.status_code == 200, rr.text
        assert rr.json()["email_verified"] is True
        # old session deleted
        assert s.get(f"{API}/customer/me").status_code == 401

    def test_reset_token_without_expiry_400(self):
        tok = secrets.token_urlsafe(32)
        db.password_reset_tokens.insert_one({"token": tok, "user_id": "user_nonexist_TEST", "used": False})
        r = requests.post(f"{API}/customer/reset-password", json={"token": tok, "password": "Whatever#123"})
        db.password_reset_tokens.delete_many({"token": tok})
        assert r.status_code == 400


# --- Logout via header ---
class TestLogoutHeader:
    def test_logout_header_invalidates(self):
        email = f"test.logout.{RUN}@example.com"
        _, r = register(email)
        uid = r.json()["user_id"]
        tok = db.customer_sessions.find_one({"user_id": uid})["session_token"]
        h = {"X-Customer-Session": tok}
        assert requests.get(f"{API}/customer/me", headers=h).status_code == 200
        assert requests.post(f"{API}/customer/logout", headers=h).status_code == 200
        assert requests.get(f"{API}/customer/me", headers=h).status_code == 401


# --- Login lockout ---
class TestLockout:
    def test_forged_first_xff_does_not_bypass(self):
        email = f"test.lockxff.{RUN}@example.com"
        _, r = register(email)
        assert r.status_code == 200
        fixed = rand_ip()
        codes = []
        for i in range(7):
            x = requests.post(f"{API}/customer/login", json={"email": email, "password": "wrong-pass"},
                              headers={"X-Forwarded-For": f"{rand_ip()}, {fixed}"})
            codes.append(x.status_code)
        print("forged-first codes", codes)
        assert codes[:5] == [401] * 5
        assert codes[5] == 429 and codes[6] == 429

    def test_per_email_lock_random_xff(self):
        email = f"test.lockemail.{RUN}@example.com"
        _, r = register(email)
        assert r.status_code == 200
        codes = []
        for i in range(12):
            x = requests.post(f"{API}/customer/login", json={"email": email, "password": "wrong-pass"},
                              headers={"X-Forwarded-For": rand_ip()})
            codes.append(x.status_code)
        print("random xff codes", codes)
        assert codes[:10] == [401] * 10
        assert codes[10] == 429 and codes[11] == 429
        # correct password also blocked while locked
        ok = requests.post(f"{API}/customer/login", json={"email": email, "password": "Secret#123"}, headers={"X-Forwarded-For": rand_ip()})
        assert ok.status_code == 429


# --- Document vs image file auth ---
class TestFileAuth:
    def test_document_requires_admin(self, admin_token):
        h = {"Authorization": f"Bearer {admin_token}"}
        up = requests.post(f"{API}/admin/upload", headers=h, data={"kind": "document"},
                           files={"file": (f"TEST_doc_{RUN}.txt", b"TEST document content " + RUN.encode(), "text/plain")})
        assert up.status_code == 200, up.text
        path = up.json()["path"]
        CREATED_FILES.append(path)
        doc = requests.post(f"{API}/admin/documents", headers=h, json={"title": f"TEST doc {RUN}", "path": path, "filename": f"TEST_doc_{RUN}.txt", "size": 10})
        assert doc.status_code == 200
        assert requests.get(f"{API}/files/{path}").status_code == 401
        r = requests.get(f"{API}/files/{path}", headers=h)
        assert r.status_code == 200 and RUN.encode() in r.content
        r2 = requests.get(f"{API}/files/{path}", cookies={"access_token": admin_token})
        assert r2.status_code == 200
        # customer session should not access
        assert requests.get(f"{API}/files/{path}", cookies={"customer_session": "test_session_cust01"}).status_code == 401
        assert requests.delete(f"{API}/admin/documents/{doc.json()['id']}", headers=h).status_code == 200

    def test_image_public(self):
        f = db.files.find_one({"kind": "image", "is_deleted": False})
        if not f:
            pytest.skip("no image files")
        r = requests.get(f"{API}/files/{f['storage_path']}")
        assert r.status_code == 200
        assert r.headers.get("content-type", "").startswith("image")


# --- Seeded customer still works ---
def test_seeded_customer_inquiries():
    r = requests.get(f"{API}/customer/inquiries", cookies={"customer_session": "test_session_cust01"})
    assert r.status_code == 200
    assert any(q["ref"] == "TEST-ACC-1" for q in r.json())
