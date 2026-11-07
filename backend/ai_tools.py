import os
import re
import json
import uuid
import base64
import asyncio
import logging
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from storage import put_object, APP_NAME

logger = logging.getLogger(__name__)
TEXT_MODELS = {"claude": ("anthropic", "claude-sonnet-5-5"), "chatgpt": ("openai", "gpt-5.5"), "gemini": ("gemini", "gemini-3.1-pro-preview")}
IMAGE_MODEL = "gemini-3.1-flash-image-preview"
_now = lambda: datetime.now(timezone.utc).isoformat()  # noqa: E731
MODEL = Field(default="chatgpt", pattern="^(claude|chatgpt|gemini)$")


class CopyIn(BaseModel):
    slug: Optional[str] = None
    name: str = Field(default="", max_length=200)
    model_no: str = Field(default="", max_length=120)
    brand: str = Field(default="", max_length=80)
    category: str = Field(default="", max_length=80)
    specs: List[dict] = Field(default_factory=list, max_length=80)
    notes: str = Field(default="", max_length=2000)
    model: str = MODEL


class ReplyIn(BaseModel):
    model: str = MODEL
    tone: str = Field(default="professional", pattern="^(professional|friendly|brief)$")
    instructions: str = Field(default="", max_length=600)


class ImageIn(BaseModel):
    prompt: str = Field(min_length=5, max_length=1200)
    preset: str = Field(default="banner", pattern="^(banner|industry|product)$")
    product_slug: Optional[str] = None


class DocIn(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    category: str = Field(default="General", max_length=60)
    path: str = Field(min_length=5, max_length=300)
    filename: str = Field(max_length=200)
    size: int = 0
    notes: str = Field(default="", max_length=500)


def _chat(model: str, system: str):
    from emergentintegrations.llm.chat import LlmChat
    return LlmChat(api_key=os.environ["EMERGENT_LLM_KEY"], session_id=f"ntc-ai-{uuid.uuid4().hex[:10]}", system_message=system).with_model(*TEXT_MODELS[model])


def _json(raw: str) -> dict:
    m = re.search(r"\{.*\}", raw, re.S)
    if not m:
        raise ValueError("no json")
    return json.loads(m.group(0))


PRESETS = {
    "banner": "Wide 16:9 premium industrial B2B marketing banner, deep navy blue (#0a1a3a) with orange (#f5821f) accents, photorealistic, clean negative space on the left for headline text, no text, no logos, no watermarks. Subject: ",
    "industry": "Photorealistic, professional industrial photography, cinematic lighting, modern Indian factory or plant setting, no text, no logos, no watermarks. Subject: ",
    "product": "Clean studio product photograph on a pure white background, soft shadows, realistic industrial electrical/automation device, no brand logos, no text, no watermarks. Product: ",
}


def build_ai_router(db, get_current_admin):
    r = APIRouter()

    @r.post("/admin/ai/product-copy")
    async def product_copy(body: CopyIn, user=Depends(get_current_admin)):
        from emergentintegrations.llm.chat import UserMessage
        p = await db.products.find_one({"slug": body.slug}, {"_id": 0}) if body.slug else None
        data = {"name": body.name or (p or {}).get("name", ""), "model": body.model_no or (p or {}).get("model", ""), "brand": body.brand or (p or {}).get("brand_name", ""),
                "category": body.category or (p or {}).get("category_name", ""), "specs": body.specs or (p or {}).get("specs", []), "notes": body.notes}
        if not data["name"]:
            raise HTTPException(400, "Product name is required")
        system = ("You write accurate B2B catalogue copy for NTC – Nityananda Trading Company, an industrial automation supplier in Jaipur, India. "
                  "Use ONLY the facts given. Never invent specifications, ratings, certifications, prices or numbers that are not in the input. "
                  "Return ONLY JSON with keys: short_description (max 160 chars), overview (2-3 sentences), features (4-7 short bullet strings), "
                  "applications (3-6 short strings: typical industries/uses, generic is fine), faqs (2-4 objects {q, a}; answers must only use given facts or say to contact NTC).")
        try:
            raw = await _chat(body.model, system).send_message(UserMessage(text="PRODUCT DATA:\n" + json.dumps(data, ensure_ascii=False)))
            out = _json(raw)
        except Exception as e:
            logger.error(f"AI product copy failed: {e}")
            raise HTTPException(502, "AI could not write the description, please try again")
        return {"short_description": str(out.get("short_description", ""))[:200], "overview": str(out.get("overview", "")),
                "features": [str(x) for x in out.get("features", [])][:8], "applications": [str(x) for x in out.get("applications", [])][:8],
                "faqs": [{"q": str(f.get("q", "")), "a": str(f.get("a", ""))} for f in out.get("faqs", []) if isinstance(f, dict)][:5]}

    @r.post("/admin/inquiries/{iid}/ai-reply")
    async def ai_reply(iid: str, body: ReplyIn, user=Depends(get_current_admin)):
        from emergentintegrations.llm.chat import UserMessage
        inq = await db.inquiries.find_one({"id": iid}, {"_id": 0, "feedback_token": 0})
        if not inq:
            raise HTTPException(404, "Not found")
        items = inq.get("items") or [{"product": inq.get("product"), "brand_model": inq.get("brand_model"), "quantity": inq.get("quantity")}]
        slugs = [i.get("product_slug") for i in items if i.get("product_slug")]
        prods = await db.products.find({"slug": {"$in": slugs}}, {"_id": 0, "name": 1, "model": 1, "brand_name": 1, "short_description": 1}).to_list(30) if slugs else []
        system = ("You draft email replies for the sales team of NTC – Nityananda Trading Company, Jaipur (industrial automation: PLCs, VFDs, HMIs, controllers, meters, lighting). "
                  "Write a ready-to-send reply to the customer's quotation request. Acknowledge each requested product and quantity, ask only for missing details that are needed to quote "
                  "(e.g. voltage, rating, delivery location), and mention that pricing and availability will follow. NEVER invent prices, stock levels, discounts or delivery dates — leave clear "
                  "placeholders like [price] or [delivery time] for the team to fill. Sign off as 'Team NTC – Nityananda Trading Company, Jaipur | +91 96940 95993 | ntcjaipur1@gmail.com'. "
                  f"Tone: {body.tone}. Plain text only, start with a subject line 'Subject: ...'.")
        ctx = {"ref": inq.get("ref"), "customer": inq.get("name"), "company": inq.get("company"), "location": inq.get("location"), "items": items,
               "technical_requirements": inq.get("technical_requirements"), "message": inq.get("message"), "catalogue_matches": prods, "extra_instructions": body.instructions}
        try:
            text = await _chat(body.model, system).send_message(UserMessage(text=json.dumps(ctx, ensure_ascii=False, default=str)))
        except Exception as e:
            logger.error(f"AI reply failed: {e}")
            raise HTTPException(502, "AI could not draft a reply, please try again")
        subject, _, rest = text.strip().partition("\n")
        if subject.lower().startswith("subject:"):
            return {"subject": subject[8:].strip(), "body": rest.strip()}
        return {"subject": f"Your quotation request {inq.get('ref')} - NTC Jaipur", "body": text.strip()}

    @r.post("/admin/ai/images")
    async def gen_image(body: ImageIn, user=Depends(get_current_admin)):
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        prompt = PRESETS[body.preset] + body.prompt
        prod = None
        if body.product_slug:
            prod = await db.products.find_one({"slug": body.product_slug}, {"_id": 0, "name": 1, "specs": 1})
            if not prod:
                raise HTTPException(404, "Product not found")
            specs = "; ".join(f"{s.get('key')}: {s.get('value')}" for s in (prod.get("specs") or [])[:8])
            prompt += f". Device: {prod['name']}. Key specs: {specs}"
        chat = LlmChat(api_key=os.environ["EMERGENT_LLM_KEY"], session_id=f"ntc-img-{uuid.uuid4().hex[:10]}", system_message="You create images.")
        chat.with_model("gemini", IMAGE_MODEL).with_params(modalities=["image", "text"])
        try:
            _, images = await asyncio.wait_for(chat.send_message_multimodal_response(UserMessage(text=prompt)), timeout=110)
        except Exception as e:
            logger.error(f"Image generation failed: {type(e).__name__}: {str(e)[:200]}")
            raise HTTPException(502, "Image could not be generated, please try a different prompt")
        if not images:
            raise HTTPException(502, "No image was returned, please try a different prompt")
        data = base64.b64decode(images[0]["data"])
        ext = "png" if "png" in images[0].get("mime_type", "png") else "jpg"
        path = f"{APP_NAME}/ai/{uuid.uuid4()}.{ext}"
        try:
            res = await asyncio.to_thread(put_object, path, data, images[0].get("mime_type", "image/png"))
        except Exception as e:
            logger.error(f"AI image upload failed: {e}")
            raise HTTPException(502, "Storage upload failed")
        doc = {"id": uuid.uuid4().hex, "path": res["path"], "prompt": body.prompt, "preset": body.preset, "product_slug": body.product_slug or "",
               "applied": False, "created_at": _now(), "by": user.get("email")}
        await db.files.insert_one({"id": str(uuid.uuid4()), "storage_path": res["path"], "original_filename": f"ai-{body.preset}.{ext}", "content_type": images[0].get("mime_type", "image/png"),
                                   "size": len(data), "kind": "image", "is_deleted": False, "created_at": _now()})
        await db.ai_images.insert_one(dict(doc))
        return doc

    @r.get("/admin/ai/images")
    async def list_images(user=Depends(get_current_admin)):
        return await db.ai_images.find({}, {"_id": 0}).sort("created_at", -1).to_list(200)

    @r.delete("/admin/ai/images/{img_id}")
    async def delete_image(img_id: str, user=Depends(get_current_admin)):
        doc = await db.ai_images.find_one_and_delete({"id": img_id})
        if not doc:
            raise HTTPException(404, "Not found")
        if not doc.get("applied"):
            await db.files.update_one({"storage_path": doc["path"]}, {"$set": {"is_deleted": True}})
        return {"ok": True}

    @r.post("/admin/ai/images/{img_id}/apply")
    async def apply_image(img_id: str, user=Depends(get_current_admin)):
        doc = await db.ai_images.find_one({"id": img_id}, {"_id": 0})
        if not doc or not doc.get("product_slug"):
            raise HTTPException(400, "This image is not linked to a product")
        p = await db.products.find_one({"slug": doc["product_slug"]}, {"_id": 0, "images": 1})
        if not p:
            raise HTTPException(404, "Product not found")
        await db.products.update_one({"slug": doc["product_slug"]}, {"$set": {"images": [doc["path"]] + (p.get("images") or []), "ai_image": True, "updated_at": _now()}})
        await db.ai_images.update_one({"id": img_id}, {"$set": {"applied": True}})
        return {"ok": True}

    @r.get("/admin/products-missing-photos")
    async def missing_photos(user=Depends(get_current_admin)):
        return await db.products.find({"$or": [{"images": {"$size": 0}}, {"images": {"$exists": False}}]}, {"_id": 0, "slug": 1, "name": 1, "brand_name": 1, "category_name": 1}).sort("name", 1).to_list(500)

    @r.get("/admin/documents")
    async def list_docs(user=Depends(get_current_admin)):
        return await db.documents.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)

    @r.post("/admin/documents")
    async def add_doc(body: DocIn, user=Depends(get_current_admin)):
        if not await db.files.find_one({"storage_path": body.path, "is_deleted": False}, {"_id": 1}):
            raise HTTPException(400, "Upload the file first")
        doc = {**body.model_dump(), "id": uuid.uuid4().hex, "uploaded_by": user.get("email"), "created_at": _now()}
        await db.documents.insert_one(dict(doc))
        return doc

    @r.delete("/admin/documents/{doc_id}")
    async def delete_doc(doc_id: str, user=Depends(get_current_admin)):
        doc = await db.documents.find_one_and_delete({"id": doc_id})
        if not doc:
            raise HTTPException(404, "Not found")
        await db.files.update_one({"storage_path": doc["path"]}, {"$set": {"is_deleted": True}})
        return {"ok": True}

    return r
