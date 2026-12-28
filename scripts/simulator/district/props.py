"""Things people recognise the size of a place by: cars, palms, people, furniture. Everything stands on z = 0 at the origin and looks along +x or -y."""
import math
import numpy as np
from kit import R, at, box, face, flat, grid, rod, tube, split

V = dict(kind="vertex")


def shell(st, mats, half):
    """Lofts a car body. st: stations along x of (x, [(y, z) ...]) from sill to roof centre; mats(i, j) gives the material."""
    P = [[(x, y, z) for y, z in pr] + [(x, -y, z) for y, z in reversed(pr[:-1])] for x, pr in st]
    m = len(st[0][1]); grid(P, lambda i, j: mats(i, j if j < m - 1 else 2 * (m - 1) - 1 - j))


def smooth(xs, ys, x):
    """Monotone curve through a few measured points."""
    x = np.asarray(x, float); xs, ys = np.array(xs, float), np.array(ys, float); k = np.clip(np.searchsorted(xs, x) - 1, 0, len(xs) - 2); t = (x - xs[k]) / (xs[k + 1] - xs[k]); d = np.gradient(ys, xs)
    s = np.diff(ys) / np.diff(xs); d[0], d[-1] = s[0], s[-1]
    for i in range(1, len(xs) - 1): d[i] = 0 if s[i - 1] * s[i] <= 0 else 2 * s[i - 1] * s[i] / (s[i - 1] + s[i])
    h = xs[k + 1] - xs[k]; return (2 * t**3 - 3 * t**2 + 1) * ys[k] + (t**3 - 2 * t**2 + t) * h * d[k] + (-2 * t**3 + 3 * t**2) * ys[k + 1] + (t**3 - t**2) * h * d[k + 1]


def car(paint="car_white", suv=False, detail=46):
    """Length 4.7 m, front towards +x."""
    L = 4.75; xs = np.linspace(-L / 2, L / 2, detail); hi = 0.22 if suv else 0
    belt = smooth([-2.38, -2.2, -1.2, 0, 1.0, 2.0, 2.3, 2.38], [0.72, 0.95, 1.0, 0.97, 0.93, 0.80, 0.68, 0.55], xs) + hi * 0.8
    roof = smooth([-2.38, -2.2, -1.75, -0.9, 0.1, 0.65, 1.35, 2.38], [0.72, 0.97, 1.12 if not suv else 1.38, 1.43, 1.45, 1.30, 0.945, 0.55], xs) + hi
    roof = np.maximum(roof, belt + 0.012); wide = smooth([-2.38, -2.1, -1.2, 0.8, 1.9, 2.25, 2.38], [0.74, 0.88, 0.93, 0.93, 0.90, 0.78, 0.60], xs); sill = 0.24 + hi * 0.5
    st = []
    for x, b, r, w in zip(xs, belt, roof, wide):
        g = (r - b); tuck = min(1, g / 0.42); y1 = w - 0.10 * tuck - 0.02; y2 = w - 0.30 * tuck - 0.02
        st.append((x, [(w * 0.94, sill), (w, sill + 0.16), (w, b * 0.72), (w * 0.985, b - 0.07), (w * 0.965, b), (y1, b + g * 0.10), (y2 + 0.05, b + g * 0.80), (y2 - 0.08, r - 0.012), (y2 * 0.55, r + 0.006), (0, r + 0.012)]))
    def mat(i, j):
        x = (xs[i] + xs[i + 1]) / 2; g = roof[i] - belt[i]
        if j == 5 and g > 0.16 and not (-0.32 < x < -0.2) and not (-1.42 < x < -1.32 and suv): return "car_glass"
        if j >= 7 and (0.52 < x < 1.28): return "car_glass"
        if j in (5, 6) and 0.62 < x < 1.28: return "car_glass"
        if j >= 6 and (-2.05 if not suv else -2.22) < x < (-1.3 if not suv else -1.85): return "car_glass"
        if j == 0: return "black"
        if j == 2 and x > 2.12: return "head"
        if j == 3 and x < -2.14: return "tail"
        return paint
    shell(st, mat, True)
    for s, x in ((1, L / 2), (-1, -L / 2)):  # ends
        w, b = wide[-1 if s > 0 else 0], roof[-1 if s > 0 else 0]; q = [(x, -w * .94, sill), (x, w * .94, sill), (x, w * .9, b), (x, -w * .9, b)]; face(q if s > 0 else q[::-1], "black" if s > 0 else paint, **V)
    for x in (-1.42, 1.42):
        for y in (-1, 1): wheel(x, y * 0.80, 0.345 + hi * 0.25, 0.23, y)
        for y in (-1, 1):
            r = 0.42 + hi * 0.25; a = np.linspace(0, math.pi, 9); yy = y * 0.936  # the dark arch above each wheel
            for i in range(8): q = [(x, yy, 0.33), (x + r * math.cos(a[i]), yy, 0.33 + r * math.sin(a[i])), (x + r * math.cos(a[i + 1]), yy, 0.33 + r * math.sin(a[i + 1]))]; face(q if y < 0 else q[::-1], "rubber", kind="vertex", keep=True)
    for y in (-1, 1): box(0.62, 0.80, *sorted((y * 0.93, y * 1.07)), 0.98 + hi, 1.10 + hi, paint, **V)
    flat(-2.2, 2.2, -0.8, 0.8, sill, "rubber", **V); k = dict(kind="vertex", keep=True); at_ = lambda x: float(np.interp(x, xs, wide)); top = lambda x: float(np.interp(x, xs, belt))
    for y in (-1, 1):  # shut lines, handles, skirts
        for x in (-1.28, -0.24, 0.86): a, b = sill + .17, top(x) - .05; q = [(x - .007, y * (at_(x) + .004), a), (x + .007, y * (at_(x) + .004), a), (x + .007, y * (at_(x) * .987 + .004), b), (x - .007, y * (at_(x) * .987 + .004), b)]; face(q if y < 0 else q[::-1], "black", **k)
        for x in (-1.02, 0.06): box(x - .09, x + .09, *sorted((y * (at_(x) * .99), y * (at_(x) * .99 + .022))), top(x) - .135, top(x) - .110, "steel", **k)
        q = [(-1.0, y * .945, sill + .02), (1.0, y * .945, sill + .02), (1.0, y * .945, sill + .13), (-1.0, y * .945, sill + .13)]; face(q if y < 0 else q[::-1], "black", **k)
    f = L / 2 + .004; z = .40 + hi * .8; [face([(s * f, -s * a, c), (s * f, s * a, c), (s * f, s * a, d), (s * f, -s * a, d)], m, **k) for s, a, c, d, m in ((1, .40, z, z + .11, "gunmetal"), (-1, .26, z + .06, z + .17, "robe"), (1, .24, z - .13, z - .03, "robe"))]


def wheel(x, y, r, w, s, rim="steel"):
    a = np.linspace(0, 2 * math.pi, 17); y0, y1 = y - w / 2, y + w / 2 + s * 0.05; o = max(y0, y1) if s > 0 else min(y0, y1)
    for i in range(16):
        p, q = (x + r * math.cos(a[i]), r + r * math.sin(a[i])), (x + r * math.cos(a[i + 1]), r + r * math.sin(a[i + 1])); f = [(p[0], y0, p[1]), (p[0], y1, p[1]), (q[0], y1, q[1]), (q[0], y0, q[1])]; face(f, "rubber", **V)
        m = lambda t, k: (x + (t[0] - x) * k, o + (0.005 * s if k < 1 else 0), r + (t[1] - r) * k)
        f = [m(p, 1), m(q, 1), m(q, .66), m(p, .66)]; face(f if s < 0 else f[::-1], "rubber", kind="vertex", keep=True); f = [m(p, .66), m(q, .66), (x, o, r)]; face(f if s < 0 else f[::-1], rim if i % 2 else "gunmetal", kind="vertex", keep=True)


def van(paint="car_white"):
    rbox(-2.7, 1.55, -0.98, 0.98, 0.42, 2.35, paint, 0.10); P = [(1.55, 2.33, 0.92), (1.75, 2.28, 0.92), (2.45, 1.42, 0.95), (2.95, 1.18, 0.93), (3.05, 0.5, 0.92)]
    for a, b, m in zip(P, P[1:], [paint, "car_glass", paint, "black"]): face([(a[0], -a[2], a[1]), (b[0], -b[2], b[1]), (b[0], b[2], b[1]), (a[0], a[2], a[1])], m, **V)
    for y in (-1, 1):
        q = [(1.55, y * .97, 0.42)] + [(p[0], y * p[2], p[1]) for p in P[::-1]]; [face([q[0], q[k], q[k + 1]] if y < 0 else [q[0], q[k + 1], q[k]], paint, kind="vertex", keep=True) for k in range(1, len(q) - 1)]
        g = [(1.62, y * .985, 1.42), (2.35, y * .985, 1.42), (1.85, y * .985, 2.05), (1.62, y * .985, 2.1)]; face(g if y < 0 else g[::-1], "car_glass", kind="vertex", keep=True)
        for x in (-1.75, 1.9): wheel(x, y * 0.86, 0.36, 0.24, y)
        box(-2.5, 1.4, *sorted((y * .975, y * .99)), 1.02, 1.16, "violet", kind="vertex", keep=True)


def train():
    """One car of the elevated metro, 16.9 m long, nose towards +x."""
    rbox(-8.45, 8.45, -1.35, 1.35, 0.35, 3.45, "car_silver", 0.22)
    for y in (-1, 1):
        box(-8.2, 8.2, *sorted((y * 1.35, y * 1.365)), 1.35, 2.55, "car_glass", **V); box(-8.4, 8.4, *sorted((y * 1.35, y * 1.368)), 0.55, 1.0, "car_blue", **V)
        for x in (-5.2, 0, 5.2): box(x - 0.7, x + 0.7, *sorted((y * 1.36, y * 1.38)), 0.5, 2.7, "car_white", **V); box(x - 0.5, x + 0.5, *sorted((y * 1.375, y * 1.39)), 1.35, 2.5, "car_glass", **V)
    for x in (-1, 1): box(*sorted((x * 8.45, x * 8.47)), -1.05, 1.05, 1.3, 2.9, "car_glass", **V)
    box(-7.6, 7.6, -1.0, 1.0, 0, 0.35, "gunmetal", **V); box(-6, 6, -0.8, 0.8, 3.45, 3.7, "gunmetal", **V)


def rbox(x0, x1, y0, y1, z0, z1, mat, r=0.05, **k):
    """A box with one soft step at its upper edges."""
    k = {**V, **k}; box(x0, x1, y0, y1, z0, z1 - r, mat, skip="tb", **k); a = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]; b = [(x0 + r, y0 + r), (x1 - r, y0 + r), (x1 - r, y1 - r), (x0 + r, y1 - r)]
    for i in range(4): j = (i + 1) % 4; split([(*a[i], z1 - r), (*a[j], z1 - r), (*b[j], z1), (*b[i], z1)], mat, **k)
    face([(*p, z1) for p in b], mat, **k)


def truck(cab="car_white", load="box_blue", trailer=True):
    """Cab towards +x, trailer behind it."""
    rbox(0.2, 2.3, -1.22, 1.22, 0.75, 3.25, cab, 0.16); face([(2.31, -1.08, 1.75), (2.31, 1.08, 1.75), (2.24, 1.02, 2.75), (2.24, -1.02, 2.75)], "car_glass", **V); box(2.3, 2.36, -1.1, 1.1, 0.75, 1.35, "black", **V)
    for y in (-1, 1): q = [(1.15, y * 1.235, 1.75), (2.15, y * 1.235, 1.75), (2.1, y * 1.235, 2.6), (1.15, y * 1.235, 2.6)]; face(q if y < 0 else q[::-1], "car_glass", kind="vertex", keep=True); box(1.95, 2.25, *sorted((y * 1.3, y * 1.55)), 1.9, 2.5, "black", **V)
    box(-1.2, 1.9, -0.9, 0.9, 0.5, 0.8, "gunmetal", **V); rbox(-0.1, 1.9, -1.1, 1.1, 3.25, 3.75, cab, 0.22)
    for x in (1.55, -0.6):
        for y in (-1, 1): wheel(x, y * 1.0, 0.5, 0.34, y)
    if trailer:
        box(-12.6, -0.9, -1.0, 1.0, 1.0, 1.28, "gunmetal", **V); load_box(load, -12.5, -0.5, 1.28)
        for x in (-9.2, -10.5, -11.8):
            for y in (-1, 1): wheel(x, y * 1.0, 0.5, 0.34, y)


def load_box(mat, x0, x1, z, y=1.22, h=2.6, n=48):
    """The trailer's box. Its light is kept at the corners, so the walls are cut into ribs."""
    X = np.linspace(x0 + .12, x1 - .12, n + 1); a, b = z + .14, z + h - .12
    for i in range(n):
        d0, d1 = [(0, .035, .035, 0)[(i + q) % 4] for q in (0, 1)]
        face([(X[i], -y + d0, a), (X[i + 1], -y + d1, a), (X[i + 1], -y + d1, b), (X[i], -y + d0, b)], mat, kind="vertex", keep=True); face([(X[i + 1], y - d1, a), (X[i], y - d0, a), (X[i], y - d0, b), (X[i + 1], y - d1, b)], mat, kind="vertex", keep=True)
        if i % 4 == 0: j = i + 4; face([(X[i], -y + .06, z + h), (X[j], -y + .06, z + h), (X[j], y - .06, z + h), (X[i], y - .06, z + h)], mat, kind="vertex", keep=True)
    for x, s_ in ((x0, -1), (x1, 1)): q = [(x, -y + .08, a), (x, y - .08, a), (x, y - .08, b), (x, -y + .08, b)]; face(q if s_ > 0 else q[::-1], mat, kind="vertex", keep=True)
    for c in (x0, x1):
        for b_ in (-y, y): box(c - .05, c + .05, b_ - .05, b_ + .05, z, z + h, mat, **V)
    for b_ in (-y, y):
        for c in (z, z + h - .1): box(x0, x1, b_ - .04, b_ + .04, c, c + .12, mat, **V)
    for k in (-0.62, -0.2, 0.2, 0.62): rod((x0 - .05, k, z + .1), (x0 - .05, k, z + h - .1), 0.025, "steel", 5)


def container(mat, x0=-6.05, x1=6.05, z=0.0, kind="atlas"):
    y, h = 1.22, 2.6; box(x0, x1, -y, y, z, z + h, mat, kind=None, keep=False)
    for a in (x0, x1):
        for b in (-y, y): box(a - .03, a + .09 if a == x0 else a + .03, b - .05, b + .05, z, z + h, mat, **V)
    for b in (-y, y):
        for c in (z, z + h - .1): box(x0, x1, b - .03, b + .03, c, c + .12, mat, **V)
    for k in (-0.62, -0.2, 0.2, 0.62): rod((x1 + .06, k, z + .1), (x1 + .06, k, z + h - .1), 0.025, "steel", 5)


def palm(h=8.5, seed=1, fronds=30, leaves=15):
    r = np.random.default_rng(seed); n = 14; bend = r.uniform(-.35, .35, 2); C = [(bend[0] * (k / n) ** 2, bend[1] * (k / n) ** 2, h * k / n) for k in range(n + 1)]; P = []
    for k, c in enumerate(C):
        for q in (0, 1):  # old leaf bases make the trunk stepped
            rr = (0.27 - 0.09 * k / n) * (1.12 if q == 0 else 0.93) * (1.5 if k == 0 else 1); z = c[2] + q * h / n * 0.96; P.append([(c[0] + rr * math.cos(a), c[1] + rr * math.sin(a), z) for a in np.linspace(0, 2 * math.pi, 9)[:-1]])
    grid(P[:-1], "trunk", close=True); top = np.array(C[-1])
    for k in range(fronds):
        a = k * 2.39996 + r.uniform(-.1, .1); lift = 1.15 - 1.75 * (k / fronds) + r.uniform(-.08, .08); ln = r.uniform(2.7, 3.4); d = np.array([math.cos(a), math.sin(a), 0]); sd = np.array([-d[1], d[0], 0]); pts = [top + np.array([0, 0, .25])]; e = lift
        for i in range(leaves): pts.append(pts[-1] + (d * math.cos(e) + np.array([0, 0, math.sin(e)])) * ln / leaves); e -= 0.085 + 0.02 * i / leaves
        for i in range(1, leaves + 1):
            t = i / leaves; w = 0.62 * math.sin(math.pi * min(1, 0.12 + 0.86 * t)) ** 0.7; u = pts[i] - pts[i - 1]; u /= np.linalg.norm(u)
            for s in (-1, 1): tip = pts[i] + sd * s * w * 0.86 + u * w * 0.55 - np.array([0, 0, w * 0.34]); b0, b1 = pts[i] - u * 0.055, pts[i] + u * 0.055; face([b0, b1, tip] if s < 0 else [b1, b0, tip], "palm", kind="vertex", keep=True)
        rod(pts[0], pts[leaves // 2], 0.035, "palm", 3)


def tree(h=5.2, seed=1, mat="leaf", leaves=2600, spread=1.9):
    r = np.random.default_rng(seed); hub = np.array([0, 0, h * 0.42]); tube(0, 0, 0, hub[2], 0.15, 0.10, "trunk", 8, cap=False); blobs = []
    for k in range(13): a = k * 2.4; q = hub + np.array([math.cos(a) * spread * r.uniform(.3, .72), math.sin(a) * spread * r.uniform(.3, .72), r.uniform(.15, .46) * h]); rod(hub, q, 0.045, "trunk", 5); blobs.append((q, r.uniform(.62, 1.05) * spread * 0.47))
    for k in range(leaves):
        c, s = blobs[k % 13]; d = r.normal(size=3); d /= np.linalg.norm(d); p = c + d * s * r.uniform(.55, 1.14) * np.array([1, 1, .74]); u = np.cross(d + r.normal(size=3) * .55, r.normal(size=3)); u /= np.linalg.norm(u); w = np.cross(d, u); w /= max(1e-3, np.linalg.norm(w)); q = r.uniform(.085, .165)
        face([p - u * q, p + w * q * .62, p + u * q, p - w * q * .62], mat, kind="vertex", keep=True)


def hedge(x0, x1, y0, y1, h=0.7, seed=3, mat="leaf", dense=62):
    r = np.random.default_rng(seed); box(x0 + .05, x1 - .05, y0 + .05, y1 - .05, 0, h - .06, mat, skip="b", kind="vertex")
    n = int(((x1 - x0) * (y1 - y0) + (x1 - x0) * h) * dense)
    for _ in range(n):
        p = np.array([r.uniform(x0, x1), r.uniform(y0, y1), h * r.uniform(.93, 1.08)]) if r.random() < .62 else np.array([r.uniform(x0, x1), y0 + r.uniform(-.03, .03), r.uniform(.05, h)]); u = r.normal(size=3); u /= np.linalg.norm(u); w = np.cross(u, r.normal(size=3)); w /= np.linalg.norm(w); q = r.uniform(.07, .13); face([p - u * q, p + w * q * .6, p + u * q, p - w * q * .6], mat, kind="vertex", keep=True)


def person(top="navy", legs="grey_cloth", skin="skin_a", robe=False, sit=False, stride=0.0, carry=None, head="hair", size=1900, woman=False, jacket=False):
    """1.76 m, facing -y. The body is a set of soft volumes with folds in the cloth, skinned as one surface. Robes for a kandura or abaya."""
    import bpy
    from skimage.measure import marching_cubes
    legs += "~"  # its own volume, even in the same cloth
    step = .0135; X, Y, Z = np.meshgrid(np.arange(-.46, .47, step), np.arange(-.80 if sit else -.52, .42, step), np.arange(-.03, 1.84, step), indexing="ij"); G = {}
    def limb(mat, a, b, ra, rb, flat_=1.0, soft=.028):
        a, b = np.array(a, float), np.array(b, float); q = [X - a[0], (Y - a[1]) / flat_, Z - a[2]]; d = [b[0] - a[0], (b[1] - a[1]) / flat_, b[2] - a[2]]; t = np.clip(sum(u * v for u, v in zip(q, d)) / (sum(v * v for v in d) + 1e-9), 0, 1); f = np.sqrt(sum((u - t * v) ** 2 for u, v in zip(q, d))) - (ra + (rb - ra) * t)
        if mat in G: h = np.clip(.5 + .5 * (G[mat] - f) / soft, 0, 1); f = G[mat] * (1 - h) + f * h - soft * h * (1 - h)
        G[mat] = f
    dz = -.42 if sit else 0; w = .9 if woman else 1; H = 1.0 + dz * 0
    P = lambda x, y, z: (x, y, z + dz)
    # head
    limb(skin, P(0, -.012, 1.60), P(0, -.004, 1.685), .068, .083); limb(skin, P(0, 0, 1.44), P(0, -.004, 1.58), .055, .05); limb(skin, P(0, -.088, 1.645), P(0, -.098, 1.622), .010, .014, soft=.02)
    if head in ("robe", "abaya"):
        c = "robe" if head == "robe" else "abaya"; limb(c, P(0, .012, 1.70), P(0, .035, 1.60), .098, .103); limb(c, P(0, .03, 1.62), P(0, .035, 1.36), .108, .165, .62, .05)
        if head == "robe": G["igal"] = np.maximum(G[c] - .008, np.abs(Z - dz - 1.727 - .22 * Y) - .012)
    elif head == "car_white": limb(head, P(0, .005, 1.72), P(0, .008, 1.735), .102, .098); limb(head, P(0, -.09, 1.70), P(0, -.12, 1.695), .03, .02)
    else:
        limb(head, P(0, .014, 1.69), P(0, .022, 1.65), .090, .088)
        if woman: limb(head, P(0, .045, 1.62), P(0, .06, 1.45), .072, .05, 1, .04)
    if robe:
        limb(top, P(0, .0, 1.34), P(0, 0, .60), .165 * w, .185, .70); limb(top, P(0, 0, .62), P(0, 0, .07), .185, .225, .80, .04); [limb(top, P(s * .10, 0, 1.40), P(s * .175 * w, .005, 1.385), .075, .058, .9) for s in (-1, 1)]
        for s in (-1, 1): limb("black" if top == "abaya" else "leather", (s * .09, -.10, .035), (s * .10, -.20, .03), .042, .034)
    else:
        limb(top, P(0, 0, 1.33), P(0, .005, 1.12), .158 * w, .138 * w, .68); limb(top, P(0, .005, 1.12), P(0, .012, .93 if jacket else .98), .138 * w, .162, .72, .05); [limb(top, P(s * .10, .004, 1.40), P(s * .178 * w, .008, 1.392), .078, .060, .9) for s in (-1, 1)]
        if jacket: limb("robe", P(0, -.085, 1.42), P(0, -.10, 1.26), .035, .012, .5); limb("wine", P(0, -.098, 1.41), P(0, -.112, 1.20), .012, .014, .6)
        for s in (-1, 1):
            f = stride * s
            if sit: limb(legs, P(s * .09, .02, .94), (s * .11, -.43, .50), .088, .066); limb(legs, (s * .11, -.43, .50), (s * .10, -.44, .10), .064, .050); limb("rubber", (s * .10, -.42, .045), (s * .11, -.60, .035), .045, .036)
            else:
                hip, knee, foot = (s * .083, .01, .92), (s * .088, -f * .27 - .02, .50 + abs(f) * .02), (s * .082, -f * .52 + (.12 if f < 0 else 0), .10 + (.05 if f < 0 else 0)); limb(legs, hip, knee, .092, .063); limb(legs, knee, foot, .062, .052); limb("rubber", (foot[0], foot[1] + .03, foot[2] - .055), (foot[0] * 1.1, foot[1] - .15, foot[2] - .066 + (.0 if f >= 0 else -.02)), .044, .036)
    for s in (-1, 1):
        f = -stride * s; sh, el = P(s * .19 * w, .01, 1.375), P(s * (.245 if not robe else .25), -f * .16 + (-.10 if sit else .03), 1.12); wr = P(s * (.235 if not sit else .16), -f * .30 - (.32 if sit else .07), .90 + (.10 if sit else 0) + abs(f) * .05); limb(top, sh, el, .058, .050, soft=.035); limb(top, el, wr, .050, .058 if robe else .040); d = np.array(wr) - np.array(el); d /= np.linalg.norm(d); limb(skin, np.array(wr) + d * .015, np.array(wr) + d * .115, .030, .026)
    if not robe: G[top] = np.maximum(G[top], (.885 if jacket else .925) + dz - Z - (.0 if not sit else .03))
    fold = np.sin(Z * 38 + 9 * X + 3 * np.sin(Y * 21 + Z * 9)) * .0030 + np.sin(Z * 71 - 17 * Y + 5 * np.sin(X * 33)) * .0018; drape = np.sin(np.arctan2(Y, X) * 9 + Z * 2.2) * np.clip((1.05 - Z) * .012, 0, .0085)
    for m in list(G): G[m] = G[m] + (drape + fold * .5 if robe and m == top else fold if m in (top, legs) else 0)
    names = list(G); F = np.stack([G[n] for n in names]); D = F.min(0); v, t, *_ = marching_cubes(D, 0, spacing=(step,) * 3); o = np.array([X[0, 0, 0], Y[0, 0, 0], Z[0, 0, 0]])
    me = bpy.data.meshes.new("p"); me.from_pydata((v + o).tolist(), [], t.tolist()); ob = bpy.data.objects.new("p", me); bpy.context.scene.collection.objects.link(ob); k = ob.modifiers.new("d", "DECIMATE"); k.ratio = min(1, size / len(t)); r = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); co = np.array([q.co[:] for q in r.vertices]); tr = [tuple(q.vertices) for q in r.polygons]
    c = np.array([co[list(q)].mean(0) for q in tr]); ix = tuple(np.clip(np.round((c[:, a] - o[a]) / step).astype(int), 0, D.shape[a] - 1) for a in range(3)); own = F[(slice(None),) + ix].argmin(0); a, b, e = (np.array([co[q[n]] for q in tr]) for n in range(3)); gr = [np.gradient(D, step)[n][ix] for n in range(3)]; out = (np.cross(b - a, e - a) * np.stack(gr, 1)).sum(1) > 0
    for q, m, up in zip(tr, own, out): p = co[list(q)]; face(p if up else p[::-1], names[m].rstrip("~") if names[m] != "igal" else "black", kind="vertex", keep=True)
    bpy.data.objects.remove(ob)
    if carry: box(.20, .24, -.20, .10, .50 + dz, .80 + dz, carry, **V); rod((.22, -.14, .80 + dz), (.22, -.05, .90 + dz), .006, carry, 3); rod((.22, .04, .80 + dz), (.22, -.05, .90 + dz), .006, carry, 3)


def chair(mat="fabric", leg="wood"):
    rbox(-.24, .24, -.24, .24, .42, .49, mat, .02); rbox(-.24, .24, .19, .25, .49, .86, mat, .02)
    for x in (-.21, .21):
        for y in (-.21, .21): rod((x, y, 0), (x, y, .42), .018, leg, 4)


def table(r=.42, top="marble", leg="black"):
    tube(0, 0, .72, .755, r, r, top, 18); tube(0, 0, .02, .72, .03, .03, leg, 6); tube(0, 0, 0, .025, .24, .22, leg, 12)


def setting(seats=2, cloth="fabric", top="marble", people=(), r=.42):
    table(r, top)
    for x, y, c in ((-.13, 0, "white"), (.14, .06, "white")): tube(x, y, .755, .77, .105, .115, c, 10)
    tube(0, .2, .755, .87, .028, .02, "steel", 6)
    for k in range(seats):
        a = 360 * k / seats + 90
        with at(math.cos(math.radians(a)) * (r + .34), math.sin(math.radians(a)) * (r + .34), 0, a - 90): chair(cloth)
        if k < len(people) and people[k]:
            with at(math.cos(math.radians(a)) * (r + .34), math.sin(math.radians(a)) * (r + .34), 0, a - 90): person(sit=True, size=900, **people[k])


def parasol(r=1.55, mat="fabric", h=2.55):
    tube(0, 0, 0, h, .03, .025, "wood", 6); tube(0, 0, 0, .08, .3, .28, "concrete", 10); n = 8; a = np.linspace(0, 2 * math.pi, n + 1) + math.pi / 8
    for i in range(n):
        p, q = [(r * math.cos(t), r * math.sin(t), h - .42) for t in (a[i], a[i + 1])]; m = [(r * .5 * math.cos(t), r * .5 * math.sin(t), h - .13) for t in (a[i], a[i + 1])]; face([p, q, m[1], m[0]], mat, **V); face([m[0], m[1], (0, 0, h + .02)], mat, **V); face([(p[0], p[1], p[2] - .13), (q[0], q[1], q[2] - .13), q, p], mat, kind="vertex", keep=True)


def lamppost(h=7.5, arm=1.7, warm="street"):
    tube(0, 0, 0, .5, .12, .10, "gunmetal", 8); tube(0, 0, .5, h, .075, .05, "gunmetal", 8); rod((0, 0, h - .05), (0, -arm, h + .12), .035, "gunmetal", 6); box(-.12, .12, -arm - .55, -arm + .1, h + .07, h + .16, "gunmetal", **V); flat(-.09, .09, -arm - .5, -arm, h + .06, warm, kind="vertex", keep=True)


def bollard(): tube(0, 0, 0, .8, .055, .055, "steel", 8); tube(0, 0, .66, .72, .058, .058, "lamp_soft", 8, cap=False)


def bench():
    for x in (-.7, .7): box(x - .05, x + .05, -.2, .2, 0, .42, "concrete", **V)
    for k in range(4): box(-.95, .95, -.22 + k * .115, -.13 + k * .115, .42, .46, "wood", **V)


def planter(w=1.4, d=.55, h=.55, mat="concrete", seed=1, green="leaf"):
    rbox(-w / 2, w / 2, -d / 2, d / 2, 0, h, mat, .02)
    with at(0, 0, h - .08): hedge(-w / 2 + .05, w / 2 - .05, -d / 2 + .05, d / 2 - .05, .42, seed, green, 90)


def planting(seed=4):
    """Grasses and low flowers, about a metre across."""
    r = np.random.default_rng(seed)
    for k in range(150):
        a, q = r.uniform(0, 2 * math.pi), r.uniform(0, .62) ** .8; b = np.array([q * math.cos(a), q * math.sin(a), 0]); h = r.uniform(.22, .62); d = np.array([math.cos(a) + r.uniform(-.6, .6), math.sin(a) + r.uniform(-.6, .6), 0]) * h * .5; w = np.array([-math.sin(a), math.cos(a), 0]) * r.uniform(.012, .022); m = b + d * .35 + [0, 0, h * .7]; t = b + d + [0, 0, h]
        for q_ in (1, -1): f = [b - w, b + w, m + w, m - w][::q_]; face(f, "palm" if k % 3 else "leaf_olive", kind="vertex", keep=True); face([m - w, m + w, t][::q_], "palm" if k % 3 else "leaf_olive", kind="vertex", keep=True)
        if k % 9 == 0: c = t + [0, 0, .02]; [face([c + [-.03, 0, 0], c + [0, -.03, 0], c + [.03, 0, 0], c + [0, .03, .02]][::q_], "rose", kind="vertex", keep=True) for q_ in (1, -1)]


def pallet(goods="carton", rows=3, seed=1):
    r = np.random.default_rng(seed)
    for k in range(3): box(-.6, .6, -.5 + k * .42, -.4 + k * .42, 0, .1, "pallet", **V)
    box(-.6, .6, -.5, .5, .1, .14, "pallet", **V)
    if goods == "shrinkwrap": rbox(-.56, .56, -.46, .46, .14, .14 + rows * .42, goods, .03); return
    for z in range(rows):
        for x in range(3):
            for y in range(2):
                if z == rows - 1 and r.random() < .3: continue
                j = r.uniform(-.012, .012, 2); box(-.57 + x * .38 + j[0], -.21 + x * .38 + j[0], -.45 + y * .45 + j[1], -.02 + y * .45 + j[1], .14 + z * .36, .14 + z * .36 + .35, goods, **V); box(-.42 + x * .38 + j[0], -.36 + x * .38 + j[0], -.451 + y * .45 + j[1], -.449 + y * .45 + j[1] + .43, .14 + z * .36, .141 + z * .36 + .35, "shrinkwrap", **V)


def forklift():
    rbox(-.9, .55, -.52, .52, .32, .95, "hivis", .08); rbox(-1.05, -.6, -.5, .5, .32, 1.25, "gunmetal", .1); box(-.5, .0, -.3, .3, .95, 1.1, "black", **V)
    for x in (-.75, .35):
        for y in (-.48, .48): rod((x, y, .95), (x + (.12 if x < 0 else -.05), y, 2.05), .03, "black", 5); wheel(x if x < 0 else .45, y * 1.05, .27, .2, 1 if y > 0 else -1)
    box(-.68, .35, -.52, .52, 2.05, 2.11, "black", **V)
    for y in (-.3, .3): box(.6, .7, y - .05, y + .05, .1, 2.4, "gunmetal", **V); box(.7, 1.7, y - .06, y + .06, .1, .15, "steel", **V)
