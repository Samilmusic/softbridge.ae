// The rooms of the Business Simulator. Origin: middle of the floor; x right, z towards the visitor.
// A room is a list of pieces. layer 0 shell, 1 main fixtures, 2 furniture, 3 light and finishing touches.
// mode: how the piece arrives (up = rises from the platform, down = is lowered in, grow = scales up).
// tag: shown only for some answers, for example "v3" = three visas or more, "uae" / "abroad" = who the customers are.
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import * as THREE from "three";
import * as K from "./kit.mjs";
const { V, p, at, box, block, cyl, rod, tube, ball, lathe, wall, quad, rnd, tess } = K;

export class Room {
  constructor(name, w, d, floor) { this.name = name; this.w = w; this.d = d; this.floor = floor; this.pieces = []; this.lamps = []; K.reseed(11); }
  add(layer, mode, tag, ...groups) { this.pieces.push({ layer, mode, tag: tag || "", parts: groups.flat() }); }
  lamp(x, y, z, power = 1, c = [1, 0.72, 0.46]) { this.lamps.push({ p: [x, y, z], c: c.map((v) => v * power) }); }
}
const one = (g, mat, uv) => [[g, mat, uv]];
const glazed = (w, h, t, bars = 1, mat = "black") => { // window with frame, sill at y = 0
  const o = [[box(w, 0.05, t, 0.004).translate(0, 0.025, 0), mat], [box(w, 0.05, t, 0.004).translate(0, h - 0.025, 0), mat], [box(w - 0.02, h - 0.02, 0.012, 0).translate(0, h / 2, 0), "pane"]];
  for (let i = 0; i <= bars + 1; i++) o.push([box(0.05, h, t, 0.004).translate(-w / 2 + 0.025 + (i * (w - 0.05)) / (bars + 1), h / 2, 0), mat]);
  return o;
};
const plinth = (r) => { const { w, d } = r; return [
  p(tess(block(w + 0.36, 0.14, d + 0.36, 0.02), 0.5), "stone", 0, -0.158, 0), p(block(w + 0.42, 0.018, d + 0.42, 0), "stripViolet", 0, -0.176, 0)]; };

/* ------------------------------------------------------------------ restaurant */
export function restaurant() {
  const r = new Room("restaurant", 11, 7.6, "oak"), W = 5.5, D = 3.8, H = 3.35;
  const arches = [-4.1, -2.35, -0.6].map((x) => ({ x, y: 0.5, w: 1.3, h: 2.25, arch: true }));
  r.add(0, "up", "", plinth(r));
  r.add(0, "up", "", at([[wall(11.18, H, 0.18, arches), "plaster"]], 0, 0, -D),
    ...arches.map((a) => at([[box(1.3, 0.05, 0.3, 0.008).translate(0, 0, 0.05), "stone"], [new THREE.ShapeGeometry(archShape(1.3, 2.25), 16), "pane", true], [box(0.035, 2.22, 0.05, 0.004).translate(0, 1.11, 0), "black"], [box(1.28, 0.035, 0.05, 0.004).translate(0, 1.42, 0), "black"], ...archRim(1.3, 2.25)], a.x, 0.5, -D)));
  r.add(0, "up", "", at([[wall(7.6, H, 0.18, []), "plaster"]], -W, 0, 0, Math.PI / 2), at(K.slats(6.6, 1.05, 0.028, 0.03, 0.062).map((g) => [g, "walnut"]), -W + 0.12, 0, 0.3, Math.PI / 2), one(box(0.06, 0.04, 6.7, 0.006).translate(-W + 0.12, 1.07, 0.3), "walnut"));
  // Open kitchen along the back right
  const kx = 2.9;
  r.add(1, "up", "", at([[tess(block(4.6, 2.05, 0.05, 0), 0.35), "tile"]], kx, 0.9, -D + 0.115));
  r.add(1, "up", "", at([ // cooking line
    [block(4.5, 0.86, 0.72, 0.01), "steel"], [block(4.54, 0.04, 0.76, 0.006).translate(0, 0.86, 0), "steelBright"],
    ...[-1.7, -0.95, -0.2].map((x) => [box(0.68, 0.5, 0.02, 0.01).translate(x, 0.42, 0.365), "steelBright"]), ...[-1.7, -0.95, -0.2].map((x) => [rod(0.011, V(x - 0.25, 0.64, 0.4), V(x + 0.25, 0.64, 0.4)), "steelBright"]),
    [block(1.35, 0.05, 0.58, 0.006).translate(-1.2, 0.9, 0), "black"], ...[-1.55, -1.2, -0.85].flatMap((x) => [-0.14, 0.15].map((z) => [new THREE.TorusGeometry(0.085, 0.009, 6, 20).rotateX(Math.PI / 2).translate(x, 0.96, z), "black"])),
    [lathe([[0, 0], [0.13, 0], [0.14, 0.01], [0.14, 0.16], [0.134, 0.16], [0.13, 0.015], [0, 0.012]], 26).translate(-1.55, 0.97, -0.14), "steelBright"], [lathe([[0, 0], [0.1, 0], [0.15, 0.045], [0.145, 0.045], [0.1, 0.008], [0, 0.008]], 26).translate(-0.85, 0.97, 0.15), "black"], [rod(0.009, V(-0.72, 1.01, 0.18), V(-0.45, 1.05, 0.3)), "black"],
    [block(0.62, 0.62, 0.5, 0.02).translate(1.75, 0.9, -0.05), "steelBright"], [box(0.42, 0.3, 0.01, 0.01).translate(1.72, 1.25, 0.205), "screenOven"],
    [lathe([[0, 0], [0.11, 0], [0.16, 0.09], [0.155, 0.09], [0.1, 0.01], [0, 0.01]], 24).translate(0.4, 0.9, 0.05), "ceramic"], [ball(0.05).translate(0.37, 0.98, 0.04), "fruit"], [ball(0.05).translate(0.45, 0.98, 0.09), "fruit"], [ball(0.05).translate(0.42, 0.99, -0.01), "leafLight"],
    [box(0.45, 0.03, 0.3, 0.008).translate(0.95, 0.915, 0.08), "oak"], [ball(0.04).translate(1.02, 0.96, 0.08), "tomato"], [ball(0.04).translate(0.92, 0.96, 0.03), "tomato"]], kx, 0, -D + 0.5));
  r.add(1, "down", "", at([ // hood and shelf
    [K.extrude([[-0.36, 0], [0.4, 0], [0.4, 0.1], [0.05, 0.42], [-0.36, 0.42]], 1.8, 0.006).rotateY(-Math.PI / 2), "steelBright"], [box(0.5, 0.75, 0.42, 0.006).translate(0, 0.78, -0.12), "steelBright"], [box(1.5, 0.012, 0.09, 0).translate(0, -0.005, 0.12), "glowSoft"]], kx - 1.2, 2.0, -D + 0.5),
    at([[box(2.1, 0.035, 0.28, 0.004), "walnut"], ...Array.from({ length: 13 }, (_, i) => [i % 3 === 1 ? K.vase(0.16, 0.05).translate(-0.95 + i * 0.158, 0.018, 0) : lathe([[0, 0], [0.045, 0], [0.055, 0.02], [0.055, 0.12], [0.05, 0.13], [0, 0.13]], 16).translate(-0.95 + i * 0.158, 0.018, 0), i % 3 === 1 ? "ceramicDark" : i % 2 ? "ceramic" : "linen"])], kx + 1.15, 1.85, -D + 0.28));
  // Pass and chef's counter
  r.add(1, "up", "", at([
    [tess(block(4.9, 1.0, 0.5, 0.01), 0.3), "greenDark"], ...K.flutes(4.88, 0.98, 0.021, 0.048).map((g) => [g.translate(0, 0.01, 0.255), "greenDark"]), [box(5.1, 0.05, 0.78, 0.012).translate(0, 1.03, 0.06), "marble"], [box(4.9, 0.09, 0.42, 0).translate(0, 0.045, 0.02), "black"]], kx - 0.1, 0, -D + 2.0));
  r.add(1, "down", "", at([ // heat lamp gantry over the pass
    [box(4.6, 0.03, 0.32, 0.004), "black"], [rod(0.014, V(-2.2, 0, 0), V(-2.2, 1.0, 0)), "black"], [rod(0.014, V(2.2, 0, 0), V(2.2, 1.0, 0)), "black"], [box(4.4, 0.01, 0.05, 0).translate(0, -0.02, 0), "glowSoft"],
    ...Array.from({ length: 26 }, (_, i) => [lathe([[0, 0], [0.03, 0], [0.004, 0.01], [0.004, 0.08], [0.03, 0.12], [0.034, 0.17], [0.031, 0.17], [0, 0.11]], 10).rotateX(Math.PI).translate(-2.1 + i * 0.168, -0.02, i % 2 ? 0.07 : -0.07), "glass"])], kx - 0.1, 2.12, -D + 2.0));
  for (const x of [1.2, 1.95, 2.7, 3.45, 4.2]) r.add(2, "down", "", at(K.barStool("leather"), x + 0.1, 0, -D + 2.72, Math.PI + rnd(-0.25, 0.25)));
  r.add(2, "down", "", ...[1.3, 2.05, 2.8, 3.55, 4.3].map((x) => at(K.setting(18), x, 1.056, -D + 2.2)));
  // Banquette with channel tufting along the left wall
  const bl = 6.2, ch = 26;
  r.add(1, "up", "", at([[tess(block(bl, 0.33, 0.56, 0.02), 0.4), "walnut"], ...Array.from({ length: ch }, (_, i) => [K.weld(box(bl / ch - 0.004, 0.62, 0.13, 0.055, 4)).translate(-bl / 2 + (i + 0.5) * (bl / ch), 0.76, -0.24), "fabricLilac"]), ...Array.from({ length: 4 }, (_, i) => [K.cushion(bl / 4 - 0.01, 0.13, 0.6, 0.012, 0.045).translate(-bl / 2 + (i + 0.5) * (bl / 4), 0.395, 0.04), "fabricLilac"])], -W + 0.52, 0, 0.45, Math.PI / 2));
  const two = (x, z, l, tag = "") => { r.add(2, "down", tag, at(K.squareTable(0.66, 0.66, "walnut"), x, 0, z), at(K.setting(), x - 0.17, 0.742, z, Math.PI / 2 + Math.PI), at(K.setting(), x + 0.17, 0.742, z, Math.PI / 2), at(candle(), x, 0.742, z + 0.2)); r.add(2, "down", tag, at(K.diningChair("fabricCream"), x + 0.72, 0, z, -Math.PI / 2 + rnd(-0.12, 0.12))); };
  for (const z of [-1.95, -0.35, 1.25, 2.85]) two(-W + 1.42, z);
  // Round tables
  const round = (x, z, n, tag, a0 = 0.4) => { r.add(2, "down", tag, at(K.roundTable(0.56, "marble"), x, 0, z), at(flowers(), x, 0.742, z), ...Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * 6.283; return at(K.setting(), x + Math.cos(a) * 0.36, 0.742, z + Math.sin(a) * 0.36, Math.PI / 2 - a); }));
    for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 6.283; r.add(2, "down", tag, at(K.diningChair(i % 2 ? "fabricLilac" : "fabricLilac"), x + Math.cos(a) * 0.92, 0, z + Math.sin(a) * 0.92, -Math.PI / 2 - a)); } };
  round(-1.35, -0.95, 4, ""); round(-0.95, 1.95, 4, "", 0.9); round(1.75, 1.35, 4, "", 0.2);
  // Host stand and olive trees
  r.add(2, "up", "", at([[tess(block(0.9, 1.08, 0.42, 0.03), 0.3), "walnut"], ...K.flutes(0.84, 1.0, 0.018, 0.042).map((g) => [g.translate(0, 0.04, 0.215), "walnut"]), [box(0.98, 0.035, 0.5, 0.01).translate(0, 1.1, 0), "marble"], ...at(K.laptop("screenB"), 0.1, 1.118, 0, Math.PI), ...at(tableLamp(), -0.34, 1.118, 0.05)], 4.35, 0, 1.0, -0.5));
  r.add(3, "grow", "", at(K.pot(0.3, 0.5, "stone"), 4.85, 0, 3.05), at(K.olive(2.3), 4.85, 0.45, 3.05));
  r.add(3, "grow", "", at(K.pot(0.24, 0.42, "ceramicDark"), 0.12, 0, -3.3), at(K.broadleaf(1.15, 14, 0.2), 0.12, 0.36, -3.3));
  r.add(3, "up", "", at([...K.planter(3.0, 0.36, 0.5, "stone"), ...Array.from({ length: 16 }, (_, i) => at(K.grass(rnd(0.32, 0.5), 20), -1.4 + i * 0.187, 0.42, rnd(-0.06, 0.06))).flat()], 2.35, 0, 3.45));
  // Timber canopy with pendants
  const beams = [[box(8.2, 0.09, 0.07, 0.004).translate(0, 0, -1.6), "black"], [box(8.2, 0.09, 0.07, 0.004).translate(0, 0, 1.6), "black"], ...Array.from({ length: 21 }, (_, i) => [box(0.045, 0.12, 3.6, 0.004).translate(-4 + i * 0.4, 0.1, 0), "walnut"])];
  r.add(3, "down", "", at(beams, -1.2, H - 0.12, 0.3), one(rod(0.03, V(2.85, 0, 1.9), V(2.85, H - 0.1, 1.9)), "black"), one(box(0.07, 0.09, 5.7, 0.004).translate(-5.25, H - 0.12, -0.9), "black"), one(box(0.07, 0.09, 3.8, 0.004).translate(2.85, H - 0.12, -1.9), "black"));
  const pend = (x, z, k, d, s) => { r.add(3, "down", "", at(K.pendant(k, d, s), x, H - 0.1, z)); r.lamp(x, H - 0.1 - d - (k === "globe" ? 0 : 0.05), z, k === "globe" ? 1.5 : 1.3); };
  pend(-1.35, -0.95, "linen", 1.25, 0.3); pend(-0.95, 1.95, "linen", 1.25, 0.3); pend(1.75, 1.35, "linen", 1.25, 0.3);
  for (const z of [-1.95, -0.35, 1.25]) pend(-W + 1.3, z, "globe", 1.2, 0.1);
  r.lamp(1.2, 2.0, -1.75, 0.7); r.lamp(2.8, 2.0, -1.75, 0.7); r.lamp(4.4, 2.0, -1.75, 0.7); r.lamp(1.7, 1.92, -3.2, 0.9);
  r.add(3, "grow", "", at(K.frame(0.95, 1.25, "artA"), -W + 0.1, 1.45, -1.4, Math.PI / 2).map((x) => x), at(K.frame(0.7, 0.7, "artB"), -W + 0.1, 1.95, 0.05, Math.PI / 2), at(K.frame(0.95, 1.25, "artC"), -W + 0.1, 1.75, 1.6, Math.PI / 2));
  return r;
}
const archShape = (w, h) => { const s = new THREE.Shape(), q = w / 2; s.moveTo(-q, 0); s.lineTo(-q, h - q); s.absarc(0, h - q, q, Math.PI, 0, true); s.lineTo(q, 0); s.closePath(); return s; };
const archRim = (w, h, mat = "black", t = 0.022) => { const q = w / 2 - 0.02, pts = [V(-q, 0, 0)]; for (let i = 0; i <= 16; i++) { const a = Math.PI - (i / 16) * Math.PI; pts.push(V(Math.cos(a) * q, h - w / 2 + Math.sin(a) * q, 0)); } pts.push(V(q, 0, 0)); return [[new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.05), 48, t, 6), mat]]; };
const candle = () => [[lathe([[0, 0], [0.035, 0], [0.038, 0.005], [0.04, 0.09], [0.037, 0.09], [0.034, 0.01], [0, 0.01]], 16), "glass"], [cyl(0.026, 0.045, 14).translate(0, 0.008, 0), "glow"]];
const flowers = (h = 0.17) => { const o = [[K.vase(h, 0.05), "ceramicDark"]]; for (let i = 0; i < 9; i++) { const a = i * 2.4, l = 0.05 + rnd(0, 0.06), y = h + rnd(0.08, 0.2), e = V(Math.cos(a) * l, y, Math.sin(a) * l); o.push([tube([V(0, h * 0.8, 0), V(e.x * 0.4, y * 0.7, e.z * 0.4), e], 0.0025, 6, 4), "stem"], [ball(rnd(0.015, 0.028), 9, 7).translate(e.x, e.y, e.z), i % 3 ? "blossom" : "linen"]); } return o; };
const tableLamp = (h = 0.34) => [[lathe([[0, 0], [0.065, 0], [0.065, 0.012], [0.012, 0.02], [0.01, h * 0.7], [0, h * 0.7]], 18), "black"], [lathe([[0.05, h], [0.09, h * 0.62], [0.088, h * 0.62], [0.048, h]], 22), "glowShade"]];

/* ------------------------------------------------------------------ salon */
export function salon() {
  const r = new Room("salon", 11, 7.6, "travertine"), W = 5.5, D = 3.8, H = 3.3;
  r.add(0, "up", "", plinth(r));
  const arches = [-3.55, 3.4].map((x) => ({ x, y: 0.002, w: x < 0 ? 1.9 : 0.002, h: 2.65, arch: true })).slice(0, 1);
  r.add(0, "up", "", at([[wall(11.18, H, 0.18, arches), "plasterBlush"]], 0, 0, -D), at([[new THREE.ShapeGeometry(archShape(1.9, 2.65), 18), "pane", true], ...archRim(1.9, 2.65, "nickel"), [rod(0.012, V(0, 0, 0), V(0, 2.62, 0)), "nickel"], [box(1.86, 0.02, 0.02, 0).translate(0, 1.7, 0), "nickel"]], -3.55, 0, -D));
  r.add(0, "up", "", at([[wall(7.6, H, 0.18), "plasterBlush"]], -W, 0, 0, Math.PI / 2));
  // Styling stations with halo mirrors
  [-2.35, -0.75, 0.85, 2.45].forEach((z, i) => {
    const tag = i === 3 ? "v3" : "";
    r.add(1, "up", tag, at([
      [box(1.15, 0.05, 0.4, 0.02).translate(0, 0.82, 0.2), "marble"], [box(1.1, 0.16, 0.34, 0.02).translate(0, 0.7, 0.18), "plaster"], [box(0.5, 0.012, 0.012, 0).translate(0, 0.7, 0.356), "nickel"],
      ...at(bottles(5), -0.42, 0.846, 0.13), ...at(brushes(), 0.38, 0.846, 0.16), ...(i % 2 ? at(flowers(0.12), -0.02, 0.846, 0.1) : [])], -W + 0.09, 0, z, Math.PI / 2));
    r.add(1, "grow", tag, at([[new THREE.ExtrudeGeometry(archShape(0.82, 1.45), { depth: 0.012, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, 0.05), "nickel"], [new THREE.ShapeGeometry(archShape(0.79, 1.43), 20).translate(0, 0.008, 0.066), "mirror", true], [new THREE.ExtrudeGeometry(archShape(0.9, 1.5), { depth: 0.03, bevelEnabled: false, curveSegments: 20 }).translate(0, -0.02, 0.012), "glowHalo"]], -W + 0.09, 1.0, z, Math.PI / 2));
    r.add(2, "down", tag, at(salonChair(i % 2 ? "leatherRose" : "leatherRose"), -W + 1.45, 0, z, -Math.PI / 2 + 0.15 * (i % 2 ? 1 : -1)));
    r.lamp(-W + 0.55, 1.85, z, 0.75, [1, 0.8, 0.62]);
  });
  // Wash lounge
  r.add(1, "up", "", at([[tess(block(4.5, 1.15, 0.24, 0.02), 0.35), "tilePink"], [box(4.56, 0.04, 0.3, 0.01).translate(0, 1.17, 0), "marble"], ...at(bottles(9), -1.1, 1.19, 0), ...at(bottles(7), 0.55, 1.19, 0), ...at(K.pampas(0.62, 9), 1.85, 1.3, 0), ...at([[K.vase(0.26, 0.09), "ceramicDark"]], 1.85, 1.19, 0)], 2.85, 0, -D + 0.24));
  [1.35, 2.85, 4.35].forEach((x) => r.add(2, "down", "", at(washUnit(), x, 0, -D + 1.0)));
  r.add(1, "up", "", at([[box(4.3, 0.05, 0.26, 0.006), "oak"], [box(4.3, 0.05, 0.26, 0.006).translate(0, 0.42, 0), "oak"], [box(4.2, 0.012, 0.03, 0).translate(0, -0.03, 0.08), "glowSoft"], [box(4.2, 0.012, 0.03, 0).translate(0, 0.39, 0.08), "glowSoft"], ...at(bottles(24, 1), -2.02, 0.026, 0.02), ...at(bottles(22, 2), -1.95, 0.446, 0.02)], 2.85, 2.0, -D + 0.22));
  r.lamp(1.8, 2.25, -3.2, 0.7); r.lamp(3.9, 2.25, -3.2, 0.7); r.lamp(1.8, 1.8, -3.2, 0.6); r.lamp(3.9, 1.8, -3.2, 0.6);
  // Curved reception
  const a0 = 0.15, a1 = 1.75, R = 1.55, n = 46, desk = [[tess(K.arc(R, 0.42, 1.04, a0, a1, 30), 0.3), "plaster"], [K.arc(R + 0.03, 0.66, 0.045, a0 - 0.03, a1 + 0.03, 40).translate(0, 1.04, 0), "marble"], [K.arc(R + 0.215, 0.012, 0.03, a0 + 0.02, a1 - 0.02, 40).translate(0, 0.02, 0), "glowSoft"]];
  for (let i = 0; i < n; i++) { const a = a0 + ((i + 0.5) / n) * (a1 - a0); desk.push([new THREE.CylinderGeometry(0.028, 0.028, 0.94, 8, 3, true).translate(Math.cos(a) * (R + 0.22), 0.55, -Math.sin(a) * (R + 0.22)), "plaster"]); }
  r.add(1, "up", "", at(desk, 3.1, 0, 2.05, -Math.PI / 2 - 0.35)); 
  r.add(2, "down", "", at([...at(K.laptop("screenB"), 0, 0, 0), ...at(flowers(0.24), 0.62, 0, 0.25)], 3.55, 1.085, 3.32, Math.PI - 0.2), at(tableLamp(0.42), 4.62, 1.085, 2.55), at(K.barStool("leatherRose"), 3.3, 0, 2.4, 0.2));
  r.lamp(4.62, 1.35, 2.55, 0.5);
  // Manicure table and lounge
  r.add(2, "down", "", at([[K.lathe([[0, 0], [0.26, 0], [0.27, 0.01], [0.06, 0.04], [0.045, 0.66], [0.2, 0.7], [0, 0.7]], 28), "nickel"], [tess(K.warp(cyl(0.5, 0.035, 40), (x, y, z) => [x * 1.35, y, z]).translate(0, 0.7, 0), 0.3), "marble"], ...at(tableLamp(0.36), 0.35, 0.735, -0.14), ...at(bottles(6), -0.3, 0.735, -0.2), [K.cushion(0.3, 0.05, 0.16, 0.01).translate(0, 0.765, 0.16), "linen"]], 0.35, 0, 0.35));
  for (const [z, a] of [[1.15, Math.PI], [-0.45, 0]]) r.add(2, "down", "", at(stool("leatherRose"), 0.35, 0, z, a));
  r.add(2, "down", "", at(K.sofa(1.95, "fabricCream"), -1.35, 0, 3.1, Math.PI), at(pouf(0.34, "fabricBlush"), 0.25, 0, 2.55), at([[cyl(0.33, 0.03, 34).translate(0, 0.36, 0), "marble"], [cyl(0.03, 0.36), "nickel"], [cyl(0.2, 0.015), "nickel"], ...at(K.mug(), 0.1, 0.39, 0.05), ...at([[box(0.22, 0.012, 0.29, 0.002), "violet"], [box(0.21, 0.012, 0.28, 0.002).translate(0.01, 0.012, 0), "linen"]], -0.1, 0.396, -0.03, 0.4)], -1.35, 0, 1.95));
  r.add(2, "down", "", one(tess(K.warp(cyl(1.0, 0.014, 56, 0.005), (x, y, z) => [x * 1.55 , y, z]), 0.4).translate(-1.2, 0.002, 2.45), "rug"));
  // Sheer curtain, plants, light
  r.add(3, "down", "", at(curtain(1.0, 2.75), -4.75, 0, -D + 0.22), at(curtain(0.8, 2.75), -2.35, 0, -D + 0.22), one(rod(0.014, V(-5.35, 2.82, -D + 0.22), V(-1.7, 2.82, -D + 0.22)), "nickel"));
  r.add(3, "grow", "", at(K.pot(0.27, 0.48, "ceramic"), -1.3, 0, -3.2), at(K.olive(2.0, 420), -1.3, 0.43, -3.2)); r.add(3, "grow", "", at(K.pot(0.22, 0.4, "stone"), 5.0, 0, 0.35), at(K.broadleaf(1.0, 13, 0.21), 5.0, 0.35, 0.35)); r.add(3, "grow", "", at(K.pot(0.17, 0.4, "ceramicDark"), -W + 0.5, 0, 3.4), at(K.pampas(1.15, 13), -W + 0.5, 0.36, 3.4));
  const ring = (x, z, R2, y) => { r.add(3, "down", "", at([[new THREE.TorusGeometry(R2, 0.022, 8, 60).rotateX(Math.PI / 2), "glowHalo"], [new THREE.TorusGeometry(R2, 0.028, 8, 60).rotateX(Math.PI / 2).translate(0, 0.03, 0), "nickel"], ...[0, 2.1, 4.2].map((a) => [rod(0.003, V(Math.cos(a) * R2, 0.04, Math.sin(a) * R2), V(0, H + 0.1 - y, 0), 4), "nickel"])], x, y, z)); for (let i = 0; i < 4; i++) r.lamp(x + Math.cos(i * 1.57) * R2, y - 0.03, z + Math.sin(i * 1.57) * R2, 0.55, [1, 0.8, 0.62]); };
  ring(0.35, 0.35, 0.75, 2.5); ring(-1.35, 2.45, 0.5, 2.2);
  r.add(3, "down", "", one(box(6.0, 0.07, 0.07, 0.004).translate(-2.45, H, 0.35), "nickel"), one(box(0.07, 0.07, 6.3, 0.004).translate(-1.35, H - 0.07, -0.65), "nickel"));
  r.add(3, "grow", "", at(K.frame(0.9, 1.1, "artB"), 0.0, 1.25, -D + 0.1));
  return r;
}
const bottles = (n, k = 0) => { let x = 0; return Array.from({ length: n }, (_, i) => { const s = (i * 7 + k * 3) % 5, h = [0.17, 0.13, 0.21, 0.09, 0.16][s], q = [0.026, 0.032, 0.022, 0.042, 0.028][s]; x += q; const g = s === 3 ? cyl(q, h, 16) : lathe([[0, 0], [q, 0.002], [q, h * 0.72], [q * 0.4, h * 0.8], [q * 0.4, h], [0, h]], 14); const o = [g.translate(x, 0, 0), ["ceramic", "blossom", "violet", "linen", "fabricLilac"][(i + k) % 5]]; x += q + 0.018 + (i % 6 === 5 ? 0.09 : 0); return o; }); };
const brushes = () => [[cyl(0.04, 0.1, 16), "nickel"], ...[0, 1, 2, 3].map((i) => [rod(0.006, V(0, 0.05, 0), V(Math.cos(i * 1.7) * 0.05, 0.24, Math.sin(i * 1.7) * 0.05), 6), i % 2 ? "black" : "walnut"])];
const stool = (f) => [[K.cushion(0.38, 0.09, 0.38, 0.015, 0.045).translate(0, 0.47, 0), f], [cyl(0.026, 0.4), "nickel"], [lathe([[0, 0], [0.2, 0], [0.205, 0.008], [0.06, 0.035], [0, 0.035]], 26), "nickel"]];
const pouf = (r, f) => [[K.weld(lathe([[0, 0], [r * 0.9, 0], [r, 0.06], [r, 0.34], [r * 0.9, 0.4], [r * 0.5, 0.415], [0, 0.42]], 36)), f]];
const salonChair = (f) => [
  [lathe([[0, 0], [0.31, 0], [0.32, 0.012], [0.3, 0.025], [0.08, 0.04], [0.05, 0.08], [0.045, 0.36], [0, 0.36]], 36), "nickel"],
  [K.cushion(0.54, 0.13, 0.52, 0.02, 0.055).translate(0, 0.46, 0.02), f], [K.weld(K.bend(K.cushion(0.54, 0.1, 0.5, 0.012, 0.045).rotateX(Math.PI / 2 - 0.16).translate(0, 0.76, -0.27), 0.55)), f],
  ...[-1, 1].flatMap((s) => [[box(0.08, 0.05, 0.42, 0.022, 4).translate(s * 0.31, 0.68, 0.0), f], [tube([V(s * 0.27, 0.42, 0.1), V(s * 0.31, 0.52, 0.12), V(s * 0.31, 0.66, 0.1)], 0.013, 8, 7), "nickel"]]),
  [tube([V(-0.15, 0.4, 0.22), V(-0.15, 0.2, 0.42), V(0.15, 0.2, 0.42), V(0.15, 0.4, 0.22)], 0.012, 24, 7), "nickel"], [box(0.34, 0.02, 0.12, 0.008).translate(0, 0.19, 0.44), "nickel"],
  [rod(0.01, V(0.04, 0.12, 0), V(0.26, 0.1, -0.2)), "nickel"]];
const washUnit = () => [
  [box(0.6, 0.72, 0.5, 0.05, 4).translate(0, 0.36, -0.42), "ceramic"], [K.weld(lathe([[0, 0.02], [0.14, 0.02], [0.23, 0.1], [0.27, 0.22], [0.3, 0.235], [0.3, 0.21], [0.24, 0.06], [0.1, -0.02], [0, -0.02]], 32)).translate(0, 0.72, -0.34), "ceramicDark"], [tube([V(0.17, 0.72, -0.6), V(0.17, 1.08, -0.6), V(0.08, 1.12, -0.48), V(0.04, 1.02, -0.4)], 0.012, 20, 8), "nickel"],
  [K.cushion(0.6, 0.15, 0.62, 0.02, 0.06).translate(0, 0.42, 0.5), "leatherRose"], [K.weld(K.cushion(0.58, 0.13, 0.62, 0.02, 0.055).rotateX(0.62).translate(0, 0.62, 0.08)), "leatherRose"], [K.weld(K.cushion(0.5, 0.1, 0.42, 0.02, 0.045).rotateX(0.3).translate(0, 0.34, 0.98)), "leatherRose"],
  [box(0.42, 0.34, 0.6, 0.03).translate(0, 0.18, 0.42), "nickel"], ...[-1, 1].map((s) => [box(0.07, 0.07, 0.5, 0.03, 4).translate(s * 0.31, 0.58, 0.42), "leatherRose"])];
const curtain = (w, h) => [[K.weld(K.warp(new THREE.PlaneGeometry(w, h, 80, 6).translate(0, h / 2 + 0.03, 0), (x, y, z) => [x * (0.94 + 0.06 * (1 - y / h)), y, z + Math.sin(x * 52) * 0.035 + Math.sin(x * 23 + 1) * 0.015])), "sheer"]];

/* ------------------------------------------------------------------ technology office */
export function office() {
  const r = new Room("office", 11, 7.6, "concreteLight"), W = 5.5, D = 3.8, H = 3.3;
  r.add(0, "up", "", plinth(r));
  r.add(0, "up", "", at([[wall(11.18, 0.28, 0.16), "white"], ...at(Array.from({ length: 1 }, () => [box(11.16, 0.14, 0.16, 0.004), "white"]), 0, H - 0.07, 0), ...Array.from({ length: 9 }, (_, i) => [box(0.055, H, 0.15, 0.004).translate(-5.55 + i * 1.3875, H / 2, 0), "white"]), [box(11.1, 0.045, 0.1, 0.004).translate(0, 2.35, 0), "white"], [box(11.1, H - 0.4, 0.012, 0).translate(0, 0.28 + (H - 0.4) / 2, 0), "pane"]], 0, 0, -D));
  r.add(0, "up", "", at([[wall(7.6, H, 0.18), "walnut"], ...K.slats(7.5, H - 0.04, 0.03, 0.035, 0.085).map((g) => [g.translate(0, 0.02, 0.11), "walnut"])], -W, 0, 0, Math.PI / 2));
  // Product wall
  r.add(1, "grow", "", at([[box(2.9, 1.64, 0.05, 0.012).translate(0, 0, 0.03), "black"], [quad(2.84, 1.58).translate(0, 0, 0.0565), "screenWall", true], [box(2.7, 1.45, 0.02, 0).translate(0, 0, 0.0), "stripViolet"]], -W + 0.15, 1.75, 0.2, Math.PI / 2));
  r.lamp(-W + 0.8, 1.7, 0.2, 0.8, [0.55, 0.5, 1]);
  // Glass meeting room
  const mw = 3.7, md = 2.75, mx = 5.5 - mw / 2, mz = -D + md / 2;
  r.add(1, "up", "", at([...glassRun(mw - 0.02, 2.55, [-0.45])], mx, 0, -D + md), at([...glassRun(md - 0.1, 2.55, [])], 5.5 - mw, 0, mz, Math.PI / 2), one(tess(block(mw - 0.1, 0.012, md - 0.12, 0), 0.4).translate(mx, 0.002, mz), "rugGrey"));
  r.add(2, "down", "", at([[tess(K.warp(cyl(0.55, 0.035, 44), (x, y, z) => [x * 1.95, y, z]).translate(0, 0.71, 0), 0.3), "walnut"], [block(0.9, 0.71, 0.12, 0.02), "black"], [block(0.12, 0.71, 0.5, 0.02), "black"], ...at(K.laptop("screenA"), -0.45, 0.745, 0.18, Math.PI), ...at(K.laptop("screenB"), 0.35, 0.745, -0.14, 0.1), ...at(K.mug(), 0.05, 0.745, 0.12)], mx, 0, mz));
  [[-0.7, 0.85, Math.PI], [0.05, 0.88, Math.PI], [0.8, 0.85, Math.PI], [-0.7, -0.85, 0], [0.05, -0.88, 0], [0.8, -0.85, 0]].forEach(([x, z, a]) => r.add(2, "down", "", at(K.officeChair("fabricLilac"), mx + x, 0, mz + z * 0.98, a + rnd(-0.2, 0.2))));
  r.add(1, "grow", "", at([[box(0.05, 0.75, 1.3, 0.01), "black"], [quad(1.25, 0.7).rotateY(-Math.PI / 2).translate(-0.0265, 0, 0), "screenB", true], [rod(0.02, V(0.05, -1.5, 0), V(0.05, 0, 0)), "black"], [block(0.4, 0.02, 0.6, 0.008).translate(0.02, -1.52, 0), "black"]], 5.15, 1.54, mz));
  // Desks: two benches of facing pairs
  const seat = (x, z, dir, i, tag) => {
    const g = [...at(K.desk(1.55, 0.78, "oak"), 0, 0, 0), ...at(K.monitor(0.66, 0.38, ["screenA", "screenB", "screenC"][i % 3]), i % 2 ? -0.18 : 0, 0.74, -0.18, i % 2 ? 0.12 : 0), ...(i % 2 ? at(K.laptop("screenC"), 0.48, 0.74, -0.08, -0.3) : at(tableLamp(0.36), 0.62, 0.74, -0.2)), ...at(K.keyboard(), 0, 0.74, 0.16), ...at(K.mug(), -0.55, 0.74, 0.05), ...(i % 3 === 0 ? at(K.books(5, 0.22), -0.72, 0.74, -0.26) : [])];
    r.add(2, "up", tag, at(g, x, 0, z, dir ? Math.PI : 0), at(K.blob(1.9, 1.5), x, 0, z + (dir ? -0.25 : 0.25)));
    r.add(2, "down", tag, at(K.officeChair("fabricGrey"), x + rnd(-0.1, 0.1), 0, z + (dir ? -0.72 : 0.72), (dir ? 0 : Math.PI) + rnd(-0.35, 0.35)));
  };
  [[-3.15, 0], [-1.55, 0], [0.05, 0]].forEach(([x], i) => { seat(x, -0.7, true, i, i === 2 ? "v3" : ""); seat(x, 0.1, false, i + 3, i === 2 ? "v5" : i === 1 ? "v2" : ""); });
  r.add(1, "up", "", at([...at(K.planter(1.5, 0.34, 0.75, "white"), 0, 0, 0), ...Array.from({ length: 7 }, (_, i) => at(K.broadleaf(0.4, 8, 0.1), -0.6 + i * 0.2, 0.66, 0, i)).flat()], -4.6, 0, -2.95));
  // Server rack behind glass
  r.add(1, "up", "", at([[wallShell(0.7, 2.1, 0.8), "black"], ...Array.from({ length: 14 }, (_, i) => [box(0.6, 0.1, 0.62, 0.004).translate(0, 0.18 + i * 0.136, 0.05), i % 4 === 2 ? "steel" : "black"]), ...Array.from({ length: 14 }, (_, i) => [box(0.3 + (i % 3) * 0.06, 0.008, 0.004, 0).translate(-0.08, 0.18 + i * 0.136, 0.364), i % 3 ? "stripViolet" : "glowWhite"]), [box(0.68, 2.0, 0.01, 0).translate(0, 1.05, 0.4), "pane"]], -2.7, 0, -D + 0.6));
  r.add(1, "up", "", at([[wallShell(0.7, 2.1, 0.8), "black"], ...Array.from({ length: 14 }, (_, i) => [box(0.6, 0.1, 0.62, 0.004).translate(0, 0.18 + i * 0.136, 0.05), i % 5 === 1 ? "steel" : "black"]), ...Array.from({ length: 14 }, (_, i) => [box(0.24 + (i % 4) * 0.07, 0.008, 0.004, 0).translate(-0.08, 0.18 + i * 0.136, 0.364), i % 4 ? "stripViolet" : "glowWhite"]), [box(0.68, 2.0, 0.01, 0).translate(0, 1.05, 0.4), "pane"]], -1.95, 0, -D + 0.6));
  r.lamp(-2.3, 1.1, -2.5, 0.35, [0.5, 0.42, 1]);
  // Lounge
  r.add(2, "down", "", one(tess(block(3.5, 0.014, 2.2, 0.005), 0.4).translate(3.3, 0.002, 2.25), "rug"));
  r.add(2, "down", "", at(K.sofa(2.1, "fabricLilac"), 3.3, 0, 3.05, Math.PI)); r.add(2, "down", "", at(K.loungeChair("fabricCream"), 4.75, 0, 1.55, -0.75)); r.add(2, "down", "", at(K.loungeChair("fabricCream"), 2.1, 0, 1.4, 0.55));
  r.add(2, "down", "", at([[cyl(0.42, 0.035, 40).translate(0, 0.33, 0), "marble"], [lathe([[0, 0], [0.16, 0], [0.12, 0.33], [0, 0.33]], 26), "black"], ...at(K.laptop("screenC"), 0.05, 0.366, 0, 2.6), ...at(K.mug(), -0.22, 0.366, 0.1)], 3.35, 0, 2.05));
  // Coffee point
  r.add(2, "up", "", at([[tess(block(2.2, 0.9, 0.6, 0.01), 0.35), "white"], ...[-0.55, 0, 0.55].map((x) => [box(0.008, 0.8, 0.01, 0).translate(x, 0.46, 0.301), "black"]), [box(2.26, 0.04, 0.64, 0.008).translate(0, 0.92, 0), "marble"], [block(0.5, 0.4, 0.42, 0.03).translate(-0.6, 0.94, 0), "steelBright"], [box(0.42, 0.05, 0.1, 0.01).translate(-0.6, 1.12, 0.22), "black"], ...[0.05, 0.17, 0.29, 0.41].flatMap((x) => at(K.mug(), x, 0.94, 0.08)), ...at(flowers(0.2), 0.8, 0.94, -0.05)], -W + 0.52, 0, 2.7, Math.PI / 2));
  // Light and plants
  const linear = (x, z, l) => { r.add(3, "down", "", at([[box(l, 0.05, 0.07, 0.01), "white"], [box(l - 0.04, 0.012, 0.05, 0).translate(0, -0.026, 0), "glowWhite"], [rod(0.003, V(-l / 2 + 0.3, 0, 0), V(-l / 2 + 0.3, 0.9, 0), 4), "steel"], [rod(0.003, V(l / 2 - 0.3, 0, 0), V(l / 2 - 0.3, 0.9, 0), 4), "steel"]], x, 2.35, z)); for (let i = 0; i < 4; i++) r.lamp(x - l / 2 + ((i + 0.5) / 4) * l, 2.3, z, 0.8, [1, 0.88, 0.76]); };
  linear(-1.55, -0.3, 4.6); r.add(3, "down", "", one(box(0.07, 0.09, 7.3, 0.004).translate(-3.6, H - 0.05, 0), "white"), one(box(0.07, 0.09, 7.3, 0.004).translate(0.5, H - 0.05, 0), "white"), one(rod(0.03, V(0.5, 0, 3.6), V(0.5, H, 3.6)), "white"));
  r.add(3, "down", "", at(K.pendant("globe", 0.85, 0.15), mx - 0.5, H - 0.1, mz), at(K.pendant("globe", 0.85, 0.15), mx + 0.55, H - 0.1, mz), one(box(mw, 0.06, 0.06, 0.004).translate(mx, H - 0.07, mz), "white")); r.lamp(mx - 0.5, 2.3, mz, 1.1); r.lamp(mx + 0.55, 2.3, mz, 1.1);
  r.add(3, "grow", "", at(floorLamp(), 5.05, 0, 3.0)); r.lamp(4.75, 1.62, 2.8, 1.0);
  r.add(3, "grow", "", at(K.pot(0.28, 0.45, "ceramic"), 1.3, 0, 3.2), at(K.broadleaf(1.35, 16, 0.23), 1.3, 0.4, 3.2)); r.add(3, "grow", "", at(K.pot(0.26, 0.46, "stone"), -5.0, 0, 3.98 - 0.45 - 3.0 + 0.9), []); r.add(3, "grow", "", at(K.pot(0.26, 0.46, "ceramicDark"), 1.15, 0, -3.3), at(K.olive(1.9, 380), 1.15, 0.41, -3.3));
  return r;
}
const wallShell = (w, h, d) => K.tess(new THREE.ExtrudeGeometry((() => { const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(([x, y]) => new THREE.Vector2(x, y))); s.holes.push(new THREE.Path([[-w / 2 + 0.03, 0.05], [-w / 2 + 0.03, h - 0.04], [w / 2 - 0.03, h - 0.04], [w / 2 - 0.03, 0.05]].map(([x, y]) => new THREE.Vector2(x, y)))); return s; })(), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), 0.4);
const glassRun = (w, h, doors) => { const o = [[box(w, 0.04, 0.05, 0.003).translate(0, 0.02, 0), "black"], [box(w, 0.05, 0.05, 0.003).translate(0, h - 0.025, 0), "black"], [box(w, h - 0.06, 0.012, 0).translate(0, h / 2, 0), "pane"]]; const n = Math.max(2, Math.round(w / 0.95)); for (let i = 0; i <= n; i++) o.push([box(0.035, h, 0.05, 0.003).translate(-w / 2 + (i * w) / n, h / 2, 0), "black"]); for (const x of doors) o.push([rod(0.012, V(x, 0.85, 0.05), V(x, 1.35, 0.05)), "steelBright"]); return o; };
const floorLamp = () => [[cyl(0.15, 0.025, 28), "black"], [tube([V(0, 0.02, 0), V(0, 1.2, 0), V(-0.04, 1.62, -0.03), V(-0.22, 1.76, -0.13), V(-0.3, 1.7, -0.2)], 0.01, 30, 7), "black"], [lathe([[0.02, 0.16], [0.09, 0.12], [0.15, 0], [0.146, 0], [0.086, 0.115], [0.02, 0.15]], 26).translate(-0.3, 1.58, -0.2), "black"], [ball(0.055).translate(-0.3, 1.62, -0.2), "glow"]];

/* ------------------------------------------------------------------ trading and logistics */
export function logistics() {
  const r = new Room("logistics", 11, 7.6, "concrete"), W = 5.5, D = 3.8, H = 4.1;
  r.add(0, "up", "", plinth(r));
  const strip = [{ x: -2.9, y: 2.95, w: 4.4, h: 0.75 }, { x: 2.9, y: 2.95, w: 4.4, h: 0.75 }], dock = [{ x: 1.75, y: 0.002, w: 2.7, h: 2.9 }];
  r.add(0, "up", "", at([[wall(11.18, H, 0.16, strip), "metalPanel"], ...K.slats(11.1, 2.8, 0.06, 0.028, 0.2).map((g) => [g.translate(0, 0.05, 0.08), "metalPanel"]), ...strip.flatMap((s) => at(glazed(s.w, s.h, 0.12, 3), s.x, s.y, 0))], 0, 0, -D));
  r.add(0, "up", "", at([[wall(7.6, H, 0.16, dock), "metalPanel"], ...K.slats(7.5, 0.9, 0.06, 0.028, 0.2).map((g) => [g.translate(0, 3.1, 0.08), "metalPanel"]), ...K.slats(3.9, 3.0, 0.06, 0.028, 0.2).map((g) => [g.translate(-1.75, 0.05, 0.08), "metalPanel"])], -W, 0, 0, Math.PI / 2),
    at([[box(2.94, 0.16, 0.24, 0.01).translate(0, 2.98, 0), "violet"], [box(0.12, 2.95, 0.24, 0.01).translate(-1.41, 1.47, 0), "violet"], [box(0.12, 2.95, 0.24, 0.01).translate(1.41, 1.47, 0), "violet"], ...Array.from({ length: 5 }, (_, i) => [box(2.68, 0.2, 0.03, 0.008).translate(0, 2.88 - i * 0.215, 0), "white"])], -W, 0, -1.75, Math.PI / 2));
  // Pallet racking: three bays, three levels
  const bay = 2.62, x0 = -2.55, z0 = -D + 0.72;
  const rack = []; for (let i = 0; i <= 3; i++) for (const z of [-0.45, 0.45]) { rack.push([box(0.085, 3.35, 0.07, 0.006).translate(i * bay, 1.675, z), "violet"], [box(0.16, 0.012, 0.13, 0).translate(i * bay, 0.006, z), "steel"]); }
  for (let i = 0; i <= 3; i++) for (let k = 0; k < 5; k++) rack.push([rod(0.014, V(i * bay, 0.3 + k * 0.6, k % 2 ? 0.45 : -0.45), V(i * bay, 0.9 + k * 0.6, k % 2 ? -0.45 : 0.45), 5), "violet"]);
  r.add(1, "up", "", at(rack, x0, 0, z0));
  for (let l = 1; l < 3; l++) r.add(1, "down", "", at([0, 1, 2].flatMap((i) => [-0.45, 0.45].map((z) => [box(bay - 0.09, 0.11, 0.05, 0.006).translate((i + 0.5) * bay, 0, z), "white"])), x0, l * 1.36, z0));
  let c = 0; for (let l = 0; l < 3; l++) for (let i = 0; i < 3; i++) for (const q of [0, 1]) { c++; if ((l === 0 && i === 1 && q === 0) || (l === 2 && i === 0 && q === 1)) continue; r.add(2, "down", l === 2 && i === 2 ? "v2" : "", at(K.loaded([0, 2, 1, 0, 1, 3, 2, 0][c % 8]), x0 + i * bay + 0.68 + q * 1.24, l ? l * 1.36 + 0.056 : 0.002, z0, 0, 0.98)); }
  // Conveyor, straight run then a curve
  const cv = [], cl = 5.2; cv.push(...[-1, 1].map((s) => [box(cl, 0.13, 0.035, 0.006).translate(0, 0.76, s * 0.36), "white"]));
  for (let i = 0; i < 58; i++) cv.push([new THREE.CylinderGeometry(0.027, 0.027, 0.68, 10).rotateX(Math.PI / 2).translate(-cl / 2 + 0.045 + i * 0.0898, 0.79, 0), "steelBright"]);
  for (const x of [-2.3, -0.8, 0.8, 2.3]) for (const s of [-1, 1]) cv.push([box(0.05, 0.72, 0.05, 0.004).translate(x, 0.36, s * 0.33), "violet"]);
  for (const x of [-2.3, -0.8, 0.8, 2.3]) cv.push([box(0.04, 0.04, 0.62, 0.003).translate(x, 0.24, 0), "violet"]);
  r.add(1, "up", "", at(cv, 0.35, 0, 0.55));
  r.add(1, "down", "", at([[box(0.5, 0.75, 1.0, 0.02).translate(0, 0.42, 0), "white"], [box(0.56, 0.05, 1.06, 0.01).translate(0, 0.8, 0), "violet"], [box(0.51, 0.02, 0.7, 0).translate(0, 0.15, 0), "stripViolet"]].map(([g, m]) => [g, m]), 1.75, 0.92, 0.55)); // scanner arch
  [[-1.95, 0.42, 0.3, 0.36], [-1.2, 0.36, 0.24, 0.3], [-0.45, 0.5, 0.36, 0.42], [0.4, 0.34, 0.2, 0.4], [1.1, 0.44, 0.3, 0.34], [2.55, 0.38, 0.26, 0.38]].forEach(([x, w, h, d], i) => r.add(2, "down", "", at(K.carton(w, h, d), x, 0.818, 0.55 + rnd(-0.06, 0.06), rnd(-0.25, 0.25))));
  // Forklift
  r.add(2, "up", "", at(forklift(), -3.25, 0, -0.75, -0.55));
  // Packing bench with a screen
  r.add(2, "up", "", at([[box(2.3, 0.05, 0.85, 0.008).translate(0, 0.9, 0), "oak"], ...[[-1.08, -0.36], [1.08, -0.36], [-1.08, 0.36], [1.08, 0.36]].map(([x, z]) => [box(0.06, 0.88, 0.06, 0.005).translate(x, 0.44, z), "violet"]), [box(2.2, 0.03, 0.75, 0.004).translate(0, 0.32, 0), "white"], ...[-1.08, 1.08].map((x) => [box(0.05, 1.05, 0.05, 0.004).translate(x, 1.45, -0.36), "violet"]), [box(2.2, 0.03, 0.3, 0.004).translate(0, 1.55, -0.3), "white"], ...at(K.monitor(0.55, 0.32, "screenB"), -0.55, 0.926, -0.1), ...at(K.keyboard(), -0.5, 0.926, 0.2), ...at(K.carton(0.42, 0.3, 0.34), 0.45, 0.926, 0.05, 0.2), [cyl(0.09, 0.12).rotateX(Math.PI / 2).translate(0.95, 1.02, 0.2), "tape"], ...[-0.8, -0.35, 0.15, 0.6].flatMap((x, i) => at(K.carton(0.34, 0.2 + (i % 2) * 0.07, 0.25), x, 1.566, -0.3)), ...[-0.75, -0.2, 0.4].flatMap((x) => at(K.carton(0.45, 0.34, 0.5), x, 0.336, 0))], 3.15, 0, 2.6, Math.PI + 0.12));
  r.add(2, "down", "", at(K.officeChair("fabricGrey"), 3.55, 0, 3.3, Math.PI + 0.3));
  r.add(2, "down", "", at(K.loaded(1), -1.35, 0.002, 2.6, 0.12), at(K.loaded(2), 0.15, 0.002, 2.75, -0.05)); r.add(2, "down", "", at(palletJack(), -2.95, 0, 2.75, 1.45));
  // Floor markings
  r.add(1, "grow", "", at([[box(6.4, 0.004, 0.08, 0), "violet"], [box(6.4, 0.004, 0.08, 0).translate(0, 0, 2.1), "violet"]], -1.2, 0.003, 1.35 - 0.05), at([[box(0.08, 0.004, 2.5, 0), "violet"]], -4.45, 0.003, 0.05));
  // Roof steel and high-bay lamps
  const truss = (x) => { const o = [[box(0.08, 0.1, 7.5, 0.004).translate(0, 0.42, 0), "white"], [box(0.08, 0.08, 7.5, 0.004), "white"]]; for (let i = 0; i < 10; i++) o.push([rod(0.018, V(0, i % 2 ? 0.4 : 0, -3.7 + i * 0.74), V(0, i % 2 ? 0 : 0.4, -3.7 + (i + 1) * 0.74), 6), "white"]); return at(o, x, H - 0.42, 0); };
  r.add(3, "down", "", truss(-3.4)); r.add(3, "down", "", truss(0.4), one(rod(0.05, V(0.4, 0, 3.65), V(0.4, H - 0.4, 3.65), 10), "white"), one(rod(0.05, V(-3.4, 0, 3.65), V(-3.4, H - 0.4, 3.65), 10), "white"));
  for (const [x, z] of [[-3.4, -1], [-3.4, 1.7], [0.4, -1], [0.4, 1.7]]) { r.add(3, "down", "", at([[lathe([[0.05, 0.2], [0.09, 0.19], [0.24, 0], [0.235, 0], [0.08, 0.17], [0.05, 0.18]], 28), "black"], [cyl(0.19, 0.02, 26).translate(0, 0.02, 0), "glowWhite"], [rod(0.006, V(0, 0.18, 0), V(0, 0.65, 0), 5), "black"]], x, H - 1.05, z)); r.lamp(x, H - 1.1, z, 2.3, [1, 0.88, 0.74]); }
  r.lamp(3.4, 2.9, 0.4, 1.6, [1, 0.88, 0.74]);
  r.add(3, "grow", "", at(K.pot(0.26, 0.42, "violet"), 4.95, 0, 0.6), at(K.broadleaf(1.1, 14, 0.2), 4.95, 0.36, 0.6));
  // Outside, by the answer to "who will pay you?"
  r.add(2, "slide", "uae", at(van(), -W - 2.05, -0.16, -1.75, Math.PI / 2), at(K.blob(2.6, 5.6).map(([g, m, u]) => [g.rotateY(Math.PI / 2), m, u]), -W - 2.05, -0.155, -1.75));
  r.add(2, "slide", "abroad", at(container(), -W - 2.2, -0.16, -1.75, Math.PI / 2), at(K.blob(2.9, 5).map(([g, m, u]) => [g.rotateY(Math.PI / 2), m, u]), -W - 2.2, -0.155, -1.75));
  return r;
}
const wheel = (r, t, mat = "black") => [[lathe([[r * 0.55, -t / 2], [r * 0.92, -t / 2], [r, -t / 2 + 0.02], [r, t / 2 - 0.02], [r * 0.92, t / 2], [r * 0.55, t / 2], [r * 0.55, -t / 2]], 26).rotateZ(Math.PI / 2), mat], [cyl(r * 0.56, t * 0.8, 20).translate(0, -t * 0.4, 0).rotateZ(Math.PI / 2), "steel"]];
const forklift = () => { // faces +z
  const o = [[box(1.0, 0.42, 1.35, 0.09, 4).translate(0, 0.46, -0.1), "violet"], [box(1.0, 0.5, 0.42, 0.12, 5).translate(0, 0.72, -0.72), "greyDark"], [box(0.7, 0.12, 0.6, 0.03).translate(0, 0.72, -0.15), "black"], [K.cushion(0.46, 0.11, 0.42, 0.02).translate(0, 0.84, -0.22), "black"], [K.weld(K.cushion(0.44, 0.1, 0.46, 0.02).rotateX(Math.PI / 2 - 0.12).translate(0, 1.06, -0.45)), "black"]];
  for (const s of [-1, 1]) { o.push([tube([V(s * 0.42, 0.62, 0.5), V(s * 0.42, 1.3, 0.42), V(s * 0.4, 2.02, 0.2)], 0.028, 14, 8), "black"], [tube([V(s * 0.42, 0.9, -0.7), V(s * 0.42, 1.5, -0.68), V(s * 0.4, 2.02, -0.52)], 0.028, 14, 8), "black"], ...at(wheel(0.29, 0.2), s * 0.46, 0.29, 0.42), ...at(wheel(0.22, 0.18), s * 0.44, 0.22, -0.6)); o.push([box(0.07, 2.15, 0.1, 0.008).translate(s * 0.3, 1.13, 0.78), "greyDark"], [box(0.1, 0.035, 1.0, 0.006).translate(s * 0.24, 0.16, 1.36), "steel"], [box(0.1, 0.5, 0.04, 0.005).translate(s * 0.24, 0.4, 0.88), "steel"]); }
  for (let i = 0; i < 7; i++) o.push([box(0.82, 0.03, 0.05, 0.006).translate(0, 2.04, -0.48 + i * 0.115), "black"]);
  o.push([box(0.66, 0.06, 0.05, 0.005).translate(0, 0.34, 0.86), "greyDark"], [box(0.66, 0.06, 0.05, 0.005).translate(0, 0.62, 0.86), "greyDark"], [box(0.6, 0.07, 0.08, 0.006).translate(0, 2.18, 0.78), "greyDark"], [box(0.6, 0.06, 0.08, 0.006).translate(0, 1.2, 0.78), "greyDark"], [rod(0.022, V(0, 0.75, 0.42), V(0, 1.05, 0.22)), "black"], [new THREE.TorusGeometry(0.15, 0.014, 8, 24).rotateX(-1.0).translate(0, 1.08, 0.2), "black"], ...[-0.3, 0.3].map((x) => [cyl(0.06, 0.04).rotateX(Math.PI / 2).translate(x, 1.98, 0.2), "glowWhite"]));
  return [...o, ...at(K.loaded(0), 0, 0.18, 1.45)];
};
const palletJack = () => [[box(0.16, 0.06, 1.15, 0.012).translate(-0.19, 0.08, 0.35), "violet"], [box(0.16, 0.06, 1.15, 0.012).translate(0.19, 0.08, 0.35), "violet"], [box(0.54, 0.3, 0.16, 0.03).translate(0, 0.24, -0.26), "violet"], [rod(0.02, V(0, 0.3, -0.32), V(0, 1.15, -0.55)), "greyDark"], [new THREE.TorusGeometry(0.12, 0.018, 8, 20).translate(0, 1.24, -0.57), "black"], ...at(wheel(0.09, 0.06), -0.06, 0.09, -0.34), ...at(wheel(0.09, 0.06), 0.06, 0.09, -0.34)];
const van = () => { // length along x, front towards -x
  const side = [[-2.65, 0.42], [2.55, 0.42], [2.6, 0.55], [2.6, 2.3], [2.45, 2.45], [-0.95, 2.45], [-1.25, 2.36], [-2.02, 1.42], [-2.6, 1.16], [-2.72, 0.95]], body = K.extrude(side, 1.86, 0.07);
  const o = [[tess(body, 0.6), "white"], [K.extrude([[-1.32, 2.22], [-1.95, 1.45], [-0.75, 1.45], [-0.75, 2.22]], 1.99, 0.004), "paneDark"], [box(1.2, 0.03, 1.72, 0.01).rotateZ(0.878).translate(-1.7, 1.9, 0), "paneDark"], [box(5.0, 0.16, 2.0, 0.02).translate(-0.05, 0.42, 0), "greyDark"], [box(0.06, 0.13, 0.42, 0.02).translate(-2.74, 0.95, 0.66), "glowWhite"], [box(0.06, 0.13, 0.42, 0.02).translate(-2.74, 0.95, -0.66), "glowWhite"], [box(0.05, 0.2, 0.9, 0.02).translate(-2.76, 0.72, 0), "black"], [box(3.1, 0.3, 2.006, 0.004).translate(0.95, 1.25, 0), "violet"], [box(0.012, 1.9, 2.0, 0).translate(2.68, 1.35, 0), "white"], [box(0.02, 1.7, 0.02, 0).translate(2.69, 1.4, 0), "black"], ...[-0.72, 0.72].map((z) => [box(0.03, 0.35, 0.12, 0.01).translate(2.69, 1.0, z), "tomato"])];
  for (const x of [-1.75, 1.6]) for (const z of [-0.92, 0.92]) o.push(...at(wheel(0.36, 0.24), x, 0.36, z, Math.PI / 2));
  return o;
};
const container = () => { const o = [[tess(block(4.6, 2.45, 2.3, 0.015), 0.5), "containerViolet"]]; for (let i = 0; i < 22; i++) for (const s of [-1, 1]) o.push([box(0.1, 2.2, 0.05, 0.012, 1).translate(-2.15 + i * 0.205, 1.24, s * 1.16), "containerViolet"]); for (const x of [-2.27, 2.27]) for (const z of [-1.12, 1.12]) o.push([box(0.14, 2.5, 0.14, 0.01).translate(x, 1.25, z), "containerViolet"]); for (const z of [-0.75, -0.3, 0.3, 0.75]) o.push([rod(0.022, V(2.35, 0.15, z), V(2.35, 2.3, z)), "steel"]); o.push([box(0.01, 2.3, 0.02, 0).translate(2.32, 1.2, 0), "black"]); return o; };

/* ------------------------------------------------------------------ shop */
export function shop() {
  const r = new Room("shop", 11, 7.6, "oakPale"), W = 5.5, D = 3.8, H = 3.3;
  r.add(0, "up", "", plinth(r));
  const win = [{ x: 3.35, y: 0.35, w: 3.6, h: 2.45 }];
  r.add(0, "up", "", at([[wall(11.18, H, 0.18, win), "plaster"], ...at(glazed(3.6, 2.45, 0.12, 2), 3.35, 0.35, 0)], 0, 0, -D)); r.add(0, "up", "", at([[wall(7.6, H, 0.18), "plaster"]], -W, 0, 0, Math.PI / 2));
  const shelf = (w, n = 4) => { const o = [[tess(block(w, 2.45, 0.04, 0), 0.3), "oak"], ...[-w / 2, w / 2].map((x) => [box(0.035, 2.45, 0.38, 0.004).translate(x, 1.225, 0.19), "oak"])]; for (let i = 0; i <= n; i++) o.push([box(w, 0.035, 0.38, 0.004).translate(0, 0.1 + i * (2.3 / n), 0.19), "oak"], ...(i ? [[box(w - 0.1, 0.01, 0.02, 0).translate(0, 0.075 + i * (2.3 / n), 0.3), "glowSoft"]] : [])); return o; };
  const goods = (w, k) => { const o = []; let x = -w / 2 + 0.1; while (x < w / 2 - 0.22) { const q = Math.floor(rnd(0, 5)); if (q < 2) { const g = 0.26; for (let i = 0; i < 4; i++) o.push([box(g, 0.035, 0.24, 0.012, 1).translate(x + g / 2, 0.02 + i * 0.037, 0.2), ["fabricLilac", "linen", "fabricGrey", "fabricCream", "violet"][(i + k + q) % 5]]); x += g + 0.07; } else if (q === 2) { o.push(...at([[K.vase(0.24, 0.07), "ceramicDark"]], x + 0.08, 0, 0.2)); x += 0.22; } else if (q === 3) { o.push([block(0.2, 0.2, 0.2, 0.006).translate(x + 0.1, 0, 0.2), "violet"], [box(0.205, 0.02, 0.03, 0).translate(x + 0.1, 0.1, 0.2), "white"]); x += 0.26; } else { o.push(...at(bag(), x + 0.13, 0, 0.2)); x += 0.32; } } return o; };
  const run = (x, z, a, w, k) => { r.add(1, "up", "", at(shelf(w), x, 0, z, a)); for (let i = 0; i < 4; i++) r.add(2, "down", "", at(goods(w, k + i), x + Math.sin(a) * 0, 0.12 + i * 0.575, z, a)); };
  run(-W + 0.1, -1.8, Math.PI / 2, 2.6, 0); run(-W + 0.1, 1.0, Math.PI / 2, 2.6, 2); run(-3.3, -D + 0.1, 0, 2.9, 1); run(-0.25, -D + 0.1, 0, 2.7, 3);
  for (const z of [-1.8, 1]) for (const y of [0.7, 1.3, 1.9]) r.lamp(-W + 0.6, y, z, 0.35); for (const x of [-3.3, -0.25]) for (const y of [0.7, 1.3, 1.9]) r.lamp(x, y, -D + 0.6, 0.35);
  const rail = () => { const o = [[tube([V(-0.8, 0, 0), V(-0.8, 1.42, 0), V(0.8, 1.42, 0), V(0.8, 0, 0)], 0.014, 60, 8), "black"], [box(0.03, 0.02, 0.5, 0.004).translate(-0.8, 0.01, 0), "black"], [box(0.03, 0.02, 0.5, 0.004).translate(0.8, 0.01, 0), "black"]]; for (let i = 0; i < 12; i++) o.push(...at(garment(["fabricLilac", "linen", "fabricGrey", "violet", "fabricCream", "fabricBlush"][(i * 5) % 6], i % 3), -0.68 + i * 0.124, 1.4, 0, Math.PI / 2 + rnd(-0.12, 0.12))); return o; };
  r.add(2, "down", "", at(rail(), 2.4, 0, -2.6)); r.add(2, "down", "", at(rail(), 4.4, 0, -2.6)); r.add(2, "down", "", at(rail(), -2.2, 0, 2.9, 0.1));
  r.add(1, "up", "", at([[box(2.0, 0.06, 1.0, 0.012).translate(0, 0.82, 0), "marble"], [tess(block(1.7, 0.8, 0.7, 0.02), 0.3), "plaster"]], -1.3, 0, 0.1)); r.add(2, "down", "", at([...at(goods(1.9, 2), 0, 0.852, -0.4), ...at(goods(1.9, 4), 0, 0.852, 0), ...at(flowers(0.26), 0.75, 0.852, 0.15)], -1.3, 0, 0.1));
  r.add(1, "up", "", at([[tess(block(2.3, 1.0, 0.6, 0.02), 0.3), "violetDeep"], ...K.flutes(2.26, 0.96, 0.022, 0.05).map((g) => [g.translate(0, 0.02, 0.305), "violetDeep"]), [box(2.42, 0.045, 0.74, 0.01).translate(0, 1.02, 0.02), "marble"]], 3.3, 0, 1.3)); r.add(2, "down", "", at([...at(K.laptop("screenB"), 0.1, 0, 0, Math.PI), ...at(bag(), -0.8, 0, 0.05), ...at(tableLamp(0.4), 0.9, 0, 0)], 3.3, 1.045, 1.3), at(K.barStool("leather"), 3.2, 0, 0.6)); r.lamp(4.2, 1.35, 1.3, 0.5);
  r.add(2, "down", "", one(tess(block(3.2, 0.014, 2.0, 0.005), 0.4).translate(1.2, 0.002, 2.9 - 0.3), "rug"), at(K.loungeChair("fabricLilac"), 0.6, 0, 2.6, 0.5), at(K.loungeChair("fabricLilac"), 2.0, 0, 2.7, -0.4));
  r.add(3, "grow", "", at(K.pot(0.27, 0.46, "stone"), 4.9, 0, 3.1), at(K.olive(2.1, 420), 4.9, 0.41, 3.1)); r.add(3, "grow", "", at([[box(0.62, 1.8, 0.03, 0.02).rotateX(-0.12).translate(0, 0.92, 0), "nickel"], [quad(0.56, 1.72).translate(0, 0, 0.017).rotateX(-0.12).translate(0, 0.92, 0), "mirror", true]], 4.85, 0, -0.6, -Math.PI / 2 + 0.3));
  r.add(3, "down", "", one(box(7.6, 0.05, 0.06, 0.004).translate(-0.6, H - 0.1, 0.2), "black"), one(box(0.06, 0.05, 4.1, 0.004).translate(-1.3, H - 0.05, -1.75), "black"), ...[-3.6, -2.2, -0.8, 0.6, 2.0].map((x) => at([[cyl(0.05, 0.16, 16).rotateX(0.35).translate(0, -0.2, 0), "black"], [cyl(0.042, 0.008, 16).rotateX(0.35).translate(0, -0.203, 0), "glow"]], x, H - 0.1, 0.2)));
  for (const x of [-3.6, -2.2, -0.8, 0.6, 2.0]) r.lamp(x, H - 0.35, 0.2, 1.1); r.add(3, "down", "", at(K.pendant("linen", 1.0, 0.26), 3.0, H, 1.3), at(K.pendant("linen", 1.0, 0.26), 3.75, H, 1.3), one(box(2.4, 0.05, 0.06, 0.004).translate(3.3, H, 1.3), "black"), one(box(0.06, 0.05, 5.2, 0.004).translate(3.3, H + 0.04, -1.2), "black")); r.lamp(3.0, 2.2, 1.3, 1); r.lamp(3.75, 2.2, 1.3, 1);
  return r;
}
const bag = () => [[smooth(K.warp(box(0.26, 0.2, 0.12, 0.03, 3), (x, y, z) => [x * (1 - y * 0.5), y + 0.1, z * (1 - y * 1.2)])), "leather"], [new THREE.TorusGeometry(0.075, 0.007, 6, 18, Math.PI).translate(0, 0.19, 0), "leather"]];
/** Cloth: one skin with soft normals. */
const smooth = (g) => { g.deleteAttribute("normal"); const uv = g.attributes.uv; g.deleteAttribute("uv"); const m = mergeVertices(g.index ? g.toNonIndexed() : g, 1e-4); m.computeVertexNormals(); const p = m.attributes.position, t = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { t[i * 2] = p.getX(i); t[i * 2 + 1] = p.getY(i); } if (uv) m.setAttribute("uv", new THREE.BufferAttribute(t, 2)); return m; };
const garment = (m, k) => { const l = [0.85, 1.05, 0.72][k], s = [[-0.05, -0.05], [-0.2, -0.12], [-0.25, -0.45], [-0.19, -0.46], [-0.17, -0.25], [-0.2, -l], [0.2, -l], [0.17, -0.25], [0.19, -0.46], [0.25, -0.45], [0.2, -0.12], [0.05, -0.05]]; return [[smooth(K.warp(tess(K.extrude(s, 0.03, 0.008), 0.22), (x, y, z) => [x, y, z * (1 + 0.6 * Math.sin(x * 30))])), m], [tube([V(-0.18, -0.12, 0), V(0, -0.045, 0), V(0.18, -0.12, 0)], 0.007, 10, 5), "walnut"], [tube([V(0, -0.045, 0), V(0, 0.0, 0), V(0.02, 0.02, 0)], 0.003, 6, 4), "steel"]]; };

export const ROOMS = { restaurant, salon, office, logistics, shop };
