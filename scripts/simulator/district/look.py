"""look.py out.png W H samples "ex ey ez  ax ay az fov" [more views ...] [night] [emirate=<slug>]: draws the district with the path tracer."""
import sys, time
sys.path.insert(0, __file__.rsplit("/", 1)[0])
import world
a = [q for q in sys.argv[1:] if q != "night" and not q.startswith("emirate=")]; em = next((q[8:] for q in sys.argv if q.startswith("emirate=")), None); t = time.time(); world.make(night="night" in sys.argv, emirate=em); print("built", round(time.time() - t, 1))
for i, v in enumerate(a[4:]): v = [float(q) for q in v.split()]; world.camera(v[:3], v[3:6], v[6]); world.render(a[0].replace(".png", f"{i}.png"), int(a[1]), int(a[2]), int(a[3])); print("view", i, round(time.time() - t, 1))
