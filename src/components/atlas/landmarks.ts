// Architectural models of the UAE's best-known buildings, built to their real dimensions.
// Units are kilometres (1 = 1 km), origin at ground level in the middle of the footprint.
import * as THREE from "three";
import type { LngLat } from "@/data/geo";

export interface LandmarkSpec {
  name: string;
  point: LngLat;
  /** Rotation about the vertical axis, degrees. */
  turn?: number;
  /** Real building footprints closer than this (metres) are left out so they do not overlap the model. */
  clear: number;
  build: (m: Mats) => THREE.Group;
}

interface Mats { glass: THREE.Material; white: THREE.Material; steel: THREE.Material; dark: THREE.Material; green: THREE.Material }

const M = 0.001; // one metre

function mesh(g: THREE.Group, geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  g.add(o);
  return o;
}

/** Shear the top of a geometry so its roof slopes (dy per unit of x). */
function slant(geo: THREE.BufferGeometry, slope: number, fromY: number) {
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > fromY) p.setY(i, p.getY(i) + p.getX(i) * slope);
  geo.computeVertexNormals();
  return geo;
}

function burjKhalifa(m: Mats) {
  const g = new THREE.Group();
  const H = 828 * M;
  // Y-shaped plan: three wings around a hexagonal core. The wings step back in a rising spiral.
  const tiers = 27, tierH = (585 * M) / tiers;
  for (let w = 0; w < 3; w++) {
    const wing = new THREE.Group();
    wing.rotation.y = (w * 2 * Math.PI) / 3;
    let len = 70 * M;
    for (let i = 0; i < tiers; i++) {
      if (i > 2 && i % 3 === w) len -= 7.4 * M;
      if (len < 6 * M) break;
      const width = (22 - i * 0.42) * M;
      const seg = new THREE.Mesh(new THREE.BoxGeometry(len, tierH, width), m.glass);
      seg.position.set(len / 2, i * tierH + tierH / 2, 0);
      seg.castShadow = true;
      wing.add(seg);
      const nose = new THREE.Mesh(new THREE.CylinderGeometry(width / 2, width / 2, tierH, 10), m.glass);
      nose.position.set(len, i * tierH + tierH / 2, 0);
      nose.castShadow = true;
      wing.add(nose);
    }
    g.add(wing);
  }
  mesh(g, new THREE.CylinderGeometry(9 * M, 17 * M, 600 * M, 6), m.glass, 0, 300 * M);
  mesh(g, new THREE.CylinderGeometry(4.5 * M, 9 * M, 110 * M, 6), m.steel, 0, 655 * M);
  mesh(g, new THREE.CylinderGeometry(0.6 * M, 4.5 * M, H - 710 * M, 6), m.steel, 0, 710 * M + (H - 710 * M) / 2);
  return g;
}

function burjAlArab(m: Mats) {
  const g = new THREE.Group();
  const H = 321 * M;
  // Sail: two glass wings meeting at a mast, with the curved fabric face between them.
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(78 * M, 0); s.bezierCurveTo(96 * M, 120 * M, 60 * M, 250 * M, 0, 300 * M); s.lineTo(0, 0);
  const sail = new THREE.ExtrudeGeometry(s, { depth: 10 * M, bevelEnabled: false, curveSegments: 24 });
  sail.translate(0, 0, -5 * M);
  mesh(g, sail, m.white);
  for (const side of [-1, 1]) {
    const wing = new THREE.ExtrudeGeometry(s, { depth: 14 * M, bevelEnabled: false, curveSegments: 24 });
    wing.translate(0, 0, -7 * M);
    const o = mesh(g, wing, m.glass);
    o.scale.set(0.82, 0.93, 1);
    o.rotation.y = side * 0.62;
  }
  mesh(g, new THREE.CylinderGeometry(1.6 * M, 2.4 * M, H, 8), m.steel, -1 * M, H / 2);
  // Exoskeleton arcs and the helipad
  for (const side of [-1, 1]) {
    const arc = mesh(g, new THREE.TorusGeometry(170 * M, 1.8 * M, 6, 30, 1.05), m.steel, -92 * M, 60 * M, side * 26 * M);
    arc.rotation.z = -0.1;
  }
  mesh(g, new THREE.CylinderGeometry(12 * M, 12 * M, 2 * M, 24), m.white, -20 * M, 212 * M);
  mesh(g, new THREE.CylinderGeometry(1 * M, 1 * M, 22 * M, 6), m.steel, -8 * M, 208 * M).rotation.z = 1.2;
  // Its own island
  mesh(g, new THREE.CylinderGeometry(95 * M, 100 * M, 3 * M, 3), m.dark, 20 * M, 1.5 * M).castShadow = false;
  return g;
}

function emiratesTowers(m: Mats) {
  const g = new THREE.Group();
  const one = (h: number, x: number, r: number) => {
    const body = slant(new THREE.CylinderGeometry(r, r, h, 3), 0.9, h / 2 - 0.0001);
    mesh(g, body, m.glass, x, h / 2).rotation.y = x > 0 ? Math.PI : 0;
    mesh(g, new THREE.CylinderGeometry(0.4 * M, 1.6 * M, 46 * M, 6), m.steel, x, h + 30 * M);
  };
  one(309 * M, -42 * M, 27 * M);
  one(265 * M, 42 * M, 25 * M);
  mesh(g, new THREE.BoxGeometry(150 * M, 12 * M, 60 * M), m.white, 0, 6 * M);
  return g;
}

function ainDubai(m: Mats) {
  const g = new THREE.Group();
  const R = 118 * M, hub = 126 * M;
  const wheel = new THREE.Group();
  wheel.position.y = hub;
  for (const z of [-4 * M, 4 * M]) wheel.add(Object.assign(new THREE.Mesh(new THREE.TorusGeometry(R, 1.6 * M, 6, 72), m.steel), { castShadow: true })).position.z = z;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.45 * M, 0.45 * M, R, 4), m.steel);
    spoke.position.set((Math.cos(a) * R) / 2, (Math.sin(a) * R) / 2, 0);
    spoke.rotation.z = a - Math.PI / 2;
    wheel.add(spoke);
  }
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(9 * M, 5 * M, 5 * M), m.glass);
    cabin.position.set(Math.cos(a) * (R + 5 * M), Math.sin(a) * (R + 5 * M), 0);
    wheel.add(cabin);
  }
  wheel.add(new THREE.Mesh(new THREE.CylinderGeometry(9 * M, 9 * M, 16 * M, 16).rotateX(Math.PI / 2), m.white));
  g.add(wheel);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const leg = mesh(g, new THREE.CylinderGeometry(2.6 * M, 3.4 * M, 142 * M, 8), m.white, sx * 30 * M, hub / 2, sz * 20 * M);
    leg.rotation.z = sx * 0.43; leg.rotation.x = -sz * 0.3;
  }
  return g;
}

function museumOfTheFuture(m: Mats) {
  const g = new THREE.Group();
  const mound = mesh(g, new THREE.SphereGeometry(60 * M, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), m.green);
  mound.scale.set(1, 0.3, 0.8);
  const ring = mesh(g, new THREE.TorusGeometry(26 * M, 13 * M, 18, 40), m.steel, 0, 57 * M);
  ring.scale.set(1.28, 1, 0.62);
  return g;
}

function dubaiFrame(m: Mats) {
  const g = new THREE.Group();
  const H = 150 * M, W = 93 * M;
  for (const x of [-W / 2, W / 2]) mesh(g, new THREE.BoxGeometry(11 * M, H, 14 * M), m.steel, x, H / 2);
  mesh(g, new THREE.BoxGeometry(W + 11 * M, 12 * M, 14 * M), m.steel, 0, H - 6 * M);
  mesh(g, new THREE.BoxGeometry(W + 30 * M, 6 * M, 26 * M), m.white, 0, 3 * M);
  return g;
}

function cayanTower(m: Mats) {
  const g = new THREE.Group();
  const floors = 36, fh = (306 * M) / floors;
  for (let i = 0; i < floors; i++) {
    const f = mesh(g, new THREE.BoxGeometry(34 * M, fh * 0.96, 30 * M), m.glass, 0, i * fh + fh / 2);
    f.rotation.y = (i / (floors - 1)) * (Math.PI / 2);
  }
  return g;
}

function atlantis(m: Mats) {
  const g = new THREE.Group();
  for (const x of [-1, 1]) {
    mesh(g, new THREE.BoxGeometry(150 * M, 62 * M, 34 * M), m.white, x * 115 * M, 31 * M);
    mesh(g, new THREE.BoxGeometry(46 * M, 93 * M, 38 * M), m.white, x * 46 * M, 46.5 * M);
    mesh(g, new THREE.ConeGeometry(11 * M, 26 * M, 8), m.steel, x * 46 * M, 106 * M);
  }
  mesh(g, new THREE.BoxGeometry(46 * M, 18 * M, 34 * M), m.white, 0, 84 * M);
  const arch = mesh(g, new THREE.TorusGeometry(23 * M, 5 * M, 6, 16, Math.PI), m.white, 0, 52 * M);
  arch.scale.z = 3.4;
  return g;
}

function grandMosque(m: Mats) {
  const g = new THREE.Group();
  mesh(g, new THREE.BoxGeometry(420 * M, 9 * M, 290 * M), m.white, 0, 4.5 * M);
  mesh(g, new THREE.BoxGeometry(150 * M, 26 * M, 250 * M), m.white, -120 * M, 22 * M);
  const dome = (r: number, x: number, z: number, y: number) => {
    mesh(g, new THREE.CylinderGeometry(r * 0.94, r * 0.94, r * 0.5, 20), m.white, x, y + r * 0.25, z);
    const d = mesh(g, new THREE.SphereGeometry(r, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), m.white, x, y + r * 0.5, z);
    d.scale.y = 1.25;
    mesh(g, new THREE.ConeGeometry(r * 0.08, r * 0.7, 6), m.steel, x, y + r * 1.95, z);
  };
  dome(33 * M, -120 * M, 0, 35 * M);
  dome(19 * M, -120 * M, -78 * M, 35 * M);
  dome(19 * M, -120 * M, 78 * M, 35 * M);
  for (let i = 0; i < 9; i++) for (const z of [-132 * M, 132 * M]) dome(7 * M, -30 * M + i * 26 * M, z, 9 * M);
  for (let i = 0; i < 8; i++) dome(7 * M, 196 * M, -92 * M + i * 26 * M, 9 * M);
  for (const [x, z] of [[-200, -138], [-200, 138], [203, -138], [203, 138]]) {
    mesh(g, new THREE.CylinderGeometry(5.5 * M, 7 * M, 70 * M, 8), m.white, x * M, 44 * M, z * M);
    mesh(g, new THREE.CylinderGeometry(7.5 * M, 7.5 * M, 3 * M, 8), m.white, x * M, 80 * M, z * M);
    mesh(g, new THREE.CylinderGeometry(3.6 * M, 4.6 * M, 22 * M, 8), m.white, x * M, 92 * M, z * M);
    mesh(g, new THREE.ConeGeometry(4 * M, 12 * M, 8), m.steel, x * M, 109 * M, z * M);
  }
  return g;
}

function etihadTowers(m: Mats) {
  const g = new THREE.Group();
  const t: [number, number, number][] = [[305, -70, -18], [277, -22, 24], [260, 30, -14], [234, 78, 26], [218, 122, -10]];
  for (const [h, x, z] of t) {
    const geo = slant(new THREE.CylinderGeometry(13 * M, 21 * M, h * M, 20), 1.5, (h * M) / 2 - 0.0001);
    const o = mesh(g, geo, m.glass, x * M, (h * M) / 2, z * M);
    o.scale.z = 0.7; o.rotation.y = x * 4;
  }
  mesh(g, new THREE.BoxGeometry(250 * M, 16 * M, 90 * M), m.white, 26 * M, 8 * M);
  return g;
}

function aldarHq(m: Mats) {
  const g = new THREE.Group();
  const coin = mesh(g, new THREE.SphereGeometry(62 * M, 32, 20), m.glass, 0, 60 * M);
  coin.scale.z = 0.26;
  mesh(g, new THREE.TorusGeometry(62 * M, 1.6 * M, 6, 48), m.steel, 0, 60 * M);
  return g;
}

function louvre(m: Mats) {
  const g = new THREE.Group();
  mesh(g, new THREE.BoxGeometry(230 * M, 9 * M, 210 * M), m.white, 0, 4.5 * M);
  const d = mesh(g, new THREE.SphereGeometry(90 * M, 40, 10, 0, Math.PI * 2, 0, Math.PI / 2), m.steel, 0, 12 * M);
  d.scale.y = 0.22;
  return g;
}

function capitalGate(m: Mats) {
  const g = new THREE.Group();
  const geo = new THREE.CylinderGeometry(22 * M, 19 * M, 160 * M, 20);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + 80 * M) / (160 * M); p.setX(i, p.getX(i) + t * t * 52 * M); }
  geo.computeVertexNormals();
  mesh(g, geo, m.glass, 0, 80 * M);
  return g;
}

export const LANDMARK_MODELS: LandmarkSpec[] = [
  { name: "Burj Khalifa", point: [55.2744, 25.1972], clear: 150, turn: 20, build: burjKhalifa },
  { name: "Burj Al Arab", point: [55.1853, 25.1412], clear: 160, turn: 215, build: burjAlArab },
  { name: "Emirates Towers", point: [55.2824, 25.2175], clear: 130, turn: 35, build: emiratesTowers },
  { name: "Ain Dubai", point: [55.1238, 25.0797], clear: 140, turn: 40, build: ainDubai },
  { name: "Museum of the Future", point: [55.282, 25.2192], clear: 70, turn: 30, build: museumOfTheFuture },
  { name: "Dubai Frame", point: [55.3003, 25.2354], clear: 80, turn: 60, build: dubaiFrame },
  { name: "Cayan Tower", point: [55.1449, 25.0868], clear: 45, build: cayanTower },
  { name: "Atlantis The Palm", point: [55.1172, 25.1304], clear: 260, turn: -42, build: atlantis },
  { name: "Sheikh Zayed Grand Mosque", point: [54.475, 24.4128], clear: 330, turn: 12, build: grandMosque },
  { name: "Etihad Towers", point: [54.3207, 24.458], clear: 190, turn: -35, build: etihadTowers },
  { name: "Aldar Headquarters", point: [54.5748, 24.4414], clear: 90, turn: 50, build: aldarHq },
  { name: "Louvre Abu Dhabi", point: [54.3984, 24.5337], clear: 170, build: louvre },
  { name: "Capital Gate", point: [54.4343, 24.4186], clear: 60, turn: 180, build: capitalGate },
];

export function landmarkMaterials(): Mats {
  return {
    glass: new THREE.MeshStandardMaterial({ color: 0xcfc6ff, roughness: 0.22, metalness: 0.55, emissive: 0x3b2a8f, emissiveIntensity: 0.22 }),
    white: new THREE.MeshStandardMaterial({ color: 0xf6f3ff, roughness: 0.6, metalness: 0.05 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xe6e0ff, roughness: 0.3, metalness: 0.7, emissive: 0x4a3aa8, emissiveIntensity: 0.15 }),
    dark: new THREE.MeshStandardMaterial({ color: 0xb9aee8, roughness: 0.9, metalness: 0 }),
    green: new THREE.MeshStandardMaterial({ color: 0x8f86c9, roughness: 0.95, metalness: 0 }),
  };
}
