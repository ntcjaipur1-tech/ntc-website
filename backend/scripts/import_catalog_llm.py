"""Step 2: import LLM-extracted catalogue products (deduplicated) with cropped images and page datasheets."""
import os
import re
import json
import uuid
import asyncio
from pathlib import Path

import pymupdf
from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient

load_dotenv(Path(__file__).resolve().parent.parent / ".env")
from scripts.import_catalog import trim_image, upload, now, SRC  # noqa: E402

NEW_CATS = {
    "counters": ("Counters", "Digital counters, totalisers and speed monitoring instruments.", "timer", 15),
    "power-quality": ("Power Quality Solutions", "SVG, active harmonic filters, capacitors, reactors and voltage regulators.", "zap", 16),
    "current-transformers": ("Current Transformers", "Measuring and protection current transformers for metering.", "activity", 17),
    "accessories": ("Accessories", "Communication adapters, modules and panel accessories.", "box", 18),
}
norm = lambda s: re.sub(r"[^a-z0-9]", "", (s or "").lower())


def crop(brand, n, box):
    p = pymupdf.open(SRC / f"{brand}.pdf")[n - 1]
    path = SRC / "crops" / f"auto_{brand}_{n}_{'_'.join(str(round(v)) for v in box)}.png"
    if not path.exists():
        p.get_pixmap(matrix=pymupdf.Matrix(3, 3), clip=pymupdf.Rect(box) & p.rect).save(path)
    return path


def page_pdf(brand, pages):
    src = pymupdf.open(SRC / f"{brand}.pdf")
    out = pymupdf.open()
    for n in sorted(set(pages)):
        out.insert_pdf(src, from_page=n - 1, to_page=n - 1)
    return out.tobytes(garbage=3, deflate=True)


async def main():
    db = AsyncIOMotorClient(os.environ["MONGO_URL"])[os.environ["DB_NAME"]]
    for slug, (name, desc, icon, order) in NEW_CATS.items():
        await db.categories.update_one({"slug": slug}, {"$setOnInsert": {"id": str(uuid.uuid4()), "name": name, "slug": slug, "description": desc, "icon": icon, "image": "", "order": order, "created_at": now()}}, upsert=True)
    cats = {c["slug"]: c["name"] for c in await db.categories.find({}, {"_id": 0}).to_list(100)}
    brands = {b["slug"]: b["name"] for b in await db.brands.find({}, {"_id": 0}).to_list(100)}
    existing = {norm(p["model"]) for p in await db.products.find({}, {"_id": 0, "model": 1}).to_list(5000)}
    existing |= {norm(p["model"].split(" ")[0]) for p in await db.products.find({}, {"_id": 0, "model": 1}).to_list(5000)}
    existing_slugs = {p["slug"] for p in await db.products.find({}, {"_id": 0, "slug": 1}).to_list(5000)}

    found = {}
    for f in sorted((SRC / "llm").glob("*.json")):
        brand_pdf, n = f.stem.rsplit("_", 1)
        n = int(n)
        data = json.loads(f.read_text())
        boxes = data.get("boxes", [])
        page_boxes = {}
        for q in data.get("products", []):
            ib = q.get("image_box")
            if isinstance(ib, int) and 0 < ib <= len(boxes):
                page_boxes.setdefault(q.get("category"), boxes[ib - 1])
        for p in data.get("products", []):
            key = norm(p.get("model"))
            if not key or len(key) < 2 or key in existing or p.get("category") not in cats:
                continue
            specs = [s for s in p.get("specs", []) if s.get("key") and s.get("value")]
            ib = p.get("image_box")
            box = boxes[ib - 1] if isinstance(ib, int) and 0 < ib <= len(boxes) else page_boxes.get(p.get("category")) or (boxes[0] if len(boxes) == 1 else None)
            if len(specs) < 3 and not (box and specs):
                continue
            cur = found.get(key)
            if cur:
                cur["pages"].append(n)
                if len(specs) > len(cur["specs"]):
                    cur.update(specs=specs, features=p.get("features") or cur["features"])
                if not cur["box"] and box:
                    cur.update(box=box, box_page=n)
                continue
            found[key] = dict(p, specs=specs, features=p.get("features") or [], pdf=brand_pdf, pages=[n], box=box, box_page=n)

    print("new products:", len(found))
    added = 0
    for key, p in found.items():
        text = f"{p['name']} {p['model']}".lower()
        brand = "atsel" if p["pdf"] == "selec" and ("atsel" in text or "sp112" in text or text.startswith("fd")) else p["pdf"]
        slug = "-".join(re.sub(r"[^a-z0-9]+", " ", p["name"].lower()).split())[:80]
        if slug in existing_slugs:
            slug = f"{slug}-{key[:12]}"
        if slug in existing_slugs:
            continue
        try:
            images = []
            if p["box"]:
                img_bytes = await asyncio.to_thread(trim_image, await asyncio.to_thread(crop, p["pdf"], p["box_page"], p["box"]))
                images = [await upload(db, img_bytes, "image", "jpg", "image/jpeg", f"{p['model']}.jpg")]
            sheet = await upload(db, await asyncio.to_thread(page_pdf, p["pdf"], p["pages"]), "datasheet", "pdf", "application/pdf", f"{p['model']} datasheet.pdf")
        except Exception as e:
            print("asset fail", key, e)
            continue
        await db.products.insert_one({
            "id": str(uuid.uuid4()), "slug": slug, "name": p["name"].strip(), "model": p["model"].strip(), "brand": brand, "brand_name": brands[brand],
            "category": p["category"], "category_name": cats[p["category"]], "short_description": (p.get("short_description") or "").strip(),
            "overview": "", "specs": p["specs"], "features": p["features"], "applications": [], "faqs": [], "images": images, "model_3d": "",
            "viewer_shape": "auto", "datasheet": sheet, "downloads": [], "featured": False, "in_stock": True, "showcase": False, "showcase_order": 99,
            "source": f"{p['pdf']} catalogue p.{','.join(map(str, sorted(set(p['pages']))))}", "created_at": now(), "updated_at": now()})
        existing_slugs.add(slug)
        added += 1
    print("added", added)


if __name__ == "__main__":
    asyncio.run(main())
