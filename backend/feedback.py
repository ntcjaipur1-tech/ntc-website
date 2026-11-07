import io
import csv
import os
import re
import secrets
import logging
from datetime import datetime, timezone, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request, BackgroundTasks
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field, EmailStr
from pymongo.errors import DuplicateKeyError

from email_service import send_email, feedback_request_html

logger = logging.getLogger(__name__)
RATING = Field(ge=1, le=5)
STATUSES = ("pending", "approved", "rejected")
_now = lambda: datetime.now(timezone.utc).isoformat()  # noqa: E731
_link = re.compile(r"https?://|www\.", re.I)


class FeedbackIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    company: str = Field(default="", max_length=120)
    email: EmailStr
    phone: str = Field(default="", max_length=20)
    product: str = Field(default="", max_length=200)
    overall: int = RATING
    quality: int = RATING
    response: int = RATING
    support: int = RATING
    comment: str = Field(min_length=10, max_length=2000)
    consent_publish: bool = False
    website: str = Field(default="", max_length=200)


class FeedbackStatus(BaseModel):
    status: str


class FeedbackRequestIn(BaseModel):
    origin: str = Field(max_length=200)


def _origin_ok(origin: str) -> str:
    origin = origin.rstrip("/")
    if not re.fullmatch(r"https://[a-z0-9.-]+(:\d+)?", origin):
        raise HTTPException(400, "Invalid site origin")
    return origin


def build_feedback_router(db, get_current_admin, cron_accept):
    r = APIRouter()

    async def token_for(inq: dict) -> str:
        if inq.get("feedback_token"):
            return inq["feedback_token"]
        tok = secrets.token_urlsafe(24)
        await db.inquiries.update_one({"id": inq["id"]}, {"$set": {"feedback_token": tok}})
        return tok

    async def email_request(inq: dict, origin: str, field: str) -> bool:
        tok = await token_for(inq)
        try:
            sent = await send_email(to=inq["email"], subject=f"How was your experience with NTC? ({inq['ref']})",
                                    html=feedback_request_html(inq, f"{origin}/feedback/{tok}"))
        except Exception as e:
            logger.error(f"Feedback request email failed: {e}")
            sent = None
        if sent:
            await db.inquiries.update_one({"id": inq["id"]}, {"$set": {field: _now()}})
        return bool(sent)

    # ---- public ----
    @r.get("/feedback/{token}")
    async def feedback_info(token: str):
        inq = await db.inquiries.find_one({"feedback_token": token}, {"_id": 0, "ref": 1, "name": 1, "company": 1, "email": 1, "phone": 1, "product": 1, "items": 1})
        if not inq:
            raise HTTPException(404, "This feedback link is not valid")
        done = await db.feedback.find_one({"token": token}, {"_id": 1})
        products = [i["product"] for i in inq.get("items") or [] if i.get("product")] or ([inq["product"]] if inq.get("product") else [])
        return {"ref": inq["ref"], "name": inq.get("name", ""), "company": inq.get("company", ""), "email": inq.get("email", ""),
                "phone": inq.get("phone", ""), "products": products, "submitted": bool(done)}

    @r.post("/feedback/{token}")
    async def submit_feedback(token: str, body: FeedbackIn):
        inq = await db.inquiries.find_one({"feedback_token": token}, {"_id": 0, "id": 1, "ref": 1})
        if not inq:
            raise HTTPException(404, "This feedback link is not valid")
        if body.website:
            raise HTTPException(400, "Submission rejected")
        if len(_link.findall(body.comment)) > 2:
            raise HTTPException(400, "Please remove links from your feedback")
        doc = body.model_dump(exclude={"website"})
        doc.update({"id": secrets.token_hex(12), "token": token, "inquiry_id": inq["id"], "ref": inq["ref"], "status": "pending",
                    "verified": True, "created_at": _now(), "updated_at": _now()})
        try:
            await db.feedback.insert_one(doc)
        except DuplicateKeyError:
            raise HTTPException(409, "Feedback for this enquiry has already been submitted. Thank you!")
        await db.inquiries.update_one({"id": inq["id"]}, {"$set": {"feedback_at": _now()}})
        return {"ok": True}

    @r.get("/testimonials")
    async def testimonials():
        rows = await db.feedback.find({"status": "approved", "consent_publish": True},
                                      {"_id": 0, "id": 1, "name": 1, "company": 1, "product": 1, "overall": 1, "comment": 1, "created_at": 1, "verified": 1}
                                      ).sort("created_at", -1).to_list(30)
        return rows

    # ---- admin ----
    def _query(rating, product, date_from, date_to, status):
        q = {}
        if rating:
            q["overall"] = rating
        if product:
            q["product"] = {"$regex": re.escape(product), "$options": "i"}
        if status:
            q["status"] = status
        if date_from or date_to:
            q["created_at"] = {}
            for d in (date_from, date_to):
                if d and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", d):
                    raise HTTPException(400, "Dates must be YYYY-MM-DD")
            try:
                if date_from:
                    q["created_at"]["$gte"] = datetime.fromisoformat(date_from).date().isoformat()
                if date_to:
                    q["created_at"]["$lt"] = (datetime.fromisoformat(date_to) + timedelta(days=1)).date().isoformat()
            except ValueError:
                raise HTTPException(400, "Invalid date")
        return q

    @r.get("/admin/feedback")
    async def admin_feedback(rating: Optional[int] = None, product: Optional[str] = None, date_from: Optional[str] = None,
                             date_to: Optional[str] = None, status: Optional[str] = None, user=Depends(get_current_admin)):
        q = _query(rating, product, date_from, date_to, status)
        items = await db.feedback.find(q, {"_id": 0, "token": 0}).sort("created_at", -1).to_list(2000)
        stats = await db.feedback.aggregate([{"$match": q}, {"$group": {"_id": None, "n": {"$sum": 1}, "overall": {"$avg": "$overall"}, "quality": {"$avg": "$quality"},
                                                          "response": {"$avg": "$response"}, "support": {"$avg": "$support"},
                                                          "pending": {"$sum": {"$cond": [{"$eq": ["$status", "pending"]}, 1, 0]}},
                                                          "approved": {"$sum": {"$cond": [{"$eq": ["$status", "approved"]}, 1, 0]}}}}]).to_list(1)
        s = stats[0] if stats else {"n": 0}
        s.pop("_id", None)
        return {"items": items, "stats": {k: (round(v, 2) if isinstance(v, float) else v) for k, v in s.items()}}

    @r.patch("/admin/feedback/{fid}")
    async def set_feedback_status(fid: str, body: FeedbackStatus, user=Depends(get_current_admin)):
        if body.status not in STATUSES:
            raise HTTPException(400, "Invalid status")
        fb = await db.feedback.find_one({"id": fid}, {"_id": 0, "consent_publish": 1})
        if not fb:
            raise HTTPException(404, "Not found")
        if body.status == "approved" and not fb.get("consent_publish"):
            raise HTTPException(400, "The customer did not allow publishing this feedback")
        await db.feedback.update_one({"id": fid}, {"$set": {"status": body.status, "updated_at": _now()}})
        return await db.feedback.find_one({"id": fid}, {"_id": 0, "token": 0})

    @r.delete("/admin/feedback/{fid}")
    async def delete_feedback(fid: str, user=Depends(get_current_admin)):
        fb = await db.feedback.find_one_and_delete({"id": fid}, {"_id": 0, "inquiry_id": 1})
        if not fb:
            raise HTTPException(404, "Not found")
        await db.inquiries.update_one({"id": fb.get("inquiry_id")}, {"$unset": {"feedback_at": ""}})
        return {"ok": True}

    @r.get("/admin/feedback-export")
    async def export_feedback(rating: Optional[int] = None, product: Optional[str] = None, date_from: Optional[str] = None,
                              date_to: Optional[str] = None, status: Optional[str] = None, user=Depends(get_current_admin)):
        rows = await db.feedback.find(_query(rating, product, date_from, date_to, status), {"_id": 0, "token": 0}).sort("created_at", -1).to_list(5000)
        cols = ["created_at", "ref", "name", "company", "email", "phone", "product", "overall", "quality", "response", "support", "comment", "consent_publish", "status"]
        buf = io.StringIO()
        w = csv.writer(buf)
        w.writerow(["Date", "Enquiry ref", "Name", "Company", "Email", "Mobile", "Product", "Overall", "Product quality", "Response time", "Support", "Feedback", "Consent to publish", "Status"])
        for row in rows:
            w.writerow([("'" + str(v) if str(v)[:1] in "=+-@" else v) for v in (row.get(c, "") for c in cols)])
        return StreamingResponse(iter(["\ufeff" + buf.getvalue()]), media_type="text/csv",
                                 headers={"Content-Disposition": f'attachment; filename="ntc-feedback-{datetime.now():%Y-%m-%d}.csv"'})

    @r.get("/admin/inquiries/{iid}/feedback-link")
    async def feedback_link(iid: str, user=Depends(get_current_admin)):
        inq = await db.inquiries.find_one({"id": iid}, {"_id": 0})
        if not inq:
            raise HTTPException(404, "Not found")
        return {"token": await token_for(inq), "submitted": bool(inq.get("feedback_at"))}

    @r.post("/admin/inquiries/{iid}/feedback-request")
    async def send_feedback_request(iid: str, body: FeedbackRequestIn, user=Depends(get_current_admin)):
        inq = await db.inquiries.find_one({"id": iid}, {"_id": 0})
        if not inq:
            raise HTTPException(404, "Not found")
        if inq.get("feedback_at"):
            raise HTTPException(400, "This customer has already given feedback")
        if not await email_request(inq, _origin_ok(body.origin), "feedback_requested_at"):
            raise HTTPException(502, "Email could not be sent, please try again")
        return {"ok": True}

    # ---- cron: auto request 3 days after enquiry ----
    async def auto_requests(origin: str):
        now = datetime.now(timezone.utc)
        q = {"created_at": {"$lte": (now - timedelta(days=3)).isoformat(), "$gte": (now - timedelta(days=10)).isoformat()},
             "feedback_auto_sent_at": {"$exists": False}, "feedback_at": {"$exists": False}, "name": {"$not": re.compile("^test", re.I)}}
        async for inq in db.inquiries.find(q, {"_id": 0}).limit(100):
            await db.inquiries.update_one({"id": inq["id"]}, {"$set": {"feedback_auto_sent_at": "sending"}})
            if not await email_request(inq, origin, "feedback_auto_sent_at"):
                await db.inquiries.update_one({"id": inq["id"]}, {"$unset": {"feedback_auto_sent_at": ""}})

    @r.post("/cron/feedback-requests", status_code=202)
    async def cron_feedback(request: Request, bg: BackgroundTasks):
        # Cron endpoints must ack 2xx immediately; enqueue/background the actual work.
        run_id = await cron_accept(request, "feedback-requests")
        if run_id:
            host = request.headers.get("x-forwarded-host") or request.url.hostname
            bg.add_task(auto_requests, os.environ.get("PUBLIC_SITE_URL") or f"https://{host}")
        return {"ok": True, "duplicate": not run_id}

    return r
