# Multi-product quote (items) + SICK catalogue API tests. Max 2 real submissions here.
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
ADMIN = {"email": "admin@ntcjaipur.com", "password": "NTC@Admin2026"}
CREATED = []


def base(**kw):
    d = {"name": "TEST - API Multi", "phone": "9999999999", "email": "ntcjaipur1@gmail.com",
         "message": "Automated website test, please ignore"}
    d.update(kw)
    return d


@pytest.fixture(scope="module")
def admin():
    s = requests.Session()
    r = s.post(f"{BASE_URL}/api/auth/login", json=ADMIN)
    if r.status_code != 200:
        pytest.skip("admin login failed")
    tok = r.json().get("token") or r.json().get("access_token")
    if tok:
        s.headers["Authorization"] = f"Bearer {tok}"
    yield s
    for iid in CREATED:
        s.delete(f"{BASE_URL}/api/admin/inquiries/{iid}")


def find(admin, iid):
    lst = admin.get(f"{BASE_URL}/api/admin/inquiries").json()
    return next((x for x in lst if x["id"] == iid), None)


class TestInquiryItems:
    def test_multi_items_stored(self, admin):
        r = requests.post(f"{BASE_URL}/api/inquiries", json=base(items=[
            {"product_slug": "apfc-112-automatic-power-factor-controller", "quantity": "2"},
            {"product": "Custom panel", "quantity": "1"}]))
        assert r.status_code == 200, r.text
        d = r.json()
        CREATED.append(d["id"])
        assert d["ref"].startswith("NTC-")
        doc = find(admin, d["id"])
        assert doc and "_id" not in doc
        assert len(doc["items"]) == 2
        assert doc["items"][0]["product"], "name not filled from slug"
        assert doc["items"][0]["quantity"] == "2"
        assert doc["items"][1]["product"] == "Custom panel"
        assert doc["product"] == f"{doc['items'][0]['product']} (+1 more)"
        print("ITEM0", doc["items"][0]["product"], "| product:", doc["product"])

    def test_31_items_rejected(self):
        r = requests.post(f"{BASE_URL}/api/inquiries", json=base(items=[{"product": f"P{i}", "quantity": "1"} for i in range(31)]))
        assert r.status_code == 422

    def test_long_qty_rejected(self):
        r = requests.post(f"{BASE_URL}/api/inquiries", json=base(items=[{"product": "x", "quantity": "9" * 51}]))
        assert r.status_code == 422

    def test_legacy_single_payload(self, admin):
        r = requests.post(f"{BASE_URL}/api/inquiries", json=base(name="TEST - API Legacy",
                          product_slug="apfc-112-automatic-power-factor-controller", quantity="3"))
        assert r.status_code == 200, r.text
        CREATED.append(r.json()["id"])
        doc = find(admin, r.json()["id"])
        assert doc["items"] == []
        assert doc["product"] and doc["quantity"] == "3"
        assert doc.get("category") is not None


class TestSick:
    def test_sick_grouped(self):
        r = requests.get(f"{BASE_URL}/api/products", params={"brand": "sick", "group": "true", "limit": 100})
        assert r.status_code == 200
        print("SICK grouped keys:", list(r.json().keys()) if isinstance(r.json(), dict) else type(r.json()))

    def test_sick_product(self):
        r = requests.get(f"{BASE_URL}/api/products/sick-imx-m12-x-1-inductive-proximity-sensor")
        assert r.status_code == 200
        d = r.json()
        assert "_id" not in d
        print("SICK product keys:", list(d.keys()))
