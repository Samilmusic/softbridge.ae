"""Collects geometry and baked light into plain arrays and pictures for pack.mjs. Reads $OUT, writes $OUT/web."""
import json, math, os, sys
import bpy, numpy as np
from mathutils import Vector
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit, scene, world

OUT = os.environ.get("OUT", "/tmp/bl/out") + "/"; WEB = OUT + "web/"; os.makedirs(WEB, exist_ok=True)
RANGE = 4.0  # brightest value kept; decode: pow(v, 2.2) * 4
enc = lambda a: (np.clip(np.nan_to_num(a.astype(np.float32)) / RANGE, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8)
GROUPS = ["ground", "restaurant", "shop", "office", "logistics", "around"]
SHINE = {"car_glass": 255, "mirror": 230, "solar": 150, "steel": 70, "metal": 70}


def tris(faces):
    """Fan triangles over the running corner numbers."""
    ix, o = [], 0
    for p, *_ in faces: ix += [(o, o + i, o + i + 1) for i in range(1, len(p) - 1)]; o += len(p)
    return np.array(ix, np.uint32).ravel()


swap = lambda p: np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1).astype(np.float32)  # z up -> y up
parts, blob = [], bytearray()
def add(node, kind, **arrays):
    rec = {"node": node, "kind": kind}
    for k, a in arrays.items(): a = np.ascontiguousarray(a); blob.extend(b"\0" * (-len(blob) % 4)); rec[k] = [len(blob), a.size, a.dtype.name, a.shape[1] if a.ndim > 1 else 1]; blob.extend(a.tobytes())
    parts.append(rec)


def soft(faces, *colours):
    """Corners that meet on a curved surface share their light, so that domes and car bodies look round."""
    n = []; pts = np.concatenate([f[0] for f in faces])
    for f in faces: q = f[0]; k = np.cross(q[1] - q[0], q[2] - q[0]) + (np.cross(q[2] - q[0], q[3] - q[0]) if len(q) > 3 else 0); n += [k / (np.linalg.norm(k) + 1e-12)] * len(q)
    n = np.array(n); _, key = np.unique(np.round(pts, 3), axis=0, return_inverse=True); key = key.ravel(); order = np.argsort(key, kind="stable"); cut = np.flatnonzero(np.diff(key[order])) + 1; out = [np.array(c, np.float32) for c in colours]
    for g in np.split(order, cut):
        if len(g) < 2 or len(g) > 64: continue
        m = (n[g] @ n[g].T > .86).astype(np.float32); m /= m.sum(1, keepdims=True)
        for c, o in zip(colours, out): o[g] = m @ c[g]
    return out


def shine(faces): return np.concatenate([np.full(len(p), SHINE.get(m, 110 if m.startswith("car_") else 0), np.uint8) for p, m, _ in faces])


w = world.make(live=False)
for g in GROUPS:
    F = kit.FACES[g]; by = {k: [f for f in F if f[2] == k] for k in ("atlas", "vertex", "glass")}
    if by["atlas"]: add(g, "atlas", index=tris(by["atlas"]), position=swap(np.concatenate([f[0] for f in by["atlas"]])), uv=np.load(OUT + g + "_uv.npy").astype(np.float32))
    if by["vertex"]:
        f = by["vertex"]; d, n = map(enc, soft(f, np.load(OUT + g + "_vertex_day.npy"), np.load(OUT + g + "_vertex_night.npy"))); s = shine(f)
        add(g, "corner", index=tris(f), position=swap(np.concatenate([q[0] for q in f])), day=np.column_stack([d, s]), night=np.column_stack([n, s * 0 + 255]))
    for m in ("glass", "glass_tower"):
        f = [q for q in by["glass"] if q[1] == m]
        if f: add(g, m, index=tris(f), position=swap(np.concatenate([q[0] for q in f])))
D, N = np.load(OUT + "props_day.npz"), np.load(OUT + "props_night.npz")
for n in scene.PROPS:
    F = [f for k in ("vertex", "atlas") for f in kit.FACES["prop:" + n] if f[2] == k]; ks = [k for k in ("vertex", "atlas") if any(f[2] == k for f in F)]; get = lambda z, p: enc(soft(F, np.concatenate([z[f"{n}|{k}|{p}"] for k in ks]))[0]) if n.split("_")[0] not in ("palm", "tree", "planting") else enc(np.concatenate([z[f"{n}|{k}|{p}"] for k in ks])); s = shine(F)
    add("prop:" + n, "prop", index=tris(F), position=swap(np.concatenate([f[0] for f in F])), normal=np.round(swap(kit.normals(F)) * 127).astype(np.int8), day=np.column_stack([get(D, "sun"), s]), sky=np.column_stack([get(D, "sky"), s * 0 + 255]), night=np.column_stack([get(N, "night"), s * 0 + 255]))

# How much sun and sky reaches every object that is drawn many times.
dg = bpy.context.evaluated_depsgraph_get(); S = bpy.context.scene; a, e = math.radians(world.SUN["az"]), math.radians(world.SUN["el"]); sun = Vector((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e)))
def free(p, d):
    """True when nothing solid is met; glass lets light through."""
    for _ in range(6):
        hit, at, _n, i, o, _m = S.ray_cast(dg, p, d)
        if not hit: return True
        me = o.data; mt = me.materials[me.polygons[i].material_index].name
        if not mt.startswith("glass"): return False
        p = at + d * .02
    return False
rr = np.random.default_rng(1); dome = []
while len(dome) < 24:
    q = rr.normal(size=3); q /= np.linalg.norm(q)
    if q[2] > .08: dome.append(Vector(q))
own = {}
for o in S.collection.objects:
    if o.name.startswith("at"): own.setdefault(int(o.name[2:].split("|")[0]), []).append(o)
inst = []
for i, (n, x, y, z, turn, s) in enumerate(scene.PLACES):
    for o in own.get(i, []): o.hide_viewport = True
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); tall = {"palm": 6, "tree": 3.2, "lamp": 4, "truck": 2.6}.get(n.split("_")[0][:5].rstrip("p") if n.startswith("lamp") else n.split("_")[0], 1.1)
    P = [Vector((x + dx, y + dy, z + tall * k)) for k in (.45, 1.05) for dx, dy in ((0, 0), (.35, .1), (-.35, -.1))]; lit = sum(free(p, sun) for p in P) / len(P); up = sum(free(P[3], d) for d in dome) / len(dome)
    for o in own.get(i, []): o.hide_viewport = False
    inst.append([n, round(x, 2), round(z, 2), round(-y, 2), round(turn % 360, 1), round(s, 3), round(lit, 2), round(up, 2)])
json.dump({"range": RANGE, "sun": [round(sun[0], 4), round(sun[2], 4), round(-sun[1], 4)], "inst": inst, "plots": scene.PLOTS}, open(WEB + "district.json", "w"), separators=(",", ":"))
open(WEB + "geometry.bin", "wb").write(blob); json.dump(parts, open(WEB + "parts.json", "w")); print("corners", sum(p["position"][1] // 3 for p in parts), "instances", len(inst), "MB", len(blob) >> 20)


def picture(a, name, w, q): im = Image.fromarray(enc(a)); im = im if im.width == w else im.resize((w, round(w * im.height / im.width)), Image.LANCZOS); im.save(WEB + name, quality=q, method=6); print(name, os.path.getsize(WEB + name) // 1024, "kB")
def cover(g):
    """Ground that lies hidden under a path or a kerb is black in the light. It gets the light beside it, or it would bleed out along the edge."""
    from scipy.ndimage import distance_transform_edt
    a = np.load(OUT + g + "_day.npy").astype(np.float32); dark = a.max(-1) < .02; d, (y, x) = distance_transform_edt(dark, return_indices=True); out = {}
    for t in ("day", "night"):
        b = np.load(OUT + f"{g}_{t}.npy").astype(np.float32); k = a.shape[0] // b.shape[0]; m = dark[::k, ::k]; b[m] = b[np.minimum(y[::k, ::k][m] // k, b.shape[0] - 1), np.minimum(x[::k, ::k][m] // k, b.shape[1] - 1)]; out[t] = b
    return out
if "nopics" not in sys.argv:
    for g in GROUPS:
        P = cover(g) if g in ("ground", "around") else {t: np.load(OUT + f"{g}_{t}.npy") for t in ("day", "night")}; a = P["day"][::-1]; big = a.shape[1]; picture(a, g + "-day.webp", big, 72 if g == "ground" else 80); picture(a, g + "-day-s.webp", big // 2, 74); a = P["night"][::-1]; picture(a, g + "-night.webp", a.shape[1], 70); picture(a, g + "-night-s.webp", a.shape[1] // 2, 66)
    a = np.load(OUT + "sky_day.npy")[::-1]; h = a.shape[0]; a = a[int(h * (90 - 50) / 180):int(h * (90 + 10) / 180)]; picture(a, "sky-day.webp", a.shape[1], 82); picture(a, "sky-day-s.webp", 2048, 76)
    for t in ("day", "night"): picture(np.load(OUT + f"reflect_{t}.npy")[::-1], f"reflect-{t}.webp", 1024, 78)
