"""Assign a product_type (menu sub-heading) to every product series per category, using an LLM. Lighting uses light_family."""
import os
import json
import uuid
import asyncio
from pathlib import Path

from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient

load_dotenv(Path(__file__).resolve().parent.parent / ".env")
from emergentintegrations.llm.chat import LlmChat, UserMessage  # noqa: E402

PROMPT = """You organise an industrial products menu. Category: "{cat}".
Group these product series into 2-6 clear product-type headings an industrial buyer would recognise (e.g. for Timers: "Digital Timers", "Analog Timers", "Cyclic Timers", "Star-Delta Timers"). Use short Title Case headings (max 3 words), based only on the names/descriptions given. If the category has fewer than 4 series, use 1-2 headings. Every series id must get exactly one heading.
Series (id | example product name | description):
{rows}
Return ONLY JSON: {{"<series id>": "<heading>", ...}}"""


async def classify(cat_name, series):
    rows = "\n".join(f"{s['_id']} | {s['name']} | {s['desc'][:110]}" for s in series)
    for _ in range(3):
        try:
            chat = LlmChat(api_key=os.environ["EMERGENT_LLM_KEY"], session_id=f"types-{uuid.uuid4().hex[:8]}",
                           system_message="Return strict JSON only.").with_model("anthropic", "claude-sonnet-4-5-20250929")
            raw = await chat.send_message(UserMessage(text=PROMPT.format(cat=cat_name, rows=rows)))
            data = json.loads(raw.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip())
            if all(s["_id"] in data for s in series):
                return data
        except Exception as e:
            print("retry", cat_name, str(e)[:120], flush=True)
    raise RuntimeError(cat_name)


async def main():
    db = AsyncIOMotorClient(os.environ["MONGO_URL"])[os.environ["DB_NAME"]]
    await db.products.update_many({"light_family": {"$exists": True}}, [{"$set": {"product_type": "$light_family"}}])
    cats = await db.categories.find({"slug": {"$ne": "industrial-lighting"}}, {"_id": 0, "slug": 1, "name": 1}).to_list(50)

    async def one(c):
        series = await db.products.aggregate([
            {"$match": {"category": c["slug"]}},
            {"$group": {"_id": {"$ifNull": ["$series", "$slug"]}, "name": {"$first": "$name"}, "desc": {"$first": "$short_description"}}},
        ]).to_list(500)
        if not series:
            return
        mapping = await classify(c["name"], [dict(s, desc=s["desc"] or "") for s in series])
        for sid, t in mapping.items():
            await db.products.update_many({"category": c["slug"], "$or": [{"series": sid}, {"series": None, "slug": sid}, {"series": {"$exists": False}, "slug": sid}]}, {"$set": {"product_type": t}})
        print(c["slug"], sorted(set(mapping.values())), flush=True)

    await asyncio.gather(*[one(c) for c in cats])
    print("untyped", await db.products.count_documents({"product_type": {"$exists": False}}))


if __name__ == "__main__":
    asyncio.run(main())
