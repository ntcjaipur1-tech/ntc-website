"""Extract FortuneArrt lighting catalogue cards (series, models, specs, photo boxes) from page screenshots."""
import os
import io
import json
import base64
import asyncio
import uuid
from pathlib import Path

from PIL import Image
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent / ".env")
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent  # noqa: E402

SRC = Path("/root/catalog_src/fortune")

PROMPT = """This is a page from the FortuneArrt LED lighting catalogue. It contains product cards. Each card has a blue code tag (series code, e.g. "UFO", "FAFLPWG01"), often a red/yellow section label nearby (e.g. "UFO light", "Reactor light", "PANEL lights", "Recessed lights", "Surface lights", "FLP flood light"), the page title (e.g. "FLAMEPROOF lights", "HIGH BAY lights"), a spec table and a product photo.
For EVERY card return:
- "code": the blue tag text exactly
- "family": page title family, e.g. "Flameproof", "High Bay", "Well Glass", "Pit", "Cleanroom", "Panel", "Facade" (use the section/heading the card sits under)
- "type": the specific product type label for this card if printed (e.g. "Reactor light", "UFO spiral light", "Recessed panel light", "FLP flood light"), else a short type from the family, e.g. "High bay light"
- "photo_box": [ymin, xmin, ymax, xmax] normalized 0-1000 tightly around the product PHOTO ONLY (no text, no table)
- "models": one per table row: {"code": exact row code, "wattage": "...", "dimension": "...", "cutout": "..." or omit, "beam_angle": "..." or omit, "supply": AC/DC if printed or omit}. For cards without a table, use the label rows (Code/Wattage/Dimension). If a card lists multiple values in one field (e.g. "90W,120W"), make one model per value pairing.
- "notes": printed footnotes for the card (e.g. "*With glass", "*2 & 5 years warranty available"), excluding prices
NEVER include MRP / prices. Copy text EXACTLY; do not invent anything.
Return ONLY JSON: {"cards":[...]}"""


async def run(path: Path):
    out = path.with_suffix(".json")
    if out.exists():
        return
    im = Image.open(path).convert("RGB")
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=92)
    b64 = base64.b64encode(buf.getvalue()).decode()
    for attempt in range(3):
        try:
            chat = LlmChat(api_key=os.environ["EMERGENT_LLM_KEY"], session_id=f"fa-{uuid.uuid4().hex[:8]}",
                           system_message="You extract product data from catalogue pages and return strict JSON.").with_model("gemini", "gemini-2.5-pro")
            resp = await chat.send_message(UserMessage(text=PROMPT, file_contents=[ImageContent(image_base64=b64)]))
            raw = resp.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip()
            data = json.loads(raw)
            out.write_text(json.dumps(data, ensure_ascii=False, indent=1))
            print(path.name, len(data["cards"]), flush=True)
            return
        except Exception as e:
            print("retry", path.name, str(e)[:150], flush=True)
            await asyncio.sleep(3)


async def main():
    await asyncio.gather(*[run(p) for p in sorted(SRC.glob("p_*.png"))])


if __name__ == "__main__":
    asyncio.run(main())
