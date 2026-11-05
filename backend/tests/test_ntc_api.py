"""NTC Automation backend regression tests: catalogue, inquiries, admin auth/CRUD, uploads, chat SSE."""
import os
import io
import json
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
ADMIN = {"email": "admin@ntcjaipur.com", "password": "NTC@Admin2026"}


@pytest.fixture(scope="module")
def token():
    r = requests.post(f"{BASE_URL}/api/auth/login", json=ADMIN)
    if r.status_code != 200:
        pytest.skip(f"admin login failed {r.status_code} {r.text}")
    return r.json()["access_token"]


@pytest.fixture(scope="module")
def admin(token):
    s = requests.Session()
    s.headers.update({"Authorization": f"Bearer {token}"})
    return s


# ---- Public catalogue ----
class TestCatalogue:
    def test_categories_12_seeded(self):
        r = requests.get(f"{BASE_URL}/api/categories")
        assert r.status_code == 200
        data = r.json()
        slugs = [c["slug"] for c in data]
        assert len(data) >= 12
        for s in ["plcs", "vfds", "hmis", "servo-drives", "industrial-lighting"]:
            assert s in slugs
        assert all("_id" not in c and "product_count" in c for c in data)

    def test_products_list_and_filters(self):
        r = requests.get(f"{BASE_URL}/api/products", params={"limit": 1000})
        assert r.status_code == 200
        d = r.json()
        assert "total" in d and "items" in d
        slugs = [p["slug"] for p in d["items"]]
        assert "mfm384-multifunction-meter" in slugs
        p = next(x for x in d["items"] if x["slug"] == "mfm384-multifunction-meter")
        # q search
        r = requests.get(f"{BASE_URL}/api/products", params={"q": "MFM384"})
        assert any(x["slug"] == p["slug"] for x in r.json()["items"])
        r = requests.get(f"{BASE_URL}/api/products", params={"q": "zzznonexistentzzz"})
        assert r.json()["total"] == 0
        # category / brand
        r = requests.get(f"{BASE_URL}/api/products", params={"category": p["category"], "limit": 1000})
        assert any(x["slug"] == p["slug"] for x in r.json()["items"])
        r = requests.get(f"{BASE_URL}/api/products", params={"brand": p["brand"], "limit": 1000})
        assert any(x["slug"] == p["slug"] for x in r.json()["items"])
        r = requests.get(f"{BASE_URL}/api/products", params={"brand": "no-such-brand"})
        assert r.json()["total"] == 0
        # spec filter
        if p.get("specs"):
            s = p["specs"][0]
            r = requests.get(f"{BASE_URL}/api/products", params={"spec": f"{s['key']}:{s['value']}"})
            assert any(x["slug"] == p["slug"] for x in r.json()["items"])
            r = requests.get(f"{BASE_URL}/api/products", params={"spec": f"{s['key']}:__nope__"})
            assert r.json()["total"] == 0

    def test_facets(self):
        r = requests.get(f"{BASE_URL}/api/products/facets")
        assert r.status_code == 200
        assert isinstance(r.json(), list)
        if r.json():
            assert "key" in r.json()[0] and "values" in r.json()[0]

    def test_product_detail_related_compare(self):
        r = requests.get(f"{BASE_URL}/api/products/mfm384-multifunction-meter")
        assert r.status_code == 200
        assert r.json()["name"] == "MFM384 Multifunction Meter"
        assert requests.get(f"{BASE_URL}/api/products/nope-xyz").status_code == 404
        r = requests.get(f"{BASE_URL}/api/products/mfm384-multifunction-meter/related")
        assert r.status_code == 200 and isinstance(r.json(), list)
        assert all(x["slug"] != "mfm384-multifunction-meter" for x in r.json())
        r = requests.get(f"{BASE_URL}/api/products/compare", params={"slugs": "mfm384-multifunction-meter,bogus"})
        assert r.status_code == 200
        assert [x["slug"] for x in r.json()] == ["mfm384-multifunction-meter"]


# ---- Auth ----
class TestAuth:
    def test_login_me_logout(self):
        s = requests.Session()
        r = s.post(f"{BASE_URL}/api/auth/login", json=ADMIN)
        assert r.status_code == 200
        d = r.json()
        assert d["role"] == "admin" and d["access_token"]
        sc = r.headers.get("set-cookie", "")
        assert "access_token=" in sc and "HttpOnly" in sc
        me = requests.get(f"{BASE_URL}/api/auth/me", headers={"Authorization": f"Bearer {d['access_token']}"})
        assert me.status_code == 200 and me.json()["email"] == ADMIN["email"]
        assert "password_hash" not in me.json()
        assert s.get(f"{BASE_URL}/api/auth/me").status_code == 200  # via cookie
        lo = s.post(f"{BASE_URL}/api/auth/logout")
        assert lo.status_code == 200

    def test_wrong_password(self):
        r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": f"test_{uuid.uuid4().hex[:6]}@example.com", "password": "x"})
        assert r.status_code == 401

    def test_bruteforce_lockout(self):
        email = f"test_lock_{uuid.uuid4().hex[:6]}@example.com"
        codes = [requests.post(f"{BASE_URL}/api/auth/login", json={"email": email, "password": "bad"}).status_code for _ in range(6)]
        assert codes[:5] == [401] * 5
        assert codes[5] == 429

    @pytest.mark.parametrize("method,path", [
        ("get", "/api/admin/inquiries"), ("get", "/api/admin/leads"), ("get", "/api/admin/analytics"),
        ("post", "/api/admin/products"), ("post", "/api/admin/categories"), ("post", "/api/admin/brands"),
        ("post", "/api/admin/upload"), ("patch", "/api/admin/inquiries/x"), ("delete", "/api/admin/products/x"),
    ])
    def test_admin_requires_auth(self, method, path):
        r = getattr(requests, method)(f"{BASE_URL}{path}", json={})
        assert r.status_code == 401, f"{path} -> {r.status_code}"

    def test_cors_origin(self):
        r = requests.options(f"{BASE_URL}/api/auth/login", headers={"Origin": "https://evil.example.com",
                             "Access-Control-Request-Method": "POST"})
        print("ACAO for evil origin:", r.headers.get("access-control-allow-origin"), r.headers.get("access-control-allow-credentials"))


# ---- Inquiries + admin ----
class TestInquiriesAdmin:
    def test_inquiry_validation(self):
        r = requests.post(f"{BASE_URL}/api/inquiries", json={"name": "TEST_x"})
        assert r.status_code == 422
        r = requests.post(f"{BASE_URL}/api/inquiries", json={"name": "TEST_x", "phone": "9999999999", "email": "bad"})
        assert r.status_code == 422

    def test_inquiry_create_patch_leads(self, admin):
        body = {"name": "TEST_Buyer", "company": "TEST_Co", "phone": "9876543210", "email": "delivered@resend.dev",
                "location": "Jaipur", "product": "TEST Compact PLC", "product_slug": "mfm384-multifunction-meter",
                "quantity": "2", "message": "TEST_ qa", "source": "quote_form"}
        r = requests.post(f"{BASE_URL}/api/inquiries", json=body)
        assert r.status_code == 200
        d = r.json()
        import re
        assert re.match(r"^NTC-\d{4}-\d{4}$", d["ref"])
        iid = d["id"]
        try:
            lst = admin.get(f"{BASE_URL}/api/admin/inquiries", params={"q": d["ref"]}).json()
            assert any(i["id"] == iid for i in lst)
            item = next(i for i in lst if i["id"] == iid)
            assert item["status"] == "new" and item["category"]
            r = admin.patch(f"{BASE_URL}/api/admin/inquiries/{iid}", json={"status": "contacted", "notes": "TEST_note"})
            assert r.status_code == 200 and r.json()["status"] == "contacted" and r.json()["notes"] == "TEST_note"
            assert admin.patch(f"{BASE_URL}/api/admin/inquiries/{iid}", json={"status": "bogus"}).status_code == 400
            lst = admin.get(f"{BASE_URL}/api/admin/inquiries", params={"status": "contacted"}).json()
            assert any(i["id"] == iid for i in lst)
            leads = admin.get(f"{BASE_URL}/api/admin/leads")
            assert leads.status_code == 200
            assert any(l["email"] == "delivered@resend.dev" for l in leads.json())
            an = admin.get(f"{BASE_URL}/api/admin/analytics")
            assert an.status_code == 200
            a = an.json()
            assert a["totals"]["categories"] >= 12 and len(a["timeline"]) == 14
        finally:
            admin.delete(f"{BASE_URL}/api/admin/inquiries/{iid}")

    def test_ref_uniqueness_after_delete(self, admin):
        """Ref is count-based: deleting an inquiry can produce duplicate refs."""
        b = {"name": "TEST_Ref", "phone": "9876543210", "email": "delivered@resend.dev"}
        r1 = requests.post(f"{BASE_URL}/api/inquiries", json=b).json()
        r2 = requests.post(f"{BASE_URL}/api/inquiries", json=b).json()
        admin.delete(f"{BASE_URL}/api/admin/inquiries/{r1['id']}")
        r3 = requests.post(f"{BASE_URL}/api/inquiries", json=b).json()
        for x in (r2, r3):
            admin.delete(f"{BASE_URL}/api/admin/inquiries/{x['id']}")
        print("refs:", r1["ref"], r2["ref"], r3["ref"])
        assert r3["ref"] != r2["ref"], f"Duplicate ref generated: {r3['ref']}"


class TestAdminCRUD:
    def test_category_brand_product_crud(self, admin):
        cat = admin.post(f"{BASE_URL}/api/admin/categories", json={"name": "TEST_Cat QA"}).json()
        br = admin.post(f"{BASE_URL}/api/admin/brands", json={"name": "TEST_Brand QA"}).json()
        pid = None
        try:
            assert cat["slug"] == "test-cat-qa" and br["slug"] == "test-brand-qa"
            r = admin.put(f"{BASE_URL}/api/admin/categories/{cat['id']}", json={"name": "TEST_Cat QA2"})
            assert r.status_code == 200 and r.json()["name"] == "TEST_Cat QA2"
            r = admin.put(f"{BASE_URL}/api/admin/brands/{br['id']}", json={"name": "TEST_Brand QA2"})
            assert r.status_code == 200 and r.json()["name"] == "TEST_Brand QA2"
            p = admin.post(f"{BASE_URL}/api/admin/products", json={
                "name": "TEST_Prod", "model": "QA-1", "brand": br["slug"], "category": cat["slug"],
                "specs": [{"key": "TEST_Voltage", "value": "24VDC"}], "features": ["f1"]})
            assert p.status_code == 200
            pd = p.json(); pid = pd["id"]
            assert pd["slug"] == "test-prod-qa-1" and pd["brand_name"] == "TEST_Brand QA2" and pd["category_name"] == "TEST_Cat QA2"
            g = requests.get(f"{BASE_URL}/api/products/{pd['slug']}").json()
            assert g["specs"][0]["value"] == "24VDC"
            r = requests.get(f"{BASE_URL}/api/products", params={"spec": "TEST_Voltage:24VDC"}).json()
            assert [x["slug"] for x in r["items"]] == [pd["slug"]]
            assert admin.delete(f"{BASE_URL}/api/admin/categories/{cat['id']}").status_code == 400
            assert admin.delete(f"{BASE_URL}/api/admin/brands/{br['id']}").status_code == 400
            u = admin.put(f"{BASE_URL}/api/admin/products/{pid}", json={**{k: g[k] for k in ["name", "model", "brand", "category", "specs"]}, "name": "TEST_Prod2"})
            assert u.status_code == 200 and u.json()["name"] == "TEST_Prod2"
            assert admin.delete(f"{BASE_URL}/api/admin/products/{pid}").status_code == 200
            assert requests.get(f"{BASE_URL}/api/products/{pd['slug']}").status_code == 404
            pid = None
        finally:
            if pid:
                admin.delete(f"{BASE_URL}/api/admin/products/{pid}")
            assert admin.delete(f"{BASE_URL}/api/admin/categories/{cat['id']}").status_code in (200, 404)
            assert admin.delete(f"{BASE_URL}/api/admin/brands/{br['id']}").status_code in (200, 404)

    def test_upload_image_and_pdf(self, admin):
        png = (b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15\xc4\x89"
               b"\x00\x00\x00\rIDATx\x9cc\xf8\x0f\x00\x00\x01\x01\x00\x05\x18\xd8N\x00\x00\x00\x00IEND\xaeB`\x82")
        r = admin.post(f"{BASE_URL}/api/admin/upload", files={"file": ("TEST_img.png", io.BytesIO(png), "image/png")}, data={"kind": "image"})
        assert r.status_code == 200, r.text
        path = r.json()["path"]
        g = requests.get(f"{BASE_URL}/api/files/{path}")
        assert g.status_code == 200 and g.headers["content-type"].startswith("image/png") and g.content == png
        pdf = b"%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF"
        r = admin.post(f"{BASE_URL}/api/admin/upload", files={"file": ("TEST_ds.pdf", io.BytesIO(pdf), "application/pdf")}, data={"kind": "datasheet"})
        assert r.status_code == 200, r.text
        g = requests.get(f"{BASE_URL}/api/files/{r.json()['path']}")
        assert g.status_code == 200 and g.headers["content-type"].startswith("application/pdf")
        r = admin.post(f"{BASE_URL}/api/admin/upload", files={"file": ("TEST_x.exe", io.BytesIO(b"x"), "application/octet-stream")}, data={"kind": "image"})
        assert r.status_code == 400
        assert requests.get(f"{BASE_URL}/api/files/nope/x.png").status_code == 404


class TestChat:
    def test_chat_sse(self):
        r = requests.post(f"{BASE_URL}/api/chat", json={"session_id": f"TEST_{uuid.uuid4().hex[:8]}", "message": "Do you have any PLC? One line."},
                          stream=True, timeout=120)
        assert r.status_code == 200
        assert "text/event-stream" in r.headers.get("content-type", "")
        text, done = "", False
        for line in r.iter_lines(decode_unicode=True):
            if not line or not line.startswith("data: "):
                continue
            payload = line[6:]
            if payload == "[DONE]":
                done = True
                break
            text += json.loads(payload)["delta"]
        print("CHAT:", text[:300])
        assert done
        assert "temporarily unavailable" not in text
        assert len(text) > 5
