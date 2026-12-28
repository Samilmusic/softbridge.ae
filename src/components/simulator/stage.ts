// The live district of the Business Simulator: loads the baked city, moves its traffic and people, and takes the camera
// along the steps of a company formation, from the chosen business up to the emirate and back down to its plot.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import type { Family, StageId } from "@/lib/simulator";
import type { Brand } from "@/lib/brief";
import { Lens } from "./lens";
import { HAZE, materials, shared } from "./light";
import { createSigns } from "./sign";
import { createAerial, emiratePoint } from "./aerial";
import { createTraffic, type Mover } from "./traffic";

export interface Rect { x: number; y: number; w: number; h: number }
export interface Scene { business: Family | null; at: StageId | null; map: boolean; emirate: string | null; /** Whose landscape stands around the district, as in its file names; and whether the visitor is just arriving there. */ where: string; arrival: boolean; pins: string[]; /** Residence visas asked for. */ team: number; brand: Brand | null; plan: boolean }
export interface StageOptions { base: string; small: boolean; calm: boolean; onReady: () => void; onFail: () => void; onEmirate: (e: string) => void; labels: () => Map<string, HTMLElement> }
export interface Stage { set: (s: Scene) => void; safe: (r: Rect) => void; dispose: () => void; /** For tests and still pictures: advance by seconds and draw once. */ step: (dt: number, draw?: boolean) => void; settled: () => boolean }

const FOV = 29, io = (t: number) => t * t * (3 - 2 * t), clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** Aim x, y, z; the side and height the camera looks from; half width and height that must be seen; door x, z. */
interface Shot { x: number; y: number; z: number; az: number; el: number; hw: number; hh: number }
const HOME: Shot = { x: 6, y: 12.5, z: -18, az: -0.42, el: 0.072, hw: 46, hh: 20 }, HOME_SMALL: Shot = { x: -4, y: 11.5, z: -18, az: -0.46, el: 0.10, hw: 25, hh: 31 };
const SHOT: Record<Family, Shot> = {
  restaurant: { x: -22.8, y: 3.7, z: -5, az: -0.52, el: 0.10, hw: 14.2, hh: 6.6 }, shop: { x: 18.6, y: 4.3, z: -3, az: -0.62, el: 0.092, hw: 10.4, hh: 6.2 }, salon: { x: 33.4, y: 4.3, z: -3, az: 0.36, el: 0.092, hw: 10.4, hh: 6.2 },
  office: { x: -21.5, y: 20.5, z: -50, az: 0.42, el: 0.04, hw: 17, hh: 21 }, logistics: { x: 43, y: 4.6, z: -47, az: 0.3, el: 0.15, hw: 24, hh: 10.5 },
};
const DOOR: Record<Family, [x: number, y: number, z: number, wide: number]> = { restaurant: [-24.7, 0.3, 2.2, 5], shop: [18.8, 0.17, 1.4, 5], salon: [33.8, 0.17, 1.4, 5], office: [-22.5, 0.17, -40.4, 9], logistics: [44, 0.03, -42.5, 7] };
/** Places on a building an approval can point at. */
const POINT: Record<Family, [number, number, number][]> = { restaurant: [[-17.6, 7.4, -14.5], [-24.8, 3.2, -2.9], [-13, 2.6, -3]], shop: [[14, 10.4, -11], [18.8, 3.2, -1.8], [24, 3.4, -1.8]], salon: [[37, 10, -9], [33.8, 3.2, -1.8], [29, 3.4, -1.8]], office: [[-28, 30, -45.6], [-22.5, 4.2, -43], [-14, 16, -45.6]], logistics: [[31, 13, -58], [38.1, 4.4, -49.6], [65, 5, -46.8]] };

/** 200 degrees of wall around the north of the district; the picture on it reaches from 3 degrees below to 17 above the horizon. */
function arcWall() {
  const A = 96, B = 20, R = 236, pos: number[] = [], uv: number[] = [], ix: number[] = [];
  for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const a = ((-100 + (200 * i) / A) * Math.PI) / 180, l = ((-3 + (20 * j) / B) * Math.PI) / 180; pos.push(R * Math.sin(a), 9 + R * Math.tan(l), 20 - R * Math.cos(a)); uv.push(i / A, j / B); if (i < A && j < B) { const q = j * (A + 1) + i; ix.push(q, q + 1, q + A + 2, q, q + A + 2, q + A + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
}

export function createStage(cv: HTMLCanvasElement, root: HTMLElement, o: StageOptions): Stage | null {
  let renderer: THREE.WebGLRenderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: "high-performance" }); } catch { return null; }
  renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 3, 1600), u = shared(), make = materials(u), base = `${o.base}media/district/`, s = o.small ? "-s" : "";
  let dead = false, raf = 0, last = 0, now = 0, dirty = true, visible = true, ratio = 1, slow = 0, ready = false;
  const owned: { dispose: () => void }[] = [], own = <T extends { dispose: () => void }>(x: T) => { owned.push(x); return x; };

  /* ---- pictures ---- */
  const black = own(new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)); black.needsUpdate = true;
  const images = new THREE.TextureLoader(), picture = (name: string) => images.loadAsync(`${base}${name}.webp`).then((t) => { own(t); t.flipY = true; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.colorSpace = THREE.NoColorSpace; if (dead) t.dispose(); return t; });
  const env = (t: THREE.Texture) => { t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; };
  u.uEnv.value = u.uEnvNight.value = black;

  /* ---- the city ---- */
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), signs = createSigns(); scene.add(signs.group);
  const later: { name: string; mat: THREE.ShaderMaterial }[] = [], counts = new Map<string, { mesh: THREE.InstancedMesh; lit: THREE.InstancedBufferAttribute }[]>();
  interface Inst { inst: [string, number, number, number, number, number, number, number][]; plots: Record<Family, [number, number, number, number]> }
  let data: Inst | null = null; const props = new Map<string, THREE.BufferGeometry>(), propMat = make.prop(), lowMat = make.prop(0.6);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), Z = new THREE.Vector3();
  const pose = (x: number, y: number, z: number, turn: number, k: number) => M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, (turn * Math.PI) / 180), Z.setScalar(k));
  /** One draw call for all copies of a thing. */
  const many = (name: string, n: number) => { const g = props.get(name); if (!g || !n) return null; const c = g.clone(), lit = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); c.setAttribute("aLit", lit); const m = new THREE.InstancedMesh(c, /^(tree|palm|lamp|truck|van)/.test(name) ? propMat : lowMat /* people and cars hide nothing: they stay */, n); m.frustumCulled = false; own(c); own(m); scene.add(m); counts.set(name, [...(counts.get(name) ?? []), { mesh: m, lit }]); return { mesh: m, lit }; };

  const traffic = createTraffic(o.small), live: { of: ReturnType<typeof many>; k: number; m: Mover }[] = []; let shades: THREE.InstancedMesh | null = null;
  const team: { of: NonNullable<ReturnType<typeof many>>; k: number; i: number }[] = []; let spots: THREE.InstancedMesh | null = null;
  const TEAM = ["man_suit", "woman_b", "man_kandura", "woman_abaya", "man_b", "woman_a"], LONG: Record<string, number> = { car: 2.6, suv: 2.7, van: 3.2 };
  const build = (city: THREE.Group, things: THREE.Group, day: Map<string, THREE.Texture>) => {
    const corner = make.corner(), glass = { glass: make.glass(0.05), glass_tower: make.glass(0.17) } as Record<string, THREE.ShaderMaterial>; own(corner); Object.values(glass).forEach(own);
    city.updateMatrixWorld(true);
    for (const node of [...city.children]) { const m = node as THREE.Mesh, [g, kind] = (node.userData.name ?? node.name).split("|"); if (!m.isMesh) continue;
      if (kind === "atlas") { const mat = own(make.atlas(day.get(g)!, black)); m.material = mat; later.push({ name: g, mat }); } else if (kind === "corner") m.material = corner; else { m.material = glass[kind]; m.renderOrder = 3; }
      m.frustumCulled = g !== "ground"; scene.add(m); }
    things.updateMatrixWorld(true);
    for (const node of things.children) { const m = node as THREE.Mesh; if (!m.isMesh) continue; const g = m.geometry.clone(); /* undo the packing of the positions */ const p = g.attributes.position, f = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { P.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); P.toArray(f, i * 3); } g.setAttribute("position", new THREE.BufferAttribute(f, 3)); props.set((node.userData.name ?? node.name).split("|")[0].slice(5), own(g)); }
    const by = new Map<string, Inst["inst"]>(); for (const i of data!.inst) by.set(i[0], [...(by.get(i[0]) ?? []), i]);
    by.forEach((all, name) => { const list = o.small && /^(tree|palm|planting)/.test(name) ? all.filter((q, i) => q[3] > -90 || i % 2) : all; const x = many(name, list.length); if (x) list.forEach(([, px, py, pz, turn, k, sun, sky], i) => { x.mesh.setMatrixAt(i, pose(px, py, pz, turn, k)); x.lit.setXYZW(i, sun, sky, 0, 0); }); });
    // what moves
    const names = new Map<string, Mover[]>(); for (const m of traffic.movers) names.set(m.prop, [...(names.get(m.prop) ?? []), m]); names.forEach((list, name) => { const x = many(name, list.length); if (x) list.forEach((m, k) => live.push({ of: x, k, m })); });
    const quad = own(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)); quad.setAttribute("aSun", new THREE.InstancedBufferAttribute(new Float32Array(live.length + 12).fill(1), 1)); shades = own(new THREE.InstancedMesh(quad, own(make.shade()), live.length + 12)); shades.frustumCulled = false; shades.renderOrder = 1; scene.add(shades);
    TEAM.forEach((n, j) => { const x = many(n, 2); if (x) for (const k of [0, 1]) team.push({ of: x, k, i: j + k * TEAM.length }); }); spots = own(new THREE.InstancedMesh(quad, own(make.spot()), 12)); spots.frustumCulled = false; spots.renderOrder = 2; scene.add(spots);
    const flag = new THREE.Mesh(own(new THREE.PlaneGeometry(3.4, 1.7, 18, 4).translate(1.75, 0, 0)), own(make.flag())); flag.position.set(-9.6, 12.4, -39.2); scene.add(flag);
    counts.forEach((l) => l.forEach((x) => { x.mesh.instanceMatrix.needsUpdate = true; x.lit.needsUpdate = true; }));
  };

  /* ---- the seven emirates: a landscape around the district, and one picture for the arrival ---- */
  interface Land { day: THREE.Texture | null; night: THREE.Texture | null }
  const wide = o.small || renderer.capabilities.maxTextureSize < 8192 ? "-s" : "", land = new Map<string, Land>(), views = new Map<string, THREE.Texture | null>(), asked = new Set<string>(); let here = "dubai", evenings = false;
  const plain = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.premultiplyAlpha = false; t.needsUpdate = true; return t; };
  /** Fetches what an emirate needs. The scene that is on the screen stays there in the meantime. */
  const fetchLand = (e: string) => {
    if (!land.has(e) && !asked.has(e)) { asked.add(e); picture(`view-${e}-day${wide}`).then((t) => { land.set(e, { day: plain(t), night: null }); renderer.initTexture(t); if (evenings) night(e); }).catch(() => { land.set(e, { day: null, night: null }); }).finally(() => { asked.delete(e); wake(); }); }
  };
  const fetchView = (e: string) => { const k = `${e}${tallView() ? "-tall" : ""}`; if (!views.has(k) && !asked.has(`@${k}`)) { asked.add(`@${k}`); picture(`arrival-${k}`).then((t) => { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; views.set(k, t); renderer.initTexture(t); }).catch(() => { views.set(k, null); }).finally(() => { asked.delete(`@${k}`); wake(); }); } return k; };
  const night = (e: string) => { const l = land.get(e); if (l?.day && !l.night && !asked.has(`n${e}`)) { asked.add(`n${e}`); picture(`view-${e}-night`).then((t) => { l.night = plain(t); if (here === e) surround(e); wake(); }).catch(() => {}); } };
  const horizonMat = own(make.horizon(black)), wall = new THREE.Mesh(own(arcWall()), horizonMat); wall.frustumCulled = false; wall.renderOrder = 0.5; wall.visible = false; scene.add(wall);
  const surround = (e: string) => {
    const l = land.get(e); if (!l) return; here = e; if (l.day) { horizonMat.uniforms.tDay.value = l.day; horizonMat.uniforms.tNight.value = l.night ?? black; wall.visible = true; if (evenings) night(e); }
    // Two landscapes stay in memory, the older ones make room.
    land.delete(e); land.set(e, l); for (const k of [...land.keys()].slice(0, -2)) { const old = land.get(k)!; old.day?.dispose(); old.night?.dispose(); land.delete(k); asked.delete(`n${k}`); }
  };
  const tallView = () => H > W * 0.95;
  const viewMat = own(new THREE.ShaderMaterial({ toneMapped: false, depthTest: false, depthWrite: false, uniforms: { t: { value: black as THREE.Texture }, uK: { value: new THREE.Vector4(1, 1, 0, 0) } }, vertexShader: "varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: "uniform sampler2D t; uniform vec4 uK; varying vec2 vU; void main() { vec2 u = clamp((vU - 0.5) * uK.xy + 0.5 + uK.zw, 0.001, 0.999); gl_FragColor = vec4(pow(texture2D(t, u).rgb, vec3(2.2)) * 4.0, 1.0); }" })), viewScene = new THREE.Scene(), viewQuad = new THREE.Mesh(own(new THREE.PlaneGeometry(2, 2)), viewMat); viewQuad.frustumCulled = false; viewScene.add(viewQuad);

  /* ---- the line around the plot ---- */
  const lineMat = own(make.line()), line = new THREE.Mesh(new THREE.BufferGeometry(), lineMat); line.renderOrder = 5; line.frustumCulled = false; line.visible = false; scene.add(line);
  const outline = (f: Family) => {
    const [x0, x1, y0, y1] = data!.plots[f], c = [[x0, -y0], [x0, -y1], [x1, -y1], [x1, -y0], [x0, -y0]], pos: number[] = [], at: number[] = [], ix: number[] = []; let run = 0; const long = 2 * (x1 - x0 + y1 - y0), w = 0.16;
    for (let i = 0; i < 4; i++) { const [ax, az] = c[i], [bx, bz] = c[i + 1], l = Math.hypot(bx - ax, bz - az), nx = ((bz - az) / l) * w, nz = (-(bx - ax) / l) * w, a = run / long, b = (run + l) / long, k = pos.length / 3; run += l;
      pos.push(ax - nx, 0.21, az - nz, ax + nx, 0.21, az + nz, bx + nx, 0.21, bz + nz, bx - nx, 0.21, bz - nz, ax, 0.2, az, bx, 0.2, bz, bx, 3.4, bz, ax, 3.4, az); at.push(a, -1, a, -1, b, -1, b, -1, a, 0, b, 0, b, 1, a, 1); ix.push(k, k + 1, k + 2, k, k + 2, k + 3, k + 4, k + 5, k + 6, k + 4, k + 6, k + 7); }
    line.geometry.dispose(); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("aAt", new THREE.Float32BufferAttribute(at, 2)); g.setIndex(ix); line.geometry = g;
    (u.uPlot.value as THREE.Vector4).set((x0 + x1) / 2, -(y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2);
  };

  const aerial = own(createAerial(o.small, () => wake()));
  Promise.all([loader.loadAsync(`${base}district.glb`), loader.loadAsync(`${base}props.glb`), fetch(`${base}district.json`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Inst>; }), Promise.all([...["ground", "restaurant", "shop", "office", "logistics", "around"].map((g) => `${g}-day${s}`), `sky-day${s}`, "reflect-day", `view-dubai-day${wide}`].map(picture))]).then(([city, things, d, pics]) => {
    if (dead) return; data = d; const day = new Map(["ground", "restaurant", "shop", "office", "logistics", "around"].map((g, i) => [g, pics[i]] as const)); u.uEnv.value = env(pics[7]);
    const skyTex = env(pics[6]), skyMat = own(make.sky(skyTex)), sky = new THREE.Mesh(own(new THREE.SphereGeometry(10, 48, 32)), skyMat); sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);
    build(city.scene, things.scene, day); land.set("dubai", { day: plain(pics[8]), night: null }); surround("dubai"); ready = true; if (want.business) focusOn(want.business); renderer.compile(scene, camera); o.onReady(); wake();
    // The evening comes later; nobody waits for it.
    const quiet = () => { for (const l of later) picture(`${l.name}-night${s}`).then((t) => { l.mat.uniforms.tNight.value = t; wake(); }).catch(() => {}); evenings = true; night(here); picture("reflect-night").then((t) => { u.uEnvNight.value = env(t); }).catch(() => {}); };
    window.setTimeout(quiet, 400);
  }).catch(() => { if (!dead) o.onFail(); });

  /* ---- wishes ---- */
  let want: Scene = { business: null, at: null, map: false, emirate: null, where: "dubai", arrival: false, pins: [], team: 0, brand: null, plan: false }, focus: Family | null = null, dim = 0, mapT = 0, eve = 0, lineT = 0, teamT = 0, pinKey = "", hover: string | null = null; const mapFrom = new THREE.Vector3(1.5, 0, 1);
  const focusOn = (f: Family) => { if (!data || focus === f) return; focus = f; outline(f); lineT = 0; };

  /* ---- camera ---- */
  let safeR: Rect = { x: 0, y: 0, w: 1, h: 1 }, W = 1, H = 1;
  interface Cam extends Shot { ox: number; oy: number; sw: number; sh: number }
  const goal = (): Cam => {
    const r = safeR, frame = { ox: r.x + r.w / 2, oy: r.y + r.h / 2, sw: r.w, sh: r.h }, tall = r.h > r.w * 0.9;
    if (!want.business) return { ...(tall || o.small ? HOME_SMALL : HOME), ox: W / 2, oy: H * (tall || o.small ? 0.5 : 0.535), sw: W * 0.97, sh: H * 0.5 };
    const b = SHOT[want.business], c = { ...b, ...frame }, side = b.az < 0 ? 1 : -1, d = DOOR[want.business];
    switch (want.at) {
      case "jurisdiction": return { ...c, y: b.y * 1.25, el: 0.115, az: b.az * 0.8, hw: b.hw * 1.6, hh: b.hh * 1.4 };
      case "licence": return { ...c, x: (b.x + d[0]) / 2, y: want.business === "office" ? 8 : 3.4, z: (b.z + d[2]) / 2, az: want.business === "office" ? 0.6 : b.az + side * 0.16, el: 0.085, hw: b.hw * 0.78, hh: want.business === "office" ? 9 : b.hh * 0.82 };
      case "approvals": return { ...c, az: b.az + side * 0.34, el: want.business === "office" ? 0.1 : 0.2, hw: b.hw * 1.04, hh: b.hh * 1.12 };
      case "visas": return { ...c, x: d[0], y: 2.2, z: d[2], az: want.business === "office" ? 0.6 : b.az * 0.72, el: 0.09, hw: Math.max(8, b.hw * 0.62), hh: 4.6 };
      case "launch": return { ...c, y: b.y + b.hh * 0.12, az: b.az * 1.12, el: b.el * 0.86, hw: b.hw * 1.16, hh: b.hh * 1.2 };
      default: return c;
    }
  };
  const cam: Cam = goal(); let first = true; const vel: Record<string, number> = {};
  const drag = { az: 0, el: 0, on: false, x: 0, y: 0, moved: 0, vx: 0 }, ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  const lens = own(new Lens(renderer, cv, root, () => wake(), o.small ? 2 : 4)), mapCam = new THREE.PerspectiveCamera(30, 1, 0.5, 400), look = new THREE.Vector3();
  const place = () => {
    const f = H / 2 / Math.tan((FOV * Math.PI) / 360), rise = io(clamp(mapT * 2)); let shift = 0; const dist0 = f * Math.max(cam.hw / (cam.sw / 2), cam.hh / (cam.sh / 2));
    const idle = o.calm ? 0 : Math.sin(now * 0.11) * (want.business ? 0.035 : 0.05), az = cam.az + drag.az + idle + ptr.sx * 0.035, el = Math.min(1.35, Math.max(0.03, cam.el + drag.el - ptr.sy * 0.012 + (1.25 - cam.el) * rise)), dist = Math.max(16, dist0) * (1 + 3.2 * rise * rise);
    camera.position.set(cam.x + Math.sin(az) * Math.cos(el) * dist, Math.max(2.2, cam.y + Math.sin(el) * dist), cam.z + Math.cos(az) * Math.cos(el) * dist); { // An architect's camera: it looks straight ahead and moves the picture instead, so that walls stay upright.
      const flatD = Math.hypot(camera.position.x - cam.x, camera.position.z - cam.z), drop = Math.atan2(camera.position.y - cam.y, flatD), pitch = drop * THREE.MathUtils.smoothstep(drop, 0.24, 0.62); camera.lookAt(cam.x, camera.position.y - Math.tan(pitch) * flatD, cam.z); shift = f * Math.tan(drop - pitch); }
    u.uNear.value = want.business && mapT === 0 ? dist * (want.business === "salon" ? 0.92 /* a palm stands right before its sign */ : want.at === "launch" || want.at === "jurisdiction" ? (W < 760 ? 0.86 : 0.5) : W < 760 ? 0.89 : 0.82) : 0; camera.near = Math.max(1.5, dist * 0.06); camera.far = 2400; camera.aspect = W / H; camera.setViewOffset(W, H, W / 2 - cam.ox, H / 2 + shift - cam.oy, W, H); camera.updateMatrixWorld();
    lens.focus.set(dist * 2 + 330, dist * 3 + 1200, 1.6); (u.uAir.value as THREE.Vector2).set(dist * 0.9 + 60, dist + 560);
    // The map: seen whole, or from just above the emirate while arriving and leaving.
    const k = io(clamp((mapT - 0.5) * 2)), r = safeR, aspect = r.w / r.h, narrow = W < 760, whole = narrow ? Math.max(54 / aspect, 38) : Math.max(40, 74 / aspect), d2 = whole * (0.20 + 0.80 * k), tilt = 0.98 - 0.14 * (1 - k);
    look.set(narrow ? 10.5 : 0.9, 0, narrow ? -4.5 : -0.6).lerp(mapFrom, 1 - k); const c2 = Math.sin(now * 0.09) * 0.03 * (o.calm ? 0 : 1) + ptr.sx * 0.03; mapCam.position.set(look.x + Math.sin(c2) * Math.cos(tilt) * d2, Math.sin(tilt) * d2, look.z + Math.cos(c2) * Math.cos(tilt) * d2); mapCam.lookAt(look); mapCam.aspect = W / H; mapCam.fov = (2 * Math.atan(Math.tan((30 * Math.PI) / 360) * (H / Math.max(200, r.h)) * 0.94) * 180) / Math.PI; mapCam.setViewOffset(W, H, W / 2 - (r.x + r.w / 2), H / 2 - (r.y + r.h / 2), W, H); mapCam.updateMatrixWorld();
  };
  const resize = () => {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; W = w; H = h;
    // Never more pixels than the device can move: fewer on phones, and fewer again when frames arrive late.
    const cap = o.small ? 1.9e6 : 3.6e6; ratio = Math.min(devicePixelRatio || 1, 2, Math.max(0.75, Math.sqrt((cap * (1 - slow * 0.24)) / (w * h))));
    renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); lens.resize(w, h, ratio); wake();
  };
  const ro = new ResizeObserver(resize); ro.observe(cv);

  /* ---- from place to place ---- */
  let view: "city" | "map" | "arrival" = "city", viewKey = "", mixT = 1, stay = 0, waited = 0;
  /** Changes what is shown. The old picture is held and the new one comes through it; nothing is ever shown before it has arrived. */
  const cut = (to: typeof view, height: number) => { if (mixT < 0.75) return; lens.hold(); mixT = 0; lens.mix = 0; const was = view; view = to; mapT = height; if (to === "arrival") { stay = 0; const k = `${want.where}${tallView() ? "-tall" : ""}`; viewMat.uniforms.t.value = views.get(k) ?? black; viewKey = k; } if (to === "city") { if (here !== want.where) surround(want.where); first = was !== "city"; } };
  const turn = (dt: number, fast: number) => {
    const e = want.where; if (want.business || want.map) { fetchLand(e); if (want.arrival || want.emirate) fetchView(e); }
    const k = `${e}${tallView() ? "-tall" : ""}`, seen = views.get(k), has = (v: typeof view) => v === "map" || (v === "arrival" ? !!seen : land.has(e)), wish = want.map ? "map" : want.arrival && seen !== null ? "arrival" : "city"; waited = has(wish) ? 0 : waited + dt; if (wish === "city" && waited > 12 && !land.has(e)) land.set(e, { day: null, night: null });
    const to = has(wish) ? wish : view;
    if (view === "map") { const h = to === "map" ? 1 : 0; mapT = toward(mapT, h, dt * 0.46 * fast); if (to === "city" && mapT < 0.5) cut("city", o.calm ? 0 : 0.34); else if (to === "arrival" && mapT < 0.66) cut("arrival", 0); }
    else if (view === "city") { if (to === "map") { mapT = toward(mapT, 0.5, dt * 0.5 * fast); if (mapT >= (o.calm ? 0 : 0.3)) cut("map", o.calm ? 1 : 0.55); } else { mapT = toward(mapT, 0, dt * 0.34 * fast); if (to === "arrival") cut("arrival", 0); else if (here !== e && land.has(e) && mixT >= 0.75) cut("city", mapT); } }
    else if (to === "city") cut("city", o.calm ? 0 : 0.1); else if (to === "map") cut("map", 0.7); else if (viewKey !== k) cut("arrival", 0);
  };

  /* ---- one moment ---- */
  const v = new THREE.Vector3(), project = (p: THREE.Vector3, c: THREE.Camera): [number, number] => { v.copy(p).project(c); return [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H]; };
  let still = false;
  const toward = (x: number, to: number, by: number) => (Math.abs(to - x) <= by ? to : x + Math.sign(to - x) * by);
  const advance = (dt: number) => {
    now += dt; u.uTime.value = now; const fast = o.calm ? 99 : 1; let move = false; const ease = (k: number) => 1 - Math.exp(-dt * k), near = (a: number, b: number) => { if (a !== b) move = true; return b; };
    if (!ready) { still = false; return false; }
    // Camera: a spring without overshoot, so that every move starts and ends softly.
    const g = goal(); for (const key of Object.keys(g) as (keyof Cam)[]) { if (first || o.calm) { cam[key] = g[key]; vel[key] = 0; continue; } const w = key === "ox" || key === "oy" || key === "sw" || key === "sh" ? 3.4 : 1.75, x = cam[key] - g[key], q = ((vel[key] ?? 0) + w * x) * dt, e = Math.exp(-w * dt); vel[key] = ((vel[key] ?? 0) - w * q) * e; cam[key] = g[key] + (x + q) * e; if (Math.abs(x) > 0.002) move = true; } first = false;
    turn(dt, fast); if (mixT < 1) { mixT = near(mixT, Math.min(1, mixT + dt / (o.calm ? 0.35 : 1.25))); lens.mix = io(mixT); } if (view === "arrival") { stay += dt; if (!o.calm && stay < 12) move = true; }
     if (want.emirate) mapFrom.lerp(emiratePoint(want.emirate), o.calm ? 1 : ease(3)); if (mapT > 0.4) { aerial.paint(want.emirate, hover); if (aerial.step(!!(want.emirate ?? hover), ease(5))) move = true; }
    const showDim = want.business && !(want.plan && want.at === "launch") ? 1 : 0; dim = near(dim, toward(dim, showDim, dt * 0.8 * fast)); u.uDim.value = io(dim);
    eve = near(eve, toward(eve, want.at === "launch" ? 1 : 0, dt * 0.36 * fast)); const e = io(eve); (u.uDay.value as THREE.Vector3).set(1 - 0.90 * e, 1 - 0.875 * e, 1 - 0.80 * e); u.uLamp.value = e; (u.uHaze.value as THREE.Color).copy(HAZE).lerp(evening, e); renderer.toneMappingExposure = 1.16 + 0.5 * e;
    // the plot
    if (want.business) focusOn(want.business); const drawLine = want.business && want.at && want.at !== "activity" && view === "city" && mapT < 0.35 ? 1 : 0; lineT = near(lineT, toward(lineT, drawLine, dt * (drawLine ? 0.55 : 1.6) * fast)); line.visible = lineT > 0; lineMat.uniforms.uDraw.value = io(lineT) * (1 - 0.0) ;
    signs.signs.forEach((q, f) => { q.draw(f === want.business ? want.brand : null); q.set(f === want.business && want.brand ? Math.max(e, 0.85) : e * 0.9, f === want.business || !want.business ? 0 : io(dim)); });
    // streets
    if (view === "city") {
      const run = o.calm ? 0 : dt; traffic.step(run); for (const l of live) { const m = l.m; if (!l.of) continue; const car = LONG[m.prop.split("_")[0]]; l.of.mesh.setMatrixAt(l.k, pose(m.x, car ? 0 : 0.15, m.z, m.turn, 1)); l.of.lit.setXYZW(l.k, 1, 1, m.phase, m.walk); } live.forEach((l, i) => { const L = LONG[l.m.prop.split("_")[0]], a = (l.m.turn * Math.PI) / 180; if (L) { M.makeRotationY(a).scale(Z.set(L, 1, 1.12)).setPosition(l.m.x + 0.25, 0.03, l.m.z - 0.18); } else M.makeRotationY(-0.9).scale(Z.set(0.95, 1, 0.3)).setPosition(l.m.x + 0.75, 0.175, l.m.z - 0.6); shades!.setMatrixAt(i, M); });
      // the team in front of its own door, one person for every visa
      const n = want.business && (want.at === "visas" || (want.plan && want.at === "launch")) ? Math.min(12, want.team) : 0; teamT = o.calm ? n : n > teamT ? Math.min(n, teamT + dt * 3.2) : Math.max(n, teamT - dt * 7); const f = focus ?? "restaurant", [dx, dy, dz, wide] = DOOR[f], total = Math.max(1, Math.min(12, want.team));
      for (const t of team) { const k = clamp(teamT - t.i), row = Math.floor(t.i / 6), cols = Math.min(6, total - row * 6), x = dx + (cols > 1 ? ((t.i % 6) / (cols - 1) - 0.5) * Math.min(wide, cols * 1.15) : 0) + row * 0.3, z = dz + row * 1.1 + 0.12 * (t.i % 2); t.of.mesh.setMatrixAt(t.k, pose(x, dy, z, ((t.i * 23) % 50) - 25, k <= 0 ? 0 : 0.6 + 0.4 * io(k))); t.of.lit.setXYZW(t.k, 0.75, 1, 0, 0); spots!.setMatrixAt(t.i, M.makeScale(0.62 * io(k), 1, 0.62 * io(k)).setPosition(x, dy + 0.03, z)); shades!.setMatrixAt(live.length + t.i, M.makeRotationY(-0.9).scale(Z.set(0.9 * k, 1, 0.3 * k)).setPosition(x + 0.7, dy + 0.02, z - 0.55)); }
      shades!.count = live.length + team.length; shades!.instanceMatrix.needsUpdate = true; spots!.instanceMatrix.needsUpdate = true; spots!.visible = teamT > 0.01;
      counts.forEach((l) => l.forEach((x) => { if (x.mesh.userData.live ?? (x.mesh.userData.live = live.some((q) => q.of?.mesh === x.mesh) || team.some((q) => q.of.mesh === x.mesh))) { x.mesh.instanceMatrix.needsUpdate = true; x.lit.needsUpdate = true; } }));
    }
    if (!drag.on) { drag.az += drag.vx * dt; drag.vx *= Math.exp(-dt * 3); drag.az *= Math.exp(-dt * 0.35); drag.el *= Math.exp(-dt * 0.5); if (Math.abs(drag.vx) > 0.002) move = true; }
    ptr.sx += (ptr.x - ptr.sx) * ease(2.5); ptr.sy += (ptr.y - ptr.sy) * ease(2.5); still = !move && mixT >= 1; return move;
  };
  const evening = new THREE.Color(0.10, 0.095, 0.16), tip = new THREE.Vector3();
  const draw = () => {
    if (!ready) return; place(); const up = view === "map"; lens.dusk = io(eve); lens.sharp = view !== "city";
    if (view === "arrival") { // the picture covers the window, drifts closer, and leaves the free part of the page its middle
      const t = viewMat.uniforms.t.value as THREE.Texture, im = t.image as { width: number; height: number }, a = W / H, b = im.width / im.height, high = (safeR.y + safeR.h / 2) / H < 0.46, z = (high ? (H > W ? 1.2 : 1.12) : 1.03) + 0.075 * (1 - Math.exp(-stay / 9)), kx = (a > b ? 1 : a / b) / z, ky = (a > b ? b / a : 1) / z, dx = ((safeR.x + safeR.w / 2) / W - 0.5) * kx, room = (1 - kx) / 2, roomY = (1 - ky) / 2;
      (viewMat.uniforms.uK.value as THREE.Vector4).set(kx, ky, clamp(-dx + ptr.sx * 0.006, -room, room), clamp(-ptr.sy * 0.004 - roomY * (high ? 1 : 0.25), -roomY, roomY));
    }
    lens.render(view === "arrival" ? viewScene : up ? aerial.scene : scene, up ? mapCam : camera, now);
    const ls = o.labels(); ls.forEach((el, key) => {
      let on = 0, at: [number, number] | null = null;
      if (key[0] === "@") { const f = want.business, p = f && POINT[f][+key.slice(1)]; if (p) { at = project(tip.set(...p), camera); on = want.at === "approvals" && view === "city" && mapT < 0.1 ? 1 : 0; } }
      else { at = project(emiratePoint(key), mapCam); on = view === "map" ? clamp((mapT - 0.8) * 6) : 0; }
      if (at) { el.style.transform = `translate(${at[0].toFixed(1)}px,${at[1].toFixed(1)}px)`; el.style.opacity = String(on); }
    });
  };
  let acc = 0, frames = 0, spent = 0;
  const tick = (t: number) => {
    raf = 0; if (dead || !visible) return; const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016); last = t; acc += dt;
    if (ready && frames++ > 20) { spent += dt; if (frames === 80) { if (spent / 59 > 0.03 && slow < 3) { slow++; resize(); } frames = 0; spent = 0; } }
    const move = advance(dt); if (move || dirty || (!o.calm && acc > 0.015)) { acc = 0; dirty = false; draw(); }
    if (move || !o.calm) raf = requestAnimationFrame(tick);
  };
  let manual = false;
  const wake = () => { dirty = true; if (!raf && !dead && visible && !manual) { last = 0; raf = requestAnimationFrame(tick); } };

  /* ---- hands ---- */
  const ray = new THREE.Raycaster(), hit = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), mapCam); return aerial.at(ray.ray); }, onMap = () => want.map && view === "map" && mapT > 0.85;
  const down = (e: PointerEvent) => { drag.on = true; drag.x = e.clientX; drag.y = e.clientY; drag.moved = 0; drag.vx = 0; };
  const mv = (e: PointerEvent) => {
    if (e.pointerType === "mouse") { ptr.x = (e.clientX / innerWidth) * 2 - 1; ptr.y = (e.clientY / innerHeight) * 2 - 1; }
    if (drag.on) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; const lim = want.business ? 0.42 : 0.3; drag.az = clamp(drag.az - dx * 0.003, -lim, lim); drag.vx = -dx * 0.03; if (e.pointerType === "mouse") drag.el = clamp(drag.el + dy * 0.002, -0.1, 0.3); wake(); }
    else if (e.target === cv) { const h = onMap() ? hit(e) : null; if (h !== hover) { hover = h; cv.style.cursor = h ? "pointer" : ""; wake(); } }
  };
  const up = (e: PointerEvent) => { if (drag.on && drag.moved < 7 && onMap() && e.target === cv) { const h = hit(e); if (h) o.onEmirate(h); } drag.on = false; };
  cv.addEventListener("pointerdown", down); addEventListener("pointermove", mv, { passive: true }); addEventListener("pointerup", up); addEventListener("pointercancel", up);
  let inView = true; const see = () => { visible = inView && !document.hidden; if (visible) wake(); }, io2 = new IntersectionObserver(([e]) => { inView = e.isIntersecting; see(); }); io2.observe(cv); document.addEventListener("visibilitychange", see);
  const lost = (e: Event) => { e.preventDefault(); o.onFail(); }; cv.addEventListener("webglcontextlost", lost);
  resize();
  return {
    set(q) { want = q; const k = q.pins.join(); if (k !== pinKey) { pinKey = k; aerial.pins(q.pins); } if (!q.map) { hover = null; cv.style.cursor = ""; } wake(); },
    safe(r) { safeR = r; wake(); },
    step(dt, d = true) { manual = true; cancelAnimationFrame(raf); raf = 0; for (let t = 0; t < dt; t += 0.05) advance(0.05); if (d) draw(); },
    settled: () => ready && still,
    dispose() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); io2.disconnect(); document.removeEventListener("visibilitychange", see); removeEventListener("pointermove", mv); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); cv.removeEventListener("pointerdown", down); cv.removeEventListener("webglcontextlost", lost); signs.dispose(); line.geometry.dispose(); propMat.dispose(); lowMat.dispose(); owned.forEach((x) => x.dispose()); scene.traverse((q) => (q as THREE.Mesh).geometry?.dispose()); renderer.dispose(); },
  };
}
