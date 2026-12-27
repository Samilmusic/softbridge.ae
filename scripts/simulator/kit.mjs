// Modelling kit for the Business Simulator. Everything is in metres; a "part" is [geometry, material name].
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { TessellateModifier } from "three/examples/jsm/modifiers/TessellateModifier.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
let seed = 7;
export const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
export const reseed = (n) => { seed = n; };

/* ---- geometry ---- */
export const box = (w, h, d, r = 0.012, s = 2) => { const m = Math.min(w, h, d) / 2; return r <= 0 || m < 0.004 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, s, Math.min(r, m * 0.98)); };
/** Box standing on y = 0. */
export const block = (w, h, d, r, s) => box(w, h, d, r, s).translate(0, h / 2, 0);
export const lathe = (pts, seg = 28) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(Math.max(0.0001, x), y)), seg);
/** Cylinder standing on y = 0 with softened edges. */
export const cyl = (r, h, seg = 28, e = Math.min(0.008, r * 0.3, h * 0.3), r2 = r) => lathe([[0, 0], [r - e, 0], [r, e], [r2, h - e], [r2 - e, h], [0, h]], seg);
export const rod = (r, a, b, seg = 8) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), seg, 1); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); };
export const taper = (r1, r2, a, b, seg = 10) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r2, r1, d.length(), seg, 1); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); };
export const tube = (pts, r, seg = 24, rs = 8, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, "catmullrom", 0.4), seg, r, rs, closed);
export const ball = (r, w = 18, h = 12) => new THREE.SphereGeometry(r, w, h);
const warp = (g, f) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = f(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, v[0], v[1], v[2]); } g.computeVertexNormals(); return g; };
export { warp };
const dense = (w, h, d, r, n = 6) => { const g = new RoundedBoxGeometry(w, h, d, n, Math.min(r, Math.min(w, h, d) * 0.499)); return g; };
/** Upholstery: soft corners and a crowned top. */
export const cushion = (w, h, d, puff = 0.025, r = 0.035) => {
  const g = new THREE.BoxGeometry(w, h, d, 10, 4, 10);
  const R = Math.min(r, h * 0.48, w * 0.45, d * 0.45), v = V(0, 0, 0), c = V(0, 0, 0);
  const o = warp(g, (x, y, z) => {
    // round the box, then crown it
    c.set(Math.sign(x) * Math.max(0, Math.min(Math.abs(x), w / 2 - R)), Math.sign(y) * Math.max(0, Math.min(Math.abs(y), h / 2 - R)), Math.sign(z) * Math.max(0, Math.min(Math.abs(z), d / 2 - R)));
    v.set(x, y, z).sub(c); if (v.lengthSq() > 1e-12) v.setLength(R); v.add(c);
    const k = (1 - (2 * v.x / w) ** 2) * (1 - (2 * v.z / d) ** 2);
    return [v.x, v.y + (y >= 0 ? puff : -puff * 0.2) * Math.max(0, k), v.z];
  });
  return weld(o);
};
export const weld = (g) => { g = g.clone(); g.deleteAttribute("uv"); g.deleteAttribute("normal"); g = mergeVertices(g, 1e-4); g.computeVertexNormals(); return g; };
/** Bend along x so the ends come forward by k * x². */
export const bend = (g, k) => warp(g, (x, y, z) => [x, y, z + k * x * x]);
export const arc = (r, t, h, a0, a1, seg = 40) => { // curved wall standing on y = 0
  const s = new THREE.Shape(); s.absarc(0, 0, r + t / 2, a0, a1, false); s.absarc(0, 0, r - t / 2, a1, a0, true); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1, curveSegments: seg }).rotateX(-Math.PI / 2);
};
/** Wall panel in the xy plane, bottom at y = 0, centred on x and z, with rectangular or arched openings. */
export const wall = (w, h, t, holes = []) => {
  const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(([x, y]) => new THREE.Vector2(x, y)));
  for (const o of holes) {
    const p = new THREE.Path(), x0 = o.x - o.w / 2, x1 = o.x + o.w / 2, y0 = Math.max(0.002, o.y), y1 = o.y + o.h;
    if (o.arch) { const r = o.w / 2; p.moveTo(x0, y0); p.lineTo(x0, y1 - r); p.absarc(o.x, y1 - r, r, Math.PI, 0, true); p.lineTo(x1, y0); } else { p.moveTo(x0, y0); p.lineTo(x0, y1); p.lineTo(x1, y1); p.lineTo(x1, y0); }
    p.closePath(); s.holes.push(p);
  }
  return tess(new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, -t / 2), 0.42);
};
export const extrude = (pts, depth, bevel = 0.01) => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 12 }).translate(0, 0, -depth / 2);
/** Splits long edges so the baked light has somewhere to live. */
export const tess = (g, max = 0.4) => { let o = new TessellateModifier(max, 7).modify(g); return o; };

/* ---- parts ---- */
const M4 = (x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), Array.isArray(s) ? V(...s) : V(s, s, s));
export const at = (parts, x, y, z, ry, s, rx, rz) => { const m = M4(x, y, z, ry, s, rx, rz); return parts.map(([g, mat, uv]) => { const c = g.clone(); if (!uv) boxUv(c); c.applyMatrix4(m); return [c, mat, true]; }); };
export const p = (g, mat, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) => at([[g, mat]], x, y, z, ry, 1, rx, rz)[0];
/** Texture coordinates in metres, projected from the closest axis, with the grain along the longest side. */
export function boxUv(g) {
  if (!g.attributes.normal) g.computeVertexNormals();
  g.computeBoundingBox(); const s = g.boundingBox.getSize(V(0, 0, 0)), P = g.attributes.position, N = g.attributes.normal, uv = new Float32Array(P.count * 2);
  const len = [s.x, s.y, s.z], j = rnd(0, 3), q = rnd(0, 3);
  for (let i = 0; i < P.count; i++) {
    const a = [Math.abs(N.getX(i)), Math.abs(N.getY(i)), Math.abs(N.getZ(i))], v = [P.getX(i), P.getY(i), P.getZ(i)];
    const k = a[0] > a[1] && a[0] > a[2] ? 0 : a[1] >= a[2] ? 1 : 2, r = [0, 1, 2].filter((n) => n !== k);
    const [u, w] = len[r[0]] >= len[r[1]] ? r : [r[1], r[0]];
    uv[i * 2] = v[u] + j; uv[i * 2 + 1] = v[w] + q;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

/* ---- furniture ---- */
export const diningChair = (fabric = "fabricLilac", wood = "walnut") => {
  const o = [];
  o.push([cushion(0.47, 0.085, 0.45, 0.018, 0.04).translate(0, 0.45, 0), fabric]);
  const back = cushion(0.46, 0.07, 0.36, 0.012, 0.034).rotateX(Math.PI / 2 - 0.16).translate(0, 0.685, -0.225);
  o.push([weld(bend(back, 0.42)), fabric]);
  for (const x of [-1, 1]) {
    o.push([taper(0.012, 0.019, V(x * 0.22, 0, 0.21), V(x * 0.185, 0.42, 0.17)), wood]);
    o.push([tube([V(x * 0.225, 0, -0.255), V(x * 0.2, 0.25, -0.205), V(x * 0.195, 0.45, -0.205), V(x * 0.19, 0.7, -0.262)], 0.0145, 12, 7), wood]);
    o.push([rod(0.011, V(x * 0.19, 0.4, 0.17), V(x * 0.195, 0.4, -0.2)), wood]);
  }
  o.push([rod(0.011, V(-0.19, 0.4, 0.17), V(0.19, 0.4, 0.17)), wood]);
  return o;
};
export const barStool = (fabric = "leather") => [
  [cushion(0.36, 0.07, 0.34, 0.012, 0.03).translate(0, 0.71, 0), fabric],
  [weld(bend(cushion(0.35, 0.05, 0.16, 0.006, 0.024).rotateX(Math.PI / 2 - 0.1).translate(0, 0.84, -0.17), 0.5)), fabric],
  ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => [taper(0.011, 0.013, V(x * 0.19, 0, z * 0.18), V(x * 0.14, 0.68, z * 0.13)), "black"]),
  [tube([V(-0.17, 0.25, -0.16), V(0.17, 0.25, -0.16), V(0.17, 0.25, 0.16), V(-0.17, 0.25, 0.16)], 0.009, 32, 6, true), "black"],
];
export const roundTable = (r = 0.45, top = "marble", h = 0.74) => [
  [lathe([[0, h - 0.028], [r - 0.03, h - 0.028], [r - 0.004, h - 0.012], [r, h - 0.005], [r - 0.004, h], [0, h]], 44), top],
  [lathe([[0, 0], [0.24, 0], [0.25, 0.008], [0.245, 0.018], [0.08, 0.035], [0.036, 0.07], [0.032, 0.4], [0.036, h - 0.09], [0.13, h - 0.03], [0, h - 0.028]], 28), "black"],
];
export const squareTable = (w = 0.7, d = 0.7, top = "walnut", h = 0.74) => [
  [block(w, 0.034, d, 0.01, 2).translate(0, h - 0.034, 0), top],
  [lathe([[0, 0], [0.22, 0], [0.23, 0.01], [0.05, 0.03], [0.03, 0.06], [0.03, h - 0.06], [0.12, h - 0.034], [0, h - 0.034]], 24), "black"],
];
export const setting = (seg = 22) => [ // plate, bowl, glass, cutlery, napkin, facing +z
  [lathe([[0, 0], [0.075, 0], [0.12, 0.011], [0.135, 0.016], [0.133, 0.019], [0.085, 0.007], [0, 0.006]], seg), "ceramic"],
  [lathe([[0, 0.02], [0.03, 0.02], [0.062, 0.035], [0.07, 0.052], [0.066, 0.052], [0.05, 0.034], [0, 0.028]], seg), "ceramicDark"],
  [lathe([[0, 0], [0.034, 0], [0.034, 0.003], [0.004, 0.008], [0.0035, 0.09], [0.022, 0.11], [0.038, 0.145], [0.034, 0.2], [0.031, 0.2], [0.034, 0.145], [0.015, 0.108], [0, 0.104]], 16).translate(0.13, 0, -0.14), "glass"],
  [block(0.014, 0.003, 0.19, 0.001).translate(0.165, 0, 0.01), "steel"], [block(0.022, 0.003, 0.18, 0.001).translate(-0.165, 0, 0.01), "steel"],
  [box(0.06, 0.012, 0.17, 0.005).translate(-0.205, 0.006, 0.01), "linen"],
];
export const bottle = (h = 0.3, r = 0.037, seg = 12) => lathe([[0, 0], [r, 0.003], [r, h * 0.58], [r * 0.9, h * 0.66], [r * 0.36, h * 0.77], [r * 0.34, h * 0.97], [r * 0.42, h * 0.975], [r * 0.4, h], [0, h]], seg);
export const vase = (h = 0.22, r = 0.05) => lathe([[0, 0], [r * 0.7, 0], [r, h * 0.35], [r * 0.85, h * 0.65], [r * 0.4, h * 0.9], [r * 0.5, h], [r * 0.4, h], [r * 0.3, h * 0.88], [0, h * 0.7]], 20);
export const pendant = (kind, drop, r = 0.17) => { // hangs from y = 0 down to -drop
  const o = [[rod(0.0035, V(0, 0, 0), V(0, -drop + r, 0), 5), "black"], [cyl(0.045, 0.02).translate(0, -0.02, 0), "black"]];
  if (kind === "globe") o.push([ball(r, 24, 16).translate(0, -drop, 0), "glow"], [cyl(0.035, 0.05).translate(0, -drop + r - 0.012, 0), "black"]);
  else o.push([lathe([[0.02, r * 0.95], [0.05, r * 0.93], [r * 0.6, r * 0.62], [r, 0], [r * 0.985, 0], [r * 0.58, r * 0.58], [0.02, r * 0.88]], 30).translate(0, -drop, 0), kind === "dome" ? "black" : kind], [ball(0.045, 14, 10).translate(0, -drop + 0.035, 0), "glow"]);
  return o;
};
/* plants */
const leaf = (l, w, curl = 0.35) => { const g = new THREE.PlaneGeometry(w, l, 2, 5).translate(0, l / 2, 0); return warp(g, (x, y, z) => { const t = y / l, k = Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.08)) ** 0.8; return [x * k, y * (1 - curl * t * 0.35), -Math.abs(x) * 0.35 * k + curl * l * t * t * 0.7]; }); };
export const pot = (r = 0.2, h = 0.38, mat = "ceramic") => [[lathe([[0, 0], [r * 0.72, 0], [r * 0.78, 0.01], [r, h - 0.02], [r, h], [r * 0.9, h], [r * 0.88, h - 0.05], [0, h - 0.05]], 28), mat], [cyl(r * 0.88, 0.01).translate(0, h - 0.055, 0), "soil"]];
export const olive = (h = 2.1, n = 460) => {
  const o = [], tips = [];
  const grow = (a, dir, len, r, d) => {
    const b = a.clone().addScaledVector(dir, len), m = a.clone().lerp(b, 0.5).add(V(rnd(-1, 1), 0, rnd(-1, 1)).multiplyScalar(len * 0.09));
    o.push([tube([a, m, b], r, 5, 6), "bark"]); if (d <= 1) tips.push([m, b]);
    if (d > 0) for (let i = 0, k = d === 3 ? 4 : 3; i < k; i++) { const q = (i / k) * 6.283 + rnd(0, 1); grow(b, dir.clone().multiplyScalar(0.7).add(V(Math.cos(q) * 0.62, rnd(0.1, 0.5), Math.sin(q) * 0.62)).normalize(), len * rnd(0.5, 0.68), r * 0.62, d - 1); }
  };
  grow(V(0, 0, 0), V(0.04, 1, 0.03).normalize(), h * 0.44, 0.026, 3);
  const ls = [], up = V(0, 1, 0);
  for (let i = 0; i < n; i++) { const [a, b] = tips[Math.floor(rnd(0, tips.length))], c = a.clone().lerp(b, rnd(0, 1.15)), g = leaf(rnd(0.07, 0.12), rnd(0.017, 0.026), 0.2); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, V(rnd(-1, 1), rnd(-0.4, 1), rnd(-1, 1)).normalize())); ls.push([g.translate(c.x, c.y, c.z), i % 3 ? "leafOlive" : "leafLight"]); }
  return [...o, ...ls];
};
export const broadleaf = (h = 1.1, n = 13, w = 0.2) => { // rubber plant / strelitzia feel
  const o = [];
  for (let i = 0; i < n; i++) { const a = i * 2.4, t = i / n, y = h * (0.12 + 0.6 * t), out = 0.34 - 0.2 * t, e = V(Math.cos(a) * out, y + 0.16, Math.sin(a) * out); o.push([tube([V(0, 0, 0), V(Math.cos(a) * out * 0.35, y * 0.7, Math.sin(a) * out * 0.35), e], 0.0065, 8, 5), "stem"]);
    const g = leaf(rnd(0.32, 0.46), w * rnd(0.8, 1.05), 0.55).rotateX(-0.5 + t * 0.35).rotateY(-a + Math.PI / 2 + Math.PI); g.rotateY(Math.PI); o.push([g.translate(e.x, e.y - 0.02, e.z), i % 3 ? "leaf" : "leafLight"]); }
  return o;
};
export const grass = (h = 0.5, n = 34) => Array.from({ length: n }, () => { const a = rnd(0, 6.28), g = leaf(h * rnd(0.7, 1.1), 0.02, rnd(0.3, 1.1)).rotateX(rnd(0, 0.3)).rotateY(a); return [g.translate(Math.sin(a) * 0.05, 0, Math.cos(a) * 0.05), "leaf"]; });
export const pampas = (h = 0.8, n = 9) => Array.from({ length: n }, () => { const a = rnd(0, 6.28), l = rnd(0.15, 0.3), e = V(Math.cos(a) * l, h * rnd(0.75, 1), Math.sin(a) * l), m = V(e.x * 0.35, h * 0.55, e.z * 0.35), d = e.clone().sub(m).normalize(); return [[tube([V(0, 0, 0), m, e], 0.003, 8, 4), "stem"], [lathe([[0, 0], [0.018, 0.04], [0.028, 0.12], [0.018, 0.24], [0, 0.32]], 8).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d)).translate(m.x + (e.x - m.x) * 0.7, m.y + (e.y - m.y) * 0.7, m.z + (e.z - m.z) * 0.7), "linen"]]; }).flat();
export const planter = (w, d, h, mat = "stone") => [[wallBox(w, h, d, 0.04), mat], [box(w - 0.09, 0.02, d - 0.09, 0).translate(0, h - 0.06, 0), "soil"]];
export const wallBox = (w, h, d, t) => { // open box
  const s = new THREE.Shape([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, y]) => new THREE.Vector2(x, y))); s.holes.push(new THREE.Path([[-w / 2 + t, -d / 2 + t], [-w / 2 + t, d / 2 - t], [w / 2 - t, d / 2 - t], [w / 2 - t, -d / 2 + t]].map(([x, y]) => new THREE.Vector2(x, y))));
  return tess(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2), 0.4);
};
/** Vertical ribs, for counters and slatted walls. Runs along x, faces +z. */
export const flutes = (w, h, r = 0.022, gap = 0.05) => { const n = Math.max(2, Math.round(w / gap)); return Array.from({ length: n }, (_, i) => new THREE.CylinderGeometry(r, r, h, 8, 1, true).translate(-w / 2 + (i + 0.5) * (w / n), h / 2, 0)); };
export const slats = (w, h, t = 0.03, d = 0.03, gap = 0.075) => { const n = Math.round(w / gap); return Array.from({ length: n }, (_, i) => box(t, h, d, 0.003, 1).translate(-w / 2 + (i + 0.5) * (w / n), h / 2, 0)); };

export const sofa = (w = 1.9, fabric = "fabricCream", d = 0.86) => {
  const n = Math.round(w / 0.75), cw = (w - 0.34) / n, o = [[block(w, 0.2, d, 0.03).translate(0, 0.1, 0), fabric]];
  for (let i = 0; i < n; i++) { const x = -w / 2 + 0.17 + cw * (i + 0.5); o.push([cushion(cw - 0.01, 0.17, d - 0.2, 0.02, 0.05).translate(x, 0.385, 0.09), fabric], [cushion(cw - 0.02, 0.18, 0.4, 0.03, 0.06).rotateX(Math.PI / 2 - 0.2).translate(x, 0.6, -d / 2 + 0.24), fabric]); }
  for (const s of [-1, 1]) o.push([box(0.17, 0.36, d, 0.06, 4).translate(s * (w / 2 - 0.085), 0.4, 0), fabric]);
  o.push([box(w, 0.44, 0.16, 0.06, 4).translate(0, 0.46, -d / 2 + 0.08), fabric]);
  for (const x of [-1, 1]) for (const z of [-1, 1]) o.push([cyl(0.018, 0.1).translate(x * (w / 2 - 0.1), 0, z * (d / 2 - 0.1)), "black"]);
  return o;
};
export const loungeChair = (fabric = "fabricLilac") => [
  [cushion(0.62, 0.16, 0.6, 0.02, 0.06).translate(0, 0.38, 0.03), fabric],
  [warp(arcShell(0.36, 0.1, 0.38, 0.05, Math.PI - 0.05), (x, y, z) => [x, y + 0.3 + Math.max(0, -z) * 0.35, z]), fabric],
  ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => [taper(0.012, 0.018, V(x * 0.27, 0, z * 0.25), V(x * 0.22, 0.32, z * 0.2)), "walnut"]),
];
const arcShell = (r, t, h, a0, a1) => arc(r, t, h, a0, a1, 22);

export const monitor = (w = 0.62, h = 0.36, scr = "screenA") => [
  [box(w, h, 0.018, 0.008).translate(0, 0.14 + h / 2, 0), "black"], [quad(w - 0.018, h - 0.018, scr).translate(0, 0.14 + h / 2, 0.0102), scr, true],
  [box(0.04, 0.24, 0.012, 0.004).translate(0, 0.13, -0.022), "steel"], [block(0.2, 0.008, 0.16, 0.003).translate(0, 0, -0.02), "steel"],
];
/** Picture surface with its own 0..1 coordinates. */
export const quad = (w, h) => new THREE.PlaneGeometry(w, h, 2, 2);
export const laptop = (scr = "screenB") => [[block(0.32, 0.014, 0.22, 0.005), "steel"], [box(0.29, 0.002, 0.1, 0).translate(0, 0.0145, -0.03), "black"], ...at([[box(0.32, 0.21, 0.007, 0.003), "steel"], [quad(0.3, 0.19).translate(0, 0, 0.0042), scr, true]], 0, 0.115, -0.142, 0, 1, -0.28)];
export const books = (n = 7, h = 0.24) => { let x = 0; return Array.from({ length: n }, (_, i) => { const w = rnd(0.018, 0.045), hh = h * rnd(0.78, 1), g = block(w, hh, 0.17, 0.002, 1).translate(x + w / 2, 0, 0); x += w + 0.002; return [g, ["fabricLilac", "linen", "ceramicDark", "violet", "plaster"][(i * 3 + n) % 5]]; }); };
export const officeChair = (fabric = "fabricGrey") => {
  const o = [[cushion(0.5, 0.075, 0.48, 0.014, 0.035).translate(0, 0.475, 0), fabric], [weld(bend(cushion(0.46, 0.045, 0.56, 0.01, 0.022).rotateX(Math.PI / 2 - 0.13).translate(0, 0.84, -0.25), 0.45)), fabric]];
  o.push([tube([V(0, 0.42, -0.05), V(0, 0.44, -0.25), V(0, 0.6, -0.31), V(0, 0.8, -0.3)], 0.017, 14, 8), "black"], [cyl(0.026, 0.3).translate(0, 0.12, 0), "steel"], [cyl(0.05, 0.05).translate(0, 0.09, 0), "black"], [block(0.2, 0.04, 0.24, 0.01).translate(0, 0.4, 0), "black"]);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283 + 0.3; o.push([taper(0.013, 0.02, V(Math.cos(a) * 0.3, 0.075, Math.sin(a) * 0.3), V(0, 0.115, 0), 7), "black"], [new THREE.CylinderGeometry(0.028, 0.028, 0.04, 12).rotateX(Math.PI / 2).rotateY(-a).translate(Math.cos(a) * 0.3, 0.028, Math.sin(a) * 0.3), "black"]); }
  for (const s of [-1, 1]) o.push([tube([V(s * 0.2, 0.44, 0), V(s * 0.3, 0.46, 0), V(s * 0.31, 0.64, 0)], 0.012, 10, 6), "black"], [box(0.07, 0.025, 0.25, 0.012).translate(s * 0.31, 0.655, 0.02), "black"]);
  return o;
};
export const desk = (w = 1.5, d = 0.75, top = "oak") => [
  [block(w, 0.028, d, 0.008).translate(0, 0.712, 0), top],
  ...[-1, 1].flatMap((s) => [[tube([V(s * (w / 2 - 0.09), 0, d / 2 - 0.06), V(s * (w / 2 - 0.12), 0.69, d / 2 - 0.12)], 0.017, 1, 8), "white"], [tube([V(s * (w / 2 - 0.09), 0, -d / 2 + 0.06), V(s * (w / 2 - 0.12), 0.69, -d / 2 + 0.12)], 0.017, 1, 8), "white"], [box(0.03, 0.03, d - 0.2, 0.004).translate(s * (w / 2 - 0.12), 0.695, 0), "white"]]),
];
export const keyboard = () => [[block(0.42, 0.012, 0.13, 0.005), "white"], ...[-0.036, -0.012, 0.012, 0.036].map((z) => [box(0.395, 0.006, 0.019, 0.002, 1).translate(0, 0.014, z), "linen"]), [warp(ball(0.032, 12, 8), (x, y, z) => [x, Math.max(0, y) * 0.8, z * 1.6]).translate(0.29, 0, 0), "white"]];
export const mug = () => [[lathe([[0, 0], [0.035, 0], [0.04, 0.005], [0.04, 0.09], [0.036, 0.09], [0.035, 0.012], [0, 0.01]], 16), "ceramic"], [new THREE.TorusGeometry(0.024, 0.005, 6, 12, Math.PI).rotateZ(-Math.PI / 2).translate(0.04, 0.046, 0), "ceramic"]];
export const frame = (w, h, art = "artA") => [[box(w, h, 0.03, 0.004).translate(0, 0, 0.015), "walnut"], [quad(w - 0.05, h - 0.05).translate(0, 0, 0.0315), art, true]];
export const carton = (w, h, d) => [[block(w, h, d, 0.004, 1), "cardboard"], [box(0.05, 0.002, d + 0.002, 0).translate(0, h, 0), "tape"], [box(0.05, h * 0.3, 0.002, 0).translate(0, h * 0.85, d / 2), "tape"], [box(w * 0.34, h * 0.26, 0.002, 0).translate(-w * 0.22, h * 0.4, d / 2 + 0.001), "white"]];
export const pallet = () => [...[-0.5, -0.25, 0, 0.25, 0.5].map((x) => [box(0.12, 0.02, 0.98, 0.002, 1).translate(x, 0.134, 0), "pine"]), ...[-0.42, 0, 0.42].flatMap((z) => [[box(1.12, 0.018, 0.1, 0.002, 1).translate(0, 0.009, z), "pine"], ...[-0.5, 0, 0.5].map((x) => [box(0.12, 0.1, 0.1, 0.002, 1).translate(x, 0.07, z), "pine"])])];
export const loaded = (kind = 0) => { // pallet with goods
  const o = pallet(), y0 = 0.146;
  if (kind === 0) { for (let l = 0; l < 3; l++) for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) o.push(...at(carton(0.52, 0.32, 0.46), (i - 0.5) * 0.53, y0 + l * 0.322, (k - 0.5) * 0.47, k ? 0 : Math.PI)); }
  else if (kind === 1) { for (let l = 0; l < 4; l++) for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) if (!(l === 3 && i === 2)) o.push(...at(carton(0.35, 0.23, 0.46), (i - 1) * 0.36, y0 + l * 0.232, (k - 0.5) * 0.47, k ? 0 : Math.PI)); }
  else if (kind === 2) { o.push([block(1.06, 0.92, 0.92, 0.05, 3).translate(0, y0, 0), "wrap"]); for (let l = 1; l < 5; l++) o.push([box(1.068, 0.006, 0.928, 0).translate(0, y0 + l * 0.18, 0), "linen"]); }
  else for (const [x, z] of [[-0.27, -0.23], [0.27, -0.23], [-0.27, 0.23], [0.27, 0.23]]) o.push([lathe([[0, 0], [0.21, 0], [0.22, 0.02], [0.21, 0.26], [0.225, 0.28], [0.21, 0.3], [0.21, 0.56], [0.225, 0.58], [0.21, 0.6], [0.21, 0.82], [0.2, 0.84], [0, 0.83]], 24).translate(x, y0, z), "violet"]);
  return o;
};
export const blob = (w, d) => [[new THREE.PlaneGeometry(w, d, 1, 1).rotateX(-Math.PI / 2).translate(0, 0.006, 0), "contact", true]];
