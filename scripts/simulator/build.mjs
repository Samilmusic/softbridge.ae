// node build.mjs [room ...]  →  public/media/simulator/<room>.glb and <room>-floor.webp
// Light is baked here once, so phones only have to draw it: every vertex stores what it receives from the
// studio's sky and from the room's own lamps, traced with shadows and one bounce.
import * as THREE from "three";
import { MeshBVH } from "three-mesh-bvh";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Document, NodeIO } from "@gltf-transform/core";
import { EXTMeshoptCompression, KHRMeshQuantization } from "@gltf-transform/extensions";
import { reorder, quantize } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";
import path from "node:path"; import fs from "node:fs"; import { fileURLToPath } from "node:url";
import { ROOMS } from "./scenes.mjs"; import { ALBEDO, SEE_THROUGH, EMISSIVE } from "./albedo.mjs";

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../public/media/simulator"); fs.mkdirSync(OUT, { recursive: true });
const RAYS = +(process.env.RAYS || 72), FRAYS = +(process.env.FRAYS || 80), FW = 384, FH = 268;
const clean = (g) => { let c = g.index ? g : g; if (!c.attributes.normal) c.computeVertexNormals(); for (const k of Object.keys(c.attributes)) if (!["position", "normal", "uv"].includes(k)) c.deleteAttribute(k); c.morphAttributes = {}; return c.index ? c : mergeVertices(c, 1e-4); };
// Even directions over a hemisphere around +z, cosine weighted.
const dirs = (n) => Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n, a = i * 2.399963, r = Math.sqrt(u); return [Math.cos(a) * r, Math.sin(a) * r, Math.sqrt(1 - u)]; });
/** Studio light from a direction: a broad soft box above, haze at the horizon, a little from the floor. */
const sky = (x, y, z) => (y > 0 ? 0.42 + 0.78 * y + 0.35 * Math.max(0, x * 0.5 + z * 0.45) : 0.22);

function tracer(pieces, room, upTo = 3) {
  const geos = [], tri = [];
  for (const q of pieces) { if (q.layer > upTo) continue; for (const [g, m] of q.parts) { if (SEE_THROUGH.has(m) || q.mode === "slide") continue; const c = new THREE.BufferGeometry(); c.setAttribute("position", g.attributes.position); c.setIndex(g.index); geos.push(c); const n = g.index.count / 3; for (let i = 0; i < n; i++) tri.push(m); } }
  const floor = new THREE.PlaneGeometry(room.w, room.d).rotateX(-Math.PI / 2); floor.deleteAttribute("uv"); floor.deleteAttribute("normal"); geos.push(floor); tri.push(room.floor, room.floor);
  const all = mergeGeometries(geos), bvh = new MeshBVH(all, { indirect: true, targetLeafSize: 6 }), ray = new THREE.Ray(), P = new THREE.Vector3(), N = new THREE.Vector3(), T = new THREE.Vector3(), B = new THREE.Vector3(), L = new THREE.Vector3();
  const lampsAt = (o, n, out, k) => { for (const l of room.lamps) { L.set(...l.p).sub(o); const d = L.length(); if (d > 7) continue; L.divideScalar(d); const c = L.dot(n); if (c <= 0) continue; ray.origin.copy(o); ray.direction.copy(L); const h = bvh.raycastFirst(ray, THREE.DoubleSide, 0, d - 0.36); if (h && h.distance < d - 0.36) continue; const e = (k * c) / (d * d + 0.12); out[0] += l.c[0] * e; out[1] += l.c[1] * e; out[2] += l.c[2] * e; } };
  /** [r, g, b, sky] at a point; sky is what remains when the lamps are off. null when the point is buried. */
  return (pos, nor, set, off = 0.012) => {
    N.copy(nor).normalize(); P.copy(pos).addScaledVector(N, off); T.set(Math.abs(N.y) > 0.9 ? 1 : 0, Math.abs(N.y) > 0.9 ? 0 : 1, 0).cross(N).normalize(); B.crossVectors(N, T);
    let s = 0, back = 0; const c = [0, 0, 0], o = P.clone(), n = N.clone();
    for (const [a, b, d] of set) {
      ray.origin.copy(o); ray.direction.set(T.x * a + B.x * b + n.x * d, T.y * a + B.y * b + n.y * d, T.z * a + B.z * b + n.z * d);
      const h = bvh.raycastFirst(ray, THREE.DoubleSide);
      if (!h) { s += sky(ray.direction.x, ray.direction.y, ray.direction.z); continue; }
      if (h.face.normal.dot(ray.direction) > 0 && h.distance < 0.25) { back++; continue; }
      const m = tri[h.faceIndex], al = ALBEDO[m] ?? ALBEDO.default, g = 0.34 * Math.min(1, 0.25 + h.distance * 0.6); s += ((al[0] + al[1] + al[2]) / 3) * g * 1.25;
      const w = Math.min(1, h.distance); for (let k = 0; k < 3; k++) c[k] += EMISSIVE.test(m) ? 0 : al[k] * 0.4 * w * [1, 0.76, 0.56][k];
    }
    if (back > set.length * 0.5) return null;
    s /= set.length; for (let k = 0; k < 3; k++) c[k] = (c[k] / set.length) * Math.min(1, room.lamps.length / 6);
    lampsAt(o, n, c, 0.62);
    return [s * 0.92 + c[0], s * 0.92 + c[1], s + c[2], s];
  };
}
/** Drops points that change neither shape (1.5 mm) nor light nor pattern. */
function lighten(pos, nor, col, uv, index, error) {
  const n = pos.length / 3, S = 9, at = new Float32Array(n * S);
  for (let v = 0; v < n; v++) { at.set([nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2], col[v * 4] / 255, col[v * 4 + 1] / 255, col[v * 4 + 2] / 255, col[v * 4 + 3] / 255, uv[v * 2], uv[v * 2 + 1]], v * S); }
  const [idx] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(index), pos, 3, at, S, [0.02, 0.02, 0.02, 0.09, 0.09, 0.09, 0.09, 0.2, 0.2], null, 0, error, ["ErrorAbsolute"]);
  const map = new Int32Array(n).fill(-1), keep = []; const out = idx.map((i) => (map[i] < 0 ? ((map[i] = keep.length), keep.push(i), map[i]) : map[i]));
  const take = (a, k) => { const o = new a.constructor(keep.length * k); keep.forEach((v, j) => { for (let q = 0; q < k; q++) o[j * k + q] = a[v * k + q]; }); return o; };
  return { index: out, pos: take(pos, 3), nor: take(nor, 3), col: take(col, 4), uv: take(uv, 2), n: keep.length };
}
const enc = (v) => Math.round(Math.min(1, Math.sqrt(Math.max(0, v) / 2.6)) * 255); // decode: v * v * 2.6

async function build(name) {
  const t0 = Date.now(), room = ROOMS[name]();
  for (const q of room.pieces) q.parts = q.parts.map(([g, m]) => [clean(g), m]);
  // Pieces that depend on an answer are left out of what others see, so no shadow stays behind without its object.
  const fixed = room.pieces.filter((q) => !q.tag), trace = tracer(fixed, room), set = dirs(RAYS), a = new THREE.Vector3(), b = new THREE.Vector3();
  let verts = 0, tris = 0; const doc = new Document(); doc.createBuffer(); const scene = doc.createScene(name), mats = new Map();
  const mat = (m) => { if (!mats.has(m)) mats.set(m, doc.createMaterial(m)); return mats.get(m); };
  const acc = (arr, type, norm = false) => doc.createAccessor().setArray(arr).setType(type).setNormalized(norm).setBuffer(doc.getRoot().listBuffers()[0]);
  room.pieces.forEach((q, i) => {
    const own = q.tag ? tracer([...fixed.filter((f) => f.layer < 2), q], room) : trace, by = new Map();
    for (const [g, m] of q.parts) by.set(m, [...(by.get(m) ?? []), g]);
    const bb = new THREE.Box3(); for (const [g] of q.parts) { g.computeBoundingBox(); bb.union(g.boundingBox); }
    const c = bb.getCenter(new THREE.Vector3()); c.y = q.mode === "down" && q.layer === 3 ? bb.max.y : bb.min.y;
    const node = doc.createNode(`p|${q.layer}|${i}|${q.mode}|${q.tag}`).setTranslation([c.x, c.y, c.z]); scene.addChild(node);
    for (const [m, list] of by) {
      const g = mergeGeometries(list.map((x) => { if (!x.attributes.uv) x.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(x.attributes.position.count * 2), 2)); return x; }), false), P = g.attributes.position, N = g.attributes.normal, n = P.count, col = new Uint8Array(n * 4), bad = [];
      if (!EMISSIVE.test(m) && m !== "contact") for (let v = 0; v < n; v++) { a.fromBufferAttribute(P, v); b.fromBufferAttribute(N, v); const l = own(a, b, set, m === "metalPanel" ? 0.09 : undefined); // ribbed sheets are lit as one flat wall
        if (!l) { bad.push(v); col[v * 4 + 3] = 0; continue; } for (let k = 0; k < 4; k++) col[v * 4 + k] = enc(l[k]); }
      for (const v of bad) { for (let k = 0; k < 4; k++) col[v * 4 + k] = 60; }
      const pos = new Float32Array(P.array); for (let v = 0; v < n; v++) { pos[v * 3] -= c.x; pos[v * 3 + 1] -= c.y; pos[v * 3 + 2] -= c.z; }
      const e = lighten(pos, new Float32Array(N.array), col, new Float32Array(g.attributes.uv.array), g.index.array, m === "metalPanel" ? 0.0006 : 0.0028); if (!e.index.length) continue;
      const idx = e.n > 65535 ? e.index : new Uint16Array(e.index);
      const prim = doc.createPrimitive().setIndices(acc(idx, "SCALAR")).setAttribute("POSITION", acc(e.pos, "VEC3")).setAttribute("NORMAL", acc(e.nor, "VEC3")).setAttribute("COLOR_0", acc(e.col, "VEC4", true)).setMaterial(mat(m));
      if (/^(oak|walnut|pine|plaster|stone|trav|marble|concrete|tile|fabric|leather|linen|rug|screen|art|cardboard|metal|mirror|steel)/.test(m)) prim.setAttribute("TEXCOORD_0", acc(e.uv.map((x) => (x + 10) / 32), "VEC2"));
      node.addChild(doc.createNode(m).setMesh(doc.createMesh(m).addPrimitive(prim))); verts += e.n; tris += idx.length / 3;
    }
  });
  scene.setExtras({ w: room.w, d: room.d, floor: room.floor });
  await MeshoptEncoder.ready;
  await doc.transform(reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 13, quantizeNormal: 8, quantizeTexcoord: 14, quantizeColor: 8 }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
  await io.write(path.join(OUT, `${name}.glb`), doc);
  console.log(name, "verts", verts, "tris", tris, "pieces", room.pieces.length, "kB", Math.round(fs.statSync(path.join(OUT, `${name}.glb`)).size / 1024), ((Date.now() - t0) / 1000).toFixed(0) + "s");
  // Floor: four pictures side by side, one for every stage of the assembly.
  const px = Buffer.alloc(FW * 2 * FH * 2 * 3), up = new THREE.Vector3(0, 1, 0), fs2 = dirs(FRAYS);
  for (let l = 0; l < 4; l++) {
    const t = tracer(fixed.map((q) => ({ ...q, parts: q.parts.filter(([, m]) => !/^rug/.test(m)) })), room, l), ox = (l % 2) * FW, oy = (l >> 1) * FH;
    const W2 = FW / 2, H2 = FH / 2, buf = Buffer.alloc(W2 * H2 * 3);
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) { a.set(((x + 0.5) / W2 - 0.5) * room.w, 0, ((y + 0.5) / H2 - 0.5) * room.d); const q = t(a, up, fs2) ?? [0.12, 0.12, 0.12, 0.12], v = l < 3 ? [q[3] * 0.92, q[3] * 0.92, q[3]] : q; for (let k = 0; k < 3; k++) buf[(y * W2 + x) * 3 + k] = enc(v[k]); }
    const big = await sharp(buf, { raw: { width: W2, height: H2, channels: 3 } }).blur(0.7).resize(FW, FH, { kernel: "cubic" }).raw().toBuffer();
    for (let y = 0; y < FH; y++) big.copy(px, ((oy + y) * FW * 2 + ox) * 3, y * FW * 3, (y + 1) * FW * 3);
  }
  await sharp(px, { raw: { width: FW * 2, height: FH * 2, channels: 3 } }).webp({ quality: 82 }).toFile(path.join(OUT, `${name}-floor.webp`));
  console.log(name, "floor done", ((Date.now() - t0) / 1000).toFixed(0) + "s");
}
await MeshoptSimplifier.ready; MeshoptSimplifier.useExperimentalFeatures = true;
for (const n of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(ROOMS)) await build(n);
