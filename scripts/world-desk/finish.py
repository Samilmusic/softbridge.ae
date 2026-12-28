"""Cuts the Earth out of the finished photo and writes src/assets/desk. Usage: python finish.py earth-4k.png <repository>"""
import sys
import numpy as np
from PIL import Image, ImageOps
from earth import CX, CY, H, RP, W

src, media = Image.open(sys.argv[1]).convert("RGB"), sys.argv[2] + "/public/media/"
desk = sys.argv[2] + "/src/assets/desk/"
s = src.width / W; x = np.asarray(src).astype(np.float32); yy, xx = np.mgrid[: src.height, : src.width]
r = np.hypot(xx + 0.5 - CX * s, yy + 0.5 - CY * s) / (RP * s)
k = np.clip((0.9985 - r) * RP * s + 0.5, 0, 1); a = k + (1 - k) * 0.3 * np.exp(-np.clip(r - 1, 0, 9) / 0.009)  # the globe, then a thin glow of air
c = x * k[..., None] + np.array([120, 170, 235.0]) * (1 - k[..., None])
out = Image.fromarray((np.dstack([c, a * 255]) + 0.5).clip(0, 255).astype(np.uint8))
for name, w in (("earth", 3000), ("earth-m", 1700), ("earth-s", 1000)):
    out.resize((w, round(w * H / W)), Image.LANCZOS).save(f"{desk}{name}.webp", quality=76, method=6, alpha_quality=85)
# The three offers: crops of photographs the site already uses
for name, photo, centre in (("dubai", "ae-dubai-pane", (0.5, 0.55)), ("new-york", "us-wtc", (0.62, 0.5)), ("london", "uk-tower", (0.5, 0.5))):
    ImageOps.fit(Image.open(f"{media}global/{photo}.webp").convert("RGB"), (264, 288), Image.LANCZOS, centering=centre).save(f"{desk}{name}.webp", quality=82, method=6)
