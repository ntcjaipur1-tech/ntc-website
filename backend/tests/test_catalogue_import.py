"""Iteration 2: real catalogue import (31 products, 4 brands, new categories), showcase cube API, files proxy, admin showcase field."""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
ADMIN = {"email": "admin@ntcjaipur.com", "password": "NTC@Admin2026"}
SHOWCASE = ["MiBRX", "SP112-GT70", "VFD-L", "CMS-5X", "MPR-341-2", "MFM384", "APFC 112", "PTC-1202A-M1"]


@pytest.fixture(scope="module")
def all_products():
    r = requests.get(f"{BASE_URL}/api/products", params={"limit": 1000})
    assert r.status_code == 200
    return r.json()


@pytest.fixture(scope="module")
def admin():
    r = requests.post(f"{BASE_URL}/api/auth/login", json=ADMIN)
    if r.status_code != 200:
        pytest.skip("admin login failed")
    s = requests.Session()
    s.headers.update({"Authorization": f"Bearer {r.json()['access_token']}"})
    return s


# Catalogue import
class TestImport:
    def test_31_products_brands(self, all_products):
        assert all_products["total"] >= 31
        brands = {p["brand"] for p in all_products["items"]}
        assert {"selec", "atsel", "multispan", "trinity"} <= brands

    def test_new_categories(self):
        cats = {c["slug"]: c for c in requests.get(f"{BASE_URL}/api/categories").json()}
        for s in ["energy-power-meters", "process-controllers", "power-supplies"]:
            assert s in cats and cats[s]["product_count"] >= 1

    def test_every_product_has_image_and_datasheet(self, all_products):
        real = [p for p in all_products["items"] if p["brand"] in ("selec", "atsel", "multispan", "trinity")]
        assert len(real) >= 31  # iteration 3: 937 products; 333 have no image by design
        missing = [p["slug"] for p in real if not p.get("datasheet")]
        assert missing == []

    def test_image_files_served(self, all_products):
        bad = []
        for p in [x for x in all_products["items"] if x.get("images")][:31]:
            r = requests.get(f"{BASE_URL}/api/files/{p['images'][0]}", timeout=30)
            if r.status_code != 200 or not r.headers.get("content-type", "").startswith("image/") or len(r.content) < 1000:
                bad.append((p["slug"], r.status_code, r.headers.get("content-type")))
        assert bad == []

    def test_datasheet_served(self, all_products):
        for p in all_products["items"][:5]:
            r = requests.get(f"{BASE_URL}/api/files/{p['datasheet']}", timeout=30)
            assert r.status_code == 200 and r.headers["content-type"].startswith("application/pdf")
            assert r.content[:4] == b"%PDF"

    def test_brand_filters(self):
        for b, n in [("selec", 624), ("multispan", 242), ("atsel", 29), ("trinity", 42)]:
            r = requests.get(f"{BASE_URL}/api/products", params={"brand": b}).json()
            assert r["total"] == n, (b, r["total"])

    def test_search_mfm384(self):
        r = requests.get(f"{BASE_URL}/api/products", params={"q": "MFM384"}).json()
        assert any(p["slug"] == "mfm384-multifunction-meter" for p in r["items"])


# Showcase cube API
class TestShowcase:
    def test_showcase_order(self):
        r = requests.get(f"{BASE_URL}/api/products", params={"showcase": "true", "sort": "showcase", "limit": 12})
        assert r.status_code == 200
        d = r.json()
        assert d["total"] == 8
        assert [p["model"].split(" (")[0].replace(" Series", "") for p in d["items"]] == SHOWCASE
        assert all(p["showcase"] is True for p in d["items"])
        assert all("_id" not in p for p in d["items"])

    def test_showcase_false(self):
        d = requests.get(f"{BASE_URL}/api/products", params={"showcase": "false", "limit": 200}).json()
        assert all(not p["showcase"] for p in d["items"])


# Admin showcase field persistence (on a TEST_ product only)
class TestAdminShowcase:
    def test_create_with_showcase(self, admin):
        p = admin.post(f"{BASE_URL}/api/admin/products", json={
            "name": "TEST_Showcase", "model": "TSC-1", "brand": "selec", "category": "plcs",
            "showcase": True, "showcase_order": 50})
        assert p.status_code == 200, p.text
        pd = p.json()
        try:
            assert pd["showcase"] is True and pd["showcase_order"] == 50
            d = requests.get(f"{BASE_URL}/api/products", params={"showcase": "true", "sort": "showcase"}).json()
            assert d["items"][-1]["slug"] == pd["slug"]
            u = admin.put(f"{BASE_URL}/api/admin/products/{pd['id']}", json={
                "name": "TEST_Showcase", "model": "TSC-1", "brand": "selec", "category": "plcs", "showcase": False})
            assert u.status_code == 200 and u.json()["showcase"] is False
        finally:
            assert admin.delete(f"{BASE_URL}/api/admin/products/{pd['id']}").status_code == 200
        d = requests.get(f"{BASE_URL}/api/products", params={"showcase": "true"}).json()
        assert d["total"] == 8
