import os
import re
import uuid
import secrets
from datetime import datetime, timezone, timedelta

import httpx
from html import escape
from typing import Optional
from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel, Field, EmailStr

SESSION_DATA_URL = "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data"
COOKIE = "customer_session"


class SessionIn(BaseModel):
    session_id: str = Field(min_length=8, max_length=300)


class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class ForgotIn(BaseModel):
    email: EmailStr
    origin: str = Field(max_length=200)


class ResetIn(BaseModel):
    token: str = Field(min_length=20, max_length=200)
    password: str = Field(min_length=8, max_length=128)


def build_customer_router(db, make_token, set_auth_cookies, hash_password, verify_password, send_email):
    r = APIRouter()
    PUBLIC = {"_id": 0, "password_hash": 0}

    async def start_session(user_id: str, response: Response, token: Optional[str] = None):
        now = datetime.now(timezone.utc)
        token = token or secrets.token_urlsafe(32)
        await db.customer_sessions.insert_one({"user_id": user_id, "session_token": token, "expires_at": now + timedelta(days=7), "created_at": now})
        response.set_cookie(COOKIE, token, httponly=True, secure=True, samesite="none", max_age=7 * 86400, path="/")
        return await db.customers.find_one({"user_id": user_id}, PUBLIC)

    def ident(request: Request, email: str) -> str:
        ip = request.headers.get("x-forwarded-for", "").split(",")[0].strip() or (request.client.host if request.client else "x")
        return f"cust:{ip}:{email}"

    @r.post("/customer/register")
    async def register(body: RegisterIn, response: Response):
        email = body.email.lower()
        existing = await db.customers.find_one({"email": email}, {"_id": 0, "password_hash": 1})
        if existing:
            raise HTTPException(409, "An account with this email already exists. Sign in instead" + ("" if existing.get("password_hash") else " with Google") + ".")
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        await db.customers.insert_one({"user_id": user_id, "email": email, "name": body.name.strip(), "picture": "", "password_hash": hash_password(body.password),
                                       "auth": "password", "created_at": datetime.now(timezone.utc).isoformat()})
        return {"kind": "customer", **await start_session(user_id, response)}

    @r.post("/customer/login")
    async def password_login(body: LoginIn, request: Request, response: Response):
        email = body.email.lower()
        key = ident(request, email)
        att = await db.login_attempts.find_one({"identifier": key})
        now = datetime.now(timezone.utc).isoformat()
        if att and att.get("locked_until"):
            if att["locked_until"] > now:
                raise HTTPException(429, "Too many failed attempts. Try again in 15 minutes.")
            await db.login_attempts.delete_many({"identifier": key})
            att = None
        user = await db.customers.find_one({"email": email}, {"_id": 0})
        if not user or not user.get("password_hash") or not verify_password(body.password, user["password_hash"]):
            count = (att.get("count", 0) if att else 0) + 1
            upd = {"count": count}
            if count >= 5:
                upd["locked_until"] = (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat()
            await db.login_attempts.update_one({"identifier": key}, {"$set": upd}, upsert=True)
            if user and not user.get("password_hash"):
                raise HTTPException(401, "This email uses Google sign-in. Please continue with Google.")
            raise HTTPException(401, "Invalid email or password")
        await db.login_attempts.delete_many({"identifier": key})
        return {"kind": "customer", **await start_session(user["user_id"], response)}

    @r.post("/customer/forgot-password")
    async def forgot(body: ForgotIn):
        origin = body.origin.rstrip("/")
        if not re.fullmatch(r"https://[a-z0-9.-]+(:\d+)?", origin):
            raise HTTPException(400, "Invalid site origin")
        user = await db.customers.find_one({"email": body.email.lower(), "password_hash": {"$exists": True}}, {"_id": 0, "user_id": 1, "name": 1, "email": 1})
        if user:
            tok = secrets.token_urlsafe(32)
            await db.password_reset_tokens.insert_one({"token": tok, "user_id": user["user_id"], "used": False,
                                                        "expires_at": datetime.now(timezone.utc) + timedelta(hours=1)})
            html = (f'<table role="presentation" width="100%"><tr><td style="padding:24px;font-family:Arial,sans-serif">'
                    f'<h2 style="color:#0b2a66;margin:0 0 8px">Reset your NTC password</h2><p style="color:#334155;font-size:14px">Hello {escape(user["name"])}, click below to set a new password. The link works for 1 hour.</p>'
                    f'<p style="margin:18px 0"><a href="{escape(origin)}/account/reset?token={tok}" style="background:#f5821f;color:#ffffff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:bold">Set new password</a></p>'
                    f'<p style="color:#64748b;font-size:12px">If you did not ask for this, you can ignore this email.</p></td></tr></table>')
            try:
                await send_email(to=user["email"], subject="Reset your NTC account password", html=html)
            except Exception:
                pass
        return {"ok": True}

    @r.post("/customer/reset-password")
    async def reset(body: ResetIn, response: Response):
        t = await db.password_reset_tokens.find_one({"token": body.token}, {"_id": 0})
        exp = t and t["expires_at"]
        if exp is not None and getattr(exp, "tzinfo", None) is None:
            exp = exp.replace(tzinfo=timezone.utc)
        if not t or t.get("used") or exp < datetime.now(timezone.utc):
            raise HTTPException(400, "This reset link is invalid or has expired")
        await db.customers.update_one({"user_id": t["user_id"]}, {"$set": {"password_hash": hash_password(body.password)}})
        await db.password_reset_tokens.update_one({"token": body.token}, {"$set": {"used": True}})
        await db.customer_sessions.delete_many({"user_id": t["user_id"]})
        return {"kind": "customer", **await start_session(t["user_id"], response)}

    async def current_customer(request: Request) -> dict:
        token = request.cookies.get(COOKIE)
        auth = request.headers.get("X-Customer-Session", "")
        token = token or auth
        if not token:
            raise HTTPException(401, "Not signed in")
        s = await db.customer_sessions.find_one({"session_token": token}, {"_id": 0})
        if not s:
            raise HTTPException(401, "Session not found")
        exp = s["expires_at"]
        if isinstance(exp, str):
            exp = datetime.fromisoformat(exp)
        if exp.tzinfo is None:
            exp = exp.replace(tzinfo=timezone.utc)
        if exp < datetime.now(timezone.utc):
            await db.customer_sessions.delete_one({"session_token": token})
            raise HTTPException(401, "Session expired")
        user = await db.customers.find_one({"user_id": s["user_id"]}, PUBLIC)
        if not user:
            raise HTTPException(401, "User not found")
        return user

    async def admin_login(email: str, name: str, response: Response):
        user = await db.users.find_one({"email": email}, {"_id": 0, "password_hash": 0})
        if not user:
            user = {"id": str(uuid.uuid4()), "email": email, "name": name or "NTC Admin", "role": "admin", "auth": "google",
                    "created_at": datetime.now(timezone.utc).isoformat()}
            await db.users.insert_one(dict(user))
            user.pop("_id", None)
        elif user.get("role") != "admin":
            raise HTTPException(403, "Not an admin account")
        access = make_token(user["id"], email, "access", timedelta(hours=8))
        refresh = make_token(user["id"], email, "refresh", timedelta(days=7))
        set_auth_cookies(response, access, refresh)
        return {"kind": "admin", "id": user["id"], "email": email, "name": user.get("name"), "role": "admin", "access_token": access}

    @r.post("/auth/google/session")
    async def google_session(body: SessionIn, response: Response):
        try:
            async with httpx.AsyncClient(timeout=15) as client:
                resp = await client.get(SESSION_DATA_URL, headers={"X-Session-ID": body.session_id})
        except httpx.HTTPError:
            raise HTTPException(502, "Google sign-in service unavailable, please try again")
        if resp.status_code != 200:
            raise HTTPException(401, "Google sign-in failed or expired, please try again")
        data = resp.json()
        email = (data.get("email") or "").lower().strip()
        if not email:
            raise HTTPException(401, "Google account has no email")
        admins = {e.strip().lower() for e in os.environ["ADMIN_GOOGLE_EMAILS"].split(",") if e.strip()}
        if email in admins:
            return await admin_login(email, data.get("name", ""), response)
        now = datetime.now(timezone.utc)
        existing = await db.customers.find_one({"email": email}, {"_id": 0, "user_id": 1})
        user_id = existing["user_id"] if existing else f"user_{uuid.uuid4().hex[:12]}"
        await db.customers.update_one({"email": email}, {"$set": {"name": data.get("name", ""), "picture": data.get("picture", ""), "last_login": now.isoformat()},
                                                          "$setOnInsert": {"user_id": user_id, "email": email, "created_at": now.isoformat()}}, upsert=True)
        user = await start_session(user_id, response, data.get("session_token"))
        return {"kind": "customer", **user}

    @r.get("/customer/me")
    async def customer_me(request: Request):
        return await current_customer(request)

    @r.post("/customer/logout")
    async def customer_logout(request: Request, response: Response):
        token = request.cookies.get(COOKIE)
        if token:
            await db.customer_sessions.delete_one({"session_token": token})
        response.delete_cookie(COOKIE, path="/", secure=True, samesite="none")
        return {"ok": True}

    @r.get("/customer/inquiries")
    async def customer_inquiries(request: Request):
        user = await current_customer(request)
        rows = await db.inquiries.find({"email": {"$regex": f"^{re.escape(user['email'])}$", "$options": "i"}},
                                       {"_id": 0, "ref": 1, "created_at": 1, "status": 1, "product": 1, "quantity": 1, "brand_model": 1, "items": 1,
                                        "feedback_token": 1, "feedback_at": 1, "message": 1}).sort("created_at", -1).to_list(200)
        return rows

    return r
