"""Land map for the glass Earth on the homepage (public/media/desk/earth.webp).

Real coastlines and borders: Natural Earth 1:50m (public domain), from the npm package world-atlas 2.
Red: distance to the coast, measured on the sphere, 0 = 1.5 degrees out at sea, 255 = 1.5 degrees inland.
Green: the six GCC states. Blue: the United States and the United Kingdom.
Usage: python3 bake_land.py <folder with land-50m.json and countries-50m.json> <out.webp>
"""
import json, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree

SRC, OUT = sys.argv[1], sys.argv[2]
W, H, S, REACH = 2880, 1440, 3, 1.5
GCC, WEST = {"682", "784", "512", "634", "414", "048"}, {"840", "826"}

def rings(topo, name, keep=None):
    """Every ring of a TopoJSON object as an array of lon, lat. The first ring of a polygon is its outline."""
    (sx, sy), (tx, ty) = topo["transform"]["scale"], topo["transform"]["translate"]
    arcs = [np.cumsum(np.array(a, float), 0) * (sx, sy) + (tx, ty) for a in topo["arcs"]]
    for g in topo["objects"][name]["geometries"]:
        if keep and g.get("id") not in keep: continue
        for poly in ([g["arcs"]] if g["type"] == "Polygon" else g["arcs"]):
            out = [np.concatenate([(arcs[i] if i >= 0 else arcs[~i][::-1])[1 if k else 0:] for k, i in enumerate(r)]) for r in poly]
            for r in out: r[:, 0] = np.degrees(np.unwrap(np.radians(r[:, 0])))  # follow a ring across the 180th meridian
            yield out

def raster(polys):
    im = Image.new("L", (W * S, H * S)); d = ImageDraw.Draw(im)
    for poly in polys:
        for k, r in enumerate(poly):
            for turn in (-360, 0, 360): d.polygon([((x + turn + 180) / 360 * W * S, (90 - y) / 180 * H * S) for x, y in r], fill=0 if k else 255)
    return im

def ball(lon, lat):
    lon, lat = np.radians(lon), np.radians(lat); return np.stack([np.cos(lat) * np.cos(lon), np.cos(lat) * np.sin(lon), np.sin(lat)], -1)

land_t, all_t = (json.load(open(f"{SRC}/{n}-50m.json")) for n in ("land", "countries"))
land = [p for p in rings(land_t, "land")]
# Specks smaller than about 0.15 square degrees only add noise at this size.
area = lambda r: abs(np.dot(r[:-1, 0], r[1:, 1]) - np.dot(r[1:, 0], r[:-1, 1])) / 2
land = [p for p in land if area(p[0]) > 0.15]
pts = []
for poly in land:
    for r in poly:
        for a, b in zip(r[:-1], r[1:]):
            if abs(abs(a[0]) - 180) < 1e-6 and abs(abs(b[0]) - 180) < 1e-6 or a[1] < -89.9 or b[1] < -89.9: continue  # the seam is not a coast
            n = max(1, int(np.hypot(*(b - a)) / 0.05)); t = np.arange(n)[:, None] / n; pts.append(a + (b - a) * t)
pts = np.concatenate(pts); tree = cKDTree(ball(pts[:, 0], pts[:, 1]))
lon, lat = np.meshgrid((np.arange(W) + 0.5) / W * 360 - 180, 90 - (np.arange(H) + 0.5) / H * 180)
dist, _ = tree.query(ball(lon, lat).reshape(-1, 3), distance_upper_bound=np.radians(REACH), workers=-1)
dist = np.minimum(np.degrees(dist), REACH).reshape(H, W)
inside = np.asarray(raster(land).resize((W, H), Image.BOX)) > 127
signed = gaussian_filter(np.where(inside, dist, -dist), 1.9, mode=("nearest", "wrap"))  # rounds off the stairs a texel makes
sea = np.round((signed / REACH * 0.5 + 0.5) * 255).astype(np.uint8)
mask = lambda ids: raster(rings(all_t, "countries", ids)).resize((W, H), Image.BOX)
Image.merge("RGB", [Image.fromarray(sea), mask(GCC), mask(WEST)]).save(OUT, lossless=True, method=6)
