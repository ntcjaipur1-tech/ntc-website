# Hero slider + admin showcase (pick/order) API tests. Restores original order and picks.
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
ADMIN = {"email": "admin@ntcjaipur.com", "password": "NTC@Admin2026"}


@pytest.fixture(scope="module")
def admin():
    s = requests.Session()
    r = s.post(f"{BASE_URL}/api/auth/login", json=ADMIN)
    if r.status_code != 200:
        pytest.skip("admin login failed")
    s.headers.update({"Authorization": f"Bearer {r.json()['access_token']}"})
    return s


def hero():
    r = requests.get(f"{BASE_URL}/api/products/hero")
    assert r.status_code == 200
    return r.json()


class TestHeroShowcase:
    def test_hero_public_shape(self):
        items = hero()
        assert len(items) >= 10
        cats = [p["category"] for p in items]
        assert len(cats) == len(set(cats)), "one product per category"
        for p in items:
            assert "_id" not in p
            assert p.get("images"), p["slug"]
            for k in ("slug", "name", "model", "brand_name", "category_name"):
                assert p.get(k), (p["slug"], k)

    def test_pick_requires_auth(self):
        r = requests.put(f"{BASE_URL}/api/admin/hero-pick", json={"category": "plcs", "slug": "digix-2-compact-plc"})
        assert r.status_code in (401, 403)
        r = requests.put(f"{BASE_URL}/api/admin/hero-order", json={"categories": ["plcs"]})
        assert r.status_code in (401, 403)

    def test_pick_wrong_category_404(self, admin):
        r = admin.put(f"{BASE_URL}/api/admin/hero-pick", json={"category": "vfds", "slug": "digix-2-compact-plc"})
        assert r.status_code == 404

    def test_pick_and_reset(self, admin):
        before = {p["category"]: p["slug"] for p in hero()}
        r = admin.put(f"{BASE_URL}/api/admin/hero-pick", json={"category": "plcs", "slug": "digix-2-compact-plc"})
        assert r.status_code == 200
        try:
            after = {p["category"]: p for p in hero()}
            assert after["plcs"]["slug"] == "digix-2-compact-plc"
            assert after["plcs"].get("hero_pick") is True
            # repick another -> only one pick per category
            r = admin.put(f"{BASE_URL}/api/admin/hero-pick", json={"category": "plcs", "slug": "mm3030-4-compact-plc"})
            assert r.status_code == 200
            assert {p["category"]: p["slug"] for p in hero()}["plcs"] == "mm3030-4-compact-plc"
        finally:
            r = admin.put(f"{BASE_URL}/api/admin/hero-pick", json={"category": "plcs", "slug": None})
            assert r.status_code == 200
        assert {p["category"]: p["slug"] for p in hero()}["plcs"] == before["plcs"]

    def test_order_persist_and_restore(self, admin):
        orig = [p["category"] for p in hero()]
        new = list(reversed(orig))
        r = admin.put(f"{BASE_URL}/api/admin/hero-order", json={"categories": new})
        assert r.status_code == 200
        try:
            assert [p["category"] for p in hero()] == new
        finally:
            admin.put(f"{BASE_URL}/api/admin/hero-order", json={"categories": orig})
        assert [p["category"] for p in hero()] == orig
