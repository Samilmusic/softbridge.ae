"""Turns the lists of faces into Blender objects, lights them and draws."""
import math
import bpy, numpy as np
import kit, scene

SUN = dict(el=17.0, az=232.0)  # degrees; azimuth clockwise from north: the sun stands in the south-west


def tower_material(name, wall, pitch, bay, fill, tint, lit=.06, haze=0):
    """Facades of the neighbours: windows in a wall, some of them lit."""
    m, t, out = kit._nodes(name); N, L = t.nodes, t.links; g = N.new("ShaderNodeNewGeometry"); s = N.new("ShaderNodeSeparateXYZ"); L.new(g.outputs["Position"], s.inputs[0])
    def math_(op, a, b=None):
        q = N.new("ShaderNodeMath"); q.operation = op
        for i, v in enumerate((a, b)):
            if v is None: continue
            (setattr(q.inputs[i], "default_value", v) if isinstance(v, (int, float)) else L.new(v, q.inputs[i]))
        return q.outputs[0]
    across = math_("ADD", s.outputs[0], s.outputs[1]); u, v = math_("DIVIDE", across, bay), math_("DIVIDE", s.outputs[2], pitch); fu, fv = math_("FRACT", u), math_("FRACT", v)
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
    me.update(calc_edges=True); me.validate(); o = bpy.data.objects.new(name, me); return o


def make(night=False, live=True):
    bpy.ops.wm.read_factory_settings(use_empty=True); kit.materials()
    tower_material("tower_glass", "#8d949b", 3.7, 1.6, (.94, .86), "#5a7688"); tower_material("tower_stone", "#d8cab2", 3.7, 3.1, (.62, .66), "#4b5a66"); tower_material("tower_white", "#e4e0d8", 3.7, 2.4, (.72, .74), "#58707e"); tower_material("tower_grid", "#b9b0a2", 3.7, 1.9, (.86, .8), "#4c6472")
    for n, w_, p_, b_, f_, c_ in (("far_glass", "#8d949b", 3.9, 2, (.94, .86), "#5a7688"), ("far_stone", "#d8cab2", 3.9, 3.4, (.62, .66), "#4b5a66"), ("far_white", "#e4e0d8", 3.9, 2.8, (.72, .74), "#58707e"), ("far_grid", "#b9b0a2", 3.9, 2.2, (.86, .8), "#4c6472")): tower_material(n, w_, p_, b_, f_, c_, .06, 1500)
    m = kit.surface("far_ground", "#8f8168", "#5f6248", .95, scale=.012, detail=10, bevel=0); t = m.node_tree; o = next(n for n in t.nodes if n.type == "OUTPUT_MATERIAL"); k = o.inputs[0].links[0].from_socket; t.links.new(hazy(t, k, 1100), o.inputs[0])
    scene.build(); col = bpy.context.scene.collection; made, stats = {}, {}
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
    light(night); return dict(made=made, stats=sum(stats.values()), detail=stats)


def light(night=False):
    s = bpy.context.scene; w = bpy.data.worlds.get("sky") or bpy.data.worlds.new("sky"); s.world = w; w.use_nodes = True; t = w.node_tree; t.nodes.clear(); out = t.nodes.new("ShaderNodeOutputWorld"); bg = t.nodes.new("ShaderNodeBackground"); t.links.new(bg.outputs[0], out.inputs[0])
    sky = t.nodes.new("ShaderNodeTexSky"); sky.sky_type = "MULTIPLE_SCATTERING"; sky.sun_disc = False; sky.sun_elevation = math.radians(SUN["el"]); sky.sun_rotation = math.radians(SUN["az"]); sky.air_density = 1.2; sky.aerosol_density = 1.6; sky.ozone_density = 2.2; t.links.new(sky.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 0.0 if night else 0.13
    for o in [o for o in bpy.data.objects if o.type == "LIGHT"]: bpy.data.objects.remove(o)
    if not night:
        l = bpy.data.lights.new("sun", "SUN"); l.energy = 4.6; l.color = (1.0, .74, .50); l.angle = math.radians(1.1); o = bpy.data.objects.new("sun", l); a, e = math.radians(SUN["az"]), math.radians(SUN["el"]); d = np.array([math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e)]); from mathutils import Vector; o.rotation_euler = Vector(d).to_track_quat("Z", "Y").to_euler(); s.collection.objects.link(o)
    for m in kit.MATS.values():
        if "day" in m: next(n for n in m.node_tree.nodes if n.type == "EMISSION").inputs[1].default_value = m["night" if night else "day"]


def camera(p, target, fov):
    from mathutils import Vector
    c = bpy.data.cameras.new("cam"); o = bpy.data.objects.new("cam", c); bpy.context.scene.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector(target) - Vector(p)).to_track_quat("-Z", "Y").to_euler(); c.angle = math.radians(fov); c.clip_end = 9000; c.sensor_fit = "AUTO"; bpy.context.scene.camera = o; return o


def cycles(samples, denoise=True):
    s = bpy.context.scene; s.render.engine = "CYCLES"; c = s.cycles; c.device = "CPU"; c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.use_denoising = denoise; c.max_bounces = 7; c.diffuse_bounces = 4; c.glossy_bounces = 4; c.transparent_max_bounces = 16; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6; s.render.threads_mode = "FIXED"; s.render.threads = 4; s.render.use_persistent_data = True


def render(path, w, h, samples):
    s = bpy.context.scene; cycles(samples); s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100; s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - Medium High Contrast"; s.render.image_settings.file_format = "PNG"; s.render.filepath = path; bpy.ops.render.render(write_still=True)
