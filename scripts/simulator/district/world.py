"""Turns the lists of faces into Blender objects, lights them and draws."""
import math
import bpy, numpy as np
import kit, scene, emirates

SUN = dict(el=15.0, az=244.0)  # degrees; azimuth clockwise from north: the sun stands in the south-west


def along(N, L, geo, xyz, op):
    """Runs along a wall whichever way it faces, so that every side of a tower has its windows."""
    n = N.new("ShaderNodeSeparateXYZ"); L.new(geo.outputs["True Normal"], n.inputs[0]); back = op("LESS_THAN", op("ABSOLUTE", op("SUBTRACT", n.outputs[0], n.outputs[1]), 0), .6); return op("ADD", xyz.outputs[0], op("MULTIPLY", xyz.outputs[1], op("SUBTRACT", 1, op("MULTIPLY", back, 2))))


def tower_material(name, wall, pitch, bay, fill, tint, lit=.06, haze=0):
    """Facades of the neighbours: windows in a wall, some of them lit."""
    m, t, out = kit._nodes(name); N, L = t.nodes, t.links; g = N.new("ShaderNodeNewGeometry"); s = N.new("ShaderNodeSeparateXYZ"); L.new(g.outputs["Position"], s.inputs[0])
    def math_(op, a, b=None):
        q = N.new("ShaderNodeMath"); q.operation = op
        for i, v in enumerate((a, b)):
            if v is None: continue
            (setattr(q.inputs[i], "default_value", v) if isinstance(v, (int, float)) else L.new(v, q.inputs[i]))
        return q.outputs[0]
    across = along(N, L, g, s, math_); u, v = math_("DIVIDE", across, bay), math_("DIVIDE", s.outputs[2], pitch); fu, fv = math_("FRACT", u), math_("FRACT", v)
    inside = math_("MULTIPLY", math_("LESS_THAN", math_("ABSOLUTE", math_("SUBTRACT", fu, .5)), fill[0] / 2), math_("LESS_THAN", math_("ABSOLUTE", math_("SUBTRACT", fv, .5)), fill[1] / 2))
    c = N.new("ShaderNodeCombineXYZ"); L.new(math_("FLOOR", u), c.inputs[0]); L.new(math_("FLOOR", v), c.inputs[1]); wn = N.new("ShaderNodeTexWhiteNoise"); L.new(c.outputs[0], wn.inputs["Vector"])
    w = N.new("ShaderNodeBsdfPrincipled"); w.inputs["Base Color"].default_value = kit.lin(wall); w.inputs["Roughness"].default_value = .7
    gl = N.new("ShaderNodeBsdfPrincipled"); r = N.new("ShaderNodeMix"); r.data_type = "RGBA"; L.new(wn.outputs[0], r.inputs[0]); r.inputs[6].default_value = kit.lin(tint); r.inputs[7].default_value = tuple(x * .45 for x in kit.lin(tint)[:3]) + (1,); L.new(r.outputs[2], gl.inputs["Base Color"]); gl.inputs["Roughness"].default_value = .06; gl.inputs["Specular IOR Level"].default_value = 1.0; gl.inputs["Metallic"].default_value = .55
    e = N.new("ShaderNodeEmission"); e.inputs[0].default_value = kit.lin("#ffd6a0"); e.inputs[1].default_value = .35; m["day"], m["night"] = .35, 2.4; mx = N.new("ShaderNodeMixShader"); on = math_("MULTIPLY", math_("LESS_THAN", wn.outputs[0], lit), .8); L.new(on, mx.inputs[0]); L.new(gl.outputs[0], mx.inputs[1]); L.new(e.outputs[0], mx.inputs[2])
    o = N.new("ShaderNodeMixShader"); L.new(inside, o.inputs[0]); L.new(w.outputs[0], o.inputs[1]); L.new(mx.outputs[0], o.inputs[2]); L.new(hazy(t, o.outputs[0], haze) if haze else o.outputs[0], out.inputs[0])


HAZE = (.62, .50, .47, 1)


def hazy(t, sock, reach):
    """Air between the camera and things far away."""
    N, L = t.nodes, t.links; c = N.new("ShaderNodeCameraData"); d = N.new("ShaderNodeMath"); d.operation = "DIVIDE"; d.inputs[1].default_value = -reach; L.new(c.outputs[2], d.inputs[0]); e = N.new("ShaderNodeMath"); e.operation = "EXPONENT"; L.new(d.outputs[0], e.inputs[0]); em = N.new("ShaderNodeEmission"); em.name = "haze"; em.inputs[0].default_value = HAZE; x = N.new("ShaderNodeMixShader"); L.new(e.outputs[0], x.inputs[0]); L.new(em.outputs[0], x.inputs[1]); L.new(sock, x.inputs[2]); return x.outputs[0]


def mesh(name, faces):
    """One object from (points, material, kind) records."""
    co = np.concatenate([f[0] for f in faces]); ln = np.array([len(f[0]) for f in faces]); me = bpy.data.meshes.new(name); names = sorted({f[1] for f in faces}); idx = {n: i for i, n in enumerate(names)}
    me.vertices.add(len(co)); me.vertices.foreach_set("co", co.astype(np.float32).ravel()); me.loops.add(len(co)); me.loops.foreach_set("vertex_index", np.arange(len(co), dtype=np.int32)); me.polygons.add(len(faces)); me.polygons.foreach_set("loop_start", (np.cumsum(ln) - ln).astype(np.int32)); me.polygons.foreach_set("material_index", np.array([idx[f[1]] for f in faces], dtype=np.int32))
    for n in names: me.materials.append(kit.MATS[n])
    me.update(calc_edges=True); me.validate()
    if name == "far|far":  # round things are drawn round, edges stay sharp
        import bmesh; b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=.004); b.to_mesh(me); b.free(); me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool)); me.set_sharp_from_angle(angle=math.radians(38))
    elif name.startswith("prop:") and name.split(":")[1].split("_")[0] not in ("palm", "tree", "mangrove", "planter", "planting"): me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool)); me.normals_split_custom_set(kit.normals(faces).tolist())
    o = bpy.data.objects.new(name, me); return o


def rock(name, tones, band, reach):
    """Bare mountains: layers that follow the height, darker in the gullies, pale scree on the gentler slopes."""
    m, t, out = kit._nodes(name); N, L = t.nodes, t.links; p = N.new("ShaderNodeBsdfPrincipled"); p.inputs["Roughness"].default_value = .95; g = N.new("ShaderNodeNewGeometry"); s = N.new("ShaderNodeSeparateXYZ"); L.new(g.outputs["Position"], s.inputs[0])
    def noise(scale, detail, src=None): n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = detail; n.inputs["Roughness"].default_value = .65; L.new(src or g.outputs["Position"], n.inputs["Vector"]); return n.outputs[0]
    def op(k, a, b): q = N.new("ShaderNodeMath"); q.operation = k; [setattr(q.inputs[i], "default_value", v) if isinstance(v, (int, float)) else L.new(v, q.inputs[i]) for i, v in enumerate((a, b))]; return q.outputs[0]
    bend = op("ADD", op("DIVIDE", s.outputs[2], band), op("MULTIPLY", noise(.0011 if band > 20 else .03, 6), 5)); lay = N.new("ShaderNodeTexNoise"); lay.noise_dimensions = "1D"; lay.inputs["Scale"].default_value = 1; lay.inputs["Detail"].default_value = 5; L.new(bend, lay.inputs["W"]); r = N.new("ShaderNodeValToRGB"); L.new(op("ADD", op("MULTIPLY", lay.outputs[0], .6), op("MULTIPLY", noise(.006 if band > 20 else .09, 12), .4)), r.inputs[0]); r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = .36, .64; r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = kit.lin(tones[0]), kit.lin(tones[1])
    nz = N.new("ShaderNodeSeparateXYZ"); L.new(g.outputs["Normal"], nz.inputs[0]); f = N.new("ShaderNodeMapRange"); f.inputs[1].default_value, f.inputs[2].default_value = .84, .97; L.new(nz.outputs[2], f.inputs[0]); x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; L.new(f.outputs[0], x.inputs[0]); L.new(r.outputs[0], x.inputs[6]); x.inputs[7].default_value = kit.lin(tones[2]); L.new(x.outputs[2], p.inputs["Base Color"])
    b = N.new("ShaderNodeBump"); b.inputs["Strength"].default_value = 1; b.inputs["Distance"].default_value = min(12, band / 4); L.new(op("ADD", noise(.012 if band > 20 else .16, 7), op("MULTIPLY", lay.outputs[0], .35)), b.inputs["Height"]); L.new(b.outputs[0], p.inputs["Normal"]); L.new(hazy(t, p.outputs[0], reach), out.inputs[0])


def sea(name):
    m, t, out = kit._nodes(name); N, L = t.nodes, t.links; p = N.new("ShaderNodeBsdfPrincipled"); p.inputs["Base Color"].default_value = kit.lin("#1d5a63"); p.inputs["Roughness"].default_value = .06; p.inputs["IOR"].default_value = 1.33; g = N.new("ShaderNodeNewGeometry"); last = None
    for sc, st, di in ((.05, .35, 2.0), (.45, .30, .25), (2.6, .2, .05)):
        mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (sc * .55, sc * 1.6, sc); L.new(g.outputs["Position"], mp.inputs[0]); n = N.new("ShaderNodeTexNoise"); n.inputs["Detail"].default_value = 4; L.new(mp.outputs[0], n.inputs["Vector"]); b = N.new("ShaderNodeBump"); b.inputs["Strength"].default_value = st; b.inputs["Distance"].default_value = di; L.new(n.outputs[0], b.inputs["Height"]); (L.new(last, b.inputs["Normal"]) if last else None); last = b.outputs[0]
    L.new(last, p.inputs["Normal"]); L.new(hazy(t, p.outputs[0], 9000), out.inputs[0])


def ribs(name, wall, glass_, pitch, fin, rough=.12, band=None, haze=0):
    """A curtain wall seen from far: fine vertical fins, floor lines, glass that mirrors the sky."""
    m, t, out = kit._nodes(name); N, L = t.nodes, t.links; g = N.new("ShaderNodeNewGeometry"); s = N.new("ShaderNodeSeparateXYZ"); L.new(g.outputs["Position"], s.inputs[0])
    def op(k, a, b): q = N.new("ShaderNodeMath"); q.operation = k; [setattr(q.inputs[i], "default_value", v) if isinstance(v, (int, float)) else L.new(v, q.inputs[i]) for i, v in enumerate((a, b))]; return q.outputs[0]
    across = along(N, L, g, s, op); fu, fv = op("FRACT", op("DIVIDE", across, fin), 0), op("FRACT", op("DIVIDE", s.outputs[2], pitch), 0); solid = op("MAXIMUM", op("LESS_THAN", fu, .24), op("LESS_THAN", fv, .22)); c = N.new("ShaderNodeCombineXYZ"); L.new(op("FLOOR", op("DIVIDE", across, fin * 2), 0), c.inputs[0]); L.new(op("FLOOR", op("DIVIDE", s.outputs[2], pitch), 0), c.inputs[1]); w = N.new("ShaderNodeTexWhiteNoise"); L.new(c.outputs[0], w.inputs["Vector"])
    a, b = N.new("ShaderNodeBsdfPrincipled"), N.new("ShaderNodeBsdfPrincipled"); a.inputs["Base Color"].default_value = kit.lin(wall); a.inputs["Metallic"].default_value = .7; a.inputs["Roughness"].default_value = .32; b.inputs["Base Color"].default_value = kit.lin(glass_); b.inputs["Metallic"].default_value = .6; b.inputs["Roughness"].default_value = rough; e = N.new("ShaderNodeEmission"); e.inputs[0].default_value = kit.lin("#ffd9a8"); e.inputs[1].default_value = .1; m["day"], m["night"] = .1, 2.2; x = N.new("ShaderNodeMixShader"); L.new(op("MULTIPLY", op("LESS_THAN", w.outputs[0], .16), .7), x.inputs[0]); L.new(b.outputs[0], x.inputs[1]); L.new(e.outputs[0], x.inputs[2])
    o = N.new("ShaderNodeMixShader"); L.new(solid, o.inputs[0]); L.new(x.outputs[0], o.inputs[1]); L.new(a.outputs[0], o.inputs[2]); L.new(hazy(t, o.outputs[0], haze) if haze else o.outputs[0], out.inputs[0])


def afar(name, reach):
    """Adds the air to a material made by kit.surface."""
    t = kit.MATS[name].node_tree; o = next(n for n in t.nodes if n.type == "OUTPUT_MATERIAL"); k = o.inputs[0].links[0].from_socket; t.links.new(hazy(t, k, reach), o.inputs[0])


def far_materials():
    F = 5200
    for n, w_, p_, b_, f_, c_ in (("sky_stone", "#d8cab2", 3.9, 3.4, (.6, .62), "#4b5a66"), ("sky_pale", "#e6e2da", 3.9, 2.8, (.74, .66), "#58707e")): tower_material(n, w_, p_, b_, f_, c_, .05, F)
    ribs("sky_blue", "#8c979f", "#5b7f98", 4.0, 1.7, .08, haze=F); ribs("sky_steel", "#aeb4b8", "#6f8794", 4.0, 1.3, .1, haze=F); ribs("sky_dark", "#5b5f66", "#33505f", 4.0, 1.9, .07, haze=F); ribs("burj", "#c9ced1", "#7f97a4", 3.9, 1.35, .1, haze=6500); ribs("etihad", "#9fb0b8", "#4f7f94", 3.8, 1.5, .05, haze=F)
    for n, w_, p_, b_, f_, c_ in (("low_sand", "#d9c6a4", 3.5, 3.3, (.34, .42), "#3f4a52"), ("low_white", "#ece7dd", 3.4, 3.0, (.38, .44), "#46545d"), ("low_stone", "#c9b18b", 3.6, 3.6, (.30, .44), "#3c454c")): tower_material(n, w_, p_, b_, f_, c_, .09, F)
    S = kit.surface; S("low_plain", "#e3dccf", "#d6cdbd", .85, scale=.3, bevel=0); S("far_roof", "#cfc9bd", "#bdb6a9", .9, scale=.1, bevel=0); S("burj_band", "#6e777d", "#626b71", .35, .7, bevel=0); S("steel_far", "#c3c6c9", None, .3, .9, bevel=0)
    S("mosque", "#f4f2ee", "#e9e5de", .42, scale=.25, detail=8, bevel=0, joints=(2.2, 1.1, .008, "#cfc9bf", .5)); S("mosque_blue", "#c9d3d8", "#b9c6cd", .3, scale=.5, bevel=0); S("mosque_shade", "#8d8a86", "#77736e", .5, scale=.4, bevel=0); S("gold", "#d9a441", "#c08a2c", .22, 1.0, bevel=0); S("gold_soft", "#d9c28d", "#cbb27a", .4, .4, bevel=0); S("marble_floor", "#e9e6df", "#d8d3c9", .16, scale=.1, detail=8, joints=(3, 3, .01, "#b9b2a5", 0), bevel=0)
    S("souq", "#dfcaa2", "#d0b88c", .8, scale=.4, detail=10, bump=.1, joints=(1.6, .8, .008, "#ab946b", .5), bevel=0); S("souq_shade", "#4a4038", "#352d27", .6, bevel=0); S("souq_roof", "#c9cfd0", "#b4bcbe", .35, .4, scale=.2, bevel=0); S("blue_tile", "#2b6ea3", "#5aa7c4", .16, scale=2.2, detail=3, joints=(.5, .5, .03, "#e7dfc9", 0), vary=.35, bevel=0); S("souq_glass", "#1d3a4c", "#162d3c", .1, 0, bevel=0, spec=.6)
    S("coral", "#d8c29b", "#bfa67c", .95, scale=.9, detail=14, bump=.7, bevel=0); S("coral_shade", "#3a3027", None, .9, bevel=0); S("mud", "#c6a477", "#a98a60", .97, scale=.7, detail=14, bump=.8, bevel=0); S("rock", "#8d7458", "#5f4c39", .97, scale=.22, detail=15, bump=1, stretch=(1, 1, 2.2), bevel=0); S("beach", "#e2cfa8", "#cdb78c", .95, scale=.15, detail=12, bevel=0); S("dhow", "#6f4426", "#4d2d18", .55, scale=1.5, stretch=(1, 1, 8), bevel=0); S("gate", "#5b3a22", "#43290f", .6, scale=2, stretch=(6, 1, 1), bevel=0)
    m = S("future", "#c4c8cb", "#d4d7d9", .16, .95, .05, bevel=0); t = m.node_tree; N, L = t.nodes, t.links; g = N.new("ShaderNodeNewGeometry"); mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (.055, .055, .13); L.new(g.outputs["Position"], mp.inputs[0]); w = N.new("ShaderNodeTexWave"); w.inputs["Scale"].default_value = 2.2; w.inputs["Distortion"].default_value = 14; w.inputs["Detail"].default_value = 1.2; w.inputs["Detail Scale"].default_value = 1.6; L.new(mp.outputs[0], w.inputs["Vector"]); q = N.new("ShaderNodeMath"); q.operation = "GREATER_THAN"; q.inputs[1].default_value = .80; L.new(w.outputs[1], q.inputs[0])
    d = N.new("ShaderNodeBsdfPrincipled"); d.inputs["Base Color"].default_value = kit.lin("#1b2730"); d.inputs["Roughness"].default_value = .05; e = N.new("ShaderNodeEmission"); e.inputs[0].default_value = kit.lin("#ffe2b8"); m["day"], m["night"] = .25, 4.0; a = N.new("ShaderNodeAddShader"); L.new(d.outputs[0], a.inputs[0]); L.new(e.outputs[0], a.inputs[1]); x = N.new("ShaderNodeMixShader"); o = next(n for n in N if n.type == "OUTPUT_MATERIAL"); p = o.inputs[0].links[0].from_socket; L.new(q.outputs[0], x.inputs[0]); L.new(p, x.inputs[1]); L.new(a.outputs[0], x.inputs[2]); L.new(x.outputs[0], o.inputs[0])
    rock("jais_rock", ("#6a5a4b", "#a8917a", "#b9a58b"), 60, 19000); rock("hajar_rock", ("#4c3b30", "#7f6551", "#97795d"), 70, 17000); rock("hill_rock", ("#6d5a48", "#9c856b", "#a99376"), 5, 12000); sea("sea")
    for n in ("low_plain", "far_roof", "burj_band", "mosque", "mosque_blue", "mosque_shade", "beach", "rock"): afar(n, 7000)


def make(night=False, live=True, emirate=None, arrival=False):
    bpy.ops.wm.read_factory_settings(use_empty=True); kit.materials(); far_materials()
    m = kit.surface("far_ground", "#8f8168", "#5f6248", .95, scale=.012, detail=10, bevel=0); t = m.node_tree; o = next(n for n in t.nodes if n.type == "OUTPUT_MATERIAL"); k = o.inputs[0].links[0].from_socket; t.links.new(hazy(t, k, 4200), o.inputs[0])
    scene.build(); emirate and emirates.build(emirate, arrival); col = bpy.context.scene.collection; made, stats = {}, {}
    for g, faces in kit.FACES.items():
        kinds = {}
        for f in faces: kinds.setdefault(f[2], []).append(f)
        for k, fs in kinds.items():
            o = mesh(f"{g}|{k}", fs); made[(g, k)] = o; stats[f"{g}|{k}"] = len(fs)
            if not g.startswith("prop:"): col.objects.link(o)
    for i, (n, x, y, z, turn, s) in enumerate(scene.PLACES + (scene.LIVE if live else [])):
        for k in ("vertex", "atlas", "hidden", "glass"):
            src = made.get(("prop:" + n, k))
            if src is None: continue
            o = bpy.data.objects.new(f"at{i}|{n}|{k}", src.data); o.location = (x, y, z); o.rotation_euler = (0, 0, math.radians(turn)); o.scale = (s, s, s); col.objects.link(o)
    for i, (n, x, y, z, turn, s) in enumerate(emirates.PUT):
        for k in ("vertex", "atlas", "far"):
            src = made.get(("prop:" + n, k))
            if src: o = bpy.data.objects.new(f"far{i}|{n}|{k}", src.data); o.location = (x, y, z); o.rotation_euler = (0, 0, math.radians(turn)); o.scale = (s, s, s); col.objects.link(o)
    for i, p in enumerate(emirates.WATER): col.objects.link(mesh(f"far|sea{i}", [(np.array(p, float), "sea", "far")]))
    for f in emirates.LAND: f()
    light(night); return dict(made=made, stats=sum(stats.values()), detail=stats)


def clouds(t, sky, to):
    """Thin high cloud, drawn out by the wind and lit by the low sun."""
    N, L = t.nodes, t.links; g = N.new("ShaderNodeTexCoord"); s = N.new("ShaderNodeSeparateXYZ"); L.new(g.outputs["Generated"], s.inputs[0])
    def op(k, a, b): q = N.new("ShaderNodeMath"); q.operation = k; [setattr(q.inputs[i], "default_value", v) if isinstance(v, (int, float)) else L.new(v, q.inputs[i]) for i, v in enumerate((a, b))]; return q.outputs[0]
    up = op("ADD", op("MAXIMUM", s.outputs[2], 0), .10); c = N.new("ShaderNodeCombineXYZ"); x, y = op("DIVIDE", s.outputs[0], up), op("DIVIDE", s.outputs[1], up); L.new(op("ADD", op("MULTIPLY", x, .34), op("MULTIPLY", y, .12)), c.inputs[0]); L.new(op("SUBTRACT", op("MULTIPLY", y, 1.15), op("MULTIPLY", x, .30)), c.inputs[1])
    n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = .62; n.inputs["Detail"].default_value = 11; n.inputs["Roughness"].default_value = .58; n.inputs["Distortion"].default_value = .5; L.new(c.outputs[0], n.inputs["Vector"]); r = N.new("ShaderNodeMapRange"); r.interpolation_type = "SMOOTHSTEP"; r.inputs[1].default_value, r.inputs[2].default_value = .45, .72; L.new(n.outputs[0], r.inputs[0])
    f = N.new("ShaderNodeMapRange"); f.interpolation_type = "SMOOTHSTEP"; f.inputs[1].default_value, f.inputs[2].default_value = .012, .09; L.new(s.outputs[2], f.inputs[0]); w = N.new("ShaderNodeMix"); w.data_type = "RGBA"; L.new(op("MULTIPLY", op("MULTIPLY", r.outputs[0], f.outputs[0]), .8), w.inputs[0]); L.new(sky, w.inputs[6]); w.inputs[7].default_value = (7.4, 6.1, 5.3, 1); L.new(w.outputs[2], to)


def light(night=False):
    s = bpy.context.scene; w = bpy.data.worlds.get("sky") or bpy.data.worlds.new("sky"); s.world = w; w.use_nodes = True; t = w.node_tree; t.nodes.clear(); out = t.nodes.new("ShaderNodeOutputWorld"); bg = t.nodes.new("ShaderNodeBackground"); t.links.new(bg.outputs[0], out.inputs[0])
    sky = t.nodes.new("ShaderNodeTexSky"); sky.sky_type = "MULTIPLE_SCATTERING"; sky.sun_disc = False; sky.sun_elevation = math.radians(SUN["el"]); sky.sun_rotation = math.radians(SUN["az"]); sky.air_density = 1.2; sky.aerosol_density = 1.6; sky.ozone_density = 2.2; clouds(t, sky.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 0.0 if night else 0.13
    for o in [o for o in bpy.data.objects if o.type == "LIGHT"]: bpy.data.objects.remove(o)
    if not night:
        l = bpy.data.lights.new("sun", "SUN"); l.energy = 4.6; l.color = (1.0, .74, .50); l.angle = math.radians(1.1); o = bpy.data.objects.new("sun", l); a, e = math.radians(SUN["az"]), math.radians(SUN["el"]); d = np.array([math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e)]); from mathutils import Vector; o.rotation_euler = Vector(d).to_track_quat("Z", "Y").to_euler(); s.collection.objects.link(o)
    else:
        from mathutils import Vector
        for p, q, e, c, size in emirates.FLOOD: l = bpy.data.lights.new("flood", "AREA"); l.energy = e; l.color = c; l.size = size; o = bpy.data.objects.new("flood", l); o.location = p; o.rotation_euler = (Vector(q) - Vector(p)).to_track_quat("-Z", "Y").to_euler(); s.collection.objects.link(o)
    for m in kit.MATS.values():
        h = m.node_tree.nodes.get("haze")
        if h: h.inputs[1].default_value = 0 if night else 1
        if "day" in m: next(n for n in m.node_tree.nodes if n.type == "EMISSION" and n.name != "haze").inputs[1].default_value = m["night" if night else "day"]


def camera(p, target, fov):
    from mathutils import Vector
    c = bpy.data.cameras.new("cam"); o = bpy.data.objects.new("cam", c); bpy.context.scene.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector(target) - Vector(p)).to_track_quat("-Z", "Y").to_euler(); c.angle = math.radians(fov); c.clip_end = 40000; c.sensor_fit = "AUTO"; bpy.context.scene.camera = o; return o


def cycles(samples, denoise=True):
    s = bpy.context.scene; s.render.engine = "CYCLES"; c = s.cycles; c.device = "CPU"; c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.use_denoising = denoise; c.max_bounces = 7; c.diffuse_bounces = 4; c.glossy_bounces = 4; c.transparent_max_bounces = 16; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6; s.render.threads_mode = "FIXED"; s.render.threads = 4; s.render.use_persistent_data = True


def render(path, w, h, samples):
    s = bpy.context.scene; cycles(samples); s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100; s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - Medium High Contrast"; s.render.image_settings.file_format = "PNG"; s.render.filepath = path; bpy.ops.render.render(write_still=True)
