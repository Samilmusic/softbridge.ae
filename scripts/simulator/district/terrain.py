"""The Hajar mountains as they are: elevation tiles (Terrarium, zoom 12, about 34 m per sample) from the public
"Terrain Tiles" data set on AWS (Mapzen; SRTM and GMTED data courtesy of the U.S. Geological Survey).
`python terrain.py` downloads them to $DEM; the pictures then need no network."""
import math, os, subprocess, sys
import numpy as np

DEM = os.environ.get("DEM", "/tmp/dem"); XS, YS, STEP = range(2684, 2692), range(1738, 1757), 34.5


def fetch():
    from PIL import Image
    os.makedirs(DEM, exist_ok=True); rows = []
    for y in YS:
        row = []
        for x in XS:
            f = f"{DEM}/12_{x}_{y}.png"
            if not os.path.exists(f): subprocess.run(["curl", "-sf", "-o", f, f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/{x}/{y}.png"], check=True)
            a = np.asarray(Image.open(f).convert("RGB")).astype(np.float32); row.append(a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768)
        rows.append(np.hstack(row))
    np.save(DEM + "/uae.npy", np.vstack(rows))


def finer(a):
    """Twice the samples, with a smooth curve between them."""
    def one(a): p = np.pad(a, ((1, 2), (0, 0)), "edge"); m = (-p[:-3] + 9 * p[1:-2] + 9 * p[2:-1] - p[3:]) / 16; out = np.empty((a.shape[0] * 2, a.shape[1]), np.float32); out[::2] = a; out[1::2] = m; return out
    return one(one(a).T).T


def rough(shape, cell, rng):
    """Smooth noise of one size, -1 to 1."""
    h, w = shape; g = rng.uniform(-1, 1, (h // cell + 3, w // cell + 3)).astype(np.float32); y, x = np.arange(h) / cell, np.arange(w) / cell; i, j = y.astype(int), x.astype(int); fy, fx = y - i, x - j; fy, fx = (fy * fy * (3 - 2 * fy))[:, None], fx * fx * (3 - 2 * fx)
    return (g[i][:, j] * (1 - fx) + g[i][:, j + 1] * fx) * (1 - fy) + (g[i + 1][:, j] * (1 - fx) + g[i + 1][:, j + 1] * fx) * fy


def put(name, z, x0, y0, step, mat):
    """z[row = y, column = x] as one object of the far group."""
    import bpy, kit
    h, w = z.shape; X, Y = np.meshgrid(x0 + np.arange(w) * step, y0 + np.arange(h) * step); co = np.stack([X, Y, z], -1).astype(np.float32).reshape(-1, 3); i = np.arange(h * w).reshape(h, w); q = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); q = q[(z.ravel()[q] > -2).any(1)]
    me = bpy.data.meshes.new(name); me.vertices.add(len(co)); me.vertices.foreach_set("co", co.ravel()); me.loops.add(q.size); me.loops.foreach_set("vertex_index", q.ravel().astype(np.int32)); me.polygons.add(len(q)); me.polygons.foreach_set("loop_start", np.arange(0, q.size, 4, dtype=np.int32)); me.polygons.foreach_set("use_smooth", np.ones(len(q), bool)); me.materials.append(kit.MATS[mat]); me.update(calc_edges=True)
    bpy.context.scene.collection.objects.link(bpy.data.objects.new("far|" + name, me))


def crop(rows, cols, turn, base, seed):
    """turn: how to read the map so that the first row is nearest to the eye and columns run from left to right."""
    a = np.load(DEM + "/uae.npy")[rows[0]:rows[1], cols[0]:cols[1]]; a = np.maximum(turn(a), 0); a = finer(a); r = np.random.default_rng(seed); gy, gx = np.gradient(a, STEP / 2); slope = np.clip(np.hypot(gx, gy) / .55, 0, 1)
    n = (1 - np.abs(rough(a.shape, 9, r))) * 26 + (1 - np.abs(rough(a.shape, 4, r))) * 15 + rough(a.shape, 2, r) * 7 - 28; return a + n * slope - base


def climb(z, a, b, step, grade=.085):
    """The way a mountain road takes: the cheapest path that never gets steep, so it winds up in hairpins. (row, column) points."""
    import heapq
    h, w = z.shape; best = np.full(z.shape, np.inf); come = {}; best[a] = 0; q = [(0.0, a)]; N = [(i, j) for i in (-2, -1, 0, 1, 2) for j in (-2, -1, 0, 1, 2) if math.gcd(i, j) == 1]
    while q:
        c, p = heapq.heappop(q)
        if p == b: break
        if c > best[p]: continue
        for i, j in N:
            n = (p[0] + i, p[1] + j)
            if not (0 <= n[0] < h and 0 <= n[1] < w): continue
            d = math.hypot(i, j) * step; g = abs(float(z[n] - z[p])) / d; e = c + d * (1 + (g / grade) ** 3 * 3)
            if e < best[n]: best[n] = e; come[n] = p; heapq.heappush(q, (e, n))
    out = [b]
    while out[-1] != a: out.append(come[out[-1]])
    p = np.array(out[::-1], float)
    for _ in range(3): p = np.concatenate([p[:1], np.stack([p[:-1] * .75 + p[1:] * .25, p[:-1] * .25 + p[1:] * .75], 1).reshape(-1, 2), p[-1:]])
    return p


NEAR = []  # (x, y) of an eye that stands in the mountains


def ledges(z, seed, high, bite):
    """Hard and soft layers: cliffs with a shelf above each of them."""
    r = np.random.default_rng(seed); bend = rough(z.shape, 60, r) * 1.6 + rough(z.shape, 17, r) * .5; t = z / high + bend; f = t - np.floor(t); gy, gx = np.gradient(z); g = np.hypot(gx, gy); return z + bite * (np.clip(f * 3.2, 0, 1) - f) * np.clip(g / (np.percentile(g, 70) + 1e-6), 0, 1)


ROAD = []  # the road in scene coordinates, for cameras
def jebel_jais():
    """From the plain of Ras Al Khaimah towards the east, with the road that winds up. The range is drawn nearer than it is and a third higher."""
    import kit
    z = crop((1459 - 420, 1459 + 420), (401 + 28, 401 + 560), lambda a: a.T, 26, 3) * 1.35; near = np.clip(np.arange(z.shape[0]) / 60, 0, 1)[:, None]; z = z * near - 9 * (1 - near); s = STEP / 2; x0, y0 = -420 * STEP, 1500
    # the road, on a part of the map
    r0, c0, k = 60, 700, 2; part = z[r0:r0 + 460, c0:c0 + 460][::k, ::k]; low = tuple(int(q) for q in np.unravel_index(np.argmin(part[4:20] + np.abs(np.arange(230) - 120) * .5), (16, 230))); hi = np.unravel_index(np.argmax(part[90:170, 60:190]), (80, 130)); P = climb(part, (low[0] + 4, low[1]), (int(hi[0]) + 90, int(hi[1]) + 60), s * k)
    P = P * k + [r0, c0]; i, j = P[:, 0].astype(int), P[:, 1].astype(int); H = z[i, j].copy(); w = np.ones(41) / 41; H = np.convolve(np.pad(H, 20, "edge"), w, "valid"); X, Y = x0 + P[:, 1] * s, y0 + P[:, 0] * s
    lift, weight = np.zeros_like(z), np.zeros_like(z)
    for a, b, h in zip(P[:, 0], P[:, 1], H):  # cut and fill along it
        A, B = int(a), int(b); g = np.mgrid[A - 4:A + 6, B - 4:B + 6]; d = np.hypot(g[0] - a, g[1] - b); q = np.clip(1.6 - d / 2.6, 0, 1); m = q > weight[A - 4:A + 6, B - 4:B + 6]; weight[A - 4:A + 6, B - 4:B + 6][m] = q[m]; lift[A - 4:A + 6, B - 4:B + 6][m] = h
    z = ledges(z, 7, 34, 13) * (1 - weight) + lift * weight
    if NEAR:  # the part around an eye in the mountains, four times finer
        a, b = int((NEAR[1] - y0) / s), int((NEAR[0] - x0) / s); A, B = slice(max(0, a - 40), a + 260), slice(b - 150, b + 150); f, wf, lf = finer(finer(z[A, B])), finer(finer(weight[A, B])), finer(finer(lift[A, B])); q = np.random.default_rng(4); f = f + ((1 - np.abs(rough(f.shape, 7, q))) * 7 + rough(f.shape, 3, q) * 3 + rough(f.shape, 2, q) * 1.6 - 5) * np.clip(1 - wf * 1.6, 0, 1); f = ledges(f, 11, 9, 3.4) * (1 - np.clip(wf, 0, 1)) + f * np.clip(wf, 0, 1); put("near", f, x0 + B.start * s, y0 + A.start * s, s / 4, "jais_rock"); z = z.copy(); z[A.start + 2:A.stop - 2, B.start + 2:B.stop - 2] -= 60
    put("jais", z, x0, y0, s, "jais_rock")
    d = np.stack([np.gradient(X), np.gradient(Y)], 1); d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9; n = np.stack([-d[:, 1], d[:, 0]], 1); ROAD[:] = [(float(a), float(b), float(c)) for a, b, c in zip(X, Y, H)]
    from world import mesh
    import bpy; F = []
    for t in range(len(X) - 1):
        for l, r, m, up in ((-7.5, 7.5, "asphalt", 1.2), (-8.6, -7.5, "white", 2.1), (7.5, 8.6, "white", 2.1)): F.append((np.array([(X[t] + n[t, 0] * l, Y[t] + n[t, 1] * l, H[t] + up), (X[t] + n[t, 0] * r, Y[t] + n[t, 1] * r, H[t] + up), (X[t + 1] + n[t + 1, 0] * r, Y[t + 1] + n[t + 1, 1] * r, H[t + 1] + up), (X[t + 1] + n[t + 1, 0] * l, Y[t + 1] + n[t + 1, 1] * l, H[t + 1] + up)])[::-1], m, "far"))
        if t % 9 == 0: a, b, c = X[t] + n[t, 0] * 9, Y[t] + n[t, 1] * 9, H[t] + 10; F += [(np.array([(a - 1.2, b, c), (a + 1.2, b, c), (a, b, c + 2.4)]), "road_lamp", "far"), (np.array([(a, b - 1.2, c), (a, b + 1.2, c), (a, b, c + 2.4)]), "road_lamp", "far")]
    bpy.context.scene.collection.objects.link(mesh("far|road", F))


def hajar():
    """From the coast at Fujairah towards the west."""
    z = crop((4013 - 420, 4013 + 420), (1313 - 620, 1313 - 70), lambda a: a[::-1, ::-1].T, 22, 5) * 1.3; near = np.clip(np.arange(z.shape[0]) / 60, 0, 1)[:, None]; put("hajar", ledges(z * near - 9 * (1 - near), 9, 60, 14), -420 * STEP, 1500, STEP / 2, "hajar_rock")


if __name__ == "__main__": fetch()
