// Framing for pages that lay the map out around their own content: one safe rectangle, used by the 3D and the 2D map.
// The outline of all seven emirates (or the places of one emirate) is measured and scaled to sit inside that rectangle.
// Scale and position are applied after the projection, so the country keeps its true proportions at every screen size.
import { GEO, MAINLAND_POINT, PLACES, SCENES, type LngLat } from "@/data/geo";

/** Pixels, measured from the top left of the map element. */
export interface SafeRect { x: number; y: number; w: number; h: number }

/** The page leaves at least this much above the rectangle for emirate labels (.hm-safe in styles.css). */
export const LABEL_ROOM = 44;

const LON0 = 54.0, LAT0 = 24.4;
const KX = 111.32 * Math.cos((LAT0 * Math.PI) / 180), KZ = 110.57;
type Pt = [number, number]; // km east, km south
const km = ([lon, lat]: LngLat): Pt => [(lon - LON0) * KX, -(lat - LAT0) * KZ];
const around = ([x, z]: Pt, r: number): Pt[] => [[x - r, z - r], [x + r, z - r], [x - r, z + r], [x + r, z + r]];

const cache = new Map<string, Pt[]>();
/** What has to be in view: the borders of every emirate, or every licensing location of one of them. */
function subject(name: string): Pt[] {
  let p = cache.get(name);
  if (!p) {
    p = MAINLAND_POINT[name]
      ? [...around(km(MAINLAND_POINT[name]), 3.5), ...PLACES.filter((x) => x.emirate === name).flatMap((x) => around(km(x.point), 1.5))]
      : GEO.emirates.flatMap((e) => e.rings.flatMap((r) => r.map(km)));
    cache.set(name, p);
  }
  return p;
}
const middle = (pts: Pt[]): Pt => {
  const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2];
};

/** Camera with a focal length in pixels and the screen position its target is moved to. */
export interface FitCam { x: number; z: number; dist: number; tilt: number; bearing: number; k: number; ox: number; oy: number }

/** Looking down steeply enough that the country reads as a map, with depth left for the mountains. */
const COUNTRY = { tilt: 61, bearing: -4, dist: 1150 };

export function fitCam(name: string, safe: SafeRect, normalK: number): FitCam {
  const pts = subject(name), [x, z] = middle(pts), one = !!MAINLAND_POINT[name];
  const tilt = one ? 40 : COUNTRY.tilt, bearing = one ? (SCENES[name]?.bearing ?? 0) / 2 : COUNTRY.bearing;
  const t = (tilt * Math.PI) / 180, b = (bearing * Math.PI) / 180;
  const measure = (dist: number) => {
    let l = Infinity, r = -Infinity, u = Infinity, d = -Infinity;
    for (const [px, pz] of pts) {
      const dx = px - x, dz = pz - z, right = dx * Math.cos(b) - dz * Math.sin(b), back = dx * Math.sin(b) + dz * Math.cos(b);
      const depth = Math.max(dist * 0.1, dist - back * Math.cos(t)), sx = right / depth, sy = (back * Math.sin(t)) / depth;
      l = Math.min(l, sx); r = Math.max(r, sx); u = Math.min(u, sy); d = Math.max(d, sy);
    }
    const k = Math.min(safe.w / (r - l), safe.h / (d - u));
    return { k, ox: safe.x + safe.w / 2 - ((l + r) / 2) * k, oy: safe.y + safe.h / 2 - ((u + d) / 2) * k };
  };
  let dist = COUNTRY.dist;
  // One emirate is seen through the normal lens; the country keeps one distance, so its shape never changes with the window.
  if (one) for (let i = 0; i < 4; i++) dist = Math.max(9, (dist * normalK) / measure(dist).k);
  return { x, z, dist, tilt, bearing, ...measure(dist) };
}

/** The same rectangle seen from straight above. `w` is the width of the whole map element in km. */
export function fitFlat(name: string, safe: SafeRect, width: number): { cx: number; cy: number; w: number } {
  const pts = subject(name), [cx, cy] = middle(pts);
  const bw = 2 * Math.max(...pts.map((p) => Math.abs(p[0] - cx))), bh = 2 * Math.max(...pts.map((p) => Math.abs(p[1] - cy)));
  return { cx, cy, w: width / Math.min(safe.w / bw, safe.h / bh, 14) };
}
