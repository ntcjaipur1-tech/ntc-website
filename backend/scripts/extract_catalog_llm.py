"""Step 1: extract structured products from every catalogue page with a vision LLM (cached to JSON)."""
import os
import io
import json
import base64
import asyncio
import uuid
import sys
from pathlib import Path

import pymupdf
from PIL import Image, ImageDraw
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent / ".env")
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent  # noqa: E402

SRC = Path("/root/catalog_src")
OUT = SRC / "llm"
OUT.mkdir(exist_ok=True)
PAGES = {"selec": range(3, 61), "multispan": range(5, 50), "trinity": range(6, 21)}
CATS = ["plcs", "vfds", "hmis", "servo-drives", "sensors", "relays", "apfc-controllers", "timers", "counters",
        "pneumatic-products", "solenoid-valves", "industrial-machinery", "industrial-lighting", "energy-power-meters",
        "process-controllers", "power-supplies", "power-quality", "current-transformers", "accessories"]

PROMPT = """You are cataloguing an industrial automation product catalogue page from the brand "{brand}".
The page image has RED numbered boxes around product photos. {text_hint}
Extract every distinct sellable product MODEL shown with its own specifications on this page.
Rules (critical):
- Copy names, model numbers and specification values EXACTLY as printed. Never guess, infer, or add values that are not printed. Omit unreadable values.
- Skip pages/items that are only ordering-code tables, notes, dimension drawings, company info, accessories without specs, or software screenshots.
- If several models share one spec table, create one entry per model and copy only the specs that clearly apply to it (shared rows are fine).
- image_box: the number of the red box that shows THIS product's photo, or null if unclear.
- category must be one of: {cats}
Return ONLY JSON: {{"products":[{{"name":"descriptive product name incl. type e.g. 'MFM383A Multifunction Meter'","model":"exact model","category":"...","image_box":1,"short_description":"one factual sentence using only printed info","specs":[{{"key":"...","value":"..."}}],"features":["printed feature bullets"]}}]}}
If no products, return {{"products":[]}}."""


def page_assets(brand, n):
    doc = pymupdf.open(SRC / f"{brand}.pdf")
    p = doc[n - 1]
    scale = 2.0
    pix = p.get_pixmap(matrix=pymupdf.Matrix(scale, scale))
    im = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
    draw = ImageDraw.Draw(im)
    boxes, seen = [], set()
    for b in p.get_image_info():
        x0, y0, x1, y1 = b["bbox"]
        if (x1 - x0) < 40 or (y1 - y0) < 40 or (x1 - x0) > p.rect.width * 0.95:
            continue
        key = tuple(round(v) for v in b["bbox"])
        if key in seen:
            continue
        seen.add(key)
        boxes.append(list(b["bbox"]))
        i = len(boxes)
        draw.rectangle([x0 * scale, y0 * scale, x1 * scale, y1 * scale], outline=(255, 0, 0), width=4)
        draw.rectangle([x0 * scale, y0 * scale, x0 * scale + 46, y0 * scale + 40], fill=(255, 0, 0))
        draw.text((x0 * scale + 10, y0 * scale + 6), str(i), fill=(255, 255, 255), font_size=30)
    im.thumbnail((1600, 2200))
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=80)
    text = p.get_text() if brand == "selec" else ""
    return base64.b64encode(buf.getvalue()).decode(), boxes, text


async def run_page(sem, brand, n):
    out = OUT / f"{brand}_{n}.json"
    if out.exists():
        return
    async with sem:
        b64, boxes, text = await asyncio.to_thread(page_assets, brand, n)
        hint = f"Extracted page text (use it for exact spellings):\n{text[:6000]}" if text.strip() else ""
        chat = LlmChat(api_key=os.environ["EMERGENT_LLM_KEY"], session_id=f"cat-{uuid.uuid4().hex[:8]}",
                       system_message="You extract product data from catalogue pages and return strict JSON.").with_model("gemini", "gemini-2.5-pro")
        for attempt in range(3):
            try:
                resp = await chat.send_message(UserMessage(text=PROMPT.format(brand=brand.title(), text_hint=hint, cats=", ".join(CATS)),
                                                           file_contents=[ImageContent(image_base64=b64)]))
                raw = resp.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip()
                data = json.loads(raw)
                data["boxes"] = boxes
                out.write_text(json.dumps(data, ensure_ascii=False))
                print(brand, n, len(data.get("products", [])), flush=True)
                return
            except Exception as e:
                print("retry", brand, n, str(e)[:120], flush=True)
                await asyncio.sleep(3)


async def main():
    sem = asyncio.Semaphore(5)
    only = sys.argv[1:] or list(PAGES)
    await asyncio.gather(*[run_page(sem, b, n) for b in only for n in PAGES[b]])


if __name__ == "__main__":
    asyncio.run(main())
