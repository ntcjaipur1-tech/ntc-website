"""Crop FortuneArrt product photos from catalogue screenshots using the extracted photo boxes."""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC = Path("/root/catalog_src/fortune")
OUT = SRC / "crops"
OUT.mkdir(exist_ok=True)
PAD = 0.05
OVERRIDE = json.loads((SRC / "overrides.json").read_text()) if (SRC / "overrides.json").exists() else {}


def main_span(counts, min_count, gap):
    on = counts > min_count
    segs, start = [], None
    for i, v in enumerate(list(on) + [False]):
        if v and start is None:
            start = i
        elif not v and start is not None:
            segs.append([start, i])
            start = None
    if not segs:
        return 0, len(counts)
    merged = [segs[0]]
    for s in segs[1:]:
        if s[0] - merged[-1][1] < gap:
            merged[-1][1] = s[1]
        else:
            merged.append(s)
    return max(merged, key=lambda s: counts[s[0]:s[1]].sum())


def components(mask):
    h, w = mask.shape
    lab = np.zeros((h, w), int)
    sizes = [0]
    for sy, sx in zip(*np.nonzero(mask)):
        if lab[sy, sx]:
            continue
        n = len(sizes)
        lab[sy, sx] = n
        stack, size = [(sy, sx)], 0
        while stack:
            y, x = stack.pop()
            size += 1
            for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not lab[ny, nx]:
                    lab[ny, nx] = n
                    stack.append((ny, nx))
        sizes.append(size)
    return lab, sizes


def drop_specks(im):
    g = im.convert("L")
    dil = np.asarray(g.point(lambda v: 255 if v < 225 else 0).filter(ImageFilter.MaxFilter(5))) > 0
    lab, sizes = components(dil)
    if len(sizes) <= 2:
        return im
    big = max(sizes[1:])
    keep = np.isin(lab, [i for i, s in enumerate(sizes) if i and s >= big * 0.12])
    a = np.asarray(im).copy()
    a[(lab > 0) & ~keep] = 255
    ys, xs = np.nonzero(keep)
    return Image.fromarray(a).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))


def clean(im):
    for _ in range(2):
        a = np.asarray(im.convert("L")).astype(int)
        mask = a < 232
        h, w = mask.shape
        x0, x1 = main_span(mask.sum(0), max(2, h * 0.03), max(8, w * 0.04))
        y0, y1 = main_span(mask[:, x0:x1].sum(1), max(2, (x1 - x0) * 0.03), max(8, h * 0.04))
        im = im.crop((x0, y0, x1, y1))
    return drop_specks(im)


def crop_card(page, idx, box):
    im = Image.open(SRC / f"p_{page}.png").convert("RGB")
    W, H = im.size
    key = f"{page}:{idx}"
    y0, x0, y1, x1, *flag = OVERRIDE.get(key, box)
    pad_k = 0 if key in OVERRIDE else PAD
    ph, pw = (y1 - y0) * pad_k, (x1 - x0) * pad_k
    c = im.crop((max(0, (x0 - pw) * W / 1000), max(0, (y0 - ph) * H / 1000), min(W, (x1 + pw) * W / 1000), min(H, (y1 + ph) * H / 1000)))
    if not flag:
        c = clean(c)
    pad = int(max(c.size) * 0.08)
    canvas = Image.new("RGB", (c.width + pad * 2, c.height + pad * 2), (255, 255, 255))
    canvas.paste(c, (pad, pad))
    return canvas


if __name__ == "__main__":
    tiles = []
    for f in sorted(SRC.glob("p_*.json")):
        page = f.stem[2:]
        for i, card in enumerate(json.loads(f.read_text())["cards"]):
            if sys.argv[1:] and f"{page}:{i}" not in sys.argv[1:]:
                continue
            c = crop_card(page, i, card["photo_box"])
            c.save(OUT / f"{page}_{i}.png")
            t = c.copy()
            t.thumbnail((180, 180))
            tile = Image.new("RGB", (190, 215), "white")
            tile.paste(t, (5, 5))
            ImageDraw.Draw(tile).text((4, 195), f"{page}:{i} {card['code']}"[:30], fill="red")
            tiles.append(tile)
    cols = 10
    sheet = Image.new("RGB", (cols * 190, ((len(tiles) + cols - 1) // cols) * 215), "#ccc")
    for k, t in enumerate(tiles):
        sheet.paste(t, ((k % cols) * 190, (k // cols) * 215))
    sheet.save(SRC / "sheet2.jpg", quality=80)
