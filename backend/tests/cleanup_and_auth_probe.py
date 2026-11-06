# Cleanup TEST - inquiries created this run (by ref) + auth playbook checks
import os, sys, requests, uuid
B = os.environ["REACT_APP_BACKEND_URL"].rstrip("/")
s = requests.Session()
r = s.post(f"{B}/api/auth/login", json={"email": "admin@ntcjaipur.com", "password": "NTC@Admin2026"})
print("login", r.status_code, "set-cookie httponly", "httponly" in r.headers.get("set-cookie", "").lower())
t = r.json()
s.headers["Authorization"] = f"Bearer {t.get('token') or t.get('access_token')}"
for ref in sys.argv[1:]:
    lst = s.get(f"{B}/api/admin/inquiries").json()
    x = next((i for i in lst if i["ref"] == ref and i["name"].startswith("TEST")), None)
    if x:
        print("delete", ref, s.delete(f"{B}/api/admin/inquiries/{x['id']}").status_code)
print("remaining", [(i["ref"], i["name"]) for i in s.get(f"{B}/api/admin/inquiries").json()])
o = requests.options(f"{B}/api/auth/login", headers={"Origin": B, "Access-Control-Request-Method": "POST"})
print("cors", o.headers.get("access-control-allow-origin"), o.headers.get("access-control-allow-credentials"))
fake = f"TEST_{uuid.uuid4().hex[:6]}@example.com"
codes = [requests.post(f"{B}/api/auth/login", json={"email": fake, "password": "bad"}).status_code for _ in range(6)]
print("bruteforce codes", codes)
