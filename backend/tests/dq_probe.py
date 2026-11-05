"""Data-quality probe for imported catalogue (informational, not a pytest)."""
import os
import requests
from collections import Counter, defaultdict

B = os.environ["REACT_APP_BACKEND_URL"].rstrip("/")
items = requests.get(f"{B}/api/products", params={"limit": 1000}).json()["items"]
items = [p for p in items if not p["slug"].startswith("test")]
byname = defaultdict(list)
for p in items:
    byname[(p["name"].lower(), p["brand"])].append(p)
print("== duplicate name groups (name -> models/categories)")
for k, v in list(byname.items()):
    if len(v) > 1:
        print(k[0], "|", [(x["model"], x["category"]) for x in v][:6])
dm = Counter((p["model"].lower(), p["brand"]) for p in items)
print("== duplicate models:", [(k, n) for k, n in dm.items() if n > 1][:30])
print("== category x brand")
cb = Counter((p["category"], p["brand"]) for p in items)
for k, n in sorted(cb.items()):
    print(k, n)
kw = {"counters": ["counter", "totaliser", "totalizer", "tachometer", "rpm", "hour"],
      "timers": ["timer"], "current-transformers": ["ct", "current transformer", "transformer"],
      "relays": ["relay"], }
print("== suspicious category vs name")
for p in items:
    n = p["name"].lower()
    if p["category"] == "timers" and "timer" not in n:
        print("timers?", p["slug"], p["name"])
    if p["category"] == "current-transformers" and "transformer" not in n and "ct" not in n:
        print("ct?", p["slug"], p["name"])
    if "timer" in n and p["category"] not in ("timers",):
        print("timer in other cat:", p["slug"], p["category"])
    if "temperature controller" in n and p["category"] != "process-controllers" and "temperature" not in p["category"]:
        print("tempctrl in:", p["slug"], p["category"])
    if p["category"] == "accessories":
        print("accessory:", p["name"], "|", p["model"])
print("== short/odd names")
for p in items:
    if p["name"].isupper() and len(p["name"]) < 8 or any(ch in p["name"] for ch in "?{}[]") or len(p["name"]) > 90:
        print("odd:", p["slug"], repr(p["name"]))
print("== specs count dist", Counter(min(len(p.get("specs") or []), 10) for p in items))
print("== empty short_description", sum(1 for p in items if not p.get("short_description")))
