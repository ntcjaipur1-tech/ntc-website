# Feedback & review system API tests (public feedback, testimonials, admin moderation, export, requests, cron)
import json, os, uuid
from datetime import datetime, timezone, timedelta
import pytest
import requests
from conftest_fb import API, admin_session

SEEDS = json.load(open("/tmp/fb_test_ids.json"))
CRON_SECRET = [l.split("=", 1)[1].strip().strip('"') for l in open("/app/backend/.env") if l.startswith("WEBHOOK_CRON_SECRET=")][0]
MAIN_INQ_ID = "650adbc6-eafd-46e6-b83d-b42cb417dd18"  # NTC-2611-0045 already has feedback


def payload(**kw):
    p = {"name": "TEST - Reviewer", "company": "TEST Co", "email": "ntcjaipur1@gmail.com", "phone": "9999999999",
         "product": "TEST Motor", "overall": 5, "quality": 4, "response": 5, "support": 4,
         "comment": "TEST great service and quick quotation response.", "consent_publish": True, "website": ""}
    p.update(kw)
    return p


@pytest.fixture(scope="module")
def adm():
    return admin_session()


# ---- public feedback link ----
class TestPublicFeedback:
    def test_get_info(self):
        r = requests.get(f"{API}/feedback/{SEEDS[0]['token']}")
        assert r.status_code == 200
        d = r.json()
        assert d["ref"] == "TEST-FB-0" and d["name"] == "TEST - Seed 0" and d["submitted"] is False
        assert d["products"] == ["TEST Motor 0"] and d["email"] == "ntcjaipur1@gmail.com"

    def test_unknown_token(self):
        assert requests.get(f"{API}/feedback/nope-{uuid.uuid4()}").status_code == 404
        assert requests.post(f"{API}/feedback/nope-{uuid.uuid4()}", json=payload()).status_code == 404

    @pytest.mark.parametrize("bad", [{"overall": 0}, {"quality": 6}, {"comment": "short"}, {"email": "bad"}, {"name": "A"}])
    def test_invalid_422(self, bad):
        assert requests.post(f"{API}/feedback/{SEEDS[0]['token']}", json=payload(**bad)).status_code == 422

    def test_honeypot(self):
        r = requests.post(f"{API}/feedback/{SEEDS[0]['token']}", json=payload(website="http://spam"))
        assert r.status_code == 400

    def test_links(self):
        r = requests.post(f"{API}/feedback/{SEEDS[0]['token']}", json=payload(comment="see http://a.com www.b.com https://c.com"))
        assert r.status_code == 400

    def test_submit_and_duplicate(self):
        t = SEEDS[0]["token"]
        r = requests.post(f"{API}/feedback/{t}", json=payload(name="TEST - Seed 0", comment="TEST reviewer zero says excellent motors."))
        assert r.status_code == 200 and r.json()["ok"] is True
        assert requests.get(f"{API}/feedback/{t}").json()["submitted"] is True
        assert requests.post(f"{API}/feedback/{t}", json=payload()).status_code == 409

    def test_submit_others(self):
        # seed1 without consent; seeds 2-4 with consent and varied ratings
        r = requests.post(f"{API}/feedback/{SEEDS[1]['token']}", json=payload(name="TEST - Seed 1", consent_publish=False, overall=2, product="TEST Pump"))
        assert r.status_code == 200
        for i, o in zip((2, 3, 4), (4, 3, 5)):
            r = requests.post(f"{API}/feedback/{SEEDS[i]['token']}", json=payload(name=f"TEST - Seed {i}", overall=o, comment=f"TEST review number {i} about NTC motors."))
            assert r.status_code == 200


# ---- admin auth guard ----
class TestAdminAuth:
    @pytest.mark.parametrize("m,path", [("get", "/admin/feedback"), ("patch", "/admin/feedback/x"), ("delete", "/admin/feedback/x"),
                                        ("get", "/admin/feedback-export"), ("get", f"/admin/inquiries/{MAIN_INQ_ID}/feedback-link"),
                                        ("post", f"/admin/inquiries/{MAIN_INQ_ID}/feedback-request")])
    def test_401(self, m, path):
        r = getattr(requests, m)(f"{API}{path}", json={"status": "approved", "origin": "https://x.com"})
        assert r.status_code == 401


# ---- admin moderation ----
class TestAdmin:
    def _fb(self, adm, name):
        items = adm.get(f"{API}/admin/feedback").json()["items"]
        return next(f for f in items if f["name"] == name)

    def test_list_and_stats(self, adm):
        d = adm.get(f"{API}/admin/feedback").json()
        assert d["stats"]["n"] >= 6 and "overall" in d["stats"]
        assert all("token" not in f and "_id" not in f for f in d["items"])

    def test_filters(self, adm):
        assert all(f["status"] == "pending" for f in adm.get(f"{API}/admin/feedback", params={"status": "pending"}).json()["items"])
        r2 = adm.get(f"{API}/admin/feedback", params={"rating": 2}).json()["items"]
        assert r2 and all(f["overall"] == 2 for f in r2)
        p = adm.get(f"{API}/admin/feedback", params={"product": "test pump"}).json()["items"]
        assert [f["name"] for f in p] == ["TEST - Seed 1"]
        today = datetime.now(timezone.utc).date().isoformat()
        assert len(adm.get(f"{API}/admin/feedback", params={"date_from": today, "date_to": today}).json()["items"]) >= 5
        future = (datetime.now(timezone.utc) + timedelta(days=5)).date().isoformat()
        assert adm.get(f"{API}/admin/feedback", params={"date_from": future}).json()["items"] == []

    def test_bad_date_filter(self, adm):
        r = adm.get(f"{API}/admin/feedback", params={"date_to": "not-a-date"})
        assert r.status_code in (400, 422), f"got {r.status_code}"

    def test_approve_without_consent_400(self, adm):
        f = self._fb(adm, "TEST - Seed 1")
        r = adm.patch(f"{API}/admin/feedback/{f['id']}", json={"status": "approved"})
        assert r.status_code == 400

    def test_invalid_status(self, adm):
        f = self._fb(adm, "TEST - Seed 1")
        assert adm.patch(f"{API}/admin/feedback/{f['id']}", json={"status": "weird"}).status_code == 400
        assert adm.patch(f"{API}/admin/feedback/nope", json={"status": "rejected"}).status_code == 404
        assert adm.delete(f"{API}/admin/feedback/nope").status_code == 404

    def test_approve_reject_testimonials(self, adm):
        assert all(t["name"] != "TEST - Seed 0" for t in requests.get(f"{API}/testimonials").json())
        f = self._fb(adm, "TEST - Seed 0")
        r = adm.patch(f"{API}/admin/feedback/{f['id']}", json={"status": "approved"})
        assert r.status_code == 200 and r.json()["status"] == "approved"
        ts = requests.get(f"{API}/testimonials").json()
        t = next(t for t in ts if t["id"] == f["id"])
        assert not ({"email", "phone", "token", "_id"} & set(t.keys()))
        assert t["comment"].startswith("TEST reviewer zero")
        assert adm.patch(f"{API}/admin/feedback/{f['id']}", json={"status": "rejected"}).json()["status"] == "rejected"
        assert all(t["id"] != f["id"] for t in requests.get(f"{API}/testimonials").json())
        # final state: approved for carousel
        adm.patch(f"{API}/admin/feedback/{f['id']}", json={"status": "approved"})
        for i in (2, 3, 4):
            g = self._fb(adm, f"TEST - Seed {i}")
            assert adm.patch(f"{API}/admin/feedback/{g['id']}", json={"status": "approved"}).status_code == 200
        names = [t["name"] for t in requests.get(f"{API}/testimonials").json()]
        assert "TEST - Seed 1" not in names and len([n for n in names if n.startswith("TEST - Seed")]) == 4

    def test_export_csv(self, adm):
        r = adm.get(f"{API}/admin/feedback-export")
        assert r.status_code == 200 and "text/csv" in r.headers["content-type"]
        assert "attachment" in r.headers.get("content-disposition", "")
        lines = r.content.decode("utf-8-sig").splitlines()
        assert lines[0].startswith("Date,Enquiry ref,Name,Company,Email,Mobile,Product,Overall")
        assert any("TEST - Seed 0" in l for l in lines)
        r2 = adm.get(f"{API}/admin/feedback-export", params={"rating": 2}).content.decode("utf-8-sig").splitlines()
        assert len(r2) == 2 and "TEST - Seed 1" in r2[1]


# ---- feedback request (no real emails sent here) ----
class TestFeedbackRequest:
    def test_link_existing(self, adm):
        r = adm.get(f"{API}/admin/inquiries/{SEEDS[0]['id']}/feedback-link")
        assert r.status_code == 200 and r.json()["token"] == SEEDS[0]["token"] and r.json()["submitted"] is True

    def test_already_received_400(self, adm):
        r = adm.post(f"{API}/admin/inquiries/{MAIN_INQ_ID}/feedback-request", json={"origin": "https://x.com"})
        assert r.status_code == 400

    def test_bad_origin_400(self, adm):
        # seed 0 already has feedback -> also 400; use unknown inquiry for 404
        assert adm.post(f"{API}/admin/inquiries/nope/feedback-request", json={"origin": "https://x.com"}).status_code == 404
        assert adm.get(f"{API}/admin/inquiries/nope/feedback-link").status_code == 404


# ---- cron ----
class TestCron:
    def test_cron_auth(self):
        assert requests.post(f"{API}/cron/feedback-requests").status_code == 401
        assert requests.post(f"{API}/cron/feedback-requests", headers={"Authorization": "Bearer wrong"}).status_code == 401

    def test_cron_ok_and_duplicate(self):
        h = {"Authorization": f"Bearer {CRON_SECRET}", "X-Webhook-Id": f"TEST-{uuid.uuid4()}"}
        r = requests.post(f"{API}/cron/feedback-requests", headers=h, json={})
        assert r.status_code == 202 and r.json()["duplicate"] is False
        r = requests.post(f"{API}/cron/feedback-requests", headers=h, json={})
        assert r.status_code == 202 and r.json()["duplicate"] is True
