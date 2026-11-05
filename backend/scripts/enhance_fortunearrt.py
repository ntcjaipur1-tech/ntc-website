"""AI-upscale FortuneArrt product crops via fal (Emergent Universal Key proxy; queue inference only, not Fal Platform APIs)."""
import os
import sys
import time
import base64
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor

import requests
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent / ".env")
KEY = os.environ["EMERGENT_LLM_KEY"]
BASE = os.environ.get("INTEGRATION_PROXY_URL", "https://integrations.emergentagent.com").rstrip("/") + "/api/v1/fal"
SRC = Path("/root/catalog_src/fortune/crops")
OUT = Path("/root/catalog_src/fortune/crops_hd")
OUT.mkdir(exist_ok=True)
ENDPOINT = sys.argv[1] if len(sys.argv) > 1 else "fal-ai/seedvr/upscale/image"
H = {"Authorization": f"Bearer {KEY}", "Content-Type": "application/json"}


def get(url, deadline):
    for i in range(5):
        try:
            return requests.get(url, headers=H, timeout=60)
        except (requests.ConnectTimeout, requests.ReadTimeout, requests.ConnectionError):
            if time.monotonic() > deadline or i == 4:
                raise
            time.sleep(2 ** i)


def payload(data_url):
    if ENDPOINT == "fal-ai/esrgan":
        return {"image_url": data_url, "scale": 4, "model": "RealESRGAN_x4plus", "output_format": "png"}
    return {"image_url": data_url, "upscale_mode": "factor", "upscale_factor": 4, "output_format": "png", "noise_scale": 0.1}


def run(path: Path):
    out = OUT / f"{path.stem}.png"
    if out.exists():
        return
    data_url = "data:image/png;base64," + base64.b64encode(path.read_bytes()).decode()
    r = requests.post(f"{BASE}/proxy", headers={**H, "X-Fal-Target-Url": f"https://queue.fal.run/{ENDPOINT}"}, json=payload(data_url), timeout=60)
    r.raise_for_status()
    sub = r.json()
    deadline = time.monotonic() + 600
    while time.monotonic() < deadline:
        st = get(sub["status_url"], deadline).json()
        s = (st.get("status") or "").upper()
        if s in {"COMPLETED", "OK"}:
            res = get(sub["response_url"], deadline).json()
            out.write_bytes(requests.get(res["image"]["url"], timeout=120).content)
            print("ok", path.stem, flush=True)
            return
        if s in {"FAILED", "CANCELLED", "CANCELED", "ERROR"}:
            print("fail", path.stem, st, flush=True)
            return
        time.sleep(2)
    print("timeout", path.stem, flush=True)


if __name__ == "__main__":
    only = sys.argv[2:]
    files = [p for p in sorted(SRC.glob("*.png")) if not only or p.stem in only]
    with ThreadPoolExecutor(6) as ex:
        for f in files:
            ex.submit(lambda p=f: run(p) if True else None).add_done_callback(lambda fu: fu.exception() and print("error", fu.exception(), flush=True))
