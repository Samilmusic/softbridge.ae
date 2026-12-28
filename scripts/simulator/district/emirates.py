"""What stands around the district in each of the seven emirates: landmarks at their real size and shape, coast, lagoon and,
for Ras Al Khaimah and Fujairah, the measured relief of the Hajar mountains (public terrain tiles, see terrain.py).
It is drawn twice: as the horizon of the district (bake.py view) and as a picture of its own on arrival (hero.py).
Everything is built around the eye of the district; `spot(azimuth, distance)` places it, 0 = north, positive = east."""
import math, os
import numpy as np
from kit import R, at, box, face, flat, group, grid, rod, tube
from scene import arched_wall

ALL = ["dubai", "abu-dhabi", "sharjah", "ajman", "ras-al-khaimah", "fujairah", "umm-al-quwain"]
EYE = (0.0, -20.0)
PUT = []    # (prop, x, y, z, turn, scale) seen only in the pictures, never exported
FLOOD = []  # (position, target, power, colour, size): lights that switch on for the night
WATER = []  # polygons of water, z
LAND = []   # callables that add ready made meshes
K = dict(kind="far", keep=True)


def spot(az, d): a = math.radians(az); return EYE[0] + math.sin(a) * d, EYE[1] + math.cos(a) * d
CLEAR = []  # (x, y, direction, half angle, depth): where the arrival picture looks, nothing accidental may stand
def free(x, y): return not any(math.hypot(x - a, y - b) < dep and (math.hypot(x - a, y - b) < 14 or abs((math.atan2(x - a, y - b) - t + math.pi) % (2 * math.pi) - math.pi) < half) for a, b, t, half, dep in CLEAR)
def put(n, x, y, z=0.0, turn=0.0, s=1.0, sure=True):
    if sure or free(x, y): PUT.append((n, x, y, z, turn, s))


# ---- parts ----------------------------------------------------------------------------------------------------------
def loft(rings, mat, close=True, cap=True):
    """rings: rows of equal length, bottom to top, anticlockwise seen from above."""
    P = np.asarray(rings, float); grid(P, mat, close=close, kind="far")
    if cap: c = P[-1].mean(0); [face([c, P[-1][i], P[-1][(i + 1) % P.shape[1]]], "far_roof", **K) for i in range(P.shape[1])]


def plan(w, d, r=0.0, n=6):
    """A rectangle with round corners."""
    if r <= 0: return np.array([(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)])
    r = min(r, w / 2 - .01, d / 2 - .01); out = []
    for cx, cy, a0 in ((w / 2 - r, -d / 2 + r, -90), (w / 2 - r, d / 2 - r, 0), (-w / 2 + r, d / 2 - r, 90), (-w / 2 + r, -d / 2 + r, 180)): out += [(cx + r * math.cos(math.radians(a0 + 90 * k / n)), cy + r * math.sin(math.radians(a0 + 90 * k / n))) for k in range(n + 1)]
    return np.array(out)


def prism(x, y, pl, z0, z1, mat, turn=0.0, top=None, twist=0.0, taper=1.0, rows=1):
    """Extrudes a plan; top(px, py) lowers the roof line for sliced crowns."""
    out = []
    for k in range(rows + 1):
        t = k / rows; a = math.radians(turn + twist * t); s = 1 + (taper - 1) * t; q = pl * s; z = np.array([z0 + ((z1 - (top(px, py) if top else 0)) - z0) * t for px, py in pl])
        out.append(np.stack([x + q[:, 0] * math.cos(a) - q[:, 1] * math.sin(a), y + q[:, 0] * math.sin(a) + q[:, 1] * math.cos(a), z], 1))
    loft(out, mat)


def dome(x, y, z, r, h, mat="mosque", onion=.10, n=40, gold=True, rows=18):
    pr = [(r * max(.004, math.cos(t)) ** .82 * (1 + onion * math.sin(2 * t)), h * math.sin(t)) for t in np.linspace(0, math.pi / 2, rows)]
    grid([[(x + a * math.cos(q), y + a * math.sin(q), z + b) for q in np.linspace(0, 2 * math.pi, n + 1)[:-1]] for a, b in pr], mat, close=True, kind="far")
    if gold: g = "gold"; tube(x, y, z + h - .1, z + h + r * .22, r * .05, r * .03, g, 8, **K); dome(x, y, z + h + r * .16, r * .075, r * .15, g, 0, 10, False, 6); dome(x, y, z + h + r * .32, r * .045, r * .1, g, 0, 8, False, 5); tube(x, y, z + h + r * .4, z + h + r * .62, r * .02, .01, g, 6, **K)


def merlons(x0, x1, y, z, mat, w=.62, h=.7, deep=.4, gap=.42):
    n = max(1, int((x1 - x0) / (w + gap))); s = (x1 - x0) / n
    for k in range(n): a = x0 + k * s + gap / 2; b = a + s - gap; m = (a + b) / 2; box(a, b, y, y + deep, z, z + h * .55, mat, skip="b", **K); [face(q, mat, **K) for q in ([(a, y, z + h * .55), (b, y, z + h * .55), (m, y, z + h)], [(b, y + deep, z + h * .55), (a, y + deep, z + h * .55), (m, y + deep, z + h)], [(b, y, z + h * .55), (b, y + deep, z + h * .55), (m, y + deep, z + h), (m, y, z + h)], [(a, y + deep, z + h * .55), (a, y, z + h * .55), (m, y, z + h), (m, y + deep, z + h)])]


def ring_merlons(x, y, r, z, mat, n=16, h=.8):
    for k in range(n):
        with at(x, y, z, 360 * k / n): a = .31 * 2 * math.pi * r / n; box(-a, a, -r, -r + .4, 0, h * .6, mat, skip="b", **K); face([(-a, -r, h * .6), (a, -r, h * .6), (0, -r + .1, h)], mat, **K)


def town(rng, az0, az1, d0, d1, n, h=(6, 16), mats=("low_sand", "low_white", "low_stone"), keep=None, tanks=True):
    """Streets of low houses: many, small and never two alike."""
    for _ in range(n):
        d = d0 + (d1 - d0) * rng.random() ** .8; x, y = spot(rng.uniform(az0, az1), d)
        if (keep and not keep(x, y)) or not free(x, y): continue
        w, e, z = rng.uniform(10, 24), rng.uniform(10, 20), rng.uniform(*h); m = mats[int(rng.integers(len(mats)))]
        with at(x, y, 0, rng.choice([0, 8, -12, 20])):
            box(-w / 2, w / 2, -e / 2, e / 2, 0, z, m, skip="b", top="far_roof", **K); box(-w / 2 - .15, w / 2 + .15, -e / 2 - .15, e / 2 + .15, z, z + .9, "low_plain", skip="b", top="far_roof", **K)
            if rng.random() < .6: q = rng.uniform(-w / 4, w / 4); box(q - 2, q + 2, -1.5, 2, z + .9, z + 3.4, "low_plain", skip="b", **K)
            if tanks and rng.random() < .5: q = rng.uniform(-w / 3, w / 3); tube(q, e / 4, z + .9, z + 2.4, .8, .8, "white", 10, **K)


SKIN = ("sky_blue", "sky_steel", "sky_pale", "sky_stone", "sky_dark")
def tower(rng, x, y, w, d, h, style, mat, turn=0.0):
    """One high-rise with a foot, a body and a crown."""
    box_ = lambda *a, **k: box(*a, skip="b", **K)
    with at(x, y, 0, turn):
        box_(-w * .8, w * .8, -d * .85, d * .8, 0, 14, "sky_stone" if mat != "sky_stone" else "sky_blue"); flat(-w * .8, w * .8, -d * .85, d * .8, 14.05, "far_roof", **K)
        if style == "slab":
            box_(-w / 2, w / 2, -d / 2, d / 2, 0, h, mat); [(box_(s * w / 2 - .7, s * w / 2 + .7, min(q * d * .34, q * (d / 2 + .8)), max(q * d * .34, q * (d / 2 + .8)), 0, h + 5, "low_plain"), box_(s * w / 2 - .7, s * w / 2 + .7, -d * .34, d * .34, h - 6, h + 5, "low_plain")) for s in (-1, 1) for q in (-1, 1)]; box_(-w * .3, w * .3, -d * .3, d * .3, h, h + 7, "low_plain")
        elif style == "set":
            for a, b, s in ((0, .62, 1), (.62, .82, .8), (.82, .95, .58), (.95, 1, .34)): box_(-w / 2 * s, w / 2 * s, -d / 2 * s, d / 2 * s, h * a, h * b, mat); flat(-w / 2 * s, w / 2 * s, -d / 2 * s, d / 2 * s, h * b + .05, "far_roof", **K)
            tube(0, 0, h, h * 1.13, 1.1, .2, "steel", 6, **K)
        elif style == "slant": prism(0, 0, plan(w, d), 0, h, mat, top=lambda a, b: (a / w + .5) * h * .13); [box_(-w / 2 - .5, -w / 2 + 1.6, min(q * d * .3, q * (d / 2 + .5)), max(q * d * .3, q * (d / 2 + .5)), 0, h + 4, "low_plain") for q in (-1, 1)]; box_(-w / 2 - .5, -w / 2 + 1.6, -d * .3, d * .3, h - 4, h + 4, "low_plain")
        elif style == "round": prism(0, 0, plan(w, d, w * .45, 8), 0, h, mat, rows=1); tube(0, 0, h, h + 6, w * .3, w * .3, "steel", 20, **K); prism(0, 0, plan(w * 1.03, d * 1.03, w * .46, 8), h - 3, h + 1.6, "low_plain")
        elif style == "twist": prism(0, 0, plan(w, d, w * .12, 3), 0, h, mat, twist=70, rows=44)
        elif style == "arc": prism(0, 0, plan(w, d, w * .2, 5), 0, h, mat, top=lambda a, b: h * .22 * max(0, a / w + .5) ** 2, rows=1)
        elif style == "crown":
            box_(-w / 2, w / 2, -d / 2, d / 2, 0, h * .9, mat)
            for s in (-1, 1): box_(s * w / 2 - 1, s * w / 2 + 1, -d / 2, d / 2, h * .9, h, "low_plain"); box_(-w / 2, w / 2, s * d / 2 - 1, s * d / 2 + 1, h * .9, h * .985, "low_plain")
            loft([[(sx * w / 2 * s, sy * d / 2 * s, z) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for s, z in ((.8, h * .9), (.05, h * 1.08))], "far_roof"); tube(0, 0, h * 1.06, h * 1.18, .7, .15, "steel", 6, **K)


def skyline(rng, az0, az1, d0, d1, n, h, styles=("slab", "set", "slant", "round", "crown", "arc"), mats=SKIN, w=(24, 40), clear=()):
    seen = []
    for _ in range(n * 6):
        if len(seen) >= n: break
        a, d = rng.uniform(az0, az1), rng.uniform(d0, d1); x, y = spot(a, d)
        if any(abs(x - q) + abs(y - r) < 62 for q, r in seen) or any(lo < a < hi and d < far for lo, hi, far in clear): continue
        seen.append((x, y)); q = rng.uniform(*w); tower(rng, x, y, q, q * rng.uniform(.75, 1.1), rng.uniform(*h), styles[int(rng.integers(len(styles)))], mats[int(rng.integers(len(mats)))], rng.choice([0, 0, 12, -18, 30, 45]))


def grove(rng, az0, az1, d0, d1, n, kinds=("palm_a", "palm_b"), s=(.85, 1.4), keep=None):
    for _ in range(n):
        x, y = spot(rng.uniform(az0, az1), rng.uniform(d0, d1))
        if keep is None or keep(x, y): put(kinds[int(rng.integers(len(kinds)))], x, y, 0, rng.uniform(0, 360), rng.uniform(*s), False)


def water(pts, z=-.35): WATER.append([(x, y, z) for x, y in pts])
def dhow(x, y, turn, s=1.0, sail=False):
    """A wooden boat, 22 m long."""
    with at(x, y, -.3, turn, s):
        X = np.linspace(-11, 11, 23); rows = []
        for a in X: t = a / 11; w = 3.1 * max(.02, 1 - abs(t) ** 3.2); sheer = 2.1 + 2.3 * max(0, t) ** 2.2 + 1.5 * max(0, -t) ** 2; rows.append([(a + max(0, t) ** 2 * 1.6, -w, sheer), (a, -w * .8, .7), (a, 0, 0), (a, w * .8, .7), (a + max(0, t) ** 2 * 1.6, w, sheer)])
        grid(rows, "dhow", kind="far"); grid([[r[4], r[0]] for r in rows], "deck", kind="far"); grid([[(p[0], p[1] * 1.02, p[2] + .02), (p[0], p[1] * 1.02, p[2] + .35)] for p in (r[0] for r in rows)], "white", kind="far")
        box(-9, -4, -1.9, 1.9, 2.4, 5.2, "white", skip="b", **K); box(-9.6, -3.4, -2.2, 2.2, 5.2, 5.45, "dhow", **K); [box(q, q + .8, -1.95, 1.95, 3.6, 4.5, "car_glass", **K) for q in (-8.4, -7, -5.6)]; rod((2, 0, 1.6), (2.8, 0, 13.5), .16, "wood", 7, **K); rod((-3, 0, 9.5), (6.5, 0, 12.2), .1, "wood", 6, **K); rod((2.7, 0, 13.2), (11.8, 0, 4.4), .03, "wood", 4, **K); rod((2.7, 0, 13.2), (-9.6, 0, 5.4), .03, "wood", 4, **K)
        if sail: grid([[(x_, .5 * math.sin(math.pi * v) * math.sin(math.pi * u), z_) for v in np.linspace(0, 1, 7) for x_, z_ in [((-3 + 9.5 * u) * (1 - v) + (-1.2 + 5 * u) * v, (9.5 + 2.7 * u) * (1 - v) + 3.2 * v)]] for u in np.linspace(0, 1, 9)], "fabric", kind="far")


def yacht(x, y, turn, s=1.0):
    with at(x, y, -.3, turn, s): X = np.linspace(-9, 9, 15); grid([[(a, -2.4 * max(.03, 1 - max(0, a / 9) ** 2.4), 1.9 + .06 * a), (a * .94, -1.7 * max(.02, 1 - max(0, a / 9) ** 2), 0), (a * .94, 1.7 * max(.02, 1 - max(0, a / 9) ** 2), 0), (a, 2.4 * max(.03, 1 - max(0, a / 9) ** 2.4), 1.9 + .06 * a)] for a in X], "white", kind="far"); prism(-1.5, 0, plan(9, 3.4, 1), 1.7, 3.4, "car_glass", taper=.8); prism(-2, 0, plan(7.4, 3.2, 1), 3.3, 3.6, "white"); prism(-2.4, 0, plan(4.4, 2.6, 1), 3.6, 4.7, "car_glass", taper=.7); prism(-2.6, 0, plan(4.6, 2.8, 1), 4.7, 4.9, "white")


# ---- Dubai ----------------------------------------------------------------------------------------------------------
def burj_khalifa(x, y, turn=18.0):
    """828 m: three wings around a hexagonal core, stepping back in a spiral, 27 times."""
    m = "burj"; H = 585.0
    with at(x, y, 0, turn):
        for w in range(3):
            a = 90 + 120 * w
            with at(0, 0, 0, a):  # the wing runs along +x
                Z = [0.0] + [70 + (H - 70) * ((3 * k + w) / 26) ** .93 for k in range(9)]; L = np.linspace(66, 17, 9)
                for k in range(9):
                    l, b = L[k], 23 - 5.5 * k / 8; z0, z1 = Z[k], Z[k + 1]; n = 10
                    pl = np.array([(0, -b / 2), (l - b / 2, -b / 2)] + [(l - b / 2 + b / 2 * math.cos(q), b / 2 * math.sin(q)) for q in np.linspace(-math.pi / 2, math.pi / 2, n)[1:-1]] + [(l - b / 2, b / 2), (0, b / 2)]); prism(0, 0, pl, 0 if k == 0 else z0 - .5, z1, m)
                    prism(0, 0, pl * [1.0, 1.02] + [.35, 0], z1 - 5.5, z1 + .7, "burj_band")
                    if k < 8:  # the lower shoulders on both sides of the wing
                        for s in (-1, 1): q = plan(l * .52, 7, 2.2, 4) + [l * .30, s * (b / 2 + 2)]; prism(0, 0, q, 0 if k == 0 else z0 - .5, z1 - (z1 - z0) * .45, m); prism(0, 0, q * 1.01, z1 - (z1 - z0) * .45 - 3, z1 - (z1 - z0) * .45 + .5, "burj_band")
        t = lambda z0, z1, r0, r1, n=18, mat=m: tube(0, 0, z0, z1, r0, r1, mat, n, **K)
        t(0, H + 6, 17, 15.5, 6); t(H + 6, 640, 12, 10.5); t(640, 642, 11.2, 11.2, 18, "burj_band"); t(640, 684, 8.2, 7); t(684, 686, 7.6, 7.6, 18, "burj_band"); t(684, 722, 5.2, 4.2); t(722, 768, 3.1, 2.4, 12, "steel"); t(768, 828, 1.6, .35, 10, "steel")


def museum_of_the_future(x, y, turn=0.0):
    """77 m: a silver ring with an off-centre opening, on a green hill."""
    with at(x, y, 0, turn):
        n, m = 96, 34; rows = []
        for i in range(n):
            a = 2 * math.pi * i / n; cx, cz = 25 * math.cos(a), 31 * math.sin(a); r = 14.5 + 5.5 * (.5 - .5 * math.sin(a)); u = np.array([math.cos(a) * 32, 0, math.sin(a) * 25.5]); u /= np.linalg.norm(u)
            rows.append([(cx + u[0] * r * .82 * math.cos(b) + 0, 1.18 * r * math.sin(b), 18 + 37 + cz + u[2] * r * .82 * math.cos(b)) for b in np.linspace(0, 2 * math.pi, m + 1)[:-1]])
        rows.append(rows[0]); grid(rows, "future", close=True, kind="far", flip=True)
        hill = [[(rr * math.cos(q) * 1.25, rr * math.sin(q), z) for q in np.linspace(0, 2 * math.pi, 41)[:-1]] for rr, z in ((58, 0), (50, 5), (40, 11), (28, 16), (12, 19), (.5, 20))]; grid(hill, "grass", close=True, kind="far")


def emirates_tower(x, y, h, turn):
    with at(x, y, 0, turn):
        s = 27; T = np.array([(-s, -s * .577), (s, -s * .577), (0, s * 1.155)]); prism(0, 0, T, 0, h * .9, "sky_steel", top=lambda a, b: (a / (2 * s) + .5) * h * .17); [tube(q[0], q[1], 0, h * .86, 3, 3, "steel", 10, **K) for q in T * .97]; rod((-s * .8, -s * .4, h * .88), (-s * .8, -s * .4, h), 1.0, "steel", 6, **K)


def dubai():
    k = .62 if CLEAR else 1; r = np.random.default_rng(12); bx, by = spot(27.5 + 3 * (k < 1), 4600 * k); burj_khalifa(bx, by)
    X = lambda az, d, h, st, mat, w=34, t=0: tower(r, *spot(az, d * (k if az > 17 else 1)), w, w * .9, h, st, mat, t)
    for a in ((22.6, 3900, 306, "crown", "sky_stone", 40, 20), (31.8, 4100, 302, "arc", "sky_blue", 46, -10), (24.6, 4300, 245, "set", "sky_pale", 38, 10), (33.8, 4300, 330, "slab", "sky_blue", 36, 30), (20.0, 4200, 370, "round", "sky_steel", 34, 0), (36.5, 3900, 288, "slant", "sky_dark", 38, 12), (18.0, 3900, 230, "slab", "sky_pale", 40, 0), (39.5, 4300, 340, "set", "sky_blue", 40, 45), (29.6, 3700, 190, "crown", "sky_pale", 40, 0)): X(*a)
    ex, ey = spot(6.5, 2500); emirates_tower(ex, ey, 355, -10); ex, ey = spot(9.2, 2560); emirates_tower(ex, ey, 309, 34)
    museum_of_the_future(*spot(1.0, 760), 14)
    X(12.6, 2500, 326, "slab", "sky_stone", 44, 25); X(14.6, 2750, 330, "crown", "sky_blue", 36, 0); X(-15, 3400, 307, "twist", "sky_steel", 36, 0); X(-19, 3500, 425, "set", "sky_pale", 40, 0); X(-22, 3700, 381, "crown", "sky_stone", 38, 0); X(-12.5, 3600, 414, "crown", "sky_blue", 40, 0); X(-25.5, 3500, 355, "slant", "sky_blue", 40, 10)
    skyline(r, -30, -8, 2700, 4200, 34, (150, 330)); skyline(r, 9, 46, 3000 * k, 5200 * k, 62, (110, 250), clear=((25.3 + 2 * (k < 1), 29.6 + 5 * (k < 1), 4900 * k),)); skyline(r, -80, -30, 1800, 4200, 40, (70, 230)); skyline(r, 46, 100, 1800, 4200, 44, (60, 210)); skyline(r, -8, 9, 2900, 4300, 14, (110, 240))
    skyline(r, -100, 100, 900, 2200, 70, (28, 75), ("slab", "crown", "round"), ("sky_stone", "sky_pale", "sky_blue"), clear=((-3.5, 5.5, 2400), (21, 34, 2200)))
    town(r, -100, 100, 300, 1100, 260, (7, 18), keep=lambda x, y: math.hypot(x - spot(1, 760)[0], y - spot(1, 760)[1]) > 110); grove(r, -60, 60, 235, 560, 230); grove(r, -60, 60, 235, 500, 260, ("tree_a", "tree_b"), (1, 1.8))


# ---- Abu Dhabi ------------------------------------------------------------------------------------------------------
def grand_mosque(x, y, turn=0.0):
    """White marble arcades around a court, 82 domes, four minarets of 107 m, the main dome 85 m high."""
    m = "mosque"
    def minaret(px, py):
        with at(px, py):
            box(-5.4, 5.4, -5.4, 5.4, 0, 27, m, skip="b", **K); [box(-5.9 - .2 * k, 5.9 + .2 * k, -5.9 - .2 * k, 5.9 + .2 * k, 27 + k * .8, 27.8 + k * .8, m, **K) for k in range(3)]
            for s in (-1, 1): arch = [(1.8 * math.cos(q), -5.45, 17 + 2.4 * math.sin(q)) for q in np.linspace(math.pi, 0, 12)]; face([(-1.8, -5.45, 8), (1.8, -5.45, 8)] + arch[::-1][0:], "mosque_shade", **K)
            tube(0, 0, 29, 54, 5.0, 4.6, m, 8, **K); tube(0, 0, 53, 55.5, 5.2, 6.6, m, 8, **K); tube(0, 0, 55.5, 56.8, 6.6, 6.6, m, 24, **K); tube(0, 0, 56, 80, 3.7, 3.4, m, 24, **K); tube(0, 0, 79, 81, 3.6, 5, m, 24, **K); tube(0, 0, 81, 82, 5, 5, m, 24, **K)
            for q in range(8): a = q * math.pi / 4; rod((2.5 * math.cos(a), 2.5 * math.sin(a), 82), (2.5 * math.cos(a), 2.5 * math.sin(a), 91), .42, m, 8, **K)
            tube(0, 0, 91, 92.4, 3.2, 3.2, m, 24, **K); dome(0, 0, 92.4, 2.5, 6.4, "gold", .3, 20, False); tube(0, 0, 98.4, 107, .28, .05, "gold", 8, **K)
    def drum(px, py, z0, z1, r_, h, n=28, wins=16):
        tube(px, py, z0, z1, r_, r_, m, n, **K); tube(px, py, z1 - r_ * .06, z1 + .2, r_ * 1.05, r_ * 1.05, m, n, **K); dome(px, py, z1, r_ * .985, h, m, .13, 48)
        for k in range(wins): a = 2 * math.pi * k / wins; c, s = math.cos(a), math.sin(a); w = r_ * .09; f = r_ * 1.012; zz0, zz1 = z0 + (z1 - z0) * .22, z0 + (z1 - z0) * .78; face([(px + f * c + s * w, py + f * s - c * w, zz0), (px + f * c - s * w, py + f * s + c * w, zz0), (px + f * c - s * w, py + f * s + c * w, zz1), (px + f * c + s * w, py + f * s - c * w, zz1)], "mosque_shade", **K)
    def arcade(l, n, z=13.5):
        """Runs along +x from 0 to l, open towards -y."""
        arched_wall(0, l, 0, 0, z, n, 7.6, m, 1.5, 1.2, 12); face([(0, 7, 0), (l, 7, 0), (l, 7, z), (0, 7, z)], "mosque_shade", **K); flat(0, l, 0, 14, z, m, **K); box(-.2, l + .2, -.45, .5, z, z + 1.5, m, **K); merlons(0, l, -.3, z + 1.5, m, .8, 1.1, .4, .6); box(-.2, l + .2, -.25, 0, 11.7, 12.1, "gold_soft", **K)
        w = l / n
        for k in range(n): tube(w * k + .02, -.45, .5, 7.3, .46, .4, m, 10, **K); tube(w * k + .02, -.45, 6.6, 7.6, .42, .8, "gold", 10, **K); tube(w * k + .02, -.45, 0, .6, .62, .62, m, 10, **K)
        for k in range(n // 2): drum(l * (k + .5) / (n // 2), 7, z, z + 2.6, min(3.9, l / n * .85), 4.9, 20, 8)
    with at(x, y, 0, turn):
        flat(-150, 150, -70, 210, .25, "marble_floor", **K)
        with at(-74, 0): arcade(60, 10)
        with at(14, 0): arcade(60, 10)
        with at(74, 0, 0, 90): arcade(112, 18)
        with at(-74, 112, 0, -90): arcade(112, 18)
        # the gate: a tall portal under its own dome
        box(-14, 14, -4, 16, 0, 24, m, skip="bs", **K); arched_wall(-14, 14, -4, 0, 24, 1, 11, m, 14, 5, 20); face([(-8, 1, 0), (8, 1, 0), (8, 1, 20), (-8, 1, 20)], "mosque_shade", **K); merlons(-14, 14, -4, 24, m, 1, 1.4, .5, .6); drum(0, 7, 24, 31, 8.4, 11, 28, 14)
        for s in (-1, 1): drum(s * 10.6, 0, 24, 26.5, 2.9, 3.6, 18, 6)
        # the prayer hall
        box(-66, 66, 112, 172, 0, 23, m, skip="b", **K); arched_wall(-66, 66, 111.6, 13, 23, 22, 18.4, m, 2, .5, 8); merlons(-66, 66, 111.4, 23, m, 1.2, 1.5, .5, .8); box(-26, 26, 116, 168, 23, 33, m, skip="b", **K); merlons(-26, 26, 115.6, 33, m, 1.2, 1.5, .5, .8)
        drum(0, 142, 33, 49, 17.5, 25, 44, 26)
        for s in (-1, 1): box(s * 43 - 15, s * 43 + 15, 125, 159, 23, 27, m, skip="b", **K); drum(s * 43, 142, 27, 38, 12, 17, 36, 20)
        for px in np.linspace(-58, 58, 9):
            for py in (118, 166):
                if abs(px) > 28 or py > 160: drum(px, py, 23, 25.4, 3.6, 4.6, 18, 8)
        for px, py in ((-81, -6), (81, -6), (-81, 119), (81, 119)): minaret(px, py)
        # reflecting pools and palms in front
        for s in (-1, 1): water([(x + s * 17, y - 58), (x + s * 86, y - 58), (x + s * 86, y - 9), (x + s * 17, y - 9)] if s > 0 else [(x - 86, y - 58), (x - 17, y - 58), (x - 17, y - 9), (x - 86, y - 9)], .42)
        for s in (-1, 1): box(s * 51.5 - 35.5, s * 51.5 + 35.5, -59, -57.8, 0, .7, m, **K)
    for s in (-1, 1): FLOOD.extend([((x + s * 60, y - 66, 3), (x + s * 40, y + 30, 22), 5.5e4, (.86, .9, 1.0), 10), ((x + s * 30, y + 90, 26), (x + s * 14, y + 142, 58), 3.4e4, (.8, .87, 1.0), 8)])
    FLOOD.append(((x, y - 70, 3), (x, y + 10, 16), 4e4, (1, .93, .82), 9))


def etihad_towers(x, y):
    """Five towers of 217 to 305 m, each one a curved blade with a sliced top."""
    for dx, dy, w, d, h, t in ((-62, 20, 44, 26, 234, 30), (-18, -8, 46, 27, 305, 14), (30, 22, 45, 26, 278, -8), (72, -4, 44, 26, 260, -24), (108, 34, 42, 25, 217, -42)):
        a = np.linspace(-1, 1, 15); pl = np.array([(q * w / 2, -d * .5 * (1 - .75 * q * q)) for q in a] + [(q * w / 2, d * .5 * (1 - .75 * q * q)) for q in a[::-1][1:-1]]); prism(x + dx, y + dy, pl, 0, h, "etihad", t, top=lambda px, py, w=w, h=h: h * .17 * (max(0, px / w + .5) ** 1.8), rows=1); prism(x + dx, y + dy, pl * [1.05, .3], 0, h + 1.5, "steel", t, top=lambda px, py, w=w, h=h: h * .165 * (max(0, px / w + .5) ** 1.8))
    with at(x + 20, y - 40): prism(0, 0, plan(210, 46, 20), 0, 17, "sky_stone")


def abu_dhabi():
    r = np.random.default_rng(31); gx, gy = spot(23, 620); grand_mosque(gx, gy, -14); etihad_towers(*spot(-9, 1750))
    ax, ay = spot(-17, 1900)  # the national oil company's headquarters: a glass slab in a white frame, 342 m
    with at(ax, ay, 0, 12): box(-27, 27, -14, 14, 0, 322, "sky_dark", skip="b", **K); [box(s * 30 - 4, s * 30 + 4, -17, 17, 0, 342, "low_plain", skip="b", **K) for s in (-1, 1)]; box(-34, 34, -17, 17, 322, 342, "low_plain", **K)
    skyline(r, -40, 3, 1700, 3200, 30, (90, 230), mats=("sky_blue", "sky_pale", "sky_steel", "sky_stone"), clear=((-13, -4, 2100), (-19, -15, 2300))); skyline(r, -100, -40, 1300, 3000, 34, (50, 160)); skyline(r, 50, 100, 1300, 3000, 20, (30, 110))
    water([spot(a, 1500) for a in range(-60, 4, 6)][::-1] + [spot(a, 640) for a in range(-60, 4, 6)]); [yacht(*spot(a, d), t) for a, d, t in ((-26, 760, 40), (-19, 900, 160), (-6, 800, 10), (-2, 950, 200), (-33, 860, 80))]
    grove(r, -55, 3, 560, 625, 150); near = lambda x, y: (abs((x - gx) * math.cos(.244) - (y - gy) * math.sin(.244)) > 158 or y < gy - 74 or y > gy + 260); grove(r, 3, 60, 300, 640, 260, keep=near); grove(r, -60, 60, 235, 560, 330, ("tree_a", "tree_b"), (1, 1.7), near)
    town(r, 48, 100, 420, 1300, 120, (6, 13), ("low_white", "low_sand")); town(r, -100, -60, 420, 1200, 90, (6, 13), ("low_white", "low_sand"))


# ---- Sharjah --------------------------------------------------------------------------------------------------------
def central_souq(x, y, turn):
    """The Blue Souk: two long barrel-vaulted halls with twenty wind towers, faced with blue tiles, joined by bridges."""
    def hall(l=96, w=22):
        z, rad = 11.5, w / 2
        for s, t in ((-1, 0), (1, 180)):  # both long sides: arches with tiles above them
            with at(0, 0, 0, t): arched_wall(-l / 2, l / 2, -w / 2, 0, z, 12, 5.2, "souq", 1.6, .8, 12); face([(-l / 2, -w / 2 + .8, 0), (l / 2, -w / 2 + .8, 0), (l / 2, -w / 2 + .8, z), (-l / 2, -w / 2 + .8, z)], "souq_shade", **K); box(-l / 2, l / 2, -w / 2 - .12, -w / 2, 9.3, 10.9, "blue_tile", **K); box(-l / 2, l / 2, -w / 2 - .5, -w / 2 + .3, z, z + .8, "souq", **K); [box(-l / 2 + l / 12 * (k + .5) - 2.2, -l / 2 + l / 12 * (k + .5) + 2.2, -w / 2 + .5, -w / 2 + .7, 5.1, 7.9, "blue_tile", **K) for k in range(12)]
        a = np.linspace(0, math.pi, 21); grid([[(px, rad * .94 * math.cos(q), z + rad * .94 * math.sin(q)) for q in a] for px in np.linspace(-l / 2 + 1.5, l / 2 - 1.5, 25)], "souq_roof", kind="far")
        for k in range(1, 12): px = -l / 2 + l * k / 12; [rod((px, rad * .96 * math.cos(p), z + rad * .96 * math.sin(p)), (px, rad * .96 * math.cos(q), z + rad * .96 * math.sin(q)), .16, "souq", 5, **K) for p, q in zip(a, a[1:])]
        for s in (-1, 1):  # the ends: one great arch of glass and mosaic
            with at(s * l / 2, 0, 0, 90 * s):
                o = [(rad * 1.06 * math.cos(q), 0, z + rad * 1.06 * math.sin(q)) for q in a]; i = [(rad * .80 * math.cos(q), 0, z + rad * .80 * math.sin(q)) for q in a]; k_ = [(rad * .72 * math.cos(q), .3, z + rad * .72 * math.sin(q)) for q in a]
                for p in range(20): face([o[p], i[p], i[p + 1], o[p + 1]], "blue_tile", **K); face([i[p], k_[p], k_[p + 1], i[p + 1]], "souq", **K); face([(0, .5, z), k_[p + 1], k_[p]][::-1], "souq_glass", **K); rod(o[p], o[p + 1], .28, "souq", 5, **K); rod(i[p], i[p + 1], .2, "souq", 5, **K)
                [rod((0, .3, z), k_[p], .11, "souq", 4, **K) for p in range(2, 20, 2)]; box(-rad * 1.06, rad * 1.06, -.2, .5, z - 1, z + .3, "souq", **K); arched_wall(-rad, rad, 0, 0, z - 1, 3, 5.6, "souq", 1.4, .8, 14); face([(-rad, 1, 0), (rad, 1, 0), (rad, 1, z - 1), (-rad, 1, z - 1)], "souq_glass", **K); [box(q - 2.4, q + 2.4, .55, .7, 5.4, 8.6, "blue_tile", **K) for q in (-7.3, 0, 7.3)]
        for px in np.linspace(-l / 2 + 8, l / 2 - 8, 5):  # wind towers in pairs
            for s in (-1, 1):
                with at(px, s * (rad + 1.2)):
                    box(-2.6, 2.6, -2.6, 2.6, 0, 20, "souq", skip="b", **K)
                    for q in range(4):
                        with at(0, 0, 0, 90 * q): box(-1.7, 1.7, -2.72, -2.6, 9, 15.8, "blue_tile", **K); [box(c - .42, c + .42, -2.75, -2.6, 16.6, 19.4, "souq_shade", **K) for c in (-1.5, 0, 1.5)]
                    box(-3, 3, -3, 3, 20, 20.8, "souq", **K); [merlons(-3, 3, -3, 20.8, "souq", .7, 1.3, .35, .5) for _ in (0,)]; dome(0, 0, 20.8, 2.0, 2.2, "blue_tile", 0, 20, False, 8)
    with at(x, y, 0, turn):
        for s in (-1, 1):
            with at(0, s * 26): hall()
        for px in (-24, 24): box(px - 4, px + 4, -13.5, 13.5, 6.4, 7, "souq", **K); [arched_wall(-13.5, 13.5, 0, 7, 11, 4, 9, "souq", .8, .4, 8) for _ in ()]; a = np.linspace(0, math.pi, 13); grid([[(px + 4.2 * math.cos(q), py, 9.4 + 4.2 * math.sin(q)) for q in a] for py in (-13.5, 13.5)], "souq_roof", kind="far"); [box(px + q - .2, px + q + .2, -13.5, 13.5, 7, 9.6, "blue_tile", **K) for q in (-4, 4)]
        flat(-75, 75, -70, 60, .1, "plaza", **K)
    FLOOD.extend([((x - 60, y - 60, 2), (x, y - 10, 12), 2.2e4, (1, .82, .6), 6), ((x + 50, y - 62, 2), (x + 20, y - 10, 12), 2.2e4, (1, .82, .6), 6)])


def noor_mosque(x, y, turn=0.0):
    """Al Noor on Khalid lagoon: Ottoman, a cascade of domes and two pencil minarets."""
    m = "mosque"
    with at(x, y, 0, turn):
        box(-24, 24, 0, 46, 0, 13, m, skip="b", **K); arched_wall(-24, 24, -.3, 0, 13, 9, 7, m, 1.5, .4, 10); face([(-24, .4, 0), (24, .4, 0), (24, .4, 10), (-24, .4, 10)], "mosque_shade", **K); box(-24.5, 24.5, -.6, 46.4, 13, 14, m, **K); box(-15, 15, 8, 38, 13, 21, m, skip="b", **K)
        for px, py in ((0, 9), (0, 37), (-14, 23), (14, 23)): dome(px, py, 17, 9.5, 8.5, "mosque_blue", 0, 36, False)
        tube(0, 23, 20, 26, 11.6, 11.6, m, 32, **K); dome(0, 23, 26, 11.6, 10, "mosque_blue", 0, 48)
        for k in range(20): a = 2 * math.pi * k / 20; c, s = math.cos(a), math.sin(a); face([(11.75 * c + s * .8, 23 + 11.75 * s - c * .8, 21.2), (11.75 * c - s * .8, 23 + 11.75 * s + c * .8, 21.2), (11.75 * c - s * .8, 23 + 11.75 * s + c * .8, 24.6), (11.75 * c + s * .8, 23 + 11.75 * s - c * .8, 24.6)], "mosque_shade", **K)
        for px in (-19, -9.5, 0, 9.5, 19):
            for py in (4.5, 41.5): tube(px, py, 14, 15.4, 3.6, 3.6, m, 20, **K); dome(px, py, 15.4, 3.6, 3.4, "mosque_blue", 0, 24, False, 10)
        for px in (-27, 27): box(px - 2.4, px + 2.4, 1.6, 6.4, 0, 16, m, skip="b", **K); tube(px, 4, 16, 38, 1.55, 1.35, m, 16, **K); [tube(px, 4, z, z + 1.6, 1.5, 2.5, m, 16, **K) for z in (26, 36)]; tube(px, 4, 38, 44, 1.1, 1.05, m, 16, **K); tube(px, 4, 44, 53, 1.35, .05, "far_roof", 16, **K)


def sharjah():
    r = np.random.default_rng(8); sx, sy = spot(24, 205); central_souq(sx, sy, 32); noor_mosque(*spot(-9, 520), 6)
    water([spot(a, 500) for a in range(-48, 14, 6)][::-1] + [spot(a, 285) for a in range(-48, 14, 6)]); [dhow(*spot(a, d), t) for a, d, t in ((-16, 350, 20), (-3, 385, 170), (3.5, 330, 40), (-24, 400, 200))]
    skyline(r, -60, 14, 760, 1500, 40, (45, 120), ("slab", "crown", "round"), ("sky_stone", "sky_pale", "sky_blue"), (22, 32), clear=((-12.5, -5.5, 900),)); skyline(r, 12, 60, 760, 1700, 30, (35, 95), ("slab", "crown", "round"), ("sky_stone", "sky_pale"), (22, 30)); skyline(r, 60, 100, 600, 1500, 24, (30, 80), ("slab", "crown"), ("sky_stone", "sky_pale"), (22, 30)); skyline(r, -100, -60, 600, 1500, 24, (30, 90), ("slab", "crown"), ("sky_stone", "sky_pale"), (22, 30))
    grove(r, -50, 12, 500, 535, 90, keep=lambda x, y: abs(x - spot(-9, 520)[0]) > 40); grove(r, -50, 14, 262, 282, 60); grove(r, 34, 62, 240, 420, 90); grove(r, 40, 80, 235, 520, 120, ("tree_a", "tree_b"), (1, 1.6)); town(r, 42, 100, 320, 800, 90, (7, 16)); town(r, -100, -52, 320, 800, 80, (7, 16))


# ---- Ajman ----------------------------------------------------------------------------------------------------------
def ajman_fort(x, y, turn):
    """Built at the origin and drawn half as large again, so that it holds its place behind the shops. The old ruler's fort, today the museum: coral stone and plaster, round towers, a wind tower and a teak gate."""
    m, s = "coral", "coral_shade"
    def slot(px, py, z, w=.5, h=1.0): box(px - w / 2, px + w / 2, py - .04, py + .1, z, z + h, s, **K)
    def round_tower(px, py, r0, r1, h):
        with at(px, py):
            tube(0, 0, 0, h, r0, r1, m, 40, **K); tube(0, 0, h * .62, h * .62 + .35, r1 + .35, r1 + .32, m, 40, **K); tube(0, 0, h - .4, h, r1 + .25, r1 + .25, m, 40, **K); ring_merlons(0, 0, r1 + .2, h, m, 18, 1.0)
            for k in range(10):
                with at(0, 0, 0, 36 * k + 9): slot(0, -(r0 + (r1 - r0) * .72), h * .72, .35, .8); slot(0, -(r0 + (r1 - r0) * .4), h * .4, .28, .7)
                with at(0, 0, 0, 36 * k): rod((0, -r1 + .3, h * .6), (0, -r1 - .75, h * .6), .09, "wood", 6, **K)
    with at(x, y, 0, turn):
        flat(-34, 40, -26, 34, .1, "sand", **K); box(-17, 17, -.5, .5, 0, 6.4, m, skip="b", **K); merlons(-17, 17, -.5, 6.4, m, .9, 1.1, .5, .5)
        for px in np.linspace(-15, 15, 11):
            if abs(px) > 3: slot(px, -.5, 3.6, .4, .9)
        box(-3.1, 3.1, -1.4, .6, 0, 8.2, m, skip="b", **K); merlons(-3.1, 3.1, -1.4, 8.2, m, .8, 1.0, .5, .4); face([(-1.6, -1.46, 0), (1.6, -1.46, 0), (1.6, -1.46, 3.6), (-1.6, -1.46, 3.6)], "gate", **K); [box(q - .06, q + .06, -1.56, -1.46, 0, 3.6, "dhow", **K) for q in (-1.6, -.8, 0, .8, 1.6)]; [box(-1.75, 1.75, -1.6, -1.42, z, z + .18, "dhow", **K) for z in (0, 1.2, 2.4, 3.6)]; [slot(q, -1.4, 5.4, .5, 1.1) for q in (-1.8, 0, 1.8)]
        round_tower(-19.5, .5, 5.0, 4.0, 13.0); round_tower(19, 28, 4.6, 3.8, 11)
        # living quarters with a gallery, and the wind tower above them
        box(4, 18, 6, 26, 0, 9.4, m, skip="b", **K); merlons(4, 18, 6, 9.4, m, .9, 1.0, .5, .5); [slot(q, 6, 6.2, .9, 1.5) for q in np.linspace(5.6, 16.4, 6)]; [rod((q, 5.2, 8.6), (q, 6.2, 8.6), .09, "wood", 6, **K) for q in np.linspace(4.8, 17.2, 12)]
        with at(12.5, 13, 9.4):
            box(-2.6, 2.6, -2.6, 2.6, 0, 8.6, m, skip="b", **K); box(-2.9, 2.9, -2.9, 2.9, 8.6, 9.1, m, **K)
            for q in range(4):
                with at(0, 0, 0, 90 * q): [box(c - .5, c + .5, -2.68, -2.55, 3.4, 7.9, s, **K) for c in (-1.65, -.0, 1.65)]; [box(c - .1, c + .1, -2.8, -2.6, 3.2, 8.2, m, **K) for c in (-2.4, -.82, .82, 2.4)]; [rod((c, -3.4, z), (c, -2.4, z), .07, "wood", 5, **K) for c in (-1.8, -.6, .6, 1.8) for z in (2.8, 8.2)]
        box(-17, 18, 27, 28, 0, 6.2, m, skip="b", **K); box(-18, -17, 0, 28, 0, 6.2, m, skip="b", **K); box(17, 18, 0, 28, 0, 6.2, m, skip="b", **K)
        for px in (-7, 7): 
            with at(px, -6): tube(0, 0, .5, .5, .1, .1, s, 6, **K); rod((0, 1.1, .75), (0, -1.5, 1.15), .19, "gunmetal", 10, **K); [tube(q, 0, .1, 1.0, .06, .06, "wood", 6, **K) for q in (-.4, .4)]; rod((-.55, 0, .55), (-.4, 0, .55), .5, "wood", 14, **K); rod((.4, 0, .55), (.55, 0, .55), .5, "wood", 14, **K)
    with at(x, y, 0, turn): [put("palm_a", spot(13, 176)[0] + 1.55 * (a * math.cos(math.radians(turn)) - b * math.sin(math.radians(turn))), spot(13, 176)[1] + 1.55 * (a * math.sin(math.radians(turn)) + b * math.cos(math.radians(turn))), 0, a * 31, q * 1.4) for a, b, q in ((-29, -10, 1.15), (-31, 9, 1.0), (27, -9, 1.2), (30, 6, .95), (34, -14, 1.05), (-27, 22, 1.1))]
    x, y = spot(13, 176); FLOOD.extend([((x - 40, y - 38, 2), (x - 12, y, 9), 1.2e4, (1, .74, .45), 3), ((x + 32, y - 34, 2), (x + 9, y + 9, 12), 1.2e4, (1, .74, .45), 3)])


def ajman():
    r = np.random.default_rng(17); fx, fy = spot(13, 176)
    with at(fx, fy, 0, 0, 1.55): ajman_fort(0, 0, -14)
    water([(-9000, 9000), (-9000, 150), *[spot(a, 330 + 40 * math.sin(a * .13)) for a in range(-78, -3, 4)], (700, 9000)][::-1]); shore = [spot(a, 330 + 40 * math.sin(a * .13)) for a in range(-78, -3, 4)]; shore2 = [spot(a, 285 + 30 * math.sin(a * .13)) for a in range(-78, -3, 4)]; [face([(*shore2[k], .02), (*shore2[k + 1], .02), (*shore[k + 1], -.4), (*shore[k], -.4)], "beach", **K) for k in range(len(shore) - 1)]
    [dhow(*spot(a, d), t, q, sl) for a, d, t, q, sl in ((-14, 430, 20, 1.1, True), (-5, 520, 200, 1.1, True), (-22, 610, 40, 1.1, True), (-9, 760, 10, 1.1, True), (-11, 640, 170, 1.1, False), (-31, 480, 30, 1, False))]; [yacht(*spot(a, d), t) for a, d, t in ((-12, 420, 30), (-18, 520, 190), (-27, 440, 100))]
    # hotels along the corniche
    for a, d, w, h, st, mt in ((-1.5, 560, 30, 62, "slab", "sky_pale"), (1.5, 640, 26, 88, "crown", "sky_stone"), (4.5, 700, 28, 104, "round", "sky_blue"), (24.5, 760, 26, 96, "slab", "sky_pale"), (27.5, 700, 34, 48, "slab", "sky_stone"), (33, 700, 28, 112, "crown", "sky_stone"), (36, 780, 28, 126, "slab", "sky_blue"), (39, 700, 28, 100, "round", "sky_pale"), (43, 820, 30, 118, "crown", "sky_pale")): tower(r, *spot(a, d), w, w * .85, h, st, mt, a)
    skyline(r, 44, 100, 600, 1500, 26, (35, 95), ("slab", "crown"), ("sky_stone", "sky_pale"), (22, 30)); town(r, 28, 100, 250, 900, 150, (5, 12), ("low_sand", "low_white")); town(r, 22, 34, 260, 560, 40, (5, 10), ("low_sand", "low_white")); grove(r, -74, -6, 262, 288, 100); grove(r, 34, 90, 235, 420, 80); grove(r, -100, -78, 235, 500, 70); town(r, -100, -80, 300, 900, 60, (6, 14))


# ---- Ras Al Khaimah, Fujairah: measured mountains ---------------------------------------------------------------------
def ruin_wall(x0, y0, x1, y1, h, mat):
    a = math.degrees(math.atan2(y1 - y0, x1 - x0)); l = math.hypot(x1 - x0, y1 - y0)
    with at(x0, y0, 0, a): box(0, l, -.45, .45, -3, h, mat, **K); merlons(0, l, -.45, h, mat, .9, .9, .45, .5)


def ras_al_khaimah():
    import terrain
    r = np.random.default_rng(23); LAND.append(lambda: terrain.jebel_jais())
    # Dhayah Fort: two towers on a steep hill above the palm groves
    hx, hy = spot(24, 430); n = 120; rows = []; ragged = np.random.default_rng(6).uniform(-1, 1, (40, n)); ragged = (ragged + np.roll(ragged, 1, 1)) / 2
    for v, t in enumerate(np.linspace(0, 1, 40)):
        rr = 105 * (1 - t) ** 1.25 + 9; z = 44 * t ** .82 + ragged[v] * 1.7 * (0 < t < .97); f = lambda q: 1 + (1 - t) * (.2 * math.sin(2 * q + 1) + .15 * math.sin(5 * q) + .10 * math.sin(11 * q + 3 * t) + .06 * math.sin(23 * q)); rows.append([(hx + 1.5 * rr * f(q) * math.cos(q), hy + rr * f(q) * math.sin(q), z[k]) for k, q in enumerate(np.linspace(0, 2 * math.pi, n + 1)[:-1])])
    grid(rows, "hill_rock", close=True, kind="far"); flat(hx - 11, hx + 11, hy - 8, hy + 8, 43.6, "hill_rock", **K)
    with at(hx, hy, 42):
        tube(-6, 0, -2, 9.5, 3.6, 3.0, "coral", 24, **K); ring_merlons(-6, 0, 3.0, 9.5, "coral", 12, 1); box(3.5, 9, -3, 3, -2, 8.4, "coral", **K); merlons(3.5, 9, -3, 8.4, "coral"); box(-4, 4, -2.6, -1.8, -2, 5, "coral", **K); merlons(-4, 4, -2.6, 5, "coral"); [box(-6.2 + q, -5.8 + q, -3.4, -3.0, 5, 6, "coral_shade", **K) for q in (0,)]; [box(q, q + .5, -3.05, -2.9, 5, 6, "coral_shade", **K) for q in (4.6, 6, 7.4)]
        rod((-6, 0, 9.5), (-6, 0, 16), .07, "steel", 6, **K)
    FLOOD.append(((hx - 20, hy - 50, 30), (hx, hy, 46), 9e3, (1, .76, .48), 3))
    grove(r, 0, 60, 245, 420, 420, keep=lambda x, y: math.hypot((x - hx) / 1.5, y - hy) > 112); grove(r, -70, 0, 240, 520, 170); town(r, -100, 100, 300, 1500, 300, (5, 11), ("low_sand", "low_white", "low_stone"), keep=lambda x, y: math.hypot((x - hx) / 1.5, y - hy) > 125)
    skyline(r, -40, -4, 900, 1700, 12, (40, 95), ("slab", "crown", "round"), ("sky_pale", "sky_blue", "sky_stone"), (24, 32))


def fujairah():
    import terrain
    r = np.random.default_rng(29); LAND.append(lambda: terrain.hajar()); fx, fy = spot(24, 175); m, s = "mud", "coral_shade"; rows = []
    n = 260; g0 = np.random.default_rng(2); crag = sum(np.roll(g0.uniform(-1, 1, (34, n)), k, 1) for k in (0, 1, 2)) / 3; crag[:, -3:] = 0; coarse = np.repeat(np.repeat(g0.uniform(-1, 1, (9, 52)), 4, 0)[:34], 5, 1)
    for v, t in enumerate(np.linspace(0, 1, 34)):
        rr = 25 * (1 - t) ** .8 + 19.5; z = 15.2 * (.5 * t + .5 * (np.floor(t * 5 + .35 * coarse[v]) / 5 + np.clip((t * 5 + .35 * coarse[v]) % 1 * 3 - 2, 0, 1) / 5)) + crag[v] * .9 * (0 < t < .94); rows.append([(fx + (rr + coarse[v][k] * 1.5 + crag[v][k] * 1.2) * (1 + .09 * math.sin(3 * q) + .06 * math.sin(7 * q + 1)) * math.cos(q) * 1.12, fy + (rr + coarse[v][k] * 1.5 + crag[v][k]) * (1 + .09 * math.sin(3 * q) + .06 * math.sin(7 * q + 1)) * math.sin(q), z[k] if 0 < t < .94 else (15.2 if t > .5 else -.3)) for k, q in enumerate(np.linspace(0, 2 * math.pi, n + 1)[:-1])])
    grid(rows, "hill_rock", close=True, kind="far"); c = np.array(rows[-1]).mean(0); [face([c, rows[-1][k], rows[-1][(k + 1) % n]], "hill_rock", **K) for k in range(n)]
    def keep_(px, py, r0, r1, z, h, n=30):
        with at(px, py, z):
            tube(0, 0, -5, h, r0, r1, m, n, **K); ring_merlons(0, 0, r1, h, m, 14, 1.1)
            for k in range(9):
                with at(0, 0, 0, 40 * k + 6): [box(-.18, .18, -(r0 + (r1 - r0) * v) - .06, -(r0 + (r1 - r0) * v) + .3, h * v, h * v + .9, s, **K) for v in (.5, .8)]
    with at(fx, fy, 15):
        keep_(-13.5, -2, 5.6, 4.6, 0, 13.5); keep_(9.5, -8.5, 5.0, 4.2, -1, 10.5); keep_(13.5, 7, 4.6, 3.8, 0, 12)
        with at(-1.5, 5): box(-6, 6, -6, 6, -4, 15.5, m, **K); merlons(-6, 6, -6, 15.5, m); [box(q - .3, q + .3, -6.06, -5.9, z, z + 1.1, s, **K) for q in (-3.6, 0, 3.6) for z in (6, 11.5)]; box(-6.02, -5.9, -6, 6, 4, 5, s, **K)
        for a in ((-10, -5, 6, -10, 6.5), (12, -5, 14, 4, 6.5), (-12, 2, -7, 4, 8), (4, 6, 11, 8, 8)): ruin_wall(*a, m)
        box(-3.2, -.9, -8.4, -7.6, -1.5, 1.6, "gate", **K)
    for k in range(16):  # old village walls at its foot
        a = r.uniform(3.1, 3.9) if k % 2 else r.uniform(5.2, 6.2); q = r.uniform(46, 66); x, y = fx + q * math.cos(a) * 1.15, fy + q * math.sin(a)
        with at(x, y, 0, r.uniform(0, 90)): w, d, h = r.uniform(5, 9), r.uniform(4, 7), r.uniform(1.6, 3.6); [box(*b, -.5, h * r.uniform(.6, 1.1), m, **K) for b in ((-w / 2, w / 2, -d / 2, -d / 2 + .6), (-w / 2, -w / 2 + .6, -d / 2, d / 2), (w / 2 - .6, w / 2, -d / 2, d / 2))]
    FLOOD.extend([((fx - 34, fy - 34, 4), (fx - 6, fy, 24), 1.5e4, (1, .72, .42), 3), ((fx + 34, fy - 36, 4), (fx + 8, fy, 22), 1.5e4, (1, .72, .42), 3)])
    # Sheikh Zayed Mosque: white, six minarets of 100 m, 65 domes
    mx, my = spot(-9, 640); w = "mosque"
    with at(mx, my, 0, 8):
        box(-52, 52, 0, 70, 0, 16, w, skip="b", **K); arched_wall(-52, 52, -.5, 0, 16, 17, 9, w, 1.8, .6, 10); face([(-52, .3, 0), (52, .3, 0), (52, .3, 13), (-52, .3, 13)], "mosque_shade", **K); merlons(-52, 52, -.6, 16, w, 1.2, 1.4, .5, .8); box(-32, 32, 14, 62, 16, 23, w, skip="b", **K)
        tube(0, 38, 23, 32, 14, 14, w, 40, **K); dome(0, 38, 32, 14, 17, w, .06); [(tube(px, py, 23, 27, 6.4, 6.4, w, 28, **K), dome(px, py, 27, 6.4, 7.5, w, .06, 32)) for px in (-22, 22) for py in (20, 56)]; [(tube(px, py, 16, 18, 3.4, 3.4, w, 18, **K), dome(px, py, 18, 3.4, 4, w, .06, 20)) for px in np.linspace(-47, 47, 10) for py in (6, 64)]
        for px, py in ((-56, -4), (56, -4), (-56, 36), (56, 36), (-56, 74), (56, 74)): box(px - 3.6, px + 3.6, py - 3.6, py + 3.6, 0, 26, w, skip="b", **K); tube(px, py, 26, 60, 2.9, 2.6, w, 16, **K); [tube(px, py, z, z + 2, 2.7, 4.2, w, 16, **K) for z in (42, 60)]; tube(px, py, 62, 82, 2.0, 1.8, w, 16, **K); tube(px, py, 82, 83.4, 2, 3, w, 16, **K); dome(px, py, 83.4, 2.0, 6, w, .1, 16, False, 8); tube(px, py, 89, 100, .2, .03, "gold", 6, **K)
    FLOOD.extend([((mx + s * 40, my - 40, 3), (mx + s * 20, my + 20, 22), 3.4e4, (.95, .95, 1), 7) for s in (-1, 1)])
    ok = lambda x, y: math.hypot(x - fx, y - fy) > 82 and (abs(x - mx) > 75 or not -45 < y - my < 90)
    grove(r, 0, 60, 235, 520, 420, keep=ok); grove(r, -70, 0, 240, 520, 200, keep=ok); town(r, -100, 100, 300, 1500, 260, (5, 12), keep=ok); skyline(r, -45, 5, 900, 1500, 16, (45, 105), ("slab", "crown", "round"), ("sky_pale", "sky_blue", "sky_stone"), (24, 32), clear=((-15, -3, 1500),)); skyline(r, 30, 60, 900, 1500, 7, (40, 80), ("slab", "crown"), ("sky_pale", "sky_stone"), (24, 30))


# ---- Umm Al Quwain --------------------------------------------------------------------------------------------------
def umm_al_quwain():
    """A shallow lagoon with sand banks and mangroves, an old watchtower, fishing boats, and almost no height at all."""
    r = np.random.default_rng(37); m = "coral"
    water([spot(a, 6500) for a in range(-100, 101, 8)][::-1] + [spot(a, 262 + 18 * math.sin(a * .11) + 9 * math.sin(a * .31)) for a in range(-100, 101, 4)][::1])
    edge = lambda a, k=0: spot(a, 262 + 18 * math.sin(a * .11) + 9 * math.sin(a * .31) - k); [face([(*edge(a, 26), .03), (*edge(a + 2, 26), .03), (*edge(a + 2, -14), -.5), (*edge(a, -14), -.5)], "beach", **K) for a in range(-100, 100, 2)]
    def bank(az, d, l, w, h=.7, turn=0.0):
        x, y = spot(az, d); n = 48; ph = r.uniform(0, 6, 3); rows = [[(x + (q * l * (1 + .16 * math.sin(3 * a + ph[0]) + .1 * math.sin(5 * a + ph[1]))) * math.cos(a) * math.cos(turn) - (q * w * (1 + .2 * math.sin(2 * a + ph[2]))) * math.sin(a) * math.sin(turn), y + (q * l) * math.cos(a) * math.sin(turn) + (q * w * (1 + .2 * math.sin(2 * a + ph[2]))) * math.sin(a) * math.cos(turn), -.6 + (h + .6) * (1 - q * q)) for a in np.linspace(0, 2 * math.pi, n + 1)[:-1]] for q in np.linspace(1, .02, 9)]; grid(rows, "beach", close=True, kind="far"); return x, y
    def mangrove(az, d, l, w, n, turn=0.0):
        x, y = bank(az, d, l, w, .25, turn)
        for _ in range(n): a, q = r.uniform(0, 2 * math.pi), math.sqrt(r.random()) * .93; u, v = q * l * math.cos(a), q * w * math.sin(a); put("mangrove", x + u * math.cos(turn) - v * math.sin(turn), y + u * math.sin(turn) + v * math.cos(turn), -.5, r.uniform(0, 360), r.uniform(.75, 1.35))
    for a in ((-14, 430, 62, 15, 150, .1), (4, 520, 80, 16, 190, -.08), (-30, 520, 80, 20, 170, .2), (17, 640, 90, 18, 180, .05), (-4, 760, 140, 22, 240, 0), (36, 470, 60, 16, 130, -.2), (42, 700, 120, 24, 180, .1), (-46, 640, 120, 30, 200, 0), (62, 520, 80, 24, 130, .1), (-20, 1000, 220, 26, 260, 0), (14, 1100, 260, 30, 300, .02), (30, 1250, 260, 30, 240, 0)): mangrove(*a)
    for a in ((-6, 370, 40, 6, .5, .15), (10, 400, 46, 7, .5, -.1), (24, 560, 70, 9, .5, .06), (-24, 640, 90, 10, .5, 0), (48, 430, 40, 7, .5, 0)): bank(*a)
    # the old town's towers on their own spit of land
    tx, ty = spot(15, 262); bank(15, 285, 92, 44, 1.1, -.25)
    with at(tx, ty, .6, -10, 1.7):
        tube(-13, 0, -1, 11, 4.6, 3.7, m, 30, **K); tube(-13, 0, 6.6, 6.95, 4.35, 4.3, m, 30, **K); ring_merlons(-13, 0, 3.7, 11, m, 14, 1.0); [[box(-.2, .2, -4.12, -3.8, 8, 9, "coral_shade", **K)] for _ in ()]
        for k in range(8):
            with at(-13, 0, 0, 45 * k): box(-.2, .2, -4.0, -3.6, 8, 9, "coral_shade", **K); rod((0, -3.6, 6.4), (0, -4.9, 6.4), .09, "wood", 6, **K)
        box(-9, 10, -.5, .5, -1, 5.2, m, **K); merlons(-9, 10, -.5, 5.2, m, .9, 1, .5, .5); box(3, 14, 3, 14, -1, 8.2, m, **K); merlons(3, 14, 3, 8.2, m, .9, 1, .5, .5); [box(q - .4, q + .4, 2.9, 3.1, 5, 6.4, "coral_shade", **K) for q in (4.6, 7, 9.4, 12)]; box(10, 13.6, -2.2, 1.4, -1, 9.6, m, **K); merlons(10, 13.6, -2.2, 9.6, m, .8, .9, .4, .4); box(-1.4, 1.4, -.62, -.4, -.5, 2.9, "gate", **K)
    [put("palm_a", tx + a * 1.6, ty + b * 1.6, .5, a * 40, q * 1.25) for a, b, q in ((-24, 3, 1.05), (-27, -4, .9), (20, 4, 1.1), (24, -3, .95), (30, 6, 1.2), (-33, 8, 1.1), (17, 16, 1.2))]; FLOOD.extend([((tx - 20, ty - 20, 1), (tx - 8, ty, 6), 5e3, (1, .74, .45), 2), ((tx + 16, ty - 20, 1), (tx + 8, ty, 5), 5e3, (1, .74, .45), 2)])
    [dhow(*spot(a, d), t, q, sl) for a, d, t, q, sl in ((-10, 330, 25, .8, False), (3, 345, 195, .75, False), (5, 470, 20, .9, True), (-19, 560, 170, .9, True), (33, 370, 160, .8, False))]
    town(r, 48, 100, 900, 1900, 110, (5, 10), ("low_white", "low_sand")); town(r, -100, -52, 900, 1900, 70, (5, 9), ("low_white", "low_sand")); grove(r, -80, 80, 235, 250, 70)


BUILD = {"dubai": dubai, "abu-dhabi": abu_dhabi, "sharjah": sharjah, "ajman": ajman, "ras-al-khaimah": ras_al_khaimah, "fujairah": fujairah, "umm-al-quwain": umm_al_quwain}
# ---- arrival: one picture of every emirate, taken at its landmark -----------------------------------------------------
# eye, target, field of view of the wide picture; the same for the tall one; how deep the view is kept clear
SHOTS = {
    "dubai": ((-60, 330, 15), (760, 1900, 262), 46, (-60, 330, 15), (900, 1900, 420), 60, 560),
    "abu-dhabi": ((186, 330, 5), (238, 640, 44), 50, (196, 318, 5), (240, 640, 62), 62, 300),
    "sharjah": ((2, 82, 4.2), (84, 168, 13.5), 56, (6, 62, 5), (74, 168, 20), 62, 150),
    "ajman": ((-2, 84, 3.6), (34, 158, 14), 58, (0, 56, 5), (30, 152, 21), 64, 140),
    "ras-al-khaimah": ((3700, 7250, 640), (4330, 8300, 610), 44, (3700, 7250, 640), (4330, 8300, 640), 58, 0),
    "fujairah": ((8, 62, 4.6), (62, 145, 19), 50, (12, 34, 6), (66, 145, 34), 60, 230),
    "umm-al-quwain": ((-34, 150, 19), (50, 262, 11), 54, (-22, 176, 15), (62, 262, 14), 62, 260),
}


def people(rng, x, y, spread, n, turn=None):
    W = ("man_kandura", "woman_abaya", "man_suit", "woman_a", "man_b", "woman_b")
    for k in range(n): put(W[(k + int(rng.integers(6))) % 6], x + rng.uniform(-1, 1) * spread, y + rng.uniform(-1, 1) * spread * .45, .06, turn if turn is not None else rng.uniform(0, 360))


def road(x, y, turn, l, lanes, rng, cars=0):
    """Two carriageways running along +y from (x, y)."""
    w = lanes * 3.6; c, s_ = math.cos(math.radians(turn)), math.sin(math.radians(turn)); N = ["car_white", "suv_white", "car_silver", "car_black", "suv_black", "car_blue", "car_sand", "car_red", "van", "suv_sand"]
    with at(x, y, 0, turn):
        for q in (-1, 1):
            a, b = sorted((q * 2.4, q * (2.4 + w))); flat(a, b, 0, l, .03, "asphalt", **K); flat(*sorted((q * (2.4 + w), q * (8 + w))), 0, l, .12, "paving", **K); box(*sorted((q * (2.4 + w), q * (2.7 + w))), 0, l, 0, .16, "kerb", **K); [flat(q * (2.4 + w) - q * .5 - .07, q * (2.4 + w) - q * .5 + .07, z, z + 60, .045, "road_paint", **K) for z in range(0, int(l), 60)]
            for k in range(1, lanes): [flat(q * (2.4 + 3.6 * k) - .07, q * (2.4 + 3.6 * k) + .07, z, z + 3.4, .045, "road_paint", **K) for z in range(0, int(l), 9)]
        box(-2.4, 2.4, 0, l, 0, .22, "kerb", top="grass", **K)
    for k in range(cars): q = -1 if k % 2 else 1; lane = 2.4 + 3.6 * (rng.integers(lanes) + .5); v = 14 + (l - 30) * (k + rng.uniform(0, .7)) / cars; a = q * lane; put(N[int(rng.integers(10))], x + a * c - v * s_, y + a * s_ + v * c, .03, turn + (90 if q > 0 else 270))
    for v in range(20, int(l), 26): put("palm_a", x - v * s_, y + v * c, .2, v * 31, rng.uniform(.95, 1.2)); [put("lamppost", x + q * (3.2 + w) * c - (v + 9) * s_, y + q * (3.2 + w) * s_ + (v + 9) * c, .1, turn + 90 * q + 180, 1.3) for q in (-1, 1) if v % 52 == 20]


def arrival(name):
    r = np.random.default_rng(3); (ex, ey, _), (tx, ty, _), *_x = SHOTS[name]; d = math.atan2(tx - ex, ty - ey); at_ = lambda right, on: (ex + right * math.cos(d) + on * math.sin(d), ey - right * math.sin(d) + on * math.cos(d)); turn = -math.degrees(d)
    if name == "dubai": flat(-700, 1300, 200, 1650, -.05, "grass", **K); road(*at_(9, -30), turn, 1500, 6, r, 120); [people(r, *at_(-17, q), 3, 3) for q in (30, 52, 80)]; grove(r, 0, 1, 0, 1, 0); [put(("tree_a", "tree_b", "palm_a")[k % 3], *at_(s_ * r.uniform(36, 90), r.uniform(30, 420)), 0, k * 50, r.uniform(1, 1.7)) for k in range(150) for s_ in (-1 if k % 2 else 1,)]; return
    if name == "abu-dhabi":
        mx, my = spot(23, 620)
        with at(mx, my, 0, -14): flat(-150, 150, -330, -70, .2, "marble_floor", **K); [box(s_ * 9 - 5 * (s_ < 0) , s_ * 9 + 5 * (s_ > 0), -300, -74, .2, .5, "kerb", top="grass", **K) for s_ in (-1, 1)]
        with at(mx, my, 0, -14): [flat(*sorted((s_ * 18, s_ * 60)), -300, -74, .24, "grass", **K) for s_ in (-1, 1)]
        c, s = math.cos(math.radians(-14)), math.sin(math.radians(-14)); G = lambda a, b: (mx + a * c - b * s, my + a * s + b * c); [put("palm_a", *G(s_ * 24, -b), .2, b * 17, 1.25) for b in range(80, 300, 17) for s_ in (-1, 1)]; [put("tree_b", *G(s_ * r.uniform(34, 58), -r.uniform(80, 280)), .2, k * 40, r.uniform(.7, 1.1)) for k in range(34) for s_ in (-1, 1)]
        [people(r, *G(r.uniform(-7, 7), -b), 4, 3) for b in (262, 236, 205, 170, 130, 100)]; return
    if name == "ras-al-khaimah": return
    g = {"sharjah": "plaza", "ajman": "sand", "fujairah": "sand", "umm-al-quwain": None}[name]
    if not g: flat(ex - 200, ex + 260, ey - 60, 232, .55, "beach", **K)
    if g: flat(ex - (120 if name == "ajman" else 260), ex + 330, ey - 60, ey + 300, .17, g, **K)
    if name == "sharjah": [put("palm_a", *at_(a, b), .1, a * 9, q) for a, b, q in ((-38, 44, 1.15), (44, 52, 1.2), (-9, 74, 1.0))]; [people(r, *at_(a, b), 5, 4) for a, b in ((-12, 34), (6, 42), (16, 58), (-22, 66), (2, 70))]; [put("bench", *at_(a, 34), .17, turn, 1) for a in (-14, -5, 13, 22)]; [box(ax - 5, ax + 5, ay - 2, ay + 2, .1, .7, "limestone", top="grass", **K) or put("palm_b", ax, ay, .6, ax * 9, 1.05) or [put("planter", ax + q, ay, .45, 0, 1.6) for q in (-2.6, 2.6)] for ax, ay in (at_(-20, 40), at_(24, 40), at_(-30, 62), at_(38, 60))]
    if name == "ajman": [people(r, *at_(a, b), 4, 3) for a, b in ((-8, 36), (9, 44), (20, 58))]; [put("palm_a", *at_(a, b), 0, a * 9, q) for a, b, q in ((-34, 44, 1.3), (-46, 66, 1.2), (37, 48, 1.25))]
    if name == "fujairah": [put(("palm_a", "palm_b")[k % 2], *at_(a, b), 0, k * 47, q) for k, (a, b, q) in enumerate(((-34, 48, 1.2), (-44, 64, 1.1), (-27, 74, 1.0), (-56, 80, 1.2), (38, 54, 1.2), (47, 70, 1.1), (58, 84, 1.2), (-70, 104, 1.1), (30, 40, .9)))]; [people(r, *at_(a, b), 4, 3) for a, b in ((-6, 34), (12, 52))]
    if name == "umm-al-quwain": [put("mangrove", *at_(a, b), -.4, k * 50, q) for k, (a, b, q) in enumerate(((-24, 34, 1.2), (-30, 40, 1.4), (-20, 44, 1.1), (30, 30, 1.2), (36, 36, 1.4)))]


def build(name, arriving=False):
    import props
    with group("prop:mangrove"): props.tree(3.4, 9, "leaf_olive", 2200, 2.6)
    if arriving: e, t, f, e2, t2, f2, deep = SHOTS[name]; CLEAR.append((e[0], e[1], math.atan2(t[0] - e[0], t[1] - e[1]), math.radians(40), deep))
    with group("far"):
        BUILD[name](); flat(-12000, 12000, -12000, 12000, -.6, "far_ground", **K)
        if arriving: arrival(name)
