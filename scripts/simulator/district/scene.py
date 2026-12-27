"""The business district: four operating businesses (and a salon next to the shop) on real streets."""
import math
import numpy as np
from kit import FACES, R, at, box, face, flat, group, rod, split, tube, window, window_side, grid
import props as P

PLACES = []  # (prop, x, y, z, turn, scale)
LIVE = []    # the same, for what moves on the page: drawn in stills, never baked into the ground
PROPS = {}


def prop(name, build, *a, **k):
    with group("prop:" + name): build(*a, **k)
    PROPS[name] = True


def put(name, x, y, z=0.0, turn=0.0, scale=1.0): PLACES.append((name, x, y, z, turn, scale))


V = dict(kind="vertex")
# plots: x0, x1, y0, y1. Used for the line of light around the chosen business.
PLOTS = {"restaurant": (-38, -8, -5.6, 23), "shop": (10.4, 25.6, -5.6, 19.4), "salon": (25.6, 41, -5.6, 19.4), "office": (-42, -8, 37.5, 68), "logistics": (12, 76, 37.5, 80)}


def library():
    for n, s in (("palm_a", 1), ("palm_b", 2)): prop(n, P.palm, 8.6 if s == 1 else 7.2, s)
    prop("tree_a", P.tree, 5.4, 1, "leaf"); prop("tree_b", P.tree, 4.6, 5, "leaf_olive", 1300, 1.7)
    for c in ("white", "silver", "black", "blue", "sand", "red"): prop("car_" + c, P.car, "car_" + c)
    for c in ("white", "black", "sand"): prop("suv_" + c, P.car, "car_" + c, True)
    prop("van", P.van); prop("train", P.train); prop("truck_blue", P.truck, "car_white", "box_blue"); prop("truck_grey", P.truck, "car_white", "box_grey"); prop("truck_sand", P.truck, "car_blue", "box_sand")
    prop("lamppost", P.lamppost); prop("parasol", P.parasol); prop("bench", P.bench); prop("bollard", P.bollard); prop("planter", P.planter)
    prop("table2", P.setting, 2); prop("table4", P.setting, 4, "fabric", "marble", (), .55)
    prop("table2p", P.setting, 2, "fabric", "marble", ({"top": "navy"}, {"top": "robe", "legs": "robe", "head": "robe"})); prop("table4p", P.setting, 4, "fabric", "marble", ({"top": "wine", "skin": "skin_c"}, None, {"top": "sand_cloth", "skin": "skin_b"}, {"top": "teal_cloth"}), .55)
    prop("man_kandura", P.person, top="robe", robe=True, head="robe"); prop("woman_abaya", P.person, top="abaya", robe=True, head="abaya", carry="rose")
    prop("man_suit", P.person, "navy", "navy", "skin_a", stride=.55); prop("woman_a", P.person, "wine", "grey_cloth", "skin_c", stride=.5, carry="fabric"); prop("man_b", P.person, "teal_cloth", "sand_cloth", "skin_b", stride=.6); prop("woman_b", P.person, "fabric", "navy", "skin_a", stride=.4); prop("worker", P.person, "hivis", "navy", "skin_b", stride=.3, head="car_white"); prop("man_stand", P.person, "grey_cloth", "navy", "skin_a"); prop("sitter", P.person, "navy", "grey_cloth", "skin_c", sit=True)
    prop("pallet_a", P.pallet, "carton", 3, 1); prop("pallet_b", P.pallet, "shrinkwrap", 3, 2); prop("pallet_c", P.pallet, "carton", 4, 3); prop("forklift", P.forklift)


WALKERS = ["man_kandura", "woman_abaya", "man_suit", "woman_a", "man_b", "woman_b"]


def streets():
    with group("ground"):
        # The street grid. Everything lies on one plane; pavements are 15 cm higher.
        X0, X1, Y0, Y1 = -78, 104, -46, 98
        flat(X0, X1, -26, -12, 0, "asphalt"); flat(-6, 8, -12, Y1, 0, "asphalt"); flat(X0, -6, 26, 35, 0, "asphalt"); flat(8, X1, 26, 35, 0, "asphalt"); flat(X0, X1, Y0, -40, 0, "asphalt")
        slab = lambda x0, x1, y0, y1, m: (flat(x0 + .3, x1 - .3, y0 + .3, y1 - .3, .15, m), box(x0, x1, y0, y1, 0, .15, "kerb", skip="tbn"), [flat(a, b, c, d, .15, "kerb", kind="vertex") for a, b, c, d in ((x0, x1, y0, y0 + .3), (x0, x1, y1 - .3, y1), (x0, x0 + .3, y0 + .3, y1 - .3), (x1 - .3, x1, y0 + .3, y1 - .3))])
        slab(X0, -6, -12, 26, "paving"); slab(8, X1, -12, 26, "paving"); slab(X0, -6, 35, 72, "paving"); slab(X0, X1, -40, -26, "paving")
        slab(8, 14, 35, 84, "paving"); flat(14, X1, 35, 84, .02, "yard"); flat(X0, -6, 72, Y1, 0, "yard"); flat(8, X1, 84, Y1, 0, "asphalt")
        d = lambda *a: flat(*a[:4], .012, "road_paint", kind="atlas" if min(a[1] - a[0], a[3] - a[2]) > .4 else "vertex")
        for x in range(X0, X1, 6):
            if not -10 < x < 10: [d(x, x + 2.8, y - .07, y + .07) for y in (-15.5, -22.5)]
        for x0, x1 in ((X0, -11), (13, X1)): d(x0, x1, -19.25, -19.13); d(x0, x1, -18.87, -18.75); [d(x0, x1, y - .06, y + .06) for y in (-12.5, -25.5)]
        for x0, x1 in ((X0, -11), (13, X1)):
            for x in range(x0, x1, 6): d(x, x + 2.8, 30.43, 30.57)
        for y0, y1 in ((-7, 22), (39, Y1)):
            for y in range(y0, int(y1), 6): d(.93, 1.07, y, y + 2.8)
        for y in np.arange(-25.2, -12.8, 1.1): d(-10.6, -7.4, y, y + .55); d(9.4, 12.6, y, y + .55)   # crossings
        for x in np.arange(-5.4, 7.6, 1.1): d(x, x + .55, -11.4, -8.4); d(x, x + .55, 22.6, 25.6)
        d(-7.0, -6.6, -18.6, -12.6); d(8.6, 9.0, -25.4, -19.4)
        for x in np.arange(-34, -8, 2.7): d(x, x + .1, 72.6, 77.4)
        # planting
        def bed(x0, x1, y0, y1, h=.18, inner="grass"): box(x0, x1, y0, y1, .15, .15 + h, "kerb", skip="tb"); flat(x0 + .15, x1 - .15, y0 + .15, y1 - .15, .15 + h - .04, inner); [flat(a, b, c, e, .15 + h, "kerb", kind="vertex") for a, b, c, e in ((x0, x1, y0, y0 + .15), (x0, x1, y1 - .15, y1), (x0, x0 + .15, y0, y1), (x1 - .15, x1, y0, y1))]
        for x in range(-72, 100, 12):
            if -12 < x < 9: continue
            if not (-40 < x < -12 or 8 < x < 36): bed(x, x + 5.2, -10.9, -9.1)
            bed(x, x + 7.5, -29.6, -27.2)
        bed(-72, -44, -6, 20, .3); bed(48, 100, -6, 20, .3); bed(-72, -14, -38.5, -32.5, .22); bed(16, 100, -38.5, -32.5, .22); bed(-72, -46, 40, 68, .3)
        bed(-37, -34, 41, 55, .35); bed(-12, -9.2, 41, 55, .35)
        flat(-37.6, -8.4, -5.6, 1.9, .165, "plaza"); flat(9.4, 42, -5.6, -.1, .165, "plaza"); flat(-33.5, -12.5, 38, 45, .165, "plaza")
    for x in range(-72, 100, 12):
        if -12 < x < 9: continue
        if not (-40 < x < -12 or 8 < x < 36): put("palm_a" if x % 24 else "palm_b", x + 2.6, -10, .3, x * 37 % 360, .9 + (x * 7 % 20) / 100)
        put("palm_b", x + 3.7, -28.4, .3, x * 53 % 360, .95)
    for x in range(-66, 104, 24):
        for y, t in ((-11.5, 0), (-26.5, 180)):
            if not -8 < x < 9 and not (y > -20 and x in (-18, 30)): put("lamppost", x, y, .15, t)
    for y in (4, 20, 44, 62): put("lamppost", -6.6, y, .15, 90); put("lamppost", 8.6, y - 3, .15, 270)
    r = np.random.default_rng(4)
    for x0, x1, y0, y1, n in ((-71, -45, -4, 18, 12), (49, 99, -4, 18, 18), (-71, -16, -38, -33, 14), (18, 98, -38, -33, 16), (-71, -47, 42, 67, 11)):
        for k in range(int(n * 1.5)): put("tree_a" if r.random() < .6 else "tree_b", r.uniform(x0, x1), r.uniform(y0, y1), .3, r.uniform(0, 360), r.uniform(.8, 1.35))
    for y in (43, 47.5, 52): put("tree_b", -35.5, y, .4, y * 40, .8); put("tree_b", -10.6, y, .4, y * 70, .8)
    # people on the pavements; the ones who walk in the live scene are left out here
    for k in range(46):
        x = r.uniform(-60, 80); y = r.choice([-7.6, -8.2, -31, -30.4]);
        if -7 < x < 9: continue
        put(WALKERS[k % 6], x, y, .15, 90 if r.random() < .5 else 270)
    for x, y, t, n in ((-40, -29, 0, "bench"), (-52, -8, 0, "bench"), (50, -8, 0, "bench"), (62, -8.0, 0, "bench"), (-16, 39.4, 0, "bench"), (-30, 39.4, 0, "bench")): put(n, x, y, .15, t)
    # parked and waiting cars, so that the baked light knows where they stand
    for k, x in enumerate(np.arange(-33, -9, 2.7)):
        if k not in (3, 6): put(["car_white", "suv_black", "car_silver", "car_blue", "suv_white", "car_sand", "car_red"][k % 7], x + 1.35, 75, 0, 90)
    for k, (x, c) in enumerate(((-30, "suv_white"), (-23.5, "car_black"), (24, "car_silver"), (30.5, "suv_sand"), (37, "car_white"))): put(c, x, 27.1, 0, 0)


def traffic():
    """One moment of the moving street, for the still pictures."""
    for n, x, y, t in (("car_white", -52, -15.6, 180), ("suv_black", -20, -22.4, 0), ("car_silver", 16, -15.6, 180), ("van", 30, -22.4, 0), ("car_red", 47, -17.2, 180), ("car_blue", -1.6, 12, 270), ("suv_white", 4.4, 38, 90), ("car_sand", 62, -24, 0), ("car_black", -44, 28.4, 0)): LIVE.append((n, x, y, 0, t, 1))
    for n, x, y, t in (("man_suit", -9.2, -14.2, 180), ("woman_a", -8.7, -20.4, 0), ("man_kandura", 10.6, -16.4, 0), ("woman_abaya", 11.4, -16.1, 0), ("man_b", -2, -9.8, 90), ("woman_b", 2.6, 24.2, 270)): LIVE.append((n, x, y, 0, t, 1))


def arched_wall(x0, x1, y, z0, z1, bays, spring, mat, pier=.55, deep=.55, seg=14):
    """A stone wall with round-headed openings. Returns the openings as (x0, x1, spring, radius)."""
    w = (x1 - x0) / bays; out = []
    for b in range(bays):
        a, c = x0 + b * w, x0 + (b + 1) * w; l, r_ = a + pier / 2, c - pier / 2; rad = (r_ - l) / 2; m = (l + r_) / 2; out.append((l, r_, spring, rad))
        face([(a, y, z0), (l, y, z0), (l, y, spring), (a, y, spring)], mat); face([(r_, y, z0), (c, y, z0), (c, y, spring), (r_, y, spring)], mat)
        t = np.linspace(math.pi, 0, seg + 1); arc = [(m + rad * math.cos(q), spring + rad * math.sin(q)) for q in t]
        face([(a, y, spring), (l, y, spring), (l, y, z1), (a, y, z1)], mat); face([(r_, y, spring), (c, y, spring), (c, y, z1), (r_, y, z1)], mat)
        for p, q in zip(arc, arc[1:]): face([(p[0], y, p[1]), (q[0], y, q[1]), (q[0], y, z1), (p[0], y, z1)], mat, kind="atlas"); face([(p[0], y + deep, p[1]), (q[0], y + deep, q[1]), (q[0], y, q[1]), (p[0], y, p[1])], mat, keep=True, kind="vertex")
        face([(l, y, z0), (l, y + deep, z0), (l, y + deep, spring), (l, y, spring)], mat); face([(r_, y + deep, z0), (r_, y, z0), (r_, y, spring), (r_, y + deep, spring)], mat)
    return out


def arch_glass(l, r_, spring, rad, z0, y, mat="black", door=False):
    m = (l + r_) / 2; t = np.linspace(math.pi, 0, 15); pts = [(m + rad * math.cos(q), y, spring + rad * math.sin(q)) for q in t]
    face([(l, y, z0), (r_, y, z0), (r_, y, spring), (l, y, spring)], "glass", kind="glass")
    for p, q in zip(pts, pts[1:]): face([(m, y, spring), q, p][::-1], "glass", kind="glass"); rod(p, q, .035, mat, 4)
    n = 4 if not door else 2
    for k in range(n + 1): x = l + (r_ - l) * k / n; box(x - .03, x + .03, y - .05, y + .03, z0, spring + math.sqrt(max(0, rad**2 - (x - m)**2)) * .98, mat, skip="tbn")
    box(l, r_, y - .05, y + .03, spring - .04, spring + .04, mat, skip="n"); box(l, r_, y - .04, y + .03, z0, z0 + .12, mat, skip="n")
    if door: rod((m - .1, y - .1, .95), (m - .1, y - .1, 1.75), .018, "steel", 5); rod((m + .1, y - .1, .95), (m + .1, y - .1, 1.75), .018, "steel", 5)


def restaurant():
    x0, x1, y0, y1, H, F = -34, -12, 3, 19, 5.6, .17
    with group("restaurant"):
        ops = arched_wall(x0, x1, y0, F, H, 6, 2.95, "limestone", .62)
        box(x0, x1, y0 - .10, y0 + .5, H, H + .28, "travertine", skip="b"); box(x0, x1, y0, y0 + .35, H + .28, H + 1.0, "limestone", skip="b"); box(x0 - .05, x1 + .05, y0 - .08, y0 + .42, H + 1.0, H + 1.12, "travertine", skip="b")
        for x, s in ((x0, "w"), (x1, "e")):  # side walls with tall windows
            a, b = (x, x + .4) if s == "w" else (x - .4, x)
            for q0, q1 in ((y0 + .01, y0 + 2), (y0 + 4.4, y0 + 6.4), (y0 + 8.8, y1)): box(a, b, q0, q1, F, H + 1.0, "limestone", skip="tbs")
            for q0 in (y0 + 2, y0 + 6.4): box(a, b, q0, q0 + 2.4, F, F + .7, "limestone"); box(a, b, q0, q0 + 2.4, 3.9, H + 1.0, "limestone", skip="t"); window_side(q0, q0 + 2.4, F + .7, 3.9, x + (.12 if s == "w" else -.12), 2, 1, mat="black", west=s == "w")
            box(a - .05, b + .05, y0 + .42, y1, H + 1.0, H + 1.12, "travertine")
        box(x0, x1, y1 - .3, y1, F, H + 1.0, "render"); face([(x0 + .4, y1 - .31, F), (x1 - .4, y1 - .31, F), (x1 - .4, y1 - .31, 4.4), (x0 + .4, y1 - .31, 4.4)], "tile_green")
        flat(x0 + .4, x1 - .4, y0 + .55, y1 - .3, F + .02, "oak"); flat(x0 + .35, x1 - .35, y0 + .35, y1 - .3, H + .3, "roof"); box(x0 + .4, x1 - .4, y0 + .5, y1 - .3, H, H + .28, "render", skip="tnews")
        for k, (l, r_, s, rad) in enumerate(ops): arch_glass(l, r_, s, rad, F, y0 + .3, door=k == 2)
        # terrace
        box(-33.4, -12.6, -4.6, 1.6, .165, .30, "deck", skip="b"); 
        for a, b in ((-33.4, -26.9), (-22.7, -12.6)):
            with at(0, 0, .30): box(a, b, -4.55, -4.0, 0, .55, "render", skip="b"); 
            with at(0, 0, .80): P.hedge(a + .06, b - .06, -4.5, -4.05, .5, int(-a), "leaf", 70)
        for y in (-4.6,):
            for x in (-26.8, -22.8): box(x - .3, x + .3, y, y + .6, .3, 1.35, "limestone"); tube(x, y + .3, 1.35, 1.75, .13, .13, "lamp_warm", 8)
    with group("restaurant"):  # inside
        box(-31, -15, 15.6, 16.4, F, 1.25, "tile_green"); box(-31.1, -14.9, 15.5, 16.6, 1.25, 1.32, "marble", skip="b"); [box(-31, -15, 18.2, 18.6, z, z + .05, "wood", skip="b") for z in (1.6, 2.2, 2.8)]
        rr = np.random.default_rng(2)
        for z in (1.65, 2.25, 2.85):
            for x in np.arange(-30.6, -15.2, .32): tube(x, 18.4, z, z + rr.uniform(.2, .38), .05, .03, rr.choice(["steel", "bronze", "wine", "tile_green", "head"]), 6)
        for x in np.arange(-30, -15.5, 1.5): tube(x, 14.9, F, .8, .02, .02, "black", 5, cap=False); tube(x, 14.9, .8, .87, .19, .19, "leather", 12)
        for x in np.arange(-31, -14, 2.8): rod((x, 15.9, H), (x, 15.9, 3.1), .012, "black", 4); tube(x, 15.9, 2.85, 3.1, .2, .06, "lamp_warm", 10)
        box(-33.5, -33, 5, 18, F, .5, "leather"); box(-33.6, -33.4, 5, 18, .5, 1.15, "leather")
        for x in np.arange(-32, -13, 4.7):
            for y in (6.2, 10.6): rod((x, y, H), (x, y, 2.9), .012, "black", 4); tube(x, y, 2.62, 2.9, .26, .1, "lamp_warm", 12)
    for k, x in enumerate(np.arange(-32, -13, 4.7)):
        for j, y in enumerate((6.2, 10.6)): put("table4p" if (k + j) % 2 == 0 else "table4", x, y, F + .02, 45 * (k % 2))
    for k, x in enumerate((-31.6, -28.6, -20.6, -17.4, -14.4)):
        put(("table2p", "table4", "table4p", "table2", "table2p")[k], x, -1.7, .30, 90 * (k % 2)); put("parasol", x, -1.05 if k % 2 else -1.0, .30, 0)
    put("man_suit", -24.6, 1.2, .30, 180); put("woman_a", -25.6, -3.0, .3, 150)
    with group("restaurant"):  # roof garden
        flat(-32.8, -22, 5, 17.6, H + .36, "deck"); box(-32.8, -22, 5, 5.02, H + .3, H + .36, "deck")
        for x in (-32.4, -27.4, -22.4):
            for y in (6, 12): box(x - .07, x + .07, y - .07, y + .07, H + .36, H + 3.0, "wood", skip="b")
        for y in (6, 12): box(-32.7, -22.1, y - .09, y + .09, H + 3.0, H + 3.2, "wood")
        for x in np.arange(-32.6, -22, .42): box(x - .035, x + .035, 5.5, 12.5, H + 3.2, H + 3.32, "wood")
        for x, y in ((-19, 14.5), (-16.2, 14.5)): box(x - 1, x + 1, y - .7, y + .7, H + .4, H + 1.5, "steel"); tube(x, y, H + 1.5, H + 1.56, .52, .52, "black", 14)
        box(-14.6, -13.2, 8, 13, H + .35, H + .85, "steel"); flat(-20.5, -13.4, 4.4, 7.4, H + .34, "gravel")
        for a in (-32.6, -29.2, -25.6):
            with at(a + 1, 16.8, H + .36): P.planter(2.4, .6, .5, "render", int(-a))
    for x, y in ((-30, 9), (-25, 9)): put("table4", x, y, H + .36, 45)
    put("man_stand", -23.6, 7.4, H + .36, 30)


def retail():
    F, H1, H2 = .17, 4.9, 9.6; x0, x1, y0, y1 = 11, 41, 2, 18
    with group("shop"):
        # stone frame of the arcade
        for x in (11, 18.2, 25.4, 26.6, 33.8, 40.4): box(x, x + .6, y0 - 2.2, y0 - 1.6, F, H1 - .5, "limestone", skip="tb")
        box(x0, x1, y0 - 2.3, y0, H1 - .5, H1 - .05, "limestone", skip="b"); flat(x0, x1, y0 - 2.3, y0 + .3, H1 - .04, "travertine")
        for x in np.arange(12, 41, 2.4): box(x - .5, x + .5, y0 - 1.3, y0 - 1.1, H1 - .56, H1 - .52, "lamp_soft", kind="vertex", keep=True)
        for a, b, d in ((11.6, 25.4, 18.2), (26.6, 40.4, 33.2)):  # storefronts
            window(a, d - .3, F + .35, 4.0, y0, 3, 1, mat="bronze"); window(d + 1.9, b, F + .35, 4.0, y0, 3, 1, mat="bronze"); window(d - .3, d + 1.9, F, 3.0, y0 + .5, 2, 1, .08, mat="bronze"); window(d - .3, d + 1.9, 3.0, 4.0, y0, 1, 1, mat="bronze"); box(a, d - .3, y0 - .08, y0 + .3, F, F + .35, "marble", skip="nb"); box(d + 1.9, b, y0 - .08, y0 + .3, F, F + .35, "marble", skip="nb")
            for q in (d + .72, d + .88): rod((q, y0 + .42, .9), (q, y0 + .42, 1.8), .02, "steel", 5)
            box(a, b, y0 - .06, y0 + .3, 4.0, H1 - .5, "bronze", skip="nb")
        box(25.4, 26.6, y0 - .1, y1, F, H1, "limestone", skip="tb"); box(x0, 11.6, y0, y1, F, H2 - .9, "limestone", skip="tb"); box(40.4, x1, y0, y1, F, H2 - .9, "limestone", skip="tb"); box(x0, 11.6, y0 + .7, y1, H2 - .9, H2 - .3, "limestone", skip="tbs"); box(40.4, x1, y0 + .7, y1, H2 - .9, H2 - .3, "limestone", skip="tbs"); box(x0, x1, y1 - .3, y1, F, H2, "render", skip="tb"); box(11.6, 40.4, y0 + .4, y1 - .3, H1 - .5, H1, "render", skip="tnews")
        # upper floor: glass behind stone fins
        box(11.6, 40.4, y0 + .25, y0 + .6, H1, H1 + .55, "limestone", skip="b"); window(11.6, 40.4, H1 + .55, H2 - .9, y0 + .45, 24, 1, .05, mat="bronze"); box(x0 - .1, x1 + .1, y0 - .5, y0 + .7, H2 - .9, H2 - .1, "limestone", skip="b"); box(x0 - .1, x1 + .1, y0 - .55, y0 + .29, H2 - .1, H2 + .02, "travertine", skip="b")
        for x in np.arange(11.9, 40.6, 1.2): box(x - .09, x + .09, y0 - .42, y0 + .42, H1, H2 - .9, "travertine", skip="tb")
        flat(11.6, 40.4, y0 + .6, y1 - .3, H1 + .02, "carpet"); box(11.6, 40.4, 12, 12.1, H1, H2, "white", skip="n"); box(11.6, 40.4, y0 + .6, 12, H2 - .5, H2 - .45, "white", skip="tnews")
        for x in np.arange(13, 40, 3): box(x, x + 1.8, 4.6, 4.75, H2 - .56, H2 - .5, "lamp_soft", kind="vertex", keep=True); box(x, x + 1.6, 6, 6.75, H1 + .72, H1 + .76, "oak", **V); box(x + .5, x + 1.1, 6.35, 6.38, H1 + .85, H1 + 1.2, "screen", kind="vertex", keep=True)
        flat(x0, x1, y0 + .3, y1, H2 - .3, "roof"); [box(a, b, y0 + .3, y1, H2 - .3, H2, "limestone", skip="b") for a, b in ((x0, x0 + .3), (x1 - .3, x1))]; box(x0, x1, y1 - .3, y1, H2 - .3, H2, "limestone", skip="b")
        for x in np.arange(14, 24, 2.7): box(x, x + 2, 11, 14, H2 - .25, H2 + 1.1, "steel"); tube(x + 1, 11.8, H2 + 1.1, H2 + 1.18, .5, .5, "black", 14); tube(x + 1, 13.1, H2 + 1.1, H2 + 1.18, .5, .5, "black", 14)
        for k in range(4):
            for j in range(2): solar(28.5 + k * 2.9, 6.2 + j * 3.6, H2 - .28)
        flat(27, 40.2, 13.6, 17, H2 - .27, "grass")
        # the shop: clothing
        flat(11.6, 25.4, y0 + .3, y1 - .3, F + .02, "terrazzo"); box(11.6, 25.4, 13.4, 13.6, F, H1, "white", skip="n"); face([(11.62, 13.4, F), (11.62, y0 + .3, F), (11.62, y0 + .3, 4.4), (11.62, 13.4, 4.4)], "white", keep=True)
        for x in np.arange(12, 25, 2.2):
            box(x, x + 2, 12.9, 13.35, F, 3.0, "oak", skip="s"); 
            for z in (.7, 1.45, 2.2): box(x + .03, x + 1.97, 12.9, 13.35, z, z + .04, "oak", **V); [box(x + .15 + q * .45, x + .5 + q * .45, 12.95, 13.25, z + .04, z + .04 + R.uniform(.12, .3), R.choice(["linen_blue", "fabric", "rose", "sand_cloth", "navy", "wine", "white"]), **V) for q in range(4)]
            box(x + .05, x + 1.95, 13.1, 13.14, 2.93, 2.97, "lamp_soft", kind="vertex", keep=True)
        for x, y in ((14, 8.8), (19, 9.4), (22.8, 7.6), (14.2, 5.6)): rail(x, y)
        for x, y in ((16.6, 6.6), (21.4, 11)): box(x, x + 1.9, y, y + .9, F, .85, "white"); [box(x + .12 + q * .44, x + .48 + q * .44, y + .2, y + .7, .85, .85 + R.uniform(.06, .2), R.choice(["linen_blue", "fabric", "rose", "sand_cloth"]), **V) for q in range(4)]
        for x, c in ((12.6, "rose"), (14.4, "navy"), (16.2, "sand_cloth"), (22, "wine"), (23.7, "linen_blue")):
            with at(x, 3.05, F + .1): tube(0, 0, 0, .06, .28, .28, "white", 14); P.person(c, "white", "white", head="white", robe=c in ("rose", "wine"))
        for x in np.arange(12.6, 25, 2.4):
            for y in (4.2, 8.0, 11.4): box(x, x + 1.1, y, y + .08, H1 - .58, H1 - .53, "lamp_cool", kind="vertex", keep=True)
        # the salon
        flat(26.6, 40.4, y0 + .3, y1 - .3, F + .02, "terrazzo"); box(26.6, 40.4, 13.4, 13.6, F, H1, "rose", skip="n"); face([(26.62, 13.4, F), (26.62, y0 + .3, F), (26.62, y0 + .3, 4.4), (26.62, 13.4, 4.4)], "white", keep=True)
        for x in np.arange(27.6, 40, 1.9):
            box(x, x + 1.1, 13.32, 13.38, 1.05, 2.9, "mirror", kind="atlas"); [box(x + a, x + a + .06, 13.28, 13.34, 1.05, 2.9, "lamp_soft", kind="vertex", keep=True) for a in (-.09, 1.13)]; box(x - .15, x + 1.25, 12.95, 13.35, .85, .92, "marble", **V)
            with at(x + .55, 12.1, F): tube(0, 0, 0, .06, .3, .3, "steel", 14); tube(0, 0, .06, .45, .04, .04, "steel", 6); P.rbox(-.3, .3, -.3, .3, .45, .6, "leather", .04); P.rbox(-.3, .3, -.34, -.24, .6, 1.15, "leather", .04)
        box(33.6, 36.4, 5.4, 6.1, F, 1.1, "marble"); box(33.5, 36.5, 5.3, 6.2, 1.1, 1.16, "white", skip="b"); box(27.4, 30.2, 5, 5.9, F, .5, "rose", **V); box(27.4, 30.2, 5.8, 6.05, .5, .95, "rose", **V); [box(37.8 + k * .0, 40, 3.2, 3.5, z, z + .04, "oak", **V) for k in (0,) for z in (.9, 1.5, 2.1)]
        for z in (.94, 1.54, 2.14): [tube(x, 3.35, z, z + .22, .05, .04, R.choice(["white", "rose", "bronze", "steel"]), 7) for x in np.arange(37.95, 40, .2)]
        for x in np.arange(28, 40, 3): rod((x, 7.4, 4.4), (x, 7.4, 3.0), .01, "bronze", 4); tube(x, 7.4, 2.7, 3.0, .24, .24, "lamp_warm", 12)
        for x in np.arange(27.6, 40, 2.4): box(x, x + 1.1, 10.6, 10.68, H1 - .58, H1 - .53, "lamp_cool", kind="vertex", keep=True)
    put("sitter", 28.7, 12.05, F - .02, 180); put("woman_b", 28.7, 11.2, F, 180); put("sitter", 34.4, 12.05, F - .02, 180); put("woman_a", 34.6, 11.2, F, 170); put("woman_b", 35, 6.7, F, 0); put("sitter", 28.4, 5.5, F, 0)
    put("woman_abaya", 17.4, 5.7, F, 200); put("woman_a", 20.6, 8.6, F, 120); put("man_stand", 22.3, 10.4, F, 0); put("woman_a", 19.2, -.6, F, 200); put("man_kandura", 16, -2.8, F, 80); put("woman_abaya", 15.2, -2.9, F, 85); put("woman_b", 34, -1.0, F, 180)
    for x in (12.6, 24.2, 27.8, 39): put("planter", x, -.85, F, 0, .8)
    for x in np.arange(12, 41, 2.2): put("bollard", x, -5.2, .15)


def rail(x, y):
    with at(x, y, .19):
        for a in (-.75, .75): rod((a, 0, 0), (a, 0, 1.45), .015, "steel", 5); rod((a, -.25, .02), (a, .25, .02), .015, "steel", 5)
        rod((-.75, 0, 1.45), (.75, 0, 1.45), .015, "steel", 5)
        for q in np.arange(-.68, .7, .075): l = R.uniform(.7, 1.0); box(q - .02, q + .02, -.22, .22, 1.4 - l, 1.4, R.choice(["linen_blue", "fabric", "rose", "sand_cloth", "navy", "white", "teal_cloth"]), kind="vertex", keep=True)


def solar(x, y, z):
    face([(x, y, z + .35), (x + 2.6, y, z + .35), (x + 2.6, y + 1.7, z + 1.0), (x, y + 1.7, z + 1.0)], "solar"); [rod((x + a, y + b, z), (x + a, y + b, z + .35 + b * .38), .03, "steel", 4) for a in (.2, 2.4) for b in (.1, 1.6)]


def tower():
    """The technology company: ten glass floors over an open lobby."""
    F = .17; x0, x1, y0, y1 = -33, -12, 46, 62; L, h, n = 6.2, 3.7, 8; top = L + n * h
    with group("office"):
        flat(x0, x1, y0, y1, F + .02, "terrazzo")
        for x in (-32.2, -25.6, -19.4, -12.8): tube(x, y0 + .9, F, L, .38, .38, "render", 20, cap=False, kind="atlas"); 
        # lobby
        for a, b, c in ((x0 + .3, -24.3, 5), (-20.7, x1 - .3, 5)): window(a, b, F, L - .5, y0 + 2.2, c, 2, mat="black")
        window(-24.3, -20.7, F, 3.1, y0 + 2.6, 3, 1, .07, mat="black"); window(-24.3, -20.7, 3.1, L - .5, y0 + 2.2, 3, 1, mat="black"); window_side(y0 + 2.2, y1 - .3, F, L - .5, x0 + .3, 7, 2, mat="black"); window_side(y0 + 2.2, y1 - .3, F, L - .5, x1 - .3, 7, 2, mat="black", west=False)
        box(-25.4, -19.6, y0 - 3.2, y0 + 2.2, 3.3, 3.55, "bronze"); [box(x, x + .7, y0 - 2.2, y0 - 2.0, 3.27, 3.3, "lamp_warm", kind="vertex", keep=True) for x in (-24.4, -22.8, -21.2)]
        box(x0, x1, y1 - .3, y1, F, L, "concrete"); box(-30, -15, y1 - 5, y1 - 4.7, F, L - .4, "wood", skip="n"); [box(x, x + .05, y1 - 5.1, y1 - 5, F, L - .4, "bronze", **V) for x in np.arange(-30, -15, .5)]
        box(-24.6, -20.4, y1 - 8, y1 - 7.1, F, 1.1, "marble"); box(-24.7, -20.3, y1 - 8.1, y1 - 7, 1.1, 1.17, "white", skip="b")
        for cx in (-29.4, -15.4):
            with at(cx, 52, F): P.rbox(-1.3, 1.3, -.45, .45, 0, .42, "linen_blue", .05); P.rbox(-1.3, 1.3, .35, .55, .42, .85, "linen_blue", .05); tube(0, -1.4, 0, .35, .45, .45, "marble", 16); [P.rbox(q - .4, q + .4, -2.8, -2.0, 0, .42, "leather", .05) for q in (-.7, .7)]
        for x in np.arange(-31, -13, 3): box(x, x + 1.6, 51, 51.2, L - .56, L - .5, "lamp_warm", kind="vertex", keep=True)
        box(x0, x1, y0, y1, L - .5, L, "white", skip="t")
        # floors
        for k in range(n):
            z = L + k * h; terrace = k in (3, 4); a, b = x0, (x1 - 6.4 if terrace else x1)
            box(x0 - .35, x1 + .35, y0 - .35, y1, z - .30, z + .30, "white", skip="b"); flat(x0, x1, y0, y1 - .3, z + .31, "deck" if terrace else "carpet")
            window(a, b, z + .3, z + h - .3, y0 + .12, 7 if terrace else 10, 1, .05, mat="gunmetal", glass="glass_tower"); window_side(y0 + .12, y1, z + .3, z + h - .3, x0 + .12, 8, 1, .05, mat="gunmetal", glass="glass_tower"); window_side(y0 + .12, y1, z + .3, z + h - .3, b - .12, 8, 1, .05, mat="gunmetal", glass="glass_tower", west=False)
            box(x0 + .5, x1 - .5, y1 - 6, y1 - 5.8, z + .3, z + h - .3, "wood" if k % 3 == 0 else "white", skip="ntb"); box(a, b, y0 + .3, y1, z + h - .34, z + h - .30, "white", skip="tnews")
            for x in np.arange(a + 1, b - 1.6, 2.7):
                box(x, x + 1.7, y0 + 2, y0 + 2.16, z + h - .40, z + h - .35, "lamp_cool", kind="vertex", keep=True); box(x, x + 1.7, y0 + 5.4, y0 + 5.56, z + h - .40, z + h - .35, "lamp_cool", kind="vertex", keep=True)
                if (int(x) + k) % 4: box(x, x + 1.7, y0 + 1.7, y0 + 2.5, z + 1.0, z + 1.05, "oak", **V); [box(x + q, x + q + .55, y0 + 2.15, y0 + 2.18, z + 1.15, z + 1.5, "screen", kind="vertex", keep=True) for q in (.15, .95)]; [box(q - .02, q + .02, y0 + 1.8, y0 + 2.4, z + .3, z + 1, "black", **V) for q in (x + .08, x + 1.62)]
            # sun blades, denser towards the west
            for j, x in enumerate(np.arange(a + .7, b, 1.05)):
                if (j * 7 + k * 3) % 5 < 3: box(x - .04, x + .04, y0 - .34, y0 + .05, z + .3, z + h - .3, "bronze" if (j + k) % 3 else "white", skip="tb")
            if terrace:
                face([(b, y0 - .2, z + .3), (x1 + .2, y0 - .2, z + .3), (x1 + .2, y0 - .2, z + 1.4), (b, y0 - .2, z + 1.4)], "glass", kind="glass"); box(b, x1 + .25, y0 - .24, y0 - .16, z + 1.4, z + 1.45, "steel", **V)
                with at(b + 3, y0 + .8, z + .31): P.planter(4.8, .8, .5, "render", k)
        box(x0 - .35, x1 + .35, y0 - .35, y1, top - .3, top + .2, "white", skip="b"); flat(x0, x1, y0, y1, top + .22, "roof"); box(x0 + .2, x1 - .2, y0 + .2, y0 + .45, top + .2, top + 1.2, "white"); [box(a, a + .25, y0 + .45, y1, top + .2, top + 1.2, "white") for a in (x0 + .2, x1 - .45)]
        box(-28, -17, 52.5, 59, top + .2, top + 3.4, "cladding_dark"); [box(x, x + 2.2, 48.6, 51, top + .2, top + 1.7, "steel") for x in (-30.5, -27.4)]; [solar(x, 48, top + .2) for x in (-23.5, -20.6, -17.7)]
    put("tree_b", -16.5, 49, L + 3 * h + .5, 20, .5); put("man_stand", -14.4, 48, L + 3 * h + .31, 0); put("woman_b", -15.2, 47.4, L + 4 * h + .31, 320)
    put("man_suit", -22, 43.4, F, 185); put("woman_b", -23.2, 41, F, 10); put("man_kandura", -20, 40.6, F, 250); put("man_suit", -20.9, 40.5, F, 70); put("woman_a", -22.6, 55.3, F, 0); put("sitter", -29.4, 51.9, F, 0)
    r = np.random.default_rng(9)
    for k in range(n):
        for x in np.arange(-31.4, -13.6, 2.7):
            if r.random() < .34 and not (k in (3, 4) and x > -20): put(r.choice(["man_stand", "woman_b", "man_suit", "woman_a"]), x + .8, y0 + 3.1, L + k * h + .31, r.uniform(0, 360))
    with group("office"):  # flagpole at the forecourt
        tube(-9.6, 39.2, .15, 13.5, .09, .05, "steel", 8)


def warehouse():
    F = 1.15; x0, x1, y0, y1, H = 18, 70, 50, 78, 11.5; docks = [24 + k * 6.2 for k in range(6)]
    with group("logistics"):
        z = 4.9  # dock level wall with openings
        xs = [x0] + [q for d in docks for q in (d, d + 3.4)] + [60.4]
        for a, b in zip(xs[::2], xs[1::2]): box(a, b, y0, y0 + .4, .02, z, "concrete", skip="tb")
        for k, d in enumerate(docks):
            box(d, d + 3.4, y0, y0 + .4, .02, F, "concrete", skip="b"); box(d - .16, d, y0 - .5, y0, F - .3, z, "rubber"); box(d + 3.4, d + 3.56, y0 - .5, y0, F - .3, z, "rubber"); box(d - .16, d + 3.56, y0 - .6, y0, z - .25, z + .15, "rubber"); [box(q, q + .25, y0 - .2, y0, .6, 1.05, "rubber", **V) for q in (d + .2, d + 2.95)]
            if k in (1, 4): box(d, d + 3.4, y0 + .3, y0 + .4, z - .5, z, "shutter")
            else: box(d, d + 3.4, y0 + .3, y0 + .4, F, z, "shutter")
            with at(d + 1.7, y0 - .02, 5.35): box(-.32, .32, -.03, 0, 0, .5, "white", **V)
        box(x0, 60.4, y0, y0 + .4, z, 8.3, "cladding", skip="b"); box(x0, x1, y0 - .05, y0 + .4, 8.3, H, "cladding_dark", skip="b"); box(x0, x0 + .4, y0 + .4, y1, 0, 8.3, "cladding", skip="b"); box(x0, x0 + .4, y0 + .4, y1, 8.3, H, "cladding_dark", skip="b"); box(x1 - .4, x1, y0 + .4, y1, 0, H, "cladding", skip="b"); box(x0, x1, y1 - .4, y1, 0, H, "cladding", skip="b")
        box(x0 - .12, x1 + .12, y0 - .16, y0 + .5, H, H + .22, "steel", skip="b"); [box(a, b, y0 + .5, y1, H, H + .22, "steel", skip="b") for a, b in ((x0 - .12, x0 + .5), (x1 - .5, x1 + .12))]; box(x0, x1, y1 - .5, y1, H, H + .22, "steel", skip="b")
        flat(x0 + .4, x1 - .4, y0 + .5, y1 - .4, H - .02, "roof"); flat(x0 + .4, x1 - .4, y0 + .4, y1 - .4, F, "yard")
        for y in (55, 62, 69):
            for x in np.arange(21, 67, 5.2): box(x, x + 2.6, y, y + 1.1, H, H + .35, "white"); flat(x + .1, x + 2.5, y + .1, y + 1.0, H + .36, "lamp_soft")
        for y in (56.4, 58.6, 63.4, 65.6):
            for x in np.arange(42, 67, 2.75): solar(x, y, H)
        for x in (24, 31, 38): box(x, x + 2.4, 57.5, 59.8, H, H + 1.7, "steel"); tube(x + 1.2, 58.6, H + 1.7, H + 1.8, .8, .8, "black", 16)
        box(22, 60, y0 - 3.4, y0, 5.95, 6.15, "steel"); [rod((x, y0 - 3.3, 6.1), (x, y0, 8.2), .04, "gunmetal", 5) for x in np.arange(23, 60, 6.2)]; [box(x + 1.2, x + 2.2, y0 - 1.6, y0 - 1.4, 5.9, 5.95, "lamp_cool", kind="vertex", keep=True) for x in docks]
        # racking seen through the open doors
        for d in (docks[1], docks[4]):
            for y in (55, 59):
                for x in (d - 1, d + 1.7, d + 4.4): box(x - .05, x + .05, y, y + 1.1, F, 8, "violet", **V)
                for zz in (F + .1, F + 2, F + 3.9):
                    box(d - 1, d + 4.4, y, y + .1, zz - .1, zz, "hivis", **V)
                    for x in (d - .3, d + 1.0, d + 2.4, d + 3.7):
                        with at(x, y + .55, zz): P.pallet("carton" if (int(x * 3) + int(zz)) % 3 else "shrinkwrap", 3, int(x * 7 + zz))
            box(d, d + 3.4, 53, 53.2, 7.6, 7.7, "lamp_cool", kind="vertex", keep=True); box(d, d + 3.4, 57, 57.2, 7.6, 7.7, "lamp_cool", kind="vertex", keep=True)
        # offices at the corner
        box(60.4, x1, y0 - 3, y0, 0, .3, "concrete", skip="b"); flat(60.6, x1 - .2, y0 - 2.8, y0 + 6, .32, "terrazzo"); window(60.6, x1 - .2, .3, 3.6, y0 - 2.9, 6, 1, .07, mat="gunmetal"); box(60.4, x1, y0 - 3, y0 + .2, 3.6, 4.3, "white", skip="b"); window(60.6, x1 - .2, 4.3, 7.6, y0 - 2.9, 6, 1, .07, mat="gunmetal"); flat(60.6, x1 - .2, y0 - 2.8, y0 + 3, 4.31, "carpet"); box(60.4, x1, y0 - 3, y0 + .2, 7.6, 8.4, "white", skip="b"); box(60.6, x1 - .2, y0 + 3, y0 + 3.1, .3, 7.6, "wood", skip="n")
        window_side(y0 - 2.9, y0, .3, 3.6, 60.5, 2, 1, .07, mat="gunmetal"); window_side(y0 - 2.9, y0, 4.3, 7.6, 60.5, 2, 1, .07, mat="gunmetal"); window_side(y0 - 2.9, y0, .3, 3.6, x1 - .1, 2, 1, .07, mat="gunmetal", west=False); window_side(y0 - 2.9, y0, 4.3, 7.6, x1 - .1, 2, 1, .07, mat="gunmetal", west=False)
        for zz in (3.5, 7.5): [box(x, x + 1.2, y0 - 1, y0 - .85, zz, zz + .06, "lamp_cool", kind="vertex", keep=True) for x in (61.6, 64.6, 67.4)]
        for x in (61.8, 65): box(x, x + 1.6, y0 - 1.6, y0 - .8, 5.05, 5.1, "oak", **V); box(x + .4, x + 1.1, y0 - 1.1, y0 - 1.07, 5.2, 5.6, "screen", kind="vertex", keep=True)
        # yard: container stacks, markings
        for x, y, zz, m in ((75.5, 47, .02, "box_blue"), (75.5, 47, 2.64, "box_grey"), (75.5, 50, .02, "box_rust"), (75.5, 50, 2.64, "box_sand"), (75.5, 50, 5.26, "box_blue"), (75.5, 53, .02, "box_grey"), (75.5, 53, 2.64, "box_green"), (89, 50, .02, "box_sand"), (89, 50, 2.64, "box_blue"), (89, 47, .02, "box_grey")):
            with at(x + 6, y, zz): P.container(m)
        for d in docks: [flat(q - .06, q + .06, 36.5, 49.4, .035, "road_paint", kind="vertex") for q in (d - 1.35, d + 4.75)]
        box(12.2, 12.4, 36, 80, .15, 1.0, "render"); [box(x, x + .12, 35.4, 35.5, .15, 2.0, "gunmetal", **V) for x in np.arange(44, 100, 2.4)]; box(44, 100, 35.43, 35.47, 1.9, 1.96, "gunmetal", **V); box(44, 100, 35.43, 35.47, .5, .56, "gunmetal", **V)
    # Trucks stand with their backs to the docks, cabs towards the street.
    put("truck_blue", docks[0] + 1.7, 37.0, .02, 270); put("truck_grey", docks[2] + 1.7, 37.0, .02, 270); put("truck_sand", docks[5] + 1.7, 37.0, .02, 270); put("van", docks[4] + 1.7, 46.2, .02, 270); put("van", 64, 42, .02, 200)
    put("forklift", docks[1] + 1.8, 45.6, .02, 90); put("pallet_a", docks[1] + 1.8, 47.3, .16, 90)
    for x, y, p in ((docks[1] - .2, 44, "pallet_b"), (docks[1] - .2, 42.4, "pallet_c"), (docks[1] + 3.6, 42.2, "pallet_a"), (docks[3] + .6, 46, "pallet_b"), (docks[3] + 2.4, 46, "pallet_a"), (docks[3] + .6, 44.2, "pallet_c")): put(p, x, y, .02, (x * 13) % 8 - 4)
    for x, y, t in ((docks[1] + .4, 46.4, 90), (docks[3] + 1.6, 43, 200), (docks[4] - .6, 45, 80), (docks[1] + 3.4, 40.6, 330)): put("worker", x, y, .02, t)
    put("man_suit", 65, 43.8, .15, 30); put("man_kandura", 66, 44, .15, 280)


def around():
    """Neighbours: seen past the four businesses, never the subject."""
    r = np.random.default_rng(21); B = []
    # x, y, width, depth, height, style
    for x, y, w, d, h, s in ((-74, 80, 24, 16, 22, 2), (-46, 92, 18, 18, 33, 1), (-76, 116, 22, 20, 41, 0), (-20, 98, 20, 18, 18, 3), (-44, 122, 22, 20, 52, 0), (-16, 160, 24, 22, 44, 1), (20, 100, 22, 16, 15, 2), (16, 160, 20, 20, 52, 3), (48, 102, 28, 16, 18, 1), (52, 162, 24, 22, 37, 0), (82, 100, 22, 18, 26, 3), (84, 158, 24, 22, 48, 2), (112, 84, 20, 24, 30, 1), (114, 124, 22, 22, 44, 0), (112, 46, 20, 22, 22, 2), (112, 12, 20, 22, 15, 3), (-106, 46, 24, 22, 26, 3), (-106, 8, 22, 26, 18, 1), (-108, 84, 22, 22, 37, 0), (-110, 126, 22, 22, 48, 2), (146, 60, 20, 24, 37, 0), (150, 104, 24, 22, 52, 2), (-140, 60, 24, 26, 41, 0), (-140, 18, 24, 24, 22, 3), (146, 16, 22, 24, 26, 1)):
        B.append((x, y, w, d, h, s))
    with group("around"):
        for x, y, w, d, h, s in B:
            floors = int(h // 3.7); fh = h / floors; m = ("tower_glass", "tower_stone", "tower_white", "tower_grid")[s]
            box(x - w / 2, x + w / 2, y, y + d, 0, h, m, skip="tb", kind="atlas"); box(x - w / 2 - .5, x + w / 2 + .5, y - .5, y + d, 0, 5.2, "limestone", skip="b", kind="atlas"); flat(x - w / 2, x + w / 2, y, y + d, h, "roof")
            box(x - w / 2, x + w / 2, y, y + .4, h, h + 1.3, "white", skip="b"); [box(a, a + .4, y + .4, y + d, h, h + 1.3, "white", skip="b") for a in (x - w / 2, x + w / 2 - .4)]; box(x - w * .28, x + w * .28, y + d * .3, y + d * .8, h, h + r.uniform(3, 6), "concrete", skip="b"); [box(x - w * .4 + q * 3, x - w * .4 + q * 3 + 2, y + 1.6, y + 3.6, h, h + 1.6, "steel", skip="b") for q in range(3)]
            if s == 1:
                for k in range(2, floors, 1): box(x - w / 2 + 1, x - w / 2 + w * .36, y - 1.3, y, k * fh, k * fh + 1.1, "white", skip="n", kind="atlas"); box(x + w * .14, x + w / 2 - 1, y - 1.3, y, k * fh, k * fh + 1.1, "white", skip="n", kind="atlas")
            if s == 2: [box(q - .25, q + .25, y - .7, y, 5.2, h + 1.3, "white", skip="nb", kind="atlas") for q in np.linspace(x - w / 2 + .3, x + w / 2 - .3, 7)]
            if s == 3: [box(x - w / 2 - .5, x + w / 2 + .5, y - .6, y + d, k * fh - .3, k * fh + .35, "limestone", skip="nb", kind="atlas") for k in range(2, floors + 1)]
        # the elevated metro line behind the district
        for x in range(-150, 170, 22): box(x - .9, x + .9, 86.6, 88.4, 0, 8.6, "concrete", skip="tb"); box(x - 2.6, x + 2.6, 85.4, 89.6, 8.6, 9.6, "concrete")
        box(-160, 170, 84.6, 90.4, 9.6, 10.7, "white"); flat(-160, 170, 85, 90, 10.72, "gravel"); box(-160, 170, 84.5, 84.7, 10.7, 11.9, "white")
        flat(-190, 200, 98, 210, -.02, "sand"); flat(-190, -78, -80, 98, -.02, "sand"); flat(104, 200, -80, 98, -.02, "sand"); flat(-78, 104, -84, -46, -.01, "grass"); flat(-420, 430, -330, -84, -.03, "sand"); flat(-420, -190, -84, 330, -.03, "sand"); flat(200, 430, -84, 330, -.03, "sand"); [flat(x, x + 3, -84, -46, .0, "paving") for x in (-44, 0, 52)]; flat(-78, 104, -66, -63, .005, "paving")
        for x in range(-74, 102, 11): [put("palm_a" if (x // 11 + k) % 3 == 0 else "tree_a" if k else "tree_b", x + (k * 5) % 7, y, 0, x * 31 + k * 90, r.uniform(1.0, 1.5)) for k, y in enumerate((-55, -73)) if min(abs(x + (k * 5) % 7 - c) for c in (-42, 1.5, 53)) > 3]
        for x0, x1, y0, y1 in ((-190, -78, -26, -12), (104, 200, -26, -12), (-190, -78, 26, 35), (104, 200, 26, 35), (-6, 8, 98, 210), (-190, 200, 144, 154)): flat(x0, x1, y0, y1, 0, "asphalt")
    for k in range(60):
        x, y = r.uniform(-150, 160), r.choice([74, 80, 96, 142, 158]) + r.uniform(-2, 2)
        if -7 < x < 9 or (12 < x < 104 and y < 84) or (-36 < x < -6 and y < 80): continue
        put("tree_a" if k % 3 else "palm_a", x, y, 0, k * 40, r.uniform(1, 1.6))


def mosque():
    """A neighbourhood mosque on the western green."""
    m = "render"; prof = lambda R_, H_, n=12: [(R_ * math.cos(t) ** .85 * (1 + .10 * math.sin(2 * t)), H_ * math.sin(t)) for t in np.linspace(0, math.pi / 2, n)]
    def dome(x, y, z, R_, H_, mat="white"):
        grid([[(x + max(r_, .02) * math.cos(a), y + max(r_, .02) * math.sin(a), z + h_) for a in np.linspace(0, 2 * math.pi, 33)[:-1]] for r_, h_ in prof(R_, H_)], mat, close=True); tube(x, y, z + H_, z + H_ + R_ * .5, .06, .02, "bronze", 6)
    with group("around"):
        with at(-60, 46, 0):
            box(-9, 9, 0, 16, .3, 7.5, m, skip="b", kind="atlas"); [box(q - .12, q + .12, -.25, 0, .3, 7.5, "limestone", skip="nb", kind="atlas") for q in np.linspace(-9, 9, 8)]; box(-9.3, 9.3, -.4, 16, 7.5, 8.2, "limestone", skip="b", kind="atlas")
            [box(q - .6, q + .6, -.05, 0, 1.2, 5.6, "window_lit", skip="nb", kind="atlas") for q in np.linspace(-7.7, 7.7, 7)]
            tube(0, 8, 8.2, 10.4, 5.2, 5.2, m, 32, cap=False, kind="atlas"); dome(0, 8, 10.4, 5.5, 6.0); [dome(x, y, 8.2, 1.7, 2.0) for x in (-7, 7) for y in (2.2, 13.8)]
            for x in (-10.6,): box(x - 1.3, x + 1.3, 1, 3.6, .3, 14, m, skip="b", kind="atlas"); tube(x, 2.3, 14, 22, .95, .9, m, 16, cap=False, kind="atlas"); tube(x, 2.3, 14, 14.5, 1.7, 1.7, "limestone", 16); tube(x, 2.3, 22, 22.5, 1.35, 1.35, "limestone", 16); tube(x, 2.3, 22.5, 25, .6, .6, m, 12); dome(x, 2.3, 25, .8, 1.5)


def far():
    """The skyline on the horizon. It only exists in the surrounding picture."""
    r = np.random.default_rng(5); T = ("far_glass", "far_stone", "far_white", "far_grid"); K = dict(kind="far")
    def block(x, y, w, d, h, m):
        box(x - w / 2, x + w / 2, y - d / 2, y + d / 2, 0, h * .82, m, skip="b", **K); box(x - w * .36, x + w * .36, y - d * .36, y + d * .36, h * .82, h, m, skip="b", **K)
        if h > 170: box(x - 1, x + 1, y - 1, y + 1, h, h * 1.16, "far_white", skip="b", **K)
    with group("far"):
        for k in range(520):
            a = r.uniform(0, 2 * math.pi); q = 560 + 2400 * r.random() ** 1.3; x, y = 10 + q * math.sin(a), 30 + q * math.cos(a)
            if abs(x - 1) < 26: continue
            cluster = math.exp(-((math.degrees(a) - 20) / 26) ** 2) + .8 * math.exp(-((math.degrees(a) - 330) / 16) ** 2); h = r.uniform(18, 60) + (r.random() < .75) * cluster * r.uniform(60, 250) * min(1, q / 900); block(x, y, r.uniform(22, 44), r.uniform(20, 40), h, T[k % 4])
        bx, by = 760, 1750  # the tallest one: a tapering, stepped spire
        for k in range(26):
            z0, z1 = 520 * k / 26, 520 * (k + 1) / 26
            for w in range(3): R_ = 50 * max(.0, 1 - (k + w * .7) / 25) ** .85; c, s_ = math.cos(w * 2.094 + .5), math.sin(w * 2.094 + .5); tube(bx + c * R_ * .55, by + s_ * R_ * .55, z0, z1, max(2.5, R_ * .52), None, "far_glass", 12, **K)
            tube(bx, by, z0, z1, max(3, 24 * (1 - k / 27)), None, "far_glass", 12, **K)
        tube(bx, by, 520, 690, 3, .4, "far_white", 6, **K); flat(-9000, 9000, -9000, 9000, -.6, "far_ground", **K)


def signs():
    """Neutral words in raised letters; they make room for the visitor's own name."""
    return {"restaurant": ("RESTAURANT", -23, 2.86, 5.72 + .05, .95), "shop": ("BOUTIQUE", 18.5, 1.46 - .0, 8.79, .62), "salon": ("BEAUTY SALON", 33.5, 1.46, 8.79, .62), "office": ("TECHNOLOGY", -22.5, 46.15, 36.05, 1.25), "logistics": ("LOGISTICS", 39, 49.9, 9.1, 1.6)}


def build():
    library(); streets(); traffic(); restaurant(); retail(); tower(); warehouse(); around(); mosque(); far()
