import os
import requests

BASE_URL = None
for line in open("/app/frontend/.env"):
    if line.startswith("REACT_APP_BACKEND_URL="):
        BASE_URL = line.split("=", 1)[1].strip().strip('"').rstrip("/")
API = f"{BASE_URL}/api"


def admin_session():
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json={"email": "admin@ntcjaipur.com", "password": "NTC@Admin2026"})
    r.raise_for_status()
    tok = r.json().get("token") or r.json().get("access_token")
    if tok:
        s.headers["Authorization"] = f"Bearer {tok}"
    return s
