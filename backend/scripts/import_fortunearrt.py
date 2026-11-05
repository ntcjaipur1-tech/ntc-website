"""Import FortuneArrt industrial lighting products (from catalogue screenshots) into the Industrial Lighting category."""
import os
import io
import re
import json
import uuid
import asyncio
from pathlib import Path

from dotenv import load_dotenv
from PIL import Image
from motor.motor_asyncio import AsyncIOMotorClient

load_dotenv(Path(__file__).resolve().parent.parent / ".env")
from scripts.import_catalog import upload, now  # noqa: E402
from scripts.crop_fortunearrt import crop_card, SRC  # noqa: E402

BRAND = ("fortunearrt", "FortuneArrt", "FortuneArrt – LED industrial lighting: flameproof, high bay, well glass, cleanroom, panel and facade lights.")
CAT = "industrial-lighting"
CODE_FIX = {"FAFLPJIB": "FAFLPJB", "LHBF S": "LHBFS"}
TYPE_BY_CODE = {
    "FAFLPWG01": "Flameproof Well Glass Light", "FAFLPWG02": "Flameproof Well Glass Light", "FAFLPCR01": "Flameproof Cleanroom Light",
    "FAFLPFL01": "Flameproof Flood Light", "FAFLPRL01": "Flameproof Reactor Light", "FAEXELH01 / EMFAFLPLH01": "Increased Safety Linear High Bay Light",
    "FLPPB": "Flameproof 10A Push Button", "FA/FLP/WP/01/01": "Flameproof Push Button", "FAFLPJB": "Flameproof Junction Box",
    "SOLS/3/W/WW": "Solar LED Light", "UFOS": "UFO Spiral High Bay Light", "UFO": "UFO High Bay Light",
}
TYPE_BY_LABEL = {
    "cleanroom casting": "Flameproof Cleanroom Casting Light", "flp flood light": "Flameproof Flood Light", "flp street light": "Flameproof Street Light",
    "linear high bay light": "Linear High Bay Light", "high bay light": "High Bay Light", "facade light": "Facade Light", "power can fitting": "Power Can Fitting",
    "well glass light": "Well Glass Light", "pit light": "Pit Light", "bottom opening": "Cleanroom Light (Bottom Opening)", "top opening": "Cleanroom Light (Top Opening)",
    "cleanroom light": "Cleanroom Light", "recessed light": "Recessed Panel Light", "surface light": "Surface Panel Light",
}
slugify = lambda s: "-".join(re.sub(r"[^a-z0-9]+", " ", s.lower()).split())


def light_type(card):
    code = CODE_FIX.get(card["code"], card["code"])
    if code.startswith("CLB"):
        return "Cleanroom Light (Bottom Opening)"
    if code.startswith("CLT"):
        return "Cleanroom Light (Top Opening)"
    return TYPE_BY_CODE.get(code) or TYPE_BY_LABEL.get(card["type"].strip().lower()) or f"{card['family']} Light"


def family_of(ltype):
    t = ltype.lower()
    for key, fam in (("flameproof", "Flameproof"), ("increased safety", "Flameproof"), ("high bay", "High Bay"), ("cleanroom", "Cleanroom"),
                     ("panel", "Panel"), ("facade", "Facade"), ("power can", "Facade")):
        if key in t:
            return fam
    return "Well Glass & Pit"


def model_code(card_code, row):
    row = CODE_FIX.get(row.strip(), row.strip())
    base = card_code.split(" / ")[0]
    if row.startswith("."):
        return f"{base}{row}"
    return row if row[:3].upper() == card_code[:3].upper() else f"{base} {row}"


async def main():
    db = AsyncIOMotorClient(os.environ["MONGO_URL"])[os.environ["DB_NAME"]]
    await db.brands.update_one({"slug": BRAND[0]}, {"$setOnInsert": {"id": str(uuid.uuid4()), "slug": BRAND[0], "name": BRAND[1], "description": BRAND[2], "logo": "", "created_at": now()}}, upsert=True)
    await db.categories.update_one({"slug": CAT}, {"$set": {"description": "Flameproof, high bay, well glass, pit, cleanroom, panel and facade LED lights."}})
    cat_name = (await db.categories.find_one({"slug": CAT}))["name"]
    removed = await db.products.delete_many({"brand": BRAND[0]})
    print("removed old", removed.deleted_count)
    slugs = {p["slug"] for p in await db.products.find({}, {"_id": 0, "slug": 1}).to_list(5000)}
    added = 0
    for f in sorted(SRC.glob("p_*.json")):
        page = f.stem[2:]
        for i, card in enumerate(json.loads(f.read_text())["cards"]):
            code = CODE_FIX.get(card["code"], card["code"]).strip()
            ltype = light_type(card)
            buf = io.BytesIO()
            def render():
                hd = SRC / "crops_hd" / f"{page}_{i}.png"
                im = Image.open(hd).convert("RGB") if hd.exists() else crop_card(page, i, card["photo_box"])
                k = (1000 if hd.exists() else 720) / max(im.size)
                if k > 1 or hd.exists():
                    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
                im.save(buf, "JPEG", quality=90)
            await asyncio.to_thread(render)
            image = await upload(db, buf.getvalue(), "image", "jpg", "image/jpeg", f"{code}.jpg")
            notes = [n.strip().lstrip("*").strip() for n in (card.get("notes") or []) if n and "₹" not in n] if isinstance(card.get("notes"), list) else ([card["notes"].strip().lstrip("*").strip()] if card.get("notes") else [])
            series = f"fortunearrt-{slugify(code + ' ' + ltype)}"
            for j, m in enumerate(card["models"]):
                dims = [d.strip() for d in str(m.get("dimension") or "").split(",")]
                if len(dims) == len(card["models"]) > 1:
                    m = dict(m, dimension=dims[j])
                model = model_code(code, m["code"])
                specs = [{"key": "Light type", "value": ltype}, {"key": "Series", "value": code}]
                for k, label in (("wattage", "Wattage"), ("dimension", "Dimension"), ("cutout", "Cut-out"), ("beam_angle", "Beam angle"), ("supply", "Supply")):
                    if m.get(k):
                        specs.append({"key": label, "value": str(m[k]).strip()})
                bits = [f"{label.lower()} {m[k]}" for k, label in (("wattage", "Wattage"), ("dimension", "Dimension"), ("beam_angle", "Beam angle")) if m.get(k)]
                name = f"{model} {ltype}"
                slug = slugify(f"fortunearrt {model} {ltype}")[:90]
                while slug in slugs:
                    slug += "-x"
                slugs.add(slug)
                await db.products.insert_one({
                    "id": str(uuid.uuid4()), "slug": slug, "name": name, "model": model, "brand": BRAND[0], "brand_name": BRAND[1],
                    "category": CAT, "category_name": cat_name,
                    "short_description": f"FortuneArrt {ltype}" + (f" – {', '.join(bits)}." if bits else "."),
                    "overview": "", "specs": specs, "features": notes, "applications": [], "faqs": [], "images": [image], "model_3d": "",
                    "viewer_shape": "auto", "datasheet": "", "downloads": [], "featured": False, "in_stock": True, "showcase": False, "showcase_order": 99,
                    "light_family": family_of(ltype), "series": series, "series_name": ltype if ltype.upper().startswith(code.upper() + " ") else f"{code} {ltype}", "source": "FortuneArrt lighting catalogue",
                    "created_at": now(), "updated_at": now()})
                added += 1
    print("added", added)


if __name__ == "__main__":
    asyncio.run(main())
