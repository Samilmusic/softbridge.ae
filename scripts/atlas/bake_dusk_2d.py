"""Evening pictures for the flat homepage map (src/assets/atlas/dusk-*.webp), for visitors without WebGL.

Same satellite picture, terrain and roads as the 3D map, with the light of src/components/atlas/dusk.ts applied:
natural ground and deep-blue water, a low sun from the north-west, soft terrain shadows and a trace of violet from the east.
Run from the repository root:  python3 scripts/atlas/bake_dusk_2d.py
"""
import json
import struct
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

A = "src/assets/atlas/"
W, E, S, N = 51.0, 56.9, 22.3, 26.5
LON0, LAT0 = 54.0, 24.4
KX, KZ = 111.32 * np.cos(np.radians(LAT0)), 110.57
NIGHT = np.array([11, 13, 38], np.float32)

h = np.asarray(Image.open(A + "height.png").convert("RGB")).astype(np.float32)
HEIGHT = (h[..., 0] * 256 + h[..., 1]) / 10  # metres
LAND = Image.open(A + "surface.webp").convert("RGB").getchannel(0)


def country():
    """The seven emirates, softly edged: their neighbours stay in the dark."""
    im = Image.new("L", (2048, 1592))
    dr = ImageDraw.Draw(im)
    for em in json.load(open("src/data/uae-geo.json"))["emirates"]:
        for ring in em["rings"]:
            dr.polygon([((a - W) / (E - W) * 2048, (N - b) / (N - S) * 1592) for a, b in ring], fill=255, outline=255, width=9)
    return im.filter(ImageFilter.GaussianBlur(5))


def crop(img, box, size):
    w, e, s, n = box
    px = ((w - W) / (E - W) * img.width, (N - n) / (N - S) * img.height, (e - W) / (E - W) * img.width, (N - s) / (N - S) * img.height)
    return img.resize(size, Image.BICUBIC, box=px)


def roads(box, size, k):
    """Main roads as thin light lines, drawn at twice the size and reduced."""
    im = Image.new("L", (size[0] * 2, size[1] * 2))
    dr = ImageDraw.Draw(im)
    w, e, s, n = box
    d, o = open("public/data/atlas/roads.bin", "rb").read(), 0
    while o < len(d):
        cls, cnt, x, z = struct.unpack_from("<BBii", d, o)
        o += 10
        step = np.frombuffer(d, "<i2", (cnt - 1) * 2, o).reshape(-1, 2)
        o += (cnt - 1) * 4
        if cls == 2 and k == 1:
            continue
        p = np.vstack([[x, z], [x, z] + np.cumsum(step.astype(np.int64), 0)]) / 1000
        px = (p[:, 0] / KX + LON0 - w) / (e - w) * im.width
        py = (n - (LAT0 - p[:, 1] / KZ)) / (n - s) * im.height
        dr.line(list(zip(px.tolist(), py.tolist())), fill=(255, 150, 90)[cls], width=(3, 2, 2)[cls] if k > 1 else (2, 2, 1)[cls])
    return np.asarray(im.resize(size, Image.LANCZOS)).astype(np.float32) / 255


def reach():
    """All of the picture over the country and its waters, none 80 km beyond them (duskReach in dusk.ts)."""
    pts = sorted({(a * 101.4, b * KZ) for em in json.load(open("src/data/uae-geo.json"))["emirates"] for ring in em["rings"] for a, b in ring})

    def half(ps):
        o = []
        for p in ps:
            while len(o) > 1 and (o[-1][0] - o[-2][0]) * (p[1] - o[-2][1]) - (o[-1][1] - o[-2][1]) * (p[0] - o[-2][0]) <= 0:
                o.pop()
            o.append(p)
        return o[:-1]

    hull = half(pts) + half(pts[::-1])
    x, y = np.meshgrid((W + (np.arange(512) + 0.5) / 512 * (E - W)) * 101.4, (N - (np.arange(398) + 0.5) / 398 * (N - S)) * KZ)
    inside, d = np.ones_like(x, bool), np.full_like(x, np.inf)
    for (ax, ay), (bx, by) in zip(hull, hull[1:] + hull[:1]):
        ex, ey = bx - ax, by - ay
        inside &= ex * (y - ay) - ey * (x - ax) >= 0
        t = np.clip(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey), 0, 1)
        d = np.minimum(d, np.hypot(x - ax - ex * t, y - ay - ey * t))
    u = np.where(inside, 1, np.clip(1 - d / 80, 0, 1))
    return Image.fromarray((u * u * (3 - 2 * u)).astype(np.float32))


COUNTRY, REACH = country(), reach()


def bake(src, box, width, out, fade, k=1):
    w, e, s, n = box
    size = (width, round(width * (n - s) * KZ / ((e - w) * KX)))
    c = (np.asarray(Image.open(A + src).convert("RGB").resize(size, Image.LANCZOS)).astype(np.float32) / 255) ** 2.2
    land = np.asarray(crop(LAND, box, size)).astype(np.float32)[..., None] / 255
    land = np.clip((land - 0.3) / 0.4, 0, 1)
    z = np.maximum(np.asarray(crop(Image.fromarray(HEIGHT), box, size)), 0)
    cell = (e - w) * KX * 1000 / width
    gy, gx = np.gradient(z * 9, cell)
    ln = np.sqrt(gx**2 + gy**2 + 1)
    sun = np.array([-0.62, -0.5, 0.6]); sun /= np.linalg.norm(sun)  # east, south, up
    rim = np.array([0.8, -0.2, 0.45]); rim /= np.linalg.norm(rim)
    lit = lambda v: np.maximum(0, (-gx * v[0] - gy * v[1] + v[2]) / ln)[..., None]
    # Height above the surroundings, blurred down-sun, gives the ranges a soft cast shadow.
    f = Image.fromarray((np.minimum(z, 3000) / 3000 * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(width / 300))
    cast = np.clip((np.roll(np.asarray(f) * (3000 / 255), (width // 260, width // 200), (0, 1)) - z) / 500, 0, 1)[..., None]
    grey = (c @ np.array([0.2126, 0.7152, 0.0722], np.float32))[..., None]
    ground = (grey + (c - grey) * 0.92) * np.array([0.52, 0.49, 0.53])
    ground = ground * (0.20 + 1.15 * lit(sun) * (1 - 0.55 * cast)) + np.array([0.055, 0.04, 0.14]) * np.maximum(0, lit(rim) - rim[2]) * 1.6
    sea = c * np.array([0.26, 0.29, 0.46]) + np.array([0.001, 0.002, 0.010])
    ground = ground * (0.30 + 0.62 * np.asarray(crop(COUNTRY, box, size)).astype(np.float32)[..., None] / 255)
    v = sea * (1 - land) + ground * land
    v = v + roads(box, size, k)[..., None] * land * np.array([0.30, 0.27, 0.36]) * (0.55 if k == 1 else 0.8)
    v = np.clip(v, 0, 1) ** (1 / 2.2) * 255
    if fade:  # the mapped area dissolves into the page instead of ending in a rectangle
        ss = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
        u, t = np.linspace(0, 1, size[0])[None, :], np.linspace(0, 1, size[1])[:, None]
        m = (ss(u / fade) * ss((1 - u) / fade) * ss(t / fade) * ss((1 - t) / fade) * np.asarray(REACH.resize(size, Image.BICUBIC)))[..., None]
        v = NIGHT * (1 - m) + v * m
    Image.fromarray(v.clip(0, 255).astype(np.uint8)).save(A + out, quality=80, method=6)


bake("relief-4k.webp", (W, E, S, N), 3072, "dusk-3k.webp", 0.095)
bake("inset-dubai.webp", (54.88, 55.68, 24.88, 25.52), 2048, "dusk-dubai.webp", 0, 2)
bake("inset-abudhabi.webp", (54.15, 54.85, 24.2, 24.76), 2048, "dusk-abudhabi.webp", 0, 2)
