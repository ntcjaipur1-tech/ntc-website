"""Import SICK inductive proximity sensor families (from user's SICK catalogue pages) as series with size variants."""
import io
import os
import re
import uuid
import asyncio
from pathlib import Path

import numpy as np
from PIL import Image
from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient

load_dotenv(Path(__file__).resolve().parent.parent / ".env")
from scripts.import_catalog import upload, now  # noqa: E402

SRC = Path("/root/catalog_src/sick")
BRAND = ("sick", "SICK", "SICK – German sensor intelligence: inductive proximity sensors for industrial automation.")
CAT = "sensors"
PTYPE = "Inductive Proximity Sensors"
C4 = [(80, 390), (390, 700), (700, 1010), (1010, 1320)]
C3B = [(395, 715), (715, 1035), (1035, 1355)]
C3W = [(80, 493), (493, 907), (907, 1320)]

# fam: (page, (x0,x1), (y0,y1), description, housing, variants, dimensions, diameter, sensing, material, ip, features)
F = {
 "IMX": ("p1", C4[0], (30, 270), "Inductive sensors with a quadruple sensing range for large distances in industrial environments", "Cylindrical thread design", ["M8 x 1", "M12 x 1", "M18 x 1", "M30 x 1.5"], "", "Ø 8 mm ... Ø 30 mm", "4 mm ... 50 mm", "Brass", "IP68",
         ["Types: M8 to M30", "Extended sensing ranges: 4 mm to 50 mm", "Electrical configuration: DC 3-wire", "Enclosure rating: IP 68", "Temperature range: –25 °C to +75 °C", "Nickel-plated brass housing; plastic sensing face", "Visual adjustment indicator", "Resistant to oils and cooling lubricants", "Quadruple sensing ranges"]),
 "IMM": ("p1", C4[1], (30, 270), "Inductive miniature sensors for industrial use", "Cylindrical smooth housing / Cylindrical thread design", ["M4 x 0.5", "M5 x 0.5"], "", "Ø 3 mm ... Ø 6.5 mm", "0.6 mm ... 6 mm", "Stainless steel V2A", "IP67",
         ["Types: M4 to M5, diameter from 3 mm to 6.5 mm", "Extended sensing ranges: 0.6 mm to 6 mm", "Electrical configuration: DC 3-wire", "Enclosure rating: IP 67", "Temperature range: –25 °C to +70 °C", "Rugged stainless-steel housing; plastic sensing face", "IO-Link and visual adjustment indicator", "Extremely compact, lightweight, and space-saving", "Triple sensing ranges"]),
 "IMR": ("p1", C4[2], (30, 270), "Inductive reduction factor 1 sensors for welding applications", "Cylindrical thread design / rectangular", ["M8", "M12", "M18", "M30", "40 mm x 40 mm x 65 mm", "80 mm x 40 mm x 114 mm"], "40 mm x 40 mm x 65 mm, 80 mm x 40 mm x 114 mm", "8 mm ... 30 mm", "2 mm ... 75 mm", "PTFE coating / plastic", "IP68",
         ["Types: M8 to M30, 40 x 40 mm and 80 x 80 mm", "Increased sensing range: up to 75 mm", "Electrical configuration: DC 3- and 4-conductor", "Enclosure rating: IP68", "Temperature range: –30 °C to +85 °C", "PTFE coating for cylindrical thread designs", "Reduction factor 1 for all metals", "Triple sensing range"]),
 "IMI": ("p1", C4[3], (30, 270), "Inductive full-metal sensors for harsh industrial environments", "Cylindrical thread design", ["M8 x 1", "M12 x 1", "M18 x 1", "M30 x 1.5"], "", "Ø 8 mm ... Ø 30 mm", "2 mm ... 40 mm", "Stainless steel V2A / Stainless steel V4A", "IP68, IP69K",
         ["Types: M8 to M30", "Large sensing ranges: 2 mm to 40 mm", "Enclosure rating: IP68, IP69K", "Temperature range: –25 °C to +85 °C", "Option of rugged housing or housing suitable for the food industry made completely out of stainless steel", "IO-Link and visual adjustment indicator", "Resistant against oils, cooling lubricants and cleaning products"]),
 "IMS": ("p2", C3B[0], (0, 212), "Inductive sensors for mobile machines", "Cylindrical thread design", ["M12 x 1", "M18 x 1", "M30 x 1.5"], "", "Ø 12 mm ... Ø 30 mm", "4 mm ... 20 mm", "Stainless steel V2A / Stainless steel V4A", "IP68, IP69K",
         ["Thread sizes: M12 to M30", "Large sensing ranges: 4 mm to 20 mm", "Electrical configuration: DC, 3-wire", "Enclosure rating: IP68, IP69K", "Ambient temperature: –40 °C to +100 °C", "Rugged stainless-steel housing; plastic sensing face", "Load dump protection and high electromagnetic compatibility of 100 V/m", "E1 type approval"]),
 "IMW": ("p2", C3B[1], (0, 212), "Inductive sensors with AC-DC or AC output stage for industrial use", "Cylindrical thread design", ["M12 x 1", "M18 x 1", "M30 x 1.5"], "", "Ø 12 mm ... Ø 30 mm", "2 mm ... 15 mm", "Brass", "IP67",
         ["Types: M12 to M30", "Simple sensing ranges: 2 to 15 mm", "Electrical configuration: AC 2-wire, AC/DC 2-wire", "Enclosure rating: IP67", "Temperature range: –25 °C to 75 °C", "Nickel-plated brass housing; plastic sensing face"]),
 "IMF": ("p2", C3B[2], (0, 212), "Inductive sensors for hygienic and wet zones", "Cylindrical thread design", ["M8 x 1", "M12 x 1", "M18 x 1", "M30 x 1.5"], "", "Ø 8 mm ... Ø 30 mm", "2 mm ... 20 mm", "Stainless steel V4A", "IP68, IP69K",
         ["Types: M8 to M30", "Extended sensing ranges: 2 mm to 20 mm", "Electrical configuration: DC 3-/4-wire", "Enclosure rating: IP 68, IP 69K", "Temperature range: –40 °C to +100 °C", "Food-compatible stainless-steel housing, plastic sensing face", "Optical adjustment indicator, IO-Link-ready", "Resistant to industrial cleaning agents, Ecolab-certified"]),
 "IMN": ("p3", C4[0], (0, 212), "Inductive NAMUR sensors for Ex zones", "Cylindrical thread design", ["M8 x 1", "M12 x 1", "M18 x 1", "M30 x 1.5"], "", "Ø 8 mm ... Ø 30 mm", "1 mm ... 15 mm", "Brass", "IP67",
         ["Types: M8 to M30", "Sensing ranges: 1 mm to 15 mm", "NAMUR according to DIN EN 60947-5-6", "Enclosure rating: IP 67", "Temperature range: –20 °C to +70 °C", "Nickel-plated brass housing; plastic sensing face", "ATEX device category 1G and 2G", "Suitable for applications in explosion-hazardous areas"]),
 "IMA": ("p3", C4[1], (0, 212), "Inductive analog sensors for industrial use", "Cylindrical thread design", ["M8 x 1", "M12 x 1", "M18 x 1", "M30 x 1.5"], "", "Ø 8 mm ... Ø 30 mm", "4 mm ... 40 mm", "Brass", "IP67",
         ["Types: M8 to M30", "Extended detection ranges: 0 mm to 40 mm", "Analog output signal 0 V ... 10 V and 4 mA ... 20 mA", "Enclosure rating: IP 67", "Temperature range: –25 °C to +75 °C", "Nickel-plated brass housing; plastic sensing face", "High resolution and repeatability", "Distance control and continuous position detection", "Triple sensing range"]),
 "IMP": ("p3", C4[2], (0, 212), "High-pressure-resistant inductive sensors for hydraulic applications", "Cylindrical thread design", ["M5 x 0.5", "M8 x 1", "M12 x 1", "M14 x 1.5"], "", "Ø 5 mm ... Ø 14 mm", "1 mm ... 3 mm", "Phynox, Stainless steel V2A, Stainless steel V4A", "IP68",
         ["Types: M5, M8, M12 and M14", "Extended sensing ranges: 1 mm to 3 mm", "Electrical configuration: DC 3- and 4-wire", "Enclosure rating: IP 68", "Temperature range: –25 °C to +100 °C", "Stainless steel housing with active surface made from stable high-performance ceramic", "Pressure resistant up to 500 bar, gas-tight front", "Expected service life of up to 1 million pressure cycles"]),
 "IMC": ("p3", C4[3], (0, 212), "Inductive distance sensors with IO-Link for industrial use", "Cylindrical thread design / rectangular", ["M8 x 1", "M12 x 1", "M18 x 1", "M30 x 1.5", "10 mm x 28 mm x 16 mm", "12 mm x 40 mm x 26 mm"], "10 mm x 28 mm x 16 mm, 12 mm x 40 mm x 26 mm", "Ø 8 mm ... Ø 30 mm", "2 mm ... 20 mm", "Stainless steel V2A / plastic", "IP68 / IP69K / IP68",
         ["Types: M8 to M30; IQ10 and IQ12", "Four programmable switching points or windows at an Sn of up to 20 mm", "Freely programmable output function", "Enclosure rating: IP 68, IP 69K", "Temperature range: –40 °C to +75 °C", "Rugged stainless-steel or VISTAL housing", "Logic, counter, time measurement, or temperature monitoring function", "IO-Link 1.1"]),
 "IQG": ("p4", C3W[0], (95, 330), "Compact rectangular inductive sensors with long sensing range for harsh conditions", "Rectangular", ["40 mm x 40 mm x 66 mm", "40 mm x 40 mm x 118 mm", "40 mm x 40 mm x 132 mm"], "", "", "20 mm / 40 mm", "Plastic", "IP67, IP68, IP69K",
         ["Type: 40 mm x 40 mm", "Extended sensing ranges: 20 mm to 40 mm", "Electrical configuration: DC 2-/3-/4-wire", "Enclosure rating: IP 68, IP 69K", "Temperature range: –25 °C to +85 °C", "Plastic housing", "Push-lock mounting system", "Sensor head can be rotated in five directions"]),
 "IQB": ("p4", C3W[1], (95, 330), "Small cubic inductive standard sensors for industrial use", "Rectangular", ["10 mm x 28 mm x 16 mm", "12 mm x 40 mm x 26 mm"], "", "", "2 mm ... 8 mm", "Plastic", "IP68",
         ["Types: 10 mm x 16 mm x 28 mm or 12 mm x 26 mm x 40 mm", "Extended sensing ranges: 2 mm to 8 mm", "Electrical configuration: DC 3-/4-wire", "Enclosure rating: IP 68", "Temperature range: –25 °C to +75 °C", "Tough VISTAL™ housing", "Small version with 270° output state display", "Triple sensing range"]),
 "IQL": ("p4", C3W[2], (95, 330), "Large cubic inductive sensors for industrial use", "Rectangular", ["80 mm x 105 mm x 40 mm", "80 mm x 92 mm x 40 mm"], "", "", "60 mm / 50 mm", "Plastic / Zinc diecast", "IP65 / IP67",
         ["Type: 80 mm x 80 mm", "Longer sensing ranges: 50 mm to 60 mm", "Electrical configuration: DC 3-/4-wire, or AC/DC 2-wire", "Enclosure rating IP 65 or IP 67", "Temperature range: –25 °C to +80 °C", "Plastic housing", "Programmable N/O or N/C function", "Sensing range setting via potentiometer"]),
 "IQM": ("p5", C3B[0], (0, 240), "Cubic inductive miniature sensors for industrial use", "Rectangular", ["8 mm x 16 mm x 4 mm", "10 mm x 30 mm x 6 mm"], "", "", "1.5 mm / 3 mm", "Plastic", "IP67",
         ["Types: 8 mm x 16 mm x 4 mm or 10 mm x 30 mm x 6 mm", "Extended sensing ranges: 1.5 mm to 3 mm", "Electrical configuration: DC 3-wire", "Enclosure rating: IP 67", "Temperature range: –20 °C to +70 °C", "Plastic housing", "Flat, space-saving and light design"]),
 "IQY": ("p5", C3B[1], (0, 240), "Slim cubic inductive sensors for industrial use", "Rectangular", ["8 mm x 40 mm x 8 mm", "5 mm x 25 mm x 5 mm"], "", "", "0.8 mm ... 4 mm", "Plastic / Brass", "IP67 / IP68",
         ["Types: 5 mm x 5 mm x 25 mm or 8 mm x 8 mm x 40 mm", "Extended sensing ranges: 0.8 mm to 4 mm", "Electrical configuration: DC 3-wire", "Enclosure rating: IP 67 or IP 68", "Temperature range: –25 °C to +75 °C", "Tough VISTAL™ housing", "Thin version with 270° output state display", "Triple sensing range"]),
 "IQV": ("p5", C3B[2], (0, 240), "Flat cubic inductive sensors for industrial use", "Rectangular", ["20 mm x 32 mm x 8 mm", "25 mm x 50 mm x 10 mm"], "", "", "7 mm / 5 mm", "Zinc diecast / Aluminum", "IP67",
         ["Types: 20 mm x 32 mm x 8 mm or 25 mm x 50 mm x 10 mm", "Extended sensing ranges: 5 mm to 7 mm", "Electrical configuration: DC 3-/4-wire", "Enclosure rating: IP 67", "Temperature range: –25 °C to +70 °C", "Metal housing, plastic sensing face", "Flat housing made of robust metal"]),
}
slugify = lambda s: "-".join(re.sub(r"[^a-z0-9]+", " ", s.lower()).split())


def photo(page, xs, ys):
    im = Image.open(SRC / f"{page}.png").convert("RGB").crop((xs[0] + 8, ys[0], xs[1] - 12, ys[1]))
    a = np.asarray(im).astype(int)
    bg = np.median(a[:6].reshape(-1, 3), axis=0)
    mask = np.abs(a - bg).sum(axis=2) < 34
    a[mask] = 255
    out = Image.fromarray(a.astype("uint8"))
    ink = np.where(~mask)
    if ink[0].size:
        out = out.crop((max(ink[1].min() - 12, 0), max(ink[0].min() - 12, 0), min(ink[1].max() + 12, out.width), min(ink[0].max() + 12, out.height)))
    side = int(max(out.size) * 1.12)
    canvas = Image.new("RGB", (side, side), "white")
    canvas.paste(out, ((side - out.width) // 2, (side - out.height) // 2))
    return canvas.resize((800, 800), Image.LANCZOS)


async def main():
    db = AsyncIOMotorClient(os.environ["MONGO_URL"])[os.environ["DB_NAME"]]
    await db.brands.update_one({"slug": BRAND[0]}, {"$setOnInsert": {"id": str(uuid.uuid4()), "slug": BRAND[0], "name": BRAND[1], "description": BRAND[2], "logo": "", "created_at": now()}}, upsert=True)
    cat_name = (await db.categories.find_one({"slug": CAT}))["name"]
    print("removed", (await db.products.delete_many({"brand": BRAND[0]})).deleted_count)
    added = 0
    for fam, (page, xs, ys, desc, housing, variants, dims, dia, sn, mat, ip, feats) in F.items():
        buf = io.BytesIO()
        photo(page, xs, ys).save(buf, "JPEG", quality=92)
        if os.environ.get("SICK_PREVIEW"):
            Path(SRC / f"{fam}.jpg").write_bytes(buf.getvalue())
            continue
        image = await upload(db, buf.getvalue(), "image", "jpg", "image/jpeg", f"SICK-{fam}.jpg")
        for v in variants:
            size_key = "Dimensions" if "mm x" in v else "Thread size"
            model = f"{fam} {v}"
            specs = [{"key": "Product family", "value": fam}, {"key": "Housing", "value": housing}, {"key": size_key, "value": v}]
            for k, val in (("Diameter (family)", dia), ("Sensing range Sn (family)", sn), ("Housing material", mat), ("Enclosure rating", ip)):
                if val:
                    specs.append({"key": k, "value": val})
            await db.products.insert_one({
                "id": str(uuid.uuid4()), "slug": slugify(f"sick {fam} {v} inductive proximity sensor"), "name": f"{fam} {v} Inductive Proximity Sensor",
                "model": model, "brand": BRAND[0], "brand_name": BRAND[1], "category": CAT, "category_name": cat_name, "product_type": PTYPE,
                "short_description": f"SICK {fam}: {desc.lower()[0] + desc[1:]}. {size_key} {v}, sensing range {sn} (family).",
                "overview": f"{desc}. Housing: {housing}.", "specs": specs, "features": feats, "applications": [], "faqs": [],
                "images": [image], "model_3d": "", "viewer_shape": "auto", "datasheet": "", "downloads": [], "featured": False, "in_stock": True,
                "showcase": False, "showcase_order": 99, "series": f"sick-{fam.lower()}", "series_name": f"SICK {fam} Inductive Proximity Sensor",
                "source": "SICK inductive proximity sensors catalogue (8019335)", "created_at": now(), "updated_at": now()})
            added += 1
    print("added", added)


if __name__ == "__main__":
    asyncio.run(main())
