# Series grouping: group=true listing, variants, related, admin auto-series
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"
MIBRX = "mibrx-sc-ro04-digital-output-miniature-io-card"
DIGIX = "digix-4-compact-plc"


def creds():
    return {"email": "admin@ntcjaipur.com", "password": "NTC@Admin2026"}


@pytest.fixture(scope="module")
def admin():
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json=creds())
    if r.status_code != 200:
        pytest.skip(f"login failed {r.status_code}")
    tok = r.json().get("token") or r.json().get("access_token")
    if tok:
        s.headers["Authorization"] = f"Bearer {tok}"
    return s


@pytest.fixture(scope="module")
def all_products():
    return requests.get(f"{API}/products", params={"limit": 1000}).json()


# --- Series fields on every product
def test_every_product_has_series(all_products):
    real = [p for p in all_products["items"] if not p["slug"].startswith("test")]
    assert len(real) >= 937
    missing = [p["slug"] for p in real if not p.get("series") or not p.get("series_name")]
    assert not missing, missing[:10]


# --- group=true listing
def test_group_total_and_variant_counts(all_products):
    r = requests.get(f"{API}/products", params={"group": "true", "limit": 1000})
    assert r.status_code == 200
    d = r.json()
    real = [p for p in d["items"] if not p["slug"].startswith("test")]
    assert 360 <= len(real) <= 390, len(real)
    series = [p["series"] for p in d["items"]]
    assert len(series) == len(set(series)), "duplicate series in grouped output"
    assert sum(p["variant_count"] for p in real) >= 937 - 5
    assert all("_id" not in p for p in d["items"])
    mib = [p for p in d["items"] if p["series"] == "selec-plcs-mibrx"]
    assert mib and mib[0]["variant_count"] == 30


def test_ungrouped_unchanged():
    d = requests.get(f"{API}/products", params={"limit": 5}).json()
    assert d["total"] >= 937 and len(d["items"]) == 5
    assert "variant_count" not in d["items"][0]


def test_group_pagination():
    a = requests.get(f"{API}/products", params={"group": "true", "limit": 20, "skip": 0, "sort": "name"}).json()
    b = requests.get(f"{API}/products", params={"group": "true", "limit": 20, "skip": 20, "sort": "name"}).json()
    c = requests.get(f"{API}/products", params={"group": "true", "limit": 40, "sort": "name"}).json()
    assert a["total"] == b["total"] == c["total"]
    assert len(a["items"]) == 20 and len(b["items"]) == 20
    assert [p["slug"] for p in a["items"] + b["items"]] == [p["slug"] for p in c["items"]]


def test_group_pagination_default_sort_stable():
    a = requests.get(f"{API}/products", params={"group": "true", "limit": 36}).json()
    b = requests.get(f"{API}/products", params={"group": "true", "limit": 72}).json()
    assert [p["slug"] for p in b["items"][:36]] == [p["slug"] for p in a["items"]]


def test_group_with_category_brand_filter():
    d = requests.get(f"{API}/products", params={"group": "true", "category": "plcs", "brand": "selec", "limit": 1000}).json()
    assert d["total"] == len(d["items"]) > 0
    assert all(p["category"] == "plcs" and p["brand"] == "selec" for p in d["items"])
    assert any(p["series"] == "selec-plcs-digix" and p["variant_count"] == 8 for p in d["items"])


def test_group_with_q_variant_model():
    d = requests.get(f"{API}/products", params={"group": "true", "q": "TWCT", "limit": 100}).json()
    assert d["total"] >= 1
    assert any(p["series"] == "selec-current-transformers-twct" for p in d["items"])


def test_group_with_spec_filter():
    f = requests.get(f"{API}/products/facets").json()
    key, val = f[0]["key"], f[0]["values"][0]
    g = requests.get(f"{API}/products", params={"group": "true", "spec": f"{key}:{val}", "limit": 1000}).json()
    u = requests.get(f"{API}/products", params={"spec": f"{key}:{val}", "limit": 1000}).json()
    assert 0 < g["total"] <= u["total"]
    assert sum(p["variant_count"] for p in g["items"]) == u["total"]


# --- variants endpoint
def test_variants_mibrx():
    r = requests.get(f"{API}/products/{MIBRX}/variants")
    assert r.status_code == 200
    d = r.json()
    assert d["series_name"] == "MiBRX Series"
    assert len(d["items"]) == 30
    assert MIBRX in [v["slug"] for v in d["items"]]
    assert {"slug", "name", "model"} <= set(d["items"][0].keys())


def test_variants_404():
    assert requests.get(f"{API}/products/does-not-exist-xyz/variants").status_code == 404


# --- related endpoint
def test_related_other_series():
    r = requests.get(f"{API}/products/{DIGIX}/related")
    assert r.status_code == 200
    items = r.json()
    assert 1 <= len(items) <= 4
    ser = [p["series"] for p in items]
    assert "selec-plcs-digix" not in ser and len(set(ser)) == len(ser)


# --- admin create/update auto sets series
def test_admin_create_update_sets_series(admin):
    cats = requests.get(f"{API}/categories").json()
    cat = next(c["slug"] for c in cats if c["slug"] == "plcs")
    payload = {"name": "TEST_Series Probe", "model": "TESTSER-100", "category": cat, "brand": "selec"}
    r = admin.post(f"{API}/admin/products", json=payload)
    assert r.status_code in (200, 201), r.text
    p = r.json()
    pid, slug = p.get("id"), p.get("slug")
    try:
        g = requests.get(f"{API}/products/{slug}").json()
        assert g["series"] == "selec-plcs-testser" and g["series_name"] == "TESTSER Series"
        u = admin.put(f"{API}/admin/products/{pid}", json={**payload, "model": "ZZTEST-5"})
        assert u.status_code == 200, u.text
        g = requests.get(f"{API}/products/{slug}").json()
        assert g["series"] == "selec-plcs-zztest" and g["series_name"] == "ZZTEST Series"
    finally:
        d = admin.delete(f"{API}/admin/products/{pid}")
        assert d.status_code in (200, 204, 404)
