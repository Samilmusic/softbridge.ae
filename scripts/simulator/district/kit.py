"""Geometry and materials for the business district. Units are metres; x east, y north, z up. The camera always stands south."""
import math, random
import bpy, numpy as np

R = random.Random(7)
FACES = {}          # group -> list of (verts, material, kind); kind: "atlas" | "vertex" | "hidden" | "glass"
GROUP = ["ground"]
STACK = [np.eye(4)]


class at:
    """Moves and turns everything built inside the block."""
    def __init__(s, x=0, y=0, z=0, turn=0, scale=1, mirror=False):
        a = math.radians(turn); c, n = math.cos(a) * scale, math.sin(a) * scale; k = -1 if mirror else 1
        s.m = np.array([[c * k, -n, 0, x], [n * k, c, 0, y], [0, 0, scale, z], [0, 0, 0, 1.0]])
    def __enter__(s): STACK.append(STACK[-1] @ s.m)
    def __exit__(s, *_): STACK.pop()


class group:
    def __init__(s, name): s.n = name
    def __enter__(s): GROUP.append(s.n)
    def __exit__(s, *_): GROUP.pop()


def face(pts, mat, kind=None, keep=False):
    p = np.asarray(pts, float); m = STACK[-1]; p = p @ m[:3, :3].T + m[:3, 3]
    if np.linalg.det(m[:3, :3]) < 0: p = p[::-1]
    n = np.cross(p[1] - p[0], p[2] - p[0])
    if len(p) > 3: n = n + np.cross(p[2] - p[0], p[3] - p[0])
    ln = np.linalg.norm(n)
    if ln < 1e-9: return
    n = n / ln
    if kind is None:
        a, b = np.linalg.norm(p[1] - p[0]), np.linalg.norm(p[2] - p[1])
        # Never seen from the south and from above: kept for the light, not for the picture.
        if not keep and (n[1] > 0.5 or n[2] < -0.5): kind = "hidden"
        else: kind = "vertex" if min(a, b) < 0.42 else "atlas"
    FACES.setdefault(GROUP[-1], []).append((p, mat, kind))


def split(pts, mat, step=1.6, **k):
    """Long thin faces are cut so that light can change along them."""
    p = np.asarray(pts, float)
    for i, (a, b) in enumerate(((p[0], p[1]), (p[1], p[2]))):
        n = int(np.linalg.norm(b - a) // step) + 1
        if n > 1 and min(np.linalg.norm(p[1] - p[0]), np.linalg.norm(p[2] - p[1])) < 0.42:
            for j in range(n):
                t, u = j / n, (j + 1) / n
                q = [p[0] + (p[1] - p[0]) * t, p[0] + (p[1] - p[0]) * u, p[3] + (p[2] - p[3]) * u, p[3] + (p[2] - p[3]) * t] if i == 0 else [p[0] + (p[3] - p[0]) * t, p[1] + (p[2] - p[1]) * t, p[1] + (p[2] - p[1]) * u, p[0] + (p[3] - p[0]) * u]
                face(q, mat, **k)
            return
    face(p, mat, **k)


def box(x0, x1, y0, y1, z0, z1, mat, skip="", top=None, **k):
    """skip: letters of faces to leave out: n s e w t b."""
    f = {"s": [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], "n": [(x1, y1, z0), (x0, y1, z0), (x0, y1, z1), (x1, y1, z1)],
         "e": [(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)], "w": [(x0, y1, z0), (x0, y0, z0), (x0, y0, z1), (x0, y1, z1)],
         "t": [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], "b": [(x0, y1, z0), (x1, y1, z0), (x1, y0, z0), (x0, y0, z0)]}
    for s, p in f.items():
        if s not in skip: split(p, top if top and s == "t" else mat, **k)


def flat(x0, x1, y0, y1, z, mat, **k): face([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], mat, **k)


def tube(x, y, z0, z1, r0, r1=None, mat="metal", n=10, cap=True, **k):
    r1 = r0 if r1 is None else r1; k.setdefault("kind", "vertex"); a = [2 * math.pi * i / n for i in range(n + 1)]
    for i in range(n):
        c0, s0, c1, s1 = math.cos(a[i]), math.sin(a[i]), math.cos(a[i + 1]), math.sin(a[i + 1])
        face([(x + r0 * c0, y + r0 * s0, z0), (x + r0 * c1, y + r0 * s1, z0), (x + r1 * c1, y + r1 * s1, z1), (x + r1 * c0, y + r1 * s0, z1)], mat, **k)
        if cap and r1 > 0.004: face([(x, y, z1), (x + r1 * c0, y + r1 * s0, z1), (x + r1 * c1, y + r1 * s1, z1)], mat, **k)


def rod(a, b, r, mat, n=6, **k):
    a, b = np.array(a, float), np.array(b, float); d = b - a; d /= np.linalg.norm(d); u = np.cross(d, (0, 0, 1) if abs(d[2]) < 0.9 else (1, 0, 0)); u /= np.linalg.norm(u); w = np.cross(d, u); k.setdefault("kind", "vertex")
    ring = [u * math.cos(t) * r + w * math.sin(t) * r for t in np.linspace(0, 2 * math.pi, n + 1)]
    for i in range(n): face([a + ring[i + 1], a + ring[i], b + ring[i], b + ring[i + 1]], mat, **k)


def grid(P, mat, close=False, flip=False, kind="vertex"):
    """P: rows x columns x 3. mat may be a function of (row, column)."""
    P = np.asarray(P, float); n, m = P.shape[:2]
    for i in range(n - 1):
        for j in range(m if close else m - 1):
            q = [P[i, j], P[i, (j + 1) % m], P[i + 1, (j + 1) % m], P[i + 1, j]]
            face(q[::-1] if flip else q, mat(i, j) if callable(mat) else mat, kind=kind)


def window(x0, x1, z0, z1, y, cols=1, rows=1, frame=0.06, depth=0.12, mat="bronze", glass="glass"):
    """A glazed opening facing south: real mullions in front of a sheet of glass."""
    face([(x0, y + depth * 0.5, z0), (x1, y + depth * 0.5, z0), (x1, y + depth * 0.5, z1), (x0, y + depth * 0.5, z1)], glass, kind="glass")
    for i in range(cols + 1): x = x0 + (x1 - x0) * i / cols; box(x - frame / 2, x + frame / 2, y, y + depth, z0, z1, mat, skip="tbn")
    for i in range(rows + 1): z = z0 + (z1 - z0) * i / rows; box(x0, x1, y + 0.01, y + depth, z - frame / 2, z + frame / 2, mat, skip="n")


def window_side(y0, y1, z0, z1, x, cols=1, rows=1, frame=0.06, depth=0.12, mat="bronze", glass="glass", west=True):
    s = 1 if west else -1; xg = x + s * depth * 0.5
    q = [(xg, y1, z0), (xg, y0, z0), (xg, y0, z1), (xg, y1, z1)]; face(q if west else q[::-1], glass, kind="glass")
    a, b = sorted((x, x + s * depth))
    for i in range(cols + 1): y = y0 + (y1 - y0) * i / cols; box(a, b, y - frame / 2, y + frame / 2, z0, z1, mat, skip="tb")
    for i in range(rows + 1): z = z0 + (z1 - z0) * i / rows; box(a, b, y0, y1, z - frame / 2, z + frame / 2, mat)


def normals(faces, crease=.62):
    """One normal per corner: shared across a curved surface, kept apart at edges."""
    n = []; pts = np.concatenate([f[0] for f in faces])
    for f in faces: q = f[0]; k = np.cross(q[1] - q[0], q[2] - q[0]) + (np.cross(q[2] - q[0], q[3] - q[0]) if len(q) > 3 else 0); n += [k] * len(q)
    n = np.array(n); u = n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12); out = u.copy(); _, key = np.unique(np.round(pts, 3), axis=0, return_inverse=True); key = key.ravel(); order = np.argsort(key, kind="stable")
    for g in np.split(order, np.flatnonzero(np.diff(key[order])) + 1):
        if 1 < len(g) < 80: w = (u[g] @ u[g].T > crease).astype(float) @ n[g]; out[g] = w / (np.linalg.norm(w, axis=1, keepdims=True) + 1e-12)
    return out


# ---- materials ------------------------------------------------------------------------------------------------------
MATS = {}


def _nodes(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); MATS[name] = m
    out = t.nodes.new("ShaderNodeOutputMaterial"); return m, t, out


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1,)


def surface(name, a, b=None, rough=0.6, metal=0.0, scale=1.0, detail=6, joints=None, bump=0.0, coat=0.0, stretch=(1, 1, 1), bevel=0.018, spec=0.5, vary=0.0):
    """A physical material whose colour drifts between two tones. joints: (width, height, mortar size, mortar colour, offset)."""
    m, t, out = _nodes(name); N, L = t.nodes, t.links; p = N.new("ShaderNodeBsdfPrincipled"); L.new(p.outputs[0], out.inputs[0])
    p.inputs["Roughness"].default_value = rough; p.inputs["Metallic"].default_value = metal; p.inputs["Specular IOR Level"].default_value = spec; p.inputs["Coat Weight"].default_value = coat; p.inputs["Coat Roughness"].default_value = 0.08
    g = N.new("ShaderNodeNewGeometry"); mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = [s * scale for s in stretch]; L.new(g.outputs["Position"], mp.inputs[0])
    n = N.new("ShaderNodeTexNoise"); n.inputs["Detail"].default_value = detail; n.inputs["Roughness"].default_value = 0.62; L.new(mp.outputs[0], n.inputs["Vector"])
    r = N.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = 0.32; r.color_ramp.elements[1].position = 0.7; r.color_ramp.elements[0].color = lin(a); r.color_ramp.elements[1].color = lin(b or a); L.new(n.outputs[0], r.inputs[0]); col = r.outputs[0]; height = n.outputs[0]
    if joints:
        w, h, ms, mc, off = joints
        # Joints run along the wall whichever way it faces: x+y across, z up; on floors x and y.
        sx = N.new("ShaderNodeSeparateXYZ"); L.new(g.outputs["Position"], sx.inputs[0]); nz = N.new("ShaderNodeSeparateXYZ"); L.new(g.outputs["True Normal"], nz.inputs[0])
        up = N.new("ShaderNodeMath"); up.operation = "ABSOLUTE"; L.new(nz.outputs[2], up.inputs[0]); fl = N.new("ShaderNodeMath"); fl.operation = "GREATER_THAN"; fl.inputs[1].default_value = 0.7; L.new(up.outputs[0], fl.inputs[0])
        ad = N.new("ShaderNodeMath"); ad.operation = "ADD"; L.new(sx.outputs[0], ad.inputs[0]); L.new(sx.outputs[1], ad.inputs[1])
        def mix(x, y): q = N.new("ShaderNodeMix"); q.data_type = "FLOAT"; L.new(fl.outputs[0], q.inputs[0]); L.new(x, q.inputs[2]); L.new(y, q.inputs[3]); return q.outputs[0]
        cb = N.new("ShaderNodeCombineXYZ"); L.new(mix(ad.outputs[0], sx.outputs[0]), cb.inputs[0]); L.new(mix(sx.outputs[2], sx.outputs[1]), cb.inputs[1])
        k = N.new("ShaderNodeTexBrick"); k.offset = off; k.inputs["Scale"].default_value = 1; k.inputs["Brick Width"].default_value = w; k.inputs["Row Height"].default_value = h; k.inputs["Mortar Size"].default_value = ms; k.inputs["Mortar Smooth"].default_value = 0.1; k.inputs["Color1"].default_value = (1, 1, 1, 1); k.inputs["Color2"].default_value = (1 - vary, 1 - vary, 1 - vary, 1); k.inputs["Mortar"].default_value = lin(mc); L.new(cb.outputs[0], k.inputs["Vector"])
        x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = "MULTIPLY"; x.inputs[0].default_value = 1; L.new(col, x.inputs[6]); L.new(k.outputs[0], x.inputs[7]); col = x.outputs[2]
    L.new(col, p.inputs["Base Color"]); last = None
    if bevel: bv = N.new("ShaderNodeBevel"); bv.samples = 4; bv.inputs[0].default_value = bevel; last = bv.outputs[0]
    if bump: b_ = N.new("ShaderNodeBump"); b_.inputs["Strength"].default_value = bump; b_.inputs["Distance"].default_value = 0.02; L.new(height, b_.inputs["Height"]); (L.new(last, b_.inputs["Normal"]) if last else None); last = b_.outputs[0]
    if last: L.new(last, p.inputs["Normal"])
    return m


def ribbed(name, tone, pitch=0.3, rough=0.42, metal=0.35):
    """Profiled metal cladding with vertical ribs."""
    m = surface(name, tone, None, rough, metal, 0.2); t = m.node_tree; N, L = t.nodes, t.links; p = next(x for x in N if x.type == "BSDF_PRINCIPLED"); g = next(x for x in N if x.type == "NEW_GEOMETRY")
    s = N.new("ShaderNodeSeparateXYZ"); L.new(g.outputs["Position"], s.inputs[0]); a = N.new("ShaderNodeMath"); L.new(s.outputs[0], a.inputs[0]); L.new(s.outputs[1], a.inputs[1])
    d = N.new("ShaderNodeMath"); d.operation = "PINGPONG"; d.inputs[1].default_value = pitch / 2; L.new(a.outputs[0], d.inputs[0]); r = N.new("ShaderNodeMapRange"); r.inputs[1].default_value = pitch * 0.16; r.inputs[2].default_value = pitch * 0.3; L.new(d.outputs[0], r.inputs[0])
    b = N.new("ShaderNodeBump"); b.inputs["Strength"].default_value = 0.9; b.inputs["Distance"].default_value = 0.05; L.new(r.outputs[0], b.inputs["Height"]); L.new(b.outputs[0], p.inputs["Normal"])
    sh = N.new("ShaderNodeMix"); sh.data_type = "RGBA"; sh.blend_type = "MULTIPLY"; sh.inputs[0].default_value = 1; c = p.inputs["Base Color"].links[0].from_socket; L.new(c, sh.inputs[6]); q = N.new("ShaderNodeMapRange"); q.inputs[3].default_value = 0.78; L.new(r.outputs[0], q.inputs[0]); L.new(q.outputs[0], sh.inputs[7]); L.new(sh.outputs[2], p.inputs["Base Color"])


def lamp(name, tone, day, night):
    """Light sources. `day` and `night` are the strengths for the two bakes."""
    m, t, out = _nodes(name); e = t.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = lin(tone); e.inputs[1].default_value = day; t.links.new(e.outputs[0], out.inputs[0]); m["day"], m["night"] = day, night


def glass(name, tint="#dfe8ea", mirror=0.05):
    """Seen from outside: clear to light, mirror-like at an angle."""
    m, t, out = _nodes(name); N, L = t.nodes, t.links; f = N.new("ShaderNodeFresnel"); f.inputs[0].default_value = 1.5; a = N.new("ShaderNodeMath"); a.inputs[1].default_value = mirror; a.use_clamp = True; L.new(f.outputs[0], a.inputs[0])
    tr, gl, mx = N.new("ShaderNodeBsdfTransparent"), N.new("ShaderNodeBsdfGlossy"), N.new("ShaderNodeMixShader"); tr.inputs[0].default_value = lin(tint); gl.inputs["Roughness"].default_value = 0.0; L.new(a.outputs[0], mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(gl.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], out.inputs[0])


def materials():
    surface("asphalt", "#3b3b3e", "#4a4a4c", 0.86, scale=0.6, detail=12, bump=0.25, bevel=0); surface("road_paint", "#d9d8d2", "#b8b7b0", 0.7, scale=3, detail=10, bevel=0)
    surface("kerb", "#b9b2a6", "#a8a196", 0.8, scale=2, joints=(1, 9, 0.012, "#6d675e", 0))
    surface("paving", "#c3b8a6", "#b3a792", 0.72, scale=0.5, detail=10, joints=(1.2, 0.6, 0.008, "#7f7566", 0.5), vary=0.12, bump=0.1, bevel=0)
    surface("paving_dark", "#7d7873", "#6b6661", 0.68, scale=0.6, detail=10, joints=(0.6, 0.6, 0.007, "#4a4642", 0), vary=0.16, bevel=0)
    surface("plaza", "#d6cdbf", "#c9bda9", 0.5, scale=0.35, detail=10, joints=(1.5, 1.5, 0.007, "#8d8374", 0), vary=0.07, bevel=0)
    surface("yard", "#a9a59d", "#96928b", 0.8, scale=0.25, detail=12, joints=(6, 6, 0.03, "#5c5954", 0), vary=0.06, bevel=0)
    surface("grass", "#55703a", "#3f5a2c", 0.95, scale=3.5, detail=12, bump=0.9, bevel=0); surface("grass_dry", "#7c7a4c", "#94885c", 0.95, scale=.35, detail=14, bump=0.6, bevel=0); surface("soil", "#6a5239", "#4f3c29", 0.95, scale=6, bevel=0); surface("sand", "#cdb48c", "#bfa57c", 0.95, scale=0.2, detail=12, bevel=0)
    surface("limestone", "#ddd0ba", "#cdbda2", 0.72, scale=0.8, detail=12, joints=(1.35, 0.68, 0.006, "#8f8169", 0.5), vary=0.08, bump=0.12)
    surface("travertine", "#d9c6a8", "#c4ab86", 0.6, scale=0.9, detail=12, stretch=(0.4, 0.4, 5), joints=(1.5, 0.75, 0.005, "#8e795a", 0), vary=0.07, bump=0.15)
    surface("render", "#ece6db", "#e1d9cb", 0.85, scale=1.2, detail=10, bump=0.12); surface("white", "#eeeeec", "#e4e4e1", 0.45, scale=0.6); surface("concrete", "#aaa59d", "#908b83", 0.8, scale=0.5, detail=14, bump=0.15, joints=(2.4, 1.2, 0.007, "#6b665f", 0))
    surface("roof", "#c9c4ba", "#b7b1a6", 0.9, scale=0.4, detail=12, bevel=0); surface("gravel", "#aaa294", "#8f8778", 0.95, scale=9, detail=8, bump=0.5, bevel=0)
    surface("bronze", "#4a3c30", "#3b3027", 0.36, 0.85, 1); surface("black", "#1c1c1e", "#232326", 0.42, 0.4, 1); surface("metal", "#8e9196", "#7f8287", 0.34, 0.9, 1); surface("steel", "#c3c6c9", "#b2b5b8", 0.3, 0.9, 1); surface("gunmetal", "#3a3e45", "#33373d", 0.4, 0.7, 1)
    ribbed("cladding", "#e3e4e3"); ribbed("cladding_dark", "#434a55"); ribbed("shutter", "#c5c8cb", 0.16)
    surface("wood", "#9a6c43", "#7a5230", 0.5, scale=1.1, detail=8, stretch=(1, 1, 9), bump=0.05); surface("deck", "#a57e57", "#86623f", 0.62, scale=0.9, detail=8, stretch=(0.5, 6, 1), joints=(3, 0.14, 0.008, "#3f2e1e", 0.4), vary=0.2, bevel=0); surface("oak", "#b48d62", "#99734a", 0.42, scale=0.8, detail=8, stretch=(0.5, 6, 1), joints=(1.8, 0.16, 0.003, "#5a4229", 0.4), vary=0.16, bevel=0)
    surface("marble", "#ece9e4", "#c9c5c0", 0.18, scale=0.9, detail=14, stretch=(1, 0.4, 1)); surface("terrazzo", "#d8d3ca", "#c5bfb4", 0.25, scale=7, detail=3, joints=(1.2, 1.2, 0.004, "#9a9387", 0), bevel=0); surface("tile_green", "#2f5a4a", "#24483b", 0.16, scale=2, joints=(0.3, 0.1, 0.006, "#c7c4ba", 0.5), vary=0.25)
    surface("carpet", "#6f7480", "#5f646f", 0.95, scale=6, bevel=0); surface("fabric", "#e9e2d3", "#ddd4c2", 0.95, scale=3); surface("leather", "#9a5f38", "#7f4a29", 0.45, scale=5); surface("linen_blue", "#5f6f86", "#51607a", 0.9, scale=5); surface("rose", "#c79a8b", "#b58677", 0.8, scale=4); surface("mirror", "#e8eaec", None, 0.03, 1.0, bevel=0)
    surface("leaf", "#4f7034", "#2f4a1f", 0.6, scale=1.4, bevel=0); surface("leaf_olive", "#7b8a62", "#56663f", 0.6, scale=1.4, bevel=0); surface("palm", "#66803a", "#3f5a26", 0.5, scale=0.9, bevel=0); surface("trunk", "#83705a", "#574a3b", 0.95, scale=2.5, stretch=(1, 1, 5), bump=0.6, bevel=0)
    surface("violet", "#5b45c9", "#4f3ab8", 0.4, scale=1); surface("carton", "#b98f5f", "#a67c4d", 0.85, scale=2, bevel=0.01); surface("pallet", "#c49d6a", "#a68050", 0.85, scale=3); surface("shrinkwrap", "#dfe4e8", "#cdd4da", 0.25, scale=2)
    for n, c in (("box_blue", "#2f5877"), ("box_rust", "#9c4a2c"), ("box_grey", "#c4c6c4"), ("box_green", "#3e6b56"), ("box_sand", "#c8a56b")): ribbed(n, c, 0.28, 0.5, 0.2)
    surface("solar", "#14223a", "#101b30", 0.12, 0.2, 0.3, joints=(0.55, 0.55, 0.012, "#8a98ac", 0)); surface("rubber", "#1b1b1c", None, 0.85); surface("hivis", "#e88b22", "#d97c18", 0.8)
    for n, c, r in (("car_white", "#e9eaec", 0.3), ("car_silver", "#9aa0a6", 0.25), ("car_black", "#15171b", 0.2), ("car_blue", "#24395c", 0.25), ("car_sand", "#b39f82", 0.28), ("car_red", "#7c1f22", 0.28)): surface(n, c, None, r, 0.15 if n != "car_silver" else 0.6, coat=1.0, bevel=0)
    surface("car_glass", "#0f1418", None, 0.05, bevel=0, spec=0.8); surface("tail", "#8a1016", None, 0.2, bevel=0); surface("head", "#eef2f6", None, 0.1, bevel=0)
    for n, c in (("skin_a", "#c08a63"), ("skin_b", "#8a5a3c"), ("skin_c", "#d9ac86"), ("robe", "#f1f0ec"), ("abaya", "#17171a"), ("navy", "#232d44"), ("grey_cloth", "#7e838c"), ("sand_cloth", "#c5b08d"), ("teal_cloth", "#2f6464"), ("hair", "#1d1713"), ("wine", "#6d2b38")): surface(n, c, None, 0.85, bevel=0)
    lamp("lamp_warm", "#ffc98c", 22, 26); lamp("lamp_cool", "#ffe9cf", 26, 24); lamp("lamp_soft", "#ffd6a6", 12, 14); lamp("screen", "#9db4ff", 1.6, 3.0); lamp("sign", "#fff4e6", 4, 9); lamp("street", "#ffd9a8", 4, 160); lamp("road_lamp", "#ffcf8f", 0, 90); lamp("window_lit", "#ffdcae", 1.4, 3)
    glass("glass"); glass("glass_tower", "#a9c0c4", 0.16)
