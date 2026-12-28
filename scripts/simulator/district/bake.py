"""bake.py <group> <size> <samples> [night]: path-traced light for one group, written as linear float arrays to $OUT (default /tmp/bl/out).
Groups: ground restaurant shop office logistics around (texture and corner colours), props (corner colours in sun and in sky light), sky (the surrounding picture),
view:<emirate> (the horizon of one emirate: 200 degrees around north, 3 below to 17 above, seen from the middle of the district)."""
import math, os, subprocess, sys, time
import bpy, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit, scene, world

OUT = os.environ.get("OUT", "/tmp/bl/out") + "/"; os.makedirs(OUT, exist_ok=True)
EYE, AIM = (-46, -96, 38), (8, 22, 10)  # where the visitor looks from first: reflections are baked for this eye
LESS = {"roof": .55, "sand": .14, "gravel": .6, "yard": .7, "grass": .6, "carpet": .5, "render": .8, "steel": .7}


def pack(faces, size, pad=2.0):
    """Every flat face becomes one rectangle; rectangles are laid on shelves. Returns loop uvs in 0..1 and the density."""
    R = []
    for p, mat, _ in faces:
        n = np.cross(p[1] - p[0], p[2] - p[0]); n = n + (np.cross(p[2] - p[0], p[3] - p[0]) if len(p) > 3 else 0); n = n / np.linalg.norm(n); e = [p[(i + 1) % len(p)] - p[i] for i in range(len(p))]; u = max(e, key=np.linalg.norm); u = u / np.linalg.norm(u); v = np.cross(n, u); q = np.stack([(p - p[0]) @ u, (p - p[0]) @ v], 1); q -= q.min(0)
        k = LESS.get(mat, 1) * (.75 if abs(n[0]) > .7 else 1)
        if GROUP == "ground": c = p.mean(0); far = max(0, abs(c[0] - 5) - 50, c[1] - 62, -30 - c[1]); k *= .45 if far > 0 and mat != "asphalt" else 1
        if q[:, 1].max() > q[:, 0].max(): q = q[:, ::-1].copy()
        R.append((q, k))
    wh = np.array([q.max(0) * k for q, k in R]); order = np.argsort(-wh[:, 1])
    def lay(d):
        x = y = pad; row = 0; pos = np.zeros((len(R), 2))
        for i in order:
            w, h = wh[i] * d + 2 * pad
            if w > size: return None
            if x + w > size: x = pad; y += row; row = 0
            if y + h > size: return None
            pos[i] = (x + pad, y + pad); x += w; row = max(row, h)
        return pos
    lo, hi = 0.1, 400.0
    for _ in range(40): m = (lo + hi) / 2; lo, hi = (m, hi) if lay(m) is not None else (lo, m)
    pos = lay(lo); return np.concatenate([(q * k * lo + pos[i]) / size for i, (q, k) in enumerate(R)]), lo


def target_image(name, size):
    im = bpy.data.images.new(name, size, size, alpha=True, float_buffer=True); im.colorspace_settings.name = "Non-Color"
    for m in kit.MATS.values():
        t = m.node_tree; n = t.nodes.get("bake") or t.nodes.new("ShaderNodeTexImage"); n.name = "bake"; n.image = im; n.select = True; t.nodes.active = n
    return im


def pixels(im): a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(im.size[1], im.size[0], 4)


def denoise(rgb, albedo):
    """Open Image Denoise (pip install pyoidn), with the plain colour as a guide so that joints and grain stay sharp."""
    import pyoidn; root = os.path.dirname(pyoidn.__file__) + "/oidn/"; q = f"/tmp/dn_{os.getpid()}_"
    def put(n, a):
        with open(q + n, "wb") as f: f.write(f"PF\n{a.shape[1]} {a.shape[0]}\n-1.0\n".encode()); f.write(a.astype("<f4").tobytes())
    put("a.pfm", rgb); put("b.pfm", albedo); subprocess.run([root + "bin/oidnDenoise", "--hdr", q + "a.pfm", "--alb", q + "b.pfm", "-o", q + "o.pfm"], check=True, stdout=subprocess.DEVNULL, env={**os.environ, "LD_LIBRARY_PATH": root + "lib"})
    with open(q + "o.pfm", "rb") as f: f.readline(); f.readline(); f.readline(); return np.frombuffer(f.read(), "<f4").reshape(rgb.shape).copy()


def bake(objs, kind, target, samples, margin=3, passes=None):
    s = bpy.context.scene; world.cycles(samples, False); s.cycles.use_adaptive_sampling = False; s.render.bake.margin = margin; s.render.bake.view_from = "ACTIVE_CAMERA"; s.render.bake.target = target
    bpy.context.view_layer.update()
    for o in bpy.context.view_layer.objects:
        if o: o.select_set(False)
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; k = dict(type=kind, target=target, margin=margin, use_clear=True)
    if passes: k["pass_filter"] = passes
    bpy.ops.object.bake(**k)


def corners(o):
    me = o.data; c = me.color_attributes.get("light") or me.color_attributes.new("light", "FLOAT_COLOR", "CORNER"); me.color_attributes.active_color = c; return c


def read(c): a = np.empty(len(c.data) * 4, np.float32); c.data.foreach_get("color", a); return a.reshape(-1, 4)[:, :3].copy()


GROUP, size, samples = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); night = "night" in sys.argv; tag = "night" if night else "day"; t0 = time.time()
def say(*a): print(f"[{GROUP} {tag} {time.time() - t0:.0f}s]", *a, flush=True)


def main():
    w = world.make(night=night, live=False, emirate=GROUP[5:] if GROUP.startswith("view:") else None); world.camera(EYE, AIM, 50); made = w["made"]; say("built")
    if GROUP == "props":
        res = {}; s = bpy.context.scene
        for o in list(s.collection.objects):
            if o.type == "MESH": s.collection.objects.unlink(o)
        g = world.mesh("floor", [(np.array([(-90, -90, -.01), (1100, -90, -.01), (1100, 150, -.01), (-90, 150, -.01)], float), "paving", "atlas")]); s.collection.objects.link(g); objs = []
        for i, n in enumerate(scene.PROPS):
            for k in ("vertex", "atlas"):
                o = made.get(("prop:" + n, k))
                if o: o.location = (i * 22, 0, 0); s.collection.objects.link(o); corners(o); objs.append((n, k, o))
                if o and n.split("_")[0] in ("palm", "tree", "planting"):  # leaves let light through: they are lit from both sides
                    b = world.mesh("back" + n + k, [(f[0][::-1], f[1], f[2]) for f in kit.FACES["prop:" + n] if f[2] == k]); b.location = (i * 22, 60, 0); s.collection.objects.link(b); corners(b); objs.append((n, k + "~", b))
        for part in (("night",) if night else ("sun", "sky")):
            for l in bpy.data.objects:
                if l.type == "LIGHT": l.hide_render = part != "sun"
            bg = next(q for q in s.world.node_tree.nodes if q.type == "BACKGROUND"); bg.inputs[1].default_value = 0 if part != "sky" else .13
            bake([o for *_, o in objs], "COMBINED", "VERTEX_COLORS", samples)
            for n, k, o in objs:
                a = read(o.data.color_attributes["light"])
                if k[-1] == "~":
                    k = k[:-1]; f = [len(q[0]) for q in kit.FACES["prop:" + n] if q[2] == k]; e = np.cumsum(f); a = np.concatenate([a[j - m:j][::-1] for j, m in zip(e, f)]); a = np.maximum(a, res[f"{n}|{k}|{part}"]) * 1.25
                res[f"{n}|{k}|{part}"] = a
            say(part)
        np.savez_compressed(OUT + f"props_{tag}.npz", **res); return
    if GROUP.startswith("view:"):
        for o in list(bpy.context.scene.collection.objects):
            if o.type == "MESH" and not o.name.startswith("far"): o.hide_render = True
        s = bpy.context.scene; c = s.camera; c.location = (0, -20, 9); c.rotation_euler = (math.pi / 2, 0, 0); d = c.data; d.type = "PANO"; d.panorama_type = "EQUIRECTANGULAR"; d.longitude_min, d.longitude_max, d.latitude_min, d.latitude_max = (math.radians(q) for q in (-100, 100, -3, 17))
        world.cycles(samples); s.render.film_transparent = True; s.render.image_settings.color_mode = "RGBA"; s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = size, size // 10, 100; s.render.image_settings.file_format = "OPEN_EXR"; s.render.image_settings.color_depth = "32"; n = f"view_{GROUP[5:]}_{tag}"; s.render.filepath = OUT + n + ".exr"; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(OUT + n + ".exr"); im.colorspace_settings.name = "Non-Color"; np.save(OUT + n + ".npy", pixels(im).astype(np.float16)); say("drawn"); return  # the fourth value is what covers the sky
    if GROUP == "sky":
        for o in list(bpy.context.scene.collection.objects):
            if o.type == "MESH" and not o.name.startswith("far"): o.hide_render = "reflect" not in sys.argv
        s = bpy.context.scene; c = s.camera; c.location = (-10, -40, 24); c.rotation_euler = (math.pi / 2, 0, 0); c.data.type = "PANO"; c.data.panorama_type = "EQUIRECTANGULAR"
        world.cycles(samples); s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = size, size // 2, 100; s.render.image_settings.file_format = "OPEN_EXR"; s.render.image_settings.color_depth = "32"; n = ("reflect" if "reflect" in sys.argv else "sky") + "_" + tag; s.render.filepath = OUT + n + ".exr"; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(OUT + n + ".exr"); im.colorspace_settings.name = "Non-Color"; np.save(OUT + n + ".npy", pixels(im)[..., :3]); say("drawn"); return
    a, v = made.get((GROUP, "atlas")), made.get((GROUP, "vertex"))
    if v: corners(v); bake([v], "COMBINED", "VERTEX_COLORS", samples * 6); np.save(OUT + f"{GROUP}_vertex_{tag}.npy", read(v.data.color_attributes["light"])); say("corners", len(v.data.loops))
    if a:
        uv, d = pack([f for f in kit.FACES[GROUP] if f[2] == "atlas"], 4096 if GROUP == "ground" else 2048); l = a.data.uv_layers.new(name="uv"); l.data.foreach_set("uv", uv.astype(np.float32).ravel()); np.save(OUT + f"{GROUP}_uv.npy", uv); say("packed", len(a.data.polygons), "faces at", round(100 / d, 1), "cm per pixel")
        im = target_image("t", size); bake([a], "COMBINED", "IMAGE_TEXTURES", samples); rgb = pixels(im)[..., :3].copy(); say("light")
        bake([a], "DIFFUSE", "IMAGE_TEXTURES", 4, passes={"COLOR"}); alb = pixels(im)[..., :3].copy(); say("colour"); np.save(OUT + f"{GROUP}_{tag}.npy", denoise(rgb, alb).astype(np.float16)); say("done")


main()
