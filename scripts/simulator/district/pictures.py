"""pictures.py [emirate ...]: the horizons and arrival pictures of $OUT as web pictures in $OUT/web.
view-<emirate>-day.webp keeps the sky open (alpha), arrival-*.webp holds plain light for the live page, still-arrival-*.webp is finished for browsers without WebGL."""
import os, sys
import bpy, numpy as np
from PIL import Image
OUT = os.environ.get("OUT", "/tmp/bl/out") + "/"; WEB = OUT + "web/"; os.makedirs(WEB, exist_ok=True); ALL = "dubai abu-dhabi sharjah ajman ras-al-khaimah fujairah umm-al-quwain".split()
enc = lambda a: (np.clip(np.nan_to_num(a.astype(np.float32)) / 4, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8)


def save(im, name, w, q):
    if im.width != w: im = im.resize((w, round(w * im.height / im.width)), Image.LANCZOS)
    im.save(WEB + name, quality=q, method=6, exact=im.mode == "RGBA"); print(name, im.size, os.path.getsize(WEB + name) // 1024, "kB", flush=True)


def view(e):
    if os.path.exists(OUT + f"view_{e}_day.npy"):
        a = np.load(OUT + f"view_{e}_day.npy").astype(np.float32)[::-1]; k = np.clip(a[..., 3], 0, 1); c = a[..., :3] / np.maximum(k, 1e-3)[..., None]
        # Behind the open sky stands the colour of the ridge below it, so that no dark line appears along the edge.
        solid = k > .5; row = np.where(solid, np.arange(len(a))[:, None], len(a) - 1); row = np.minimum.accumulate(row[::-1], 0)[::-1]; c = np.where((k > .02)[..., None], c, np.take_along_axis(c, row[..., None], 0))
        im = Image.fromarray(np.dstack([enc(c), (k * 255 + .5).astype(np.uint8)])); save(im, f"view-{e}-day.webp", 8192, 80); save(im, f"view-{e}-day-s.webp", 4096, 74)
    if os.path.exists(OUT + f"view_{e}_night.npy"): im = Image.fromarray(enc(np.load(OUT + f"view_{e}_night.npy")[::-1, :, :3])); save(im, f"view-{e}-night.webp", 4096, 72); save(im, f"view-{e}-night-s.webp", 2048, 70)


def arrival(e):
    for tall in ("", "-tall"):
        f = OUT + f"arrival-{e}{tall}"
        if not os.path.exists(f + ".exr"): continue
        b = bpy.data.images.load(f + ".exr"); b.colorspace_settings.name = "Non-Color"; a = np.empty(b.size[0] * b.size[1] * 4, np.float32); b.pixels.foreach_get(a); im = Image.fromarray(enc(a.reshape(b.size[1], b.size[0], 4)[::-1, :, :3])); save(im, f"arrival-{e}{tall}.webp", im.width, 82)
        im = Image.open(f + ".png").convert("RGB"); save(im, f"still-arrival-{e}{tall}.webp", min(im.width, 1920), 76)


for e in sys.argv[1:] or ALL: view(e); arrival(e)
