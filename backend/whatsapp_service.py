import os
import logging

import httpx

logger = logging.getLogger(__name__)


async def send_whatsapp_alert(inq: dict):
    key, phone = os.environ.get("CALLMEBOT_API_KEY"), os.environ.get("CALLMEBOT_PHONE")
    if not key or not phone:
        return
    items = inq.get("items") or []
    what = f"{len(items)} products" if len(items) > 1 else (inq.get("product") or "general enquiry")
    text = (f"New NTC enquiry {inq['ref']}\n{inq['name']}{' - ' + inq['company'] if inq.get('company') else ''}\n"
            f"Phone: {inq['phone']}\nFor: {what}{' (Qty ' + inq['quantity'] + ')' if inq.get('quantity') and len(items) <= 1 else ''}\n"
            f"Check email / admin panel for details.")
    try:
        async with httpx.AsyncClient(base_url="https://api.callmebot.com", timeout=15) as client:
            r = await client.get("/whatsapp.php", params={"phone": phone, "text": text, "apikey": key})
        if r.status_code >= 400 or "error" in r.text.lower()[:300]:
            logger.error(f"WhatsApp alert failed: status={r.status_code} body={r.text[:200]}")
        else:
            logger.info(f"WhatsApp alert queued for {inq['ref']}")
    except httpx.HTTPError as e:
        logger.error(f"WhatsApp alert failed: {type(e).__name__}")
