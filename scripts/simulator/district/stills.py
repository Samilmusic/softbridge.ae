"""stills.py <out folder> <samples> <day|night> [names ...]: path-traced pictures at the camera positions of stage.ts,
for the first moments and for browsers without WebGL. Two shapes each: wide for desktops, tall for phones."""
import math, os, re, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, world

OUT, SAMPLES, NIGHT = sys.argv[1] + "/", int(sys.argv[2]), sys.argv[3] == "night"; ONLY = sys.argv[4:]
SRC = open(os.environ.get("STAGE") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../src/components/simulator/stage.ts")).read()
def shot(name):
    m = re.search(name + r"(?:: Shot =|:) \{ x: ([-\d.]+), y: ([-\d.]+), z: ([-\d.]+), az: ([-\d.]+), el: ([-\d.]+), hw: ([-\d.]+), hh: ([-\d.]+)", SRC); return [float(q) for q in m.groups()]


def draw(name, key, w, h, frame):
    """frame: where in the picture the subject stands: centre x, centre y, width, height as shares."""
    x, y, z, az, el, hw, hh = shot(key); cx, cy, fw, fh = frame; f = h / 2 / math.tan(math.radians(29) / 2); d = max(16, f * max(hw / (w * fw / 2), hh / (h * fh / 2)))
    eye = (x + math.sin(az) * math.cos(el) * d, -(z + math.cos(az) * math.cos(el) * d), max(2.2, y + math.sin(el) * d)); o = world.camera(eye, (x, -z, y), 29); c = o.data
    c.sensor_fit = "VERTICAL"; c.angle = math.radians(29); big = max(w, h); c.shift_x, c.shift_y = (.5 - cx) * w / h, (cy - .5)  # with a vertical fit both shifts are shares of the height
    t = f"/tmp/still_{os.getpid()}.png"; world.render(t, w, h, SAMPLES); Image.open(t).convert("RGB").save(OUT + f"still-{name}.webp", quality=80, method=6); print("[still]", name, flush=True)


world.make(night=NIGHT); end = "-evening" if NIGHT else ""
if NIGHT: bpy.context.scene.view_settings.exposure = 1.1
jobs = [] if NIGHT else [("open", "HOME", 2400, 1350, (.5, .6, .94, .5)), ("open-tall", "HOME_SMALL", 900, 1800, (.5, .56, .98, .42))]
for f in ("restaurant", "shop", "salon", "office", "logistics"): jobs += [(f + end, f, 1920, 1200, (.38, .47, .62, .6)), (f + end + "-tall", f, 900, 1800, (.5, .33, .94, .36))]
for j in jobs:
    if not ONLY or j[0] in ONLY: draw(*j)
