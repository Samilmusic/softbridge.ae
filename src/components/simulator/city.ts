// The miniature city around the platform: real footprints and heights of the chosen emirate, cut out of the
// Business Atlas data (scripts/simulator/city.py), with the Atlas's own models of the well-known buildings.
import * as THREE from "three";
import { LANDMARK_MODELS, landmarkMaterials } from "@/components/atlas/landmarks";

const KX = 111.32 * Math.cos((24.4 * Math.PI) / 180), KZ = 110.57;
/** Centre, turn in degrees and where that centre stands behind the platform. Centres mirror city.py. */
export const CITY: Record<string, { file: string; at: [number, number]; turn: number; z: number; x?: number; tall?: number }> = {
  Dubai: { file: "dubai", at: [55.279, 25.2045], turn: -38, z: -26, x: 15 },
  "Abu Dhabi": { file: "abu-dhabi", at: [54.35, 24.48], turn: 150, z: -27, x: 0, tall: 1.5 },
  Sharjah: { file: "sharjah", at: [55.385, 25.325], turn: 140, z: -27, tall: 1.9 },
  Ajman: { file: "ajman", at: [55.438, 25.406], turn: 150, z: -26, tall: 2.1 },
  "Umm Al Quwain": { file: "umm-al-quwain", at: [55.56, 25.57], turn: 180, z: -24, tall: 3 },
  "Ras Al Khaimah": { file: "ras-al-khaimah", at: [55.95, 25.785], turn: 160, z: -24, tall: 2.4 },
  Fujairah: { file: "fujairah", at: [56.338, 25.125], turn: 90, z: -25, tall: 2.4 },
};
const S = 11.5; // units per kilometre
const CLEAR = 13.2; // room left around the platform

export interface City { group: THREE.Group; rise: { value: number } }

export async function loadCity(name: string, base: string, small: boolean): Promise<City> {
  const spec = CITY[name] ?? CITY.Dubai, r = await fetch(`${base}data/simulator/city-${spec.file}.bin`);
  if (!r.ok) throw new Error("city");
  const d = new DataView(await r.arrayBuffer()), group = new THREE.Group(), rise = { value: 0 }, tall = (spec.tall ?? 1.25) * S;
  const cx = (spec.at[0] - 54) * KX, cz = -(spec.at[1] - 24.4) * KZ, a = (spec.turn * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), X0 = spec.x ?? 0;
  const place = (x: number, z: number): [number, number] => { const u = (x - cx) * S, v = (z - cz) * S; return [u * ca + v * sa + X0, -u * sa + v * ca + spec.z]; };
  const free = (x: number, z: number) => Math.hypot(x, z) > CLEAR && z < 3 - Math.abs(x) * 0.2;
  const marks = LANDMARK_MODELS.map((l) => ({ l, p: place((l.point[0] - 54) * KX, -(l.point[1] - 24.4) * KZ) })).filter(({ p }) => Math.hypot(p[0] - X0, p[1] - spec.z) < 52 && free(...p));
  const pos: number[] = [], nor: number[] = [], info: number[] = [], idx: number[] = [];
  const push = (x: number, y: number, z: number, n: [number, number, number], h: number, s: number) => { pos.push(x, y, z); nor.push(...n); info.push(h, s); };
  let o = 0, k = 0;
  while (o < d.byteLength) {
    const ox = d.getInt32(o, true), oz = d.getInt32(o + 4, true), hm = d.getUint16(o + 8, true) / 10, n = d.getUint8(o + 10), at = o + 11; o = at + n * 4; k++;
    const [mx, mz] = place(ox / 1000, oz / 1000), far = Math.hypot(mx - X0, mz - spec.z);
    if (!free(mx, mz) || marks.some(({ l, p }) => Math.hypot(p[0] - mx, p[1] - mz) < (l.clear / 1000) * S)) continue;
    const h = Math.max(0.12, (hm / 1000) * tall) * Math.min(1, 1.6 - far / 58), seed = (Math.sin(k * 12.9898) * 43758.5453) % 1, ring: THREE.Vector2[] = [];
    if (h <= 0.05) continue;
    for (let i = 0; i < n; i++) { const [x, z] = place((ox + d.getInt16(at + i * 4, true) / 2) / 1000, (oz + d.getInt16(at + i * 4 + 2, true) / 2) / 1000); ring.push(new THREE.Vector2(x, z)); }
    if (THREE.ShapeUtils.isClockWise(ring)) ring.reverse();
    for (let i = 0; i < n; i++) { const p = ring[i], q = ring[(i + 1) % n], l = Math.hypot(q.x - p.x, q.y - p.y) || 1, w = pos.length / 3, nn: [number, number, number] = [(q.y - p.y) / l, 0, -(q.x - p.x) / l]; push(p.x, 0, p.y, nn, h, seed); push(q.x, 0, q.y, nn, h, seed); push(q.x, h, q.y, nn, h, seed); push(p.x, h, p.y, nn, h, seed); idx.push(w, w + 2, w + 1, w, w + 3, w + 2); }
    const w = pos.length / 3; for (const p of ring) push(p.x, h, p.y, [0, 1, 0], h, seed); for (const t of THREE.ShapeUtils.triangulateShape(ring, [])) idx.push(w + t[0], w + t[2], w + t[1]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("aInfo", new THREE.Float32BufferAttribute(info, 2)); g.setIndex(idx);
  const m = new THREE.MeshStandardMaterial({ color: 0x3f3c6c, roughness: 0.5, metalness: 0.1, envMapIntensity: 0.6, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uRise = rise;
    sh.vertexShader = "attribute vec2 aInfo; uniform float uRise; varying vec3 vW; varying vec3 vWN; varying vec2 vI;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
 float sbT = clamp(uRise * 2.2 - fract(abs(aInfo.y) * 7.3) * 0.7 - length(position.xz) * 0.012, 0.0, 1.0); sbT = 1.0 - pow(1.0 - sbT, 3.0);
 transformed.y *= sbT; if (sbT < 0.002) transformed.y = -2.0; vW = transformed; vWN = normal; vI = aInfo;`);
    // Floors and window bays, lit at random; the foot of every building sits in shade.
    sh.fragmentShader = "varying vec3 vW; varying vec3 vWN; varying vec2 vI;\n" + sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
 float sbWall = 1.0 - step(0.5, abs(vWN.y)), sbU = abs(vWN.x) > abs(vWN.z) ? vW.z : vW.x; vec2 sbC = vec2(sbU / ${small ? "0.19" : "0.085"}, vW.y / ${small ? "0.15" : "0.07"}), sbF = fwidth(sbC);
 vec2 sbQ = abs(fract(sbC) - 0.5); float sbWin = (1.0 - smoothstep(0.26, 0.34, sbQ.x)) * (1.0 - smoothstep(0.24, 0.34, sbQ.y)) * sbWall, sbKeep = 1.0 - smoothstep(0.35, 0.9, max(sbF.x, sbF.y));
 diffuseColor.rgb *= mix(1.0, 0.62, sbWin * sbKeep) * mix(1.0, 0.9, sbWall * (1.0 - sbKeep)); diffuseColor.rgb *= mix(0.42, 1.0, smoothstep(0.0, 0.9, vW.y)) ;`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
 float sbR = fract(sin(dot(floor(sbC) + vI.y * 17.0, vec2(12.9898, 78.233))) * 43758.5453); totalEmissiveRadiance += mix(vec3(1.0, 0.72, 0.46), vec3(0.80, 0.76, 1.0), step(0.93, sbR)) * (sbWin * sbKeep * step(0.80, sbR) * (0.5 + 1.6 * fract(sbR * 57.0)) + sbWall * (1.0 - sbKeep) * 0.13) * smoothstep(0.02, 0.2, vW.y);`);
  };
  group.add(new THREE.Mesh(g, m));
  const mats = landmarkMaterials(), tone = (x: THREE.Material, c: number, r: number, mt: number) => { const s = x as THREE.MeshStandardMaterial; s.color.set(c); s.roughness = r; s.metalness = mt; s.envMapIntensity = 0.9; };
  tone(mats.glass, 0x5d5a92, 0.3, 0.35); tone(mats.white, 0x7f7cab, 0.55, 0); tone(mats.steel, 0x7f7cab, 0.3, 0.5); tone(mats.dark, 0x4a427e, 0.8, 0); tone(mats.green, 0x3c3568, 0.9, 0);
  for (const { l, p } of marks) { const q = l.build(mats); q.rotation.y = ((l.turn ?? 0) * Math.PI) / 180 + a; q.position.set(p[0], 0, p[1]); q.scale.set(S, tall, S); q.traverse((x) => { x.castShadow = false; x.receiveShadow = false; }); q.userData.tall = tall; group.add(q); }
  group.position.y = -0.95;
  return { group, rise };
}
/** Lets the landmark models rise together with the rest. */
export function riseCity(c: City, t: number) { c.rise.value = t; for (const q of c.group.children) if (q.userData.tall) { const e = 1 - Math.pow(1 - Math.min(1, Math.max(0, t * 1.5 - 0.2)), 3); q.visible = e > 0.01; q.scale.y = q.userData.tall * Math.max(0.001, e); } }
export function disposeCity(c: City) { c.group.removeFromParent(); c.group.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); }); }
