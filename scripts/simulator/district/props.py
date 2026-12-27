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


def car(paint="car_white", suv=False, detail=30):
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
    flat(-2.2, 2.2, -0.8, 0.8, sill, "rubber", **V)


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


def tree(h=5.2, seed=1, mat="leaf", leaves=1500, spread=1.9):
    r = np.random.default_rng(seed); hub = np.array([0, 0, h * 0.42]); tube(0, 0, 0, hub[2], 0.15, 0.10, "trunk", 8, cap=False); blobs = []
    for k in range(8): a = k * 2.4; q = hub + np.array([math.cos(a) * spread * r.uniform(.3, .72), math.sin(a) * spread * r.uniform(.3, .72), r.uniform(.15, .46) * h]); rod(hub, q, 0.045, "trunk", 5); blobs.append((q, r.uniform(.72, 1.1) * spread * 0.55))
    for k in range(leaves):
        c, s = blobs[k % 8]; d = r.normal(size=3); d /= np.linalg.norm(d); p = c + d * s * r.uniform(.72, 1.05) * np.array([1, 1, .74]); u = np.cross(d + r.normal(size=3) * .55, r.normal(size=3)); u /= np.linalg.norm(u); w = np.cross(d, u); w /= max(1e-3, np.linalg.norm(w)); q = r.uniform(.13, .22)
        face([p - u * q, p + w * q * .62, p + u * q, p - w * q * .62], mat, kind="vertex", keep=True)


def hedge(x0, x1, y0, y1, h=0.7, seed=3, mat="leaf", dense=62):
    r = np.random.default_rng(seed); box(x0 + .05, x1 - .05, y0 + .05, y1 - .05, 0, h - .06, mat, skip="b", kind="vertex")
    n = int(((x1 - x0) * (y1 - y0) + (x1 - x0) * h) * dense)
    for _ in range(n):
        p = np.array([r.uniform(x0, x1), r.uniform(y0, y1), h * r.uniform(.93, 1.08)]) if r.random() < .62 else np.array([r.uniform(x0, x1), y0 + r.uniform(-.03, .03), r.uniform(.05, h)]); u = r.normal(size=3); u /= np.linalg.norm(u); w = np.cross(u, r.normal(size=3)); w /= np.linalg.norm(w); q = r.uniform(.07, .13); face([p - u * q, p + w * q * .6, p + u * q, p - w * q * .6], mat, kind="vertex", keep=True)


def person(top="navy", legs="grey_cloth", skin="skin_a", robe=False, sit=False, stride=0.0, carry=None, head="hair"):
    """1.75 m, facing -y. Robes for a kandura or abaya."""
    def body(rows, mat, n=10): grid([[(cx + rx * math.cos(a), cy + ry * math.sin(a), z) for a in np.linspace(0, 2 * math.pi, n + 1)[:-1]] for z, rx, ry, cx, cy in rows], mat, close=True)
    dz = -0.42 if sit else 0
    if robe: body([(.03, .25, .20, 0, 0), (.45, .215, .17, 0, 0), (.95, .19, .135, 0, 0), (1.2, .20, .13, 0, 0), (1.40, .215, .115, 0, 0), (1.47, .10, .08, 0, 0), (1.53, .06, .06, 0, 0)], top)
    else:
        body([(.90 + dz, .165, .115, 0, 0), (1.08 + dz, .155, .105, 0, 0), (1.25 + dz, .185, .115, 0, 0), (1.40 + dz, .205, .105, 0, 0), (1.47 + dz, .10, .08, 0, 0), (1.53 + dz, .055, .055, 0, 0)], top)
        for s in (-1, 1):
            f = stride * s
            if sit: rod((s * .09, 0, .52), (s * .10, -.44, .50), .075, legs, 7); rod((s * .10, -.44, .50), (s * .10, -.46, .06), .055, legs, 7); box(s * .10 - .045, s * .10 + .045, -.62, -.40, 0, .07, "rubber", **V)
            else: rod((s * .085, 0, .92), (s * .09, -f * .5, .48), .078, legs, 7); rod((s * .09, -f * .5, .48), (s * .09, -f * .62 + max(0, -f) * .2, .07), .055, legs, 7); box(s * .09 - .045, s * .09 + .045, -f * .62 - .17, -f * .62 + .08, 0, .075, "rubber", **V)
    for s in (-1, 1):
        f = -stride * s * .8; e = (s * .27, -f * .28 - (.12 if sit else 0), 1.12 + dz); rod((s * .215, 0, 1.38 + dz), e, .05, top, 7); rod(e, (s * .25, -f * .5 - (.32 if sit else .07), .90 + dz + (.12 if sit else 0)), .04, top if robe else skin, 6)
    body([(1.50 + dz, .05, .05, 0, 0), (1.54 + dz, .075, .085, 0, -.01), (1.62 + dz, .082, .098, 0, -.01), (1.69 + dz, .080, .095, 0, 0), (1.74 + dz, .055, .065, 0, 0), (1.765 + dz, .01, .01, 0, 0)], lambda i, j: head if i >= 3 or (i >= 1 and 1 <= j <= 4) or (i >= 1 and head in ("robe", "abaya") and not 6 <= j <= 8) else skin)
    if head in ("robe", "abaya"): body([(1.36 + dz, .19, .13, 0, .03), (1.50 + dz, .115, .105, 0, .025), (1.62 + dz, .098, .108, 0, .015)], lambda i, j: head)
    if carry: box(.24, .40, -.16, .10, .55 + dz, .88 + dz, carry, **V)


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
            with at(math.cos(math.radians(a)) * (r + .34), math.sin(math.radians(a)) * (r + .34), 0, a - 90): person(sit=True, **people[k])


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
