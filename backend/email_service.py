import os
import re
import asyncio
import ipaddress
import logging
import httpx
from html import escape
from html.parser import HTMLParser
from urllib.parse import urlparse

logger = logging.getLogger(__name__)

EMAIL_BASE_URL = "https://integrations.emergentagent.com"

_SHORTENERS = ("bit.ly", "tinyurl.com", "t.co", "is.gd", "cutt.ly", "goo.gl", "rebrand.ly")
_CRED_ASK = ("reply with your password", "reply with the code", "send your password", "cvv",
             "send us your password", "enter your password below", "confirm your card number",
             "your full card number", "seed phrase", "recovery phrase", "verify your card",
             "social security number", "confirm your bank details")
_HOSTISH = re.compile(r"\b(?:https?://)?((?:[a-z0-9-]+\.)+[a-z]{2,})", re.I)


def _host_ok(host: str) -> bool:
    if not host or "xn--" in host:
        return False
    try:
        ipaddress.ip_address(host)
        return False
    except ValueError:
        pass
    return not any(host == s or host.endswith("." + s) for s in _SHORTENERS)


def _same_site(shown: str, real: str) -> bool:
    return shown == real or real.endswith("." + shown) or shown.endswith("." + real)


class _EmailScan(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags, self.urls, self.anchors = set(), [], []
        self._href, self._text = None, []

    def handle_starttag(self, tag, attrs):
        self.tags.add(tag.lower())
        self.urls += [v for k, v in attrs if k.lower() in ("href", "src") and v]
        if tag.lower() == "a":
            self._href = dict((k.lower(), v) for k, v in attrs).get("href")
            self._text = []

    def handle_data(self, data):
        if self._href is not None:
            self._text.append(data)

    def handle_endtag(self, tag):
        if tag.lower() == "a" and self._href is not None:
            self.anchors.append((self._href, "".join(self._text)))
            self._href, self._text = None, []


def _assert_safe_email(subject: str, html: str) -> None:
    scan = _EmailScan()
    scan.feed(html)
    if scan.tags & {"form", "input", "textarea", "select"}:
        raise ValueError("No forms or input fields in email (G2)")
    body = f"{subject}\n{html}".lower()
    for p in _CRED_ASK:
        if p in body:
            raise ValueError(f"Email asks the recipient for credentials: {p!r} (G2)")
    for url in scan.urls:
        low = url.strip().lower()
        if low.startswith(("mailto:", "tel:", "cid:", "#")):
            continue
        if not low.startswith("https://"):
            raise ValueError(f"Email links/assets must be absolute https: {url!r} (G3)")
        host = urlparse(low).hostname or ""
        if not _host_ok(host) or urlparse(low).username is not None:
            raise ValueError(f"Shortened, numeric-host or credential-bearing URL: {url!r} (G3)")
    for href, text in scan.anchors:
        real = urlparse(href.strip().lower()).hostname or ""
        if not real:
            continue
        for m in _HOSTISH.finditer(text):
            if not _same_site(m.group(1).lower(), real):
                raise ValueError(f"Anchor text {m.group(1)!r} != real link host {real!r} (G3)")


async def send_email(*, to: str, subject: str, html: str):
    _assert_safe_email(subject, html)
    payload = {"to": [to], "subject": subject, "html": html, "from_name": os.environ["EMAIL_FROM_NAME"]}
    if os.environ.get("OWNER_EMAIL"):
        payload["contact_email"] = os.environ["OWNER_EMAIL"]
    resp = None
    for attempt in range(3):
        try:
            async with httpx.AsyncClient(timeout=12) as client:
                resp = await client.post(f"{EMAIL_BASE_URL}/api/v1/email/send",
                                         headers={"X-Email-Key": os.environ["EMERGENT_EMAIL_KEY"]}, json=payload)
            if resp.status_code != 429 and resp.status_code < 500:
                break
        except httpx.HTTPError as e:
            logger.warning(f"Email send attempt {attempt + 1} error: {type(e).__name__}")
        await asyncio.sleep(2 * (attempt + 1))
    if resp is None:
        logger.error("Email send failed: no response")
        return None
    if resp.status_code >= 400:
        try:
            info = resp.json()
        except ValueError:
            info = {}
        if info.get("code") in ("insufficient_credits", "integration_disabled", "daily_limit_reached"):
            logger.warning(f"Email paused: {info.get('code')}: {info.get('message', '')}")
        else:
            logger.error(f"Email send failed: {resp.status_code} {resp.text}")
        return None
    return resp.json().get("id")


def _items_table(inq: dict) -> str:
    items = inq.get("items") or []
    if not items:
        return ""
    th = 'style="padding:8px 12px;background:#f1f5f9;color:#475569;font-size:12px;text-align:left"'
    td = 'style="padding:8px 12px;color:#0f172a;font-size:14px;border-bottom:1px solid #e2e8f0"'
    rows = "".join(f'<tr><td {td}>{n}</td><td {td}>{escape(i.get("product") or "-")}</td><td {td}>{escape(i.get("brand_model") or "-")}</td><td {td}>{escape(i.get("quantity") or "-")}</td></tr>'
                   for n, i in enumerate(items, 1))
    return (f'<h3 style="color:#0f172a;font-size:15px;margin:22px 0 8px">Products requested ({len(items)})</h3>'
            f'<table role="presentation" width="100%" style="border-collapse:collapse"><tr><th {th}>#</th><th {th}>Product</th><th {th}>Brand / Model</th><th {th}>Qty</th></tr>{rows}</table>')


def customer_confirmation_html(inq: dict) -> str:
    owner = os.environ["OWNER_EMAIL"]
    phone = os.environ.get("NTC_PHONE_DISPLAY", "")
    single = "" if inq.get("items") else (
        f'<p style="color:#334155;font-size:14px;margin:0 0 6px"><b>Product:</b> {escape(inq.get("product") or "-")}'
        f'{" &middot; <b>Qty:</b> " + escape(inq["quantity"]) if inq.get("quantity") else ""}</p>')
    req = f'<p style="color:#334155;font-size:14px;margin:12px 0 0"><b>Your requirements:</b> {escape(inq["technical_requirements"])}</p>' if inq.get("technical_requirements") else ""
    msg = f'<p style="color:#334155;font-size:14px;margin:8px 0 0"><b>Your message:</b> {escape(inq["message"])}</p>' if inq.get("message") else ""
    return (f'<table role="presentation" width="100%"><tr><td style="padding:24px;font-family:Arial,sans-serif">'
            f'<h2 style="color:#0b2a66;margin:0 0 6px">Thank you, {escape(inq.get("name", ""))}!</h2>'
            f'<p style="color:#334155;font-size:14px;margin:0 0 16px">We have received your quotation request. Our team will get back to you with pricing and availability, usually within one business day.</p>'
            f'<p style="margin:0 0 16px"><span style="display:inline-block;background:#fff3e8;color:#c2410c;border:1px solid #fdba74;border-radius:6px;padding:8px 14px;font-size:15px;font-weight:bold">Reference: {escape(inq.get("ref", ""))}</span></p>'
            f'{single}{_items_table(inq)}{req}{msg}'
            f'<p style="color:#334155;font-size:14px;margin:22px 0 0">Need to add something? Reply to this email or contact us at '
            f'<a href="mailto:{escape(owner)}" style="color:#0b4aa0">{escape(owner)}</a>{" or call " + escape(phone) if phone else ""}, quoting your reference number.</p>'
            f'<p style="font-size:12px;color:#94a3b8;margin-top:24px">{escape(os.environ["EMAIL_FROM_NAME"])}, Vishwakarma Industrial Area, Jaipur, Rajasthan 302013</p>'
            f'</td></tr></table>')


def daily_summary_html(day_label: str, inqs: list, site_url: str) -> str:
    td = 'style="padding:9px 12px;color:#0f172a;font-size:14px;border-bottom:1px solid #e2e8f0;vertical-align:top"'
    th = 'style="padding:8px 12px;background:#f1f5f9;color:#475569;font-size:12px;text-align:left"'
    admin = f'<p style="margin:20px 0 0"><a href="{escape(site_url)}/admin/inquiries" style="background:#f5821f;color:#ffffff;padding:10px 18px;border-radius:999px;text-decoration:none;font-weight:bold;font-size:14px">Open enquiries in admin</a></p>' if site_url else ""
    if not inqs:
        body = '<p style="color:#334155;font-size:15px;margin:0">No new enquiries were received on the website today.</p>'
    else:
        rows = "".join(
            f'<tr><td {td}><b>{escape(i.get("ref", ""))}</b><br><span style="color:#64748b;font-size:12px">{escape(i.get("time", ""))}</span></td>'
            f'<td {td}>{escape(i.get("name", ""))}{"<br><span style=color:#64748b;font-size:12px>" + escape(i["company"]) + "</span>" if i.get("company") else ""}</td>'
            f'<td {td}>{escape(i.get("phone", ""))}<br><span style="color:#64748b;font-size:12px">{escape(i.get("email", ""))}</span></td>'
            f'<td {td}>{escape(i.get("product") or "General enquiry")}{" &middot; Qty " + escape(i["quantity"]) if i.get("quantity") and len(i.get("items") or []) <= 1 else ""}</td></tr>'
            for i in inqs)
        products = sum(max(len(i.get("items") or []), 1) for i in inqs)
        body = (f'<p style="color:#334155;font-size:15px;margin:0 0 14px"><b>{len(inqs)}</b> new enquir{"y" if len(inqs) == 1 else "ies"} today, covering <b>{products}</b> product line{"" if products == 1 else "s"}.</p>'
                f'<table role="presentation" width="100%" style="border-collapse:collapse"><tr><th {th}>Ref / time</th><th {th}>Customer</th><th {th}>Contact</th><th {th}>Products</th></tr>{rows}</table>')
    return (f'<table role="presentation" width="100%"><tr><td style="padding:24px;font-family:Arial,sans-serif">'
            f'<h2 style="color:#0b2a66;margin:0 0 4px">Daily enquiry summary</h2>'
            f'<p style="color:#64748b;font-size:13px;margin:0 0 18px">{escape(day_label)}</p>{body}{admin}'
            f'<p style="font-size:12px;color:#94a3b8;margin-top:24px">Sent automatically every day at 9:00 PM by your {escape(os.environ["EMAIL_FROM_NAME"])} website.</p>'
            f'</td></tr></table>')


def feedback_request_html(inq: dict, url: str) -> str:
    return (f'<table role="presentation" width="100%"><tr><td style="padding:24px;font-family:Arial,sans-serif">'
            f'<h2 style="color:#0b2a66;margin:0 0 8px">How was your experience, {escape(inq.get("name", ""))}?</h2>'
            f'<p style="color:#334155;font-size:14px;margin:0 0 6px">Thank you for your enquiry <b>{escape(inq.get("ref", ""))}</b>'
            f'{" for " + escape(inq["product"]) if inq.get("product") else ""}.</p>'
            f'<p style="color:#334155;font-size:14px;margin:0 0 18px">We would really value a minute of your time. Your ratings and suggestions help us serve industries across India better.</p>'
            f'<p style="margin:0 0 18px"><a href="{escape(url)}" style="background:#f5821f;color:#ffffff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:bold;font-size:15px">Share your feedback</a></p>'
            f'<p style="color:#64748b;font-size:12px;margin:0">It takes under a minute. Your feedback is only published on our website if you allow it and after our review.</p>'
            f'<p style="font-size:12px;color:#94a3b8;margin-top:24px">{escape(os.environ["EMAIL_FROM_NAME"])}, Jaipur</p>'
            f'</td></tr></table>')


def inquiry_email_html(inq: dict) -> str:
    rows = [("Customer", inq.get("name")), ("Company", inq.get("company")), ("Phone", inq.get("phone")),
            ("Email", inq.get("email")), ("Location", inq.get("location")), ("Product", inq.get("product")),
            ("Brand / Model", inq.get("brand_model")), ("Quantity", inq.get("quantity")),
            ("Technical requirements", inq.get("technical_requirements")), ("Message", inq.get("message")),
            ("Source", inq.get("source"))]
    trs = "".join(
        f'<tr><td style="padding:8px 12px;color:#64748b;font-size:13px;width:180px;border-bottom:1px solid #e2e8f0">{escape(k)}</td>'
        f'<td style="padding:8px 12px;color:#0f172a;font-size:14px;border-bottom:1px solid #e2e8f0">{escape(str(v or "-"))}</td></tr>'
        for k, v in rows)
    site = os.environ.get("SITE_URL", "").rstrip("/")
    link = f'<p style="margin-top:20px"><a href="{escape(site)}/admin/inquiries" style="background:#0b4aa0;color:#ffffff;padding:10px 18px;border-radius:6px;text-decoration:none;font-size:14px">Open admin panel</a></p>' if site.startswith("https://") else ""
    return (f'<table role="presentation" width="100%"><tr><td style="padding:24px;font-family:Arial,sans-serif">'
            f'<h2 style="color:#0b4aa0;margin:0 0 6px">New quotation request</h2>'
            f'<p style="color:#475569;margin:0 0 16px">Reference {escape(inq.get("ref", ""))}</p>'
            f'<table role="presentation" width="100%" style="border-collapse:collapse">{trs}</table>{_items_table(inq)}{link}'
            f'<p style="font-size:12px;color:#94a3b8;margin-top:24px">Sent by {escape(os.environ["EMAIL_FROM_NAME"])} website.</p>'
            f'</td></tr></table>')
