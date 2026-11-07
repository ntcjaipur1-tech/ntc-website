# Iteration 11: customer auth (password + google session), chat models, admin AI/doc endpoints
import os
import uuid
import json
from datetime import datetime, timezone, timedelta

import pytest
import requests
from pymongo import MongoClient


def _env(path, key):
    for line in open(path):
        if line.startswith(key + "="):
            return line.split("=", 1)[1].strip().strip('"')


BASE_URL = (os.environ.get("REACT_APP_BACKEND_URL") or _env("/app/frontend/.env", "REACT_APP_BACKEND_URL")).rstrip("/")
API = f"{BASE_URL}/api"
mdb = MongoClient(_env("/app/backend/.env", "MONGO_URL"))[_env("/app/backend/.env", "DB_NAME")]
EMAIL = f"test.t1{uuid.uuid4().hex[:6]}@example.com"
PW = "Secret#1234"
CREATED = {"user_ids": [], "doc_ids": [], "chat_sessions": []}


@pytest.fixture(scope="module", autouse=True)
def cleanup():
    yield
    for uid in CREATED["user_ids"]:
        mdb.customers.delete_one({"user_id": uid})
        mdb.customer_sessions.delete_many({"user_id": uid})
        mdb.password_reset_tokens.delete_many({"user_id": uid})
    mdb.login_attempts.delete_many({"identifier": {"$regex": EMAIL.replace(".", r"\.")}})
    for s in CREATED["chat_sessions"]:
        mdb.chat_messages.delete_many({"session_id": s})


@pytest.fixture(scope="module")
def admin():
    r = requests.post(f"{API}/auth/login", json={"email": "admin@ntcjaipur.com", "password": "NTC@Admin2026"})
    assert r.status_code == 200, r.text
    s = requests.Session()
    s.headers["Authorization"] = f"Bearer {r.json()['access_token']}"
    return s


# --- Customer password auth ---
class TestCustomerPassword:
    def test_register_and_me(self):
        s = requests.Session()
        r = s.post(f"{API}/customer/register", json={"name": "TEST T1 User", "email": EMAIL, "password": PW})
        assert r.status_code == 200, r.text
        d = r.json()
        CREATED["user_ids"].append(d["user_id"])
        assert d["kind"] == "customer" and d["email"] == EMAIL and "password_hash" not in d
        assert "customer_session" in s.cookies
        sc = r.headers.get("set-cookie", "").lower()
        assert "httponly" in sc and "samesite=none" in sc and "secure" in sc
        me = s.get(f"{API}/customer/me")
        assert me.status_code == 200 and me.json()["name"] == "TEST T1 User" and "password_hash" not in me.json()
        h = mdb.customers.find_one({"email": EMAIL})["password_hash"]
        assert h.startswith("$2b$")
        out = s.post(f"{API}/customer/logout")
        assert out.status_code == 200
        assert requests.get(f"{API}/customer/me", cookies={"customer_session": r.cookies.get("customer_session")}).status_code == 401

    def test_duplicate_register_409(self):
        r = requests.post(f"{API}/customer/register", json={"name": "TEST dup", "email": EMAIL.upper(), "password": PW})
        assert r.status_code == 409

    def test_register_validation(self):
        assert requests.post(f"{API}/customer/register", json={"name": "TEST", "email": "x@example.com", "password": "short"}).status_code == 422
        assert requests.post(f"{API}/customer/register", json={"name": "TEST", "email": "bad", "password": "Secret#1234"}).status_code == 422

    def test_login_ok_and_wrong(self):
        r = requests.post(f"{API}/customer/login", json={"email": EMAIL, "password": PW})
        assert r.status_code == 200 and r.json()["email"] == EMAIL
        w = requests.post(f"{API}/customer/login", json={"email": EMAIL, "password": "nope-wrong"})
        assert w.status_code == 401 and "Invalid" in w.json()["detail"]

    def test_google_account_password_login_message(self):
        r = requests.post(f"{API}/customer/login", json={"email": "ntcjaipur1+test@gmail.com", "password": "whatever1"})
        assert r.status_code == 401 and "Google" in r.json()["detail"]
        mdb.login_attempts.delete_many({"identifier": {"$regex": r"ntcjaipur1\+test@gmail\.com"}})

    def test_forgot(self):
        assert requests.post(f"{API}/customer/forgot-password", json={"email": "nobody.t1@example.com", "origin": BASE_URL}).json() == {"ok": True}
        assert requests.post(f"{API}/customer/forgot-password", json={"email": EMAIL, "origin": "http://evil.com"}).status_code == 400
        r = requests.post(f"{API}/customer/forgot-password", json={"email": EMAIL, "origin": BASE_URL})
        assert r.status_code == 200
        uid = CREATED["user_ids"][0]
        assert mdb.password_reset_tokens.count_documents({"user_id": uid, "used": False}) >= 1

    def test_reset_flow(self):
        uid = CREATED["user_ids"][0]
        tok = "TEST_" + uuid.uuid4().hex + uuid.uuid4().hex
        mdb.password_reset_tokens.insert_one({"token": tok, "user_id": uid, "used": False, "expires_at": datetime.now(timezone.utc) + timedelta(hours=1)})
        s = requests.Session()
        r = s.post(f"{API}/customer/reset-password", json={"token": tok, "password": "NewSecret#99"})
        assert r.status_code == 200, r.text
        assert s.get(f"{API}/customer/me").json()["email"] == EMAIL
        assert requests.post(f"{API}/customer/reset-password", json={"token": tok, "password": "NewSecret#99"}).status_code == 400
        assert requests.post(f"{API}/customer/login", json={"email": EMAIL, "password": "NewSecret#99"}).status_code == 200
        exp = "TEST_" + uuid.uuid4().hex + uuid.uuid4().hex
        mdb.password_reset_tokens.insert_one({"token": exp, "user_id": uid, "used": False, "expires_at": datetime.now(timezone.utc) - timedelta(hours=1)})
        assert requests.post(f"{API}/customer/reset-password", json={"token": exp, "password": "NewSecret#99"}).status_code == 400

    def test_lockout_after_5(self):
        codes = [requests.post(f"{API}/customer/login", json={"email": EMAIL, "password": "wrong-pass"}).status_code for _ in range(6)]
        assert codes[-1] == 429, codes
        ok = requests.post(f"{API}/customer/login", json={"email": EMAIL, "password": "NewSecret#99"})
        assert ok.status_code == 429


# --- Seeded Google-style customer + google session endpoint ---
class TestSeededCustomer:
    def test_me_and_inquiries(self):
        h = {"X-Customer-Session": "test_session_cust01"}
        me = requests.get(f"{API}/customer/me", headers=h)
        assert me.status_code == 200 and me.json()["name"] == "TEST Customer" and "password_hash" not in me.json()
        inq = requests.get(f"{API}/customer/inquiries", cookies={"customer_session": "test_session_cust01"})
        assert inq.status_code == 200
        row = next(i for i in inq.json() if i["ref"] == "TEST-ACC-1")
        assert [it["quantity"] for it in row["items"]] == ["4", "10"]

    def test_logged_out_401(self):
        assert requests.get(f"{API}/customer/inquiries").status_code == 401
        assert requests.get(f"{API}/customer/me").status_code == 401
        assert requests.get(f"{API}/customer/me", headers={"X-Customer-Session": "bogus"}).status_code == 401

    def test_google_invalid_session(self):
        r = requests.post(f"{API}/auth/google/session", json={"session_id": "invalid-session-xyz"})
        assert r.status_code == 401, r.text
        assert requests.post(f"{API}/auth/google/session", json={"session_id": "x"}).status_code == 422


# --- Chat models + rate limit ---
class TestChat:
    def test_invalid_model_422(self):
        r = requests.post(f"{API}/chat", json={"session_id": "TEST_t1_inv", "message": "hi", "model": "llama"})
        assert r.status_code == 422

    @pytest.mark.parametrize("model", ["gemini", "claude"])
    def test_model_streams(self, model):
        sid = f"TEST_t1_{model}_{uuid.uuid4().hex[:6]}"
        CREATED["chat_sessions"].append(sid)
        r = requests.post(f"{API}/chat", json={"session_id": sid, "message": "Do you sell VFDs? one line answer", "model": model}, stream=True, timeout=120)
        assert r.status_code == 200
        text = ""
        for line in r.iter_lines(decode_unicode=True):
            if line and line.startswith("data: ") and line != "data: [DONE]":
                text += json.loads(line[6:])["delta"]
        print(model, "->", text[:200])
        assert text and "temporarily unavailable" not in text

    def test_rate_limit(self):
        sid = f"TEST_t1_rl_{uuid.uuid4().hex[:6]}"
        CREATED["chat_sessions"].append(sid)
        now = datetime.now(timezone.utc).isoformat()
        mdb.chat_messages.insert_many([{"id": uuid.uuid4().hex, "session_id": sid, "role": "user", "ip": "TEST", "content": "x", "created_at": now} for _ in range(15)])
        r = requests.post(f"{API}/chat", json={"session_id": sid, "message": "hello", "model": "chatgpt"})
        assert r.status_code == 429


# --- Admin AI + documents ---
class TestAdmin:
    @pytest.mark.parametrize("method,path", [("get", "/admin/documents"), ("post", "/admin/documents"), ("delete", "/admin/documents/x"),
                                             ("get", "/admin/ai/images"), ("post", "/admin/ai/images"), ("delete", "/admin/ai/images/x"),
                                             ("post", "/admin/ai/product-copy"), ("post", "/admin/inquiries/test-acc-1/ai-reply"),
                                             ("post", "/admin/ai/images/x/apply"), ("get", "/admin/products-missing-photos")])
    def test_unauth_401(self, method, path):
        assert getattr(requests, method)(f"{API}{path}", json={}).status_code == 401

    def test_images_and_missing(self, admin):
        imgs = admin.get(f"{API}/admin/ai/images").json()
        assert any(i["preset"] == "industry" for i in imgs)
        assert isinstance(admin.get(f"{API}/admin/products-missing-photos").json(), list)
        assert admin.post(f"{API}/admin/ai/images", json={"prompt": "x"}).status_code == 422
        assert admin.post(f"{API}/admin/ai/images", json={"prompt": "hello world", "preset": "bad"}).status_code == 422
        assert admin.post(f"{API}/admin/ai/product-copy", json={"model": "llama", "name": "X"}).status_code == 422
        assert admin.post(f"{API}/admin/inquiries/nope-id/ai-reply", json={}).status_code == 404

    def test_document_crud(self, admin):
        up = admin.post(f"{API}/admin/upload", files={"file": ("TEST_t1_doc.txt", b"hello ntc test doc", "text/plain")}, data={"kind": "document"})
        assert up.status_code == 200, up.text
        path = up.json()["path"]
        assert admin.post(f"{API}/admin/documents", json={"title": "TEST bad", "path": "ntc/missing/file.txt", "filename": "a.txt"}).status_code == 400
        d = admin.post(f"{API}/admin/documents", json={"title": "TEST_t1 Doc", "category": "Manuals", "path": path, "filename": "TEST_t1_doc.txt", "size": 18})
        assert d.status_code == 200
        doc_id = d.json()["id"]
        assert any(x["id"] == doc_id for x in admin.get(f"{API}/admin/documents").json())
        f = requests.get(f"{API}/files/{path}")
        assert f.status_code == 200 and f.content == b"hello ntc test doc"
        assert admin.delete(f"{API}/admin/documents/{doc_id}").status_code == 200
        assert not any(x["id"] == doc_id for x in admin.get(f"{API}/admin/documents").json())
        assert requests.get(f"{API}/files/{path}").status_code == 404
        assert admin.post(f"{API}/admin/upload", files={"file": ("x.exe", b"MZ", "application/octet-stream")}, data={"kind": "document"}).status_code == 400
