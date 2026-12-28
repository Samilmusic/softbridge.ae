"""The Earth of the homepage, rendered from satellite imagery with the camera that the markers are placed by.
Usage: python earth.py <unpacked npm package three-globe> base.png    writes the picture that is given to the photo step
       python earth.py                                                prints the numbers of src/components/desk/Globe.tsx"""
import sys
import numpy as np
from math import radians as R

W, H, RP, CX, CY = 2048, 1152, 931, 1024, 1000  # picture, radius of the globe and its centre
LON, LAT, TILT, ROLL, DIST = -10, 2, 7, 6, 12  # what the camera looks at; its height, roll and distance in globe radii
PLACES = dict(usa=(-79.0, 39.4), uk=(-0.9, 51.9), uae=(55.3, 24.1), singapore=(103.8, 1.35))  # inland, so that the whole dot stands on its country
K = np.sqrt(DIST * DIST - 1)


def ball(lo, la):
    return np.array([np.cos(R(la)) * np.cos(R(lo)), np.cos(R(la)) * np.sin(R(lo)), np.sin(R(la))])


def view():
    """Earth to camera: x right, y up, z towards the camera."""
    cam = np.array([0, -np.cos(R(TILT)), np.sin(R(TILT))]); up = np.array([0, np.sin(R(TILT)), np.cos(R(TILT))]); right = np.array([1.0, 0, 0])
    f = ball(LON, LAT); e = np.array([-np.sin(R(LON)), np.cos(R(LON)), 0]); c, s = np.cos(R(ROLL)), np.sin(R(ROLL))
    m = np.stack([right, up, cam], 0) @ (np.stack([right, up, cam], 1) @ np.stack([e, np.cross(f, e), f], 0))
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]]) @ m


def project(p, h=1.0):
    x, y, z = view() @ p * h
    return CX + x / (DIST - z) * K * RP, CY - y / (DIST - z) * K * RP


def route(a, b, lift, n=13):
    a, b = ball(*PLACES[a]), ball(*PLACES[b]); w = np.arccos(a @ b); t = np.linspace(0, 1, n)
    p = [project((np.sin((1 - i) * w) * a + np.sin(i * w) * b) / np.sin(w), 1 + lift * np.sin(np.pi * i)) for i in t]
    d = "M%d %d" % p[0]
    for i in range(n - 1):
        q, r, s, u = (np.array(p[j]) for j in (max(i - 1, 0), i, i + 1, min(i + 2, n - 1)))
        d += "C%d %d %d %d %d %d" % (*np.round(r + (s - q) / 6), *np.round(s - (u - r) / 6), *np.round(s))
    return d


def render(pkg, out, ss=2, sun=(-0.2, 0.75, 0.62), cloud=0.8, ambient=0.1):
    from PIL import Image
    from scipy.ndimage import map_coordinates
    lin = lambda x: np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)
    srgb = lambda x: np.where(x <= 0.0031308, x * 12.92, 1.055 * np.clip(x, 0, 9) ** (1 / 2.4) - 0.055)
    read = lambda f, m: np.asarray(Image.open(f"{pkg}/example/{f}").convert(m)).astype(np.float32) / 255
    rp = RP * ss; yy, xx = np.mgrid[: H * ss, : W * ss].astype(np.float32); xx += 0.5 - CX * ss; yy += 0.5 - CY * ss
    d = np.stack([xx / rp / K, -yy / rp / K, -np.ones_like(xx)], -1); d /= np.linalg.norm(d, axis=-1, keepdims=True)
    o = np.array([0, 0, DIST], np.float32); b = d @ o; disc = b * b - K * K
    P = o + (-b - np.sqrt(np.maximum(disc, 0)))[..., None] * d; L = P @ view()
    lo = np.degrees(np.arctan2(L[..., 1], L[..., 0])); la = np.degrees(np.arcsin(np.clip(L[..., 2], -1, 1)))

    def at(a, shift=0.0):
        h, w = a.shape[:2]; c = [(90 - la) / 180 * h - 0.5, ((lo + shift + 180) / 360 * w - 0.5) % w]
        one = lambda x: map_coordinates(x, c, order=1, mode="grid-wrap")
        return one(a) if a.ndim == 2 else np.stack([one(a[..., i]) for i in range(a.shape[2])], -1)

    sea = at(read("img/earth-water.png", "L")); gy, gx = np.gradient(read("img/earth-topology.png", "L"))
    relief = 1 + np.clip((at(gx) + at(gy)) * 6.3, -0.35, 0.35); sky = read("clouds/clouds.png", "RGBA")[..., 3]
    s = np.array(sun); s = s / np.linalg.norm(s); nl = P @ s; mu = np.clip(-(P * d).sum(-1), 0, 1); day = np.clip(nl, 0, 1) * (1 - ambient) + ambient
    ground = at(lin(read("img/earth-blue-marble.jpg", "RGB"))) * np.where(sea > 0.5, 1, relief)[..., None] * 1.9
    hv = s - d; hv /= np.linalg.norm(hv, axis=-1, keepdims=True); glint = np.clip((P * hv).sum(-1), 0, 1)
    x = ground * day[..., None] * (1 - 0.45 * np.clip(at(sky, 0.5), 0, 1)[..., None] * cloud)
    x += (sea * (0.16 * glint**90 + 0.10 * glint**14) * (nl > 0))[..., None] * np.array([1, 0.97, 0.9])
    a = np.clip(at(sky) * cloud * 1.05, 0, 1)[..., None]; x = x * (1 - a) + (day**0.9)[..., None] * np.array([0.93, 0.95, 0.98]) * a
    air = ((0.05 + 0.75 * (1 - mu) ** 3.2) * np.clip(nl * 1.3 + 0.25, 0, 1))[..., None]; x = x * (1 - air) + air * np.array([0.42, 0.66, 1.0])
    x = np.clip(srgb(np.clip((1 - np.exp(-x * 1.55)) / (1 - np.exp(-1.55)), 0, 1)), 0, 1)
    r = np.hypot(xx, yy) / rp; k = np.clip((1 - r) * rp + 0.5, 0, 1)[..., None]; halo = 0.35 * np.exp(-np.clip(r - 1, 0, 9) / 0.012)[..., None]
    page = np.array([250, 249, 254]) / 255 * (1 - halo) + halo * np.array([0.55, 0.75, 1.0])
    Image.fromarray(((np.where(disc[..., None] > 0, x, 0) * k + page * (1 - k)) * 255).astype(np.uint8)).resize((W, H), 1).save(out)


if __name__ == "__main__":
    if len(sys.argv) > 2:
        render(sys.argv[1], sys.argv[2])
    else:
        for n, p in PLACES.items():
            x, y = project(ball(*p)); print(n, round(x / W * 100, 2), round(y / H * 100, 2))
        print(route("uae", "usa", 0.13)); print(route("uae", "uk", 0.07))
