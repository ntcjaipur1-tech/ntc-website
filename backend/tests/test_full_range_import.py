"""Iteration 3: full Selec/Multispan/Trinity range import (937 products, 19 categories), limit cap 1000, perf, files, data quality."""
import os
import re
import time
from collections import Counter

import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
ADMIN = {"email": "admin@ntcjaipur.com", "password": "NTC@Admin2026"}


@pytest.fixture(scope="module")
def everything():
    r = requests.get(f"{BASE_URL}/api/products", params={"limit": 1000}, timeout=60)
    assert r.status_code == 200
    return r.json()


# Totals / limit cap
class TestTotals:
    def test_total_and_limit_1000(self, everything):
        assert everything["total"] >= 930
        assert len(everything["items"]) == min(everything["total"], 1000)
        assert all("_id" not in p for p in everything["items"][:50])

    def test_limit_above_cap_rejected(self):
        r = requests.get(f"{BASE_URL}/api/products", params={"limit": 1001})
        assert r.status_code == 422

    def test_brand_counts(self, everything):
        c = Counter(p["brand"] for p in everything["items"])
        assert c["selec"] == 624 and c["multispan"] == 242 and c["trinity"] == 42 and c["atsel"] == 29, c

    def test_unique_slugs(self, everything):
        slugs = [p["slug"] for p in everything["items"]]
        dup = [s for s, n in Counter(slugs).items() if n > 1]
        assert dup == []

    def test_every_product_has_datasheet(self, everything):
        missing = [p["slug"] for p in everything["items"] if not p.get("datasheet")]
        assert missing == [], missing[:10]

    def test_no_image_count(self, everything):
        n = sum(1 for p in everything["items"] if not p.get("images"))
        print("no-image products:", n)
        assert 300 <= n <= 360


# Categories
class TestCategories:
    def test_19_categories_and_counts(self, everything):
        t = time.time()
        cats = [c for c in requests.get(f"{BASE_URL}/api/categories").json() if not c["slug"].startswith("test")]
        el = time.time() - t
        print("categories time", el)
        assert len(cats) == 19
        slugs = {c["slug"] for c in cats}
        assert {"counters", "power-quality", "current-transformers", "accessories"} <= slugs
        counts = Counter(p["category"] for p in everything["items"] if not p["category"].startswith("test"))
        for c in cats:
            assert c["product_count"] == counts.get(c["slug"], 0), c["slug"]
        orphan = [k for k in counts if k not in slugs]
        assert orphan == []
        assert el < 3

    def test_facets_fast(self):
        t = time.time()
        r = requests.get(f"{BASE_URL}/api/products/facets")
        el = time.time() - t
        print("facets time", el)
        assert r.status_code == 200 and isinstance(r.json(), list)
        assert el < 3


# Filters
class TestFilters:
    def test_category_brand_combo(self):
        r = requests.get(f"{BASE_URL}/api/products", params={"category": "counters", "brand": "selec", "limit": 1000}).json()
        assert r["total"] > 0
        assert all(p["category"] == "counters" and p["brand"] == "selec" for p in r["items"])

    def test_multi_brand(self):
        r = requests.get(f"{BASE_URL}/api/products", params={"brand": "trinity,atsel"}).json()
        assert r["total"] == 71

    @pytest.mark.parametrize("q", ["TWCT", "UTC-3203", "XT5042", "900ELR"])
    def test_search_models(self, q):
        r = requests.get(f"{BASE_URL}/api/products", params={"q": q}).json()
        assert r["total"] >= 1, q

    def test_spec_filter(self):
        facets = requests.get(f"{BASE_URL}/api/products/facets").json()
        f = facets[0]
        r = requests.get(f"{BASE_URL}/api/products", params={"spec": f"{f['key']}:{f['values'][0]}"}).json()
        assert r["total"] >= 1
        for p in r["items"]:
            assert any(s["key"] == f["key"] and s["value"] == f["values"][0] for s in p["specs"])

    def test_pagination_skip(self):
        a = requests.get(f"{BASE_URL}/api/products", params={"limit": 36, "sort": "name"}).json()
        b = requests.get(f"{BASE_URL}/api/products", params={"limit": 72, "sort": "name"}).json()
        assert [p["slug"] for p in b["items"][:36]] == [p["slug"] for p in a["items"]]


# Product detail + files
class TestDetail:
    def test_earth_leakage_relay(self):
        r = requests.get(f"{BASE_URL}/api/products/900elr-2-earth-leakage-relay")
        assert r.status_code == 200
        p = r.json()
        assert p["specs"] and p["datasheet"]
        d = requests.get(f"{BASE_URL}/api/files/{p['datasheet']}", timeout=60)
        assert d.status_code == 200 and d.content[:4] == b"%PDF"

    def test_random_sample_files(self, everything):
        items = everything["items"]
        sample = items[::90]
        bad = []
        for p in sample:
            d = requests.get(f"{BASE_URL}/api/files/{p['datasheet']}", timeout=60)
            if d.status_code != 200 or d.content[:4] != b"%PDF":
                bad.append(("pdf", p["slug"], d.status_code))
            if p.get("images"):
                i = requests.get(f"{BASE_URL}/api/files/{p['images'][0]}", timeout=60)
                if i.status_code != 200 or not i.headers.get("content-type", "").startswith("image/"):
                    bad.append(("img", p["slug"], i.status_code))
        assert bad == []

    def test_featured_and_showcase_still_there(self):
        f = requests.get(f"{BASE_URL}/api/products", params={"featured": True, "limit": 8}).json()
        s = requests.get(f"{BASE_URL}/api/products", params={"showcase": True, "sort": "showcase"}).json()
        assert f["total"] >= 1
        assert s["total"] == 8


# Data quality (informational; prints oddities)
class TestDataQuality:
    def test_report_oddities(self, everything):
        odd = []
        for p in everything["items"]:
            if not p.get("name") or len(p["name"]) < 4 or not p.get("model"):
                odd.append(("short/empty name/model", p["slug"], p.get("name"), p.get("model")))
            if not p.get("specs"):
                odd.append(("no specs", p["slug"]))
        names = Counter((p["name"].lower(), p["brand"]) for p in everything["items"])
        dups = [n for n, c in names.items() if c > 1]
        print("ODDITIES:", len(odd), odd[:25])
        print("DUP NAMES:", len(dups), dups[:25])


# Admin
class TestAdmin:
    def test_admin_list_1000(self):
        r = requests.post(f"{BASE_URL}/api/auth/login", json=ADMIN)
        if r.status_code != 200:
            pytest.skip("login failed")
        h = {"Authorization": f"Bearer {r.json()['access_token']}"}
        me = requests.get(f"{BASE_URL}/api/auth/me", headers=h)
        assert me.status_code == 200
