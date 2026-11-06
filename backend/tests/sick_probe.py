# Probe: SICK series grouping counts + model variants (run directly)
import os, requests
B = os.environ["REACT_APP_BACKEND_URL"].rstrip("/")
r = requests.get(f"{B}/api/products", params={"brand": "sick", "group": "true", "limit": 100}).json()
items = r.get("items", r) if isinstance(r, dict) else r
print("grouped resp keys", list(r.keys()) if isinstance(r, dict) else "list", "count", len(items), "total", r.get("total") if isinstance(r, dict) else "")
for it in items:
    print(" ", it.get("series") or it.get("name"), it.get("variant_count") or it.get("count"), bool(it.get("images")))
r2 = requests.get(f"{B}/api/products", params={"brand": "sick", "limit": 200}).json()
print("ungrouped total", r2.get("total") if isinstance(r2, dict) else len(r2))
p = requests.get(f"{B}/api/products/sick-imx-m12-x-1-inductive-proximity-sensor").json()
print("name", p.get("name"), "model", p.get("model"))
print("specs", str(p.get("specs"))[:300])
print("features", str(p.get("features"))[:200])
for k in ("variants", "series_models", "siblings"):
    if k in p:
        print(k, [(v.get("model"), v.get("slug")) for v in p[k]])
s = requests.Session()
t = s.post(f"{B}/api/auth/login", json={"email": "admin@ntcjaipur.com", "password": "NTC@Admin2026"}).json()
s.headers["Authorization"] = f"Bearer {t.get('token') or t.get('access_token')}"
lst = s.get(f"{B}/api/admin/inquiries").json()
print("inquiries", len(lst), [(x["ref"], x["name"]) for x in lst if x["name"].startswith("TEST")])
