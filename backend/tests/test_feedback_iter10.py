# Iteration 10 retest: date validation 400, filtered stats, delete feedback unsets feedback_at, inquiry delete cascades feedback
import json
from datetime import datetime, timezone
import pytest
import requests
from conftest_fb import API, admin_session

SEEDS = json.load(open("/tmp/fb_test_ids.json"))


def payload(**kw):
    p = {"name": "TEST - Reviewer", "company": "TEST Co", "email": "ntcjaipur1@gmail.com", "phone": "9999999999",
         "product": "TEST Motor", "overall": 5, "quality": 4, "response": 5, "support": 4,
         "comment": "TEST great service and quick quotation response.", "consent_publish": True, "website": ""}
    p.update(kw)
    return p


@pytest.fixture(scope="module")
def adm():
    return admin_session()


def _fb_for(adm, ref):
    return next(f for f in adm.get(f"{API}/admin/feedback").json()["items"] if f["ref"] == ref)


class TestSetup:
    def test_submit_all(self):
        for i, o in enumerate((5, 5, 3, 4, 5)):
            r = requests.post(f"{API}/feedback/{SEEDS[i]['token']}", json=payload(name=f"TEST - Seed {i}", overall=o))
            assert r.status_code == 200, r.text


# ---- date validation ----
class TestDates:
    @pytest.mark.parametrize("path,params", [("/admin/feedback", {"date_to": "not-a-date"}), ("/admin/feedback", {"date_from": "2026-13-45"}),
                                             ("/admin/feedback-export", {"date_from": "2026-13-45"}), ("/admin/feedback-export", {"date_to": "not-a-date"}),
                                             ("/admin/feedback", {"date_from": "2026-02-30"})])
    def test_bad_dates_400(self, adm, path, params):
        r = adm.get(f"{API}{path}", params=params)
        assert r.status_code == 400, f"{r.status_code} {r.text}"
        assert "detail" in r.json()

    def test_valid_dates_filter(self, adm):
        today = datetime.now(timezone.utc).date().isoformat()
        d = adm.get(f"{API}/admin/feedback", params={"date_from": today, "date_to": today}).json()
        assert len([f for f in d["items"] if f["ref"].startswith("TEST-FB")]) == 5
        assert adm.get(f"{API}/admin/feedback", params={"date_to": "2020-01-01"}).json()["items"] == []
        csv = adm.get(f"{API}/admin/feedback-export", params={"date_from": today}).content.decode("utf-8-sig").splitlines()
        assert len(csv) >= 6


# ---- stats follow filters ----
class TestStats:
    def test_stats_rating_filter(self, adm):
        d = adm.get(f"{API}/admin/feedback", params={"rating": 5}).json()
        assert d["stats"]["n"] == len(d["items"]) == 3
        assert d["stats"]["overall"] == 5

    def test_stats_empty_filter(self, adm):
        d = adm.get(f"{API}/admin/feedback", params={"date_to": "2020-01-01"}).json()
        assert d["items"] == [] and d["stats"]["n"] == 0

    def test_stats_all(self, adm):
        d = adm.get(f"{API}/admin/feedback").json()
        assert d["stats"]["n"] == len(d["items"]) and d["stats"]["pending"] == len(d["items"])


# ---- delete feedback unsets feedback_at ----
class TestDeleteFeedback:
    def test_delete_then_resubmit(self, adm):
        s = SEEDS[0]
        assert adm.get(f"{API}/admin/inquiries/{s['id']}/feedback-link").json()["submitted"] is True
        f = _fb_for(adm, "TEST-FB-0")
        assert adm.delete(f"{API}/admin/feedback/{f['id']}").status_code == 200
        link = adm.get(f"{API}/admin/inquiries/{s['id']}/feedback-link").json()
        assert link["submitted"] is False and link["token"] == s["token"]
        assert requests.get(f"{API}/feedback/{s['token']}").json()["submitted"] is False
        # bad origin -> 400 for origin (not 'already given'), proves the feedback_at guard is gone without sending email
        r = adm.post(f"{API}/admin/inquiries/{s['id']}/feedback-request", json={"origin": "http://bad"})
        assert r.status_code == 400 and "origin" in r.json()["detail"].lower(), r.text
        r = requests.post(f"{API}/feedback/{s['token']}", json=payload(name="TEST - Seed 0 again"))
        assert r.status_code == 200
        assert adm.get(f"{API}/admin/inquiries/{s['id']}/feedback-link").json()["submitted"] is True


# ---- delete inquiry cascades feedback ----
class TestDeleteInquiry:
    def test_cascade(self, adm):
        s = SEEDS[4]
        f = _fb_for(adm, "TEST-FB-4")
        assert adm.patch(f"{API}/admin/feedback/{f['id']}", json={"status": "approved"}).status_code == 200
        assert any(t["id"] == f["id"] for t in requests.get(f"{API}/testimonials").json())
        assert adm.delete(f"{API}/admin/inquiries/{s['id']}").status_code == 200
        assert all(t["id"] != f["id"] for t in requests.get(f"{API}/testimonials").json())
        assert all(x["id"] != f["id"] for x in adm.get(f"{API}/admin/feedback").json()["items"])
        assert requests.get(f"{API}/feedback/{s['token']}").status_code == 404
