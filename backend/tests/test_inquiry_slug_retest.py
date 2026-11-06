# Retest: POST /api/inquiries fills product name from product_slug when product empty (1 real email)
import os
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
ADMIN = {"email": "admin@ntcjaipur.com", "password": "NTC@Admin2026"}


def test_slug_product_fallback():
    s = requests.Session()
    r = s.post(f"{BASE_URL}/api/auth/login", json=ADMIN)
    assert r.status_code == 200
    tok = r.json().get("token") or r.json().get("access_token")
    if tok:
        s.headers["Authorization"] = f"Bearer {tok}"
    r = requests.post(f"{BASE_URL}/api/inquiries", json={
        "name": "TEST - Slug Retest", "phone": "9999999999", "email": "test@example.com",
        "product": "", "product_slug": "apfc-112-automatic-power-factor-controller",
        "message": "Automated website test, please ignore", "source": "api_test"})
    assert r.status_code == 200, r.text
    data = r.json()
    print("CREATED", data)
    try:
        g = s.get(f"{BASE_URL}/api/admin/inquiries", params={"q": data["ref"]})
        assert g.status_code == 200
        body = g.json()
        items = body if isinstance(body, list) else body.get("items", body.get("inquiries", []))
        match = [i for i in items if i["ref"] == data["ref"]]
        assert match, body
        print("STORED product:", match[0].get("product"), "category:", match[0].get("category"))
        assert match[0]["product"] == "APFC 112 Automatic Power Factor Controller"
        assert match[0]["category"] == "apfc-controllers"
    finally:
        d = s.delete(f"{BASE_URL}/api/admin/inquiries/{data['id']}")
        print("DELETE", d.status_code)
        assert d.status_code in (200, 204)
