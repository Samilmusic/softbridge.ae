"""hero.py <emirate> <wide|tall> <width> <samples> [night] [out.png]: the picture of an emirate shown on arrival, taken at its landmark.
Written twice: as a finished picture (png) and as plain light (exr) for the page, which develops it like the district."""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, world, emirates, terrain
a = [q for q in sys.argv[1:] if q != "night"]; name, form, w, n = a[0], a[1], int(a[2]), int(a[3]); night = "night" in sys.argv; e, t, f, e2, t2, f2, _ = emirates.SHOTS[name]
if form == "tall": e, t, f = e2, t2, f2
if name == "ras-al-khaimah": terrain.NEAR[:] = e[:2]
OUT = os.environ.get("OUT", "/tmp/bl/out") + "/"; os.makedirs(OUT + "web", exist_ok=True); s = time.time(); world.make(night=night, live=False, emirate=name, arrival=True)
for o in bpy.context.scene.collection.objects:
    if o.type == "MESH" and not o.name.startswith("far"): o.hide_render = True
world.camera(e, t, f); path = a[4] if len(a) > 4 else OUT + f"arrival-{name}{'-tall' if form == 'tall' else ''}{'-night' if night else ''}.png"; world.render(path, w, round(w * (.625 if form == "wide" else 1.6)), n); i = bpy.context.scene.render.image_settings; i.file_format = "OPEN_EXR"; i.color_depth = "32"; bpy.data.images["Render Result"].save_render(path[:-3] + "exr"); print("drawn", round(time.time() - s), "s")
