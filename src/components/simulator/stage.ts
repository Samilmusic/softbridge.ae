// The studio of the Business Simulator: platform, light, city, camera, and the assembly of the chosen business.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import type { Family } from "@/lib/simulator";
import { createMaterials } from "./materials";
import { Lens } from "./lens";
import { brandScreen, createSign } from "./sign";
import type { Brand } from "@/lib/brief";
import { createTable, emiratePoint } from "./table";
import { disposeCity, loadCity, riseCity, type City } from "./city";

export interface Rect { x: number; y: number; w: number; h: number }
export interface Scene { room: Family | null; /** 0 shell, 1 fixtures, 2 furniture, 3 lights on. -1 empty platform. */ layer: number; tags: string[]; map: boolean; emirate: string | null; pins: string[]; view: "open" | "build" | "plan"; /** Name and logo on the sign. */ brand: Brand | null }
export interface StageOptions { base: string; small: boolean; calm: boolean; onReady: () => void; onFail: () => void; onEmirate: (e: string) => void; labels: () => Map<string, HTMLElement> }
export interface Stage { set: (s: Scene) => void; safe: (r: Rect) => void; dispose: () => void; /** For tests and still pictures: advance by seconds and draw once. */ step: (dt: number, draw?: boolean) => void; settled: () => boolean }

interface Piece { node: THREE.Object3D; layer: number; mode: string; tag: string; home: THREE.Vector3; h: number; t: number; delay: number }
interface Room { top: number; group: THREE.Group; pieces: Piece[]; floor: { value: number }; slab: THREE.Mesh }

const TOP = 0, GROUND = -0.95, FOV = 25;
const out = (t: number) => 1 - Math.pow(1 - t, 3.4), io = (t: number) => t * t * (3 - 2 * t);
const HAZE = 0x565080, DEEP = 0x0c0f26;

export function createStage(cv: HTMLCanvasElement, root: HTMLElement, o: StageOptions): Stage | null {
  let renderer: THREE.WebGLRenderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: "high-performance" }); } catch { return null; }
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 4, 220), mats = createMaterials(renderer.capabilities.getMaxAnisotropy());
  scene.fog = new THREE.Fog(HAZE, 52, 118); scene.background = new THREE.Color(HAZE);
  let dead = false, raf = 0, last = 0, now = 0, dirty = true, visible = true, ratio = 1, slow = 0;

  /* ---- light: a large soft box, a violet edge light, and one warm sun that casts the shadows ---- */
  { const s = new THREE.Scene(), add = (c: number, p: number, w: number, h: number, x: number, y: number, z: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(p), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    const dome = new THREE.Mesh(new THREE.SphereGeometry(30, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }", fragmentShader: "varying vec3 p; void main(){ float h = normalize(p).y; gl_FragColor = vec4(mix(vec3(0.36,0.31,0.62), mix(vec3(0.62,0.54,0.88), vec3(0.17,0.16,0.40), smoothstep(0.0,0.8,h)), smoothstep(-0.25,0.05,h)), 1.0); }" })); s.add(dome);
    add(0xffffff, 9, 14, 8, -7, 15, 8); add(0xfff0e2, 5, 5, 12, 16, 7, 8); add(0xa595ff, 6, 18, 4, 0, 6, -20); add(0xffffff, 6, 3, 10, -18, 6, -3);
    const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(s, 0.02, 0.1, 100); scene.environment = rt.texture; scene.environmentIntensity = 0.62; pm.dispose(); s.traverse((m) => (m as THREE.Mesh).geometry?.dispose()); }
  const sun = new THREE.DirectionalLight(0xfff0de, 2.5); sun.position.set(-9, 19, 13); sun.castShadow = true; sun.shadow.mapSize.setScalar(o.small ? 1536 : 2048); sun.shadow.radius = 4.5; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.07;
  { const c = sun.shadow.camera; c.left = -11.5; c.right = 11.5; c.top = 11; c.bottom = -11; c.near = 4; c.far = 46; } scene.add(sun);
  const edge = new THREE.DirectionalLight(0x8a72ff, 1.5); edge.position.set(12, 9, -16); scene.add(edge);

  /* ---- backdrop, ground, platform ---- */
  const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color(HAZE) }, b: { value: new THREE.Color(DEEP) }, w: { value: new THREE.Color(0xe0a08c) } },
    vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "uniform vec3 a; uniform vec3 b; uniform vec3 w; varying vec3 p; void main(){ vec3 d = normalize(p); float h = d.y; vec3 c = mix(a, b, 1.0 - exp(-max(0.0, h) * 9.5)); c = mix(c, w, 0.42 * smoothstep(0.0, 0.03, h) * exp(-max(0.0, h) * 16.0) * smoothstep(-0.5, 0.6, d.x)); gl_FragColor = vec4(c, 1.0); }" })); sky.renderOrder = -2; scene.add(sky);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(150, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x181932, roughness: 0.5, metalness: 0, envMapIntensity: 0.5 })); ground.position.y = GROUND; ground.receiveShadow = true;
  // The ground darkens softly around the platform, as it would under a real plinth.
  (ground.material as THREE.MeshStandardMaterial).onBeforeCompile = (sh) => { sh.vertexShader = "varying vec3 vG;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vG = position;"); sh.fragmentShader = "varying vec3 vG;\n" + sh.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n float sbD = length(vG.xz); diffuseColor.rgb *= mix(0.38, 1.0, smoothstep(9.4, 15.0, sbD)); vec2 sbN = abs(fract(vG.xz / 2.3) - 0.5); float sbLine = 1.0 - smoothstep(0.0, 0.018, 0.5 - max(sbN.x, sbN.y)); diffuseColor.rgb *= 1.0 - 0.16 * sbLine * (1.0 - smoothstep(20.0, 60.0, sbD));").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.26, 0.19, 0.95) * exp(-max(0.0, sbD - 9.4) * 1.1) * 0.55;"); };
  scene.add(ground);
  const R = 9.4, platform = new THREE.Group(), stone = new THREE.MeshStandardMaterial({ color: 0xcfc8dc, roughness: 0.3, envMapIntensity: 0.6 });
  const disc = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [R - 0.16, 0], [R - 0.05, -0.03], [R, -0.12], [R, -0.62], [R - 0.12, -0.72], [R - 0.5, -0.76]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 160), stone); disc.receiveShadow = disc.castShadow = true;
  stone.onBeforeCompile = (sh) => { sh.vertexShader = "varying vec3 vP;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vP = position;"); sh.uniforms.uEmpty = empty; sh.uniforms.uWarm = warm; sh.fragmentShader = "varying vec3 vP; uniform float uEmpty; uniform float uWarm;\n" + sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
 float sbR = length(vP.xz), sbUp = step(-0.02, vP.y), sbA = atan(vP.z, vP.x);
 float sbTick = (1.0 - smoothstep(0.006, 0.012, abs(fract(sbA * 57.29578 / 3.0) - 0.5) * 0.05236 * sbR)) * step(8.72, sbR) * step(sbR, 8.72 + 0.18 + 0.14 * step(0.9, fract(floor(sbA * 57.29578 / 3.0) / 10.0 + 0.95)));
 float sbRing = 1.0 - smoothstep(0.010, 0.022, abs(sbR - 8.62)); diffuseColor.rgb *= 1.0 - 0.34 * max(sbTick, sbRing) * sbUp; diffuseColor.rgb *= mix(1.0, mix(1.06, 0.40, smoothstep(2.0, 9.6, sbR)), 0.35 + 0.65 * uEmpty);`).replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
 // The outline of a room still to come, drawn in light on the empty platform.
 vec2 sbQ = abs(vP.xz) - vec2(5.68, 3.98); float sbE = max(sbQ.x, sbQ.y), sbPlan = (1.0 - smoothstep(0.012, 0.035, abs(sbE))) + 0.35 * exp(-abs(sbE) * 5.0); totalEmissiveRadiance += vec3(0.42, 0.30, 1.0) * sbPlan * uEmpty * sbUp;
 // Lamp light falling out of the finished room.
 totalEmissiveRadiance += vec3(0.50, 0.30, 0.15) * exp(-max(sbE, 0.0) * 0.95) * smoothstep(-6.0, 5.0, vP.x + vP.z) * uWarm * sbUp * 0.55;`); };
  const empty = { value: 1 }, warm = { value: 0 };
  const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x8b74ff).multiplyScalar(2.2) }), ring = new THREE.Mesh(new THREE.TorusGeometry(R - 0.34, 0.035, 10, 200).rotateX(Math.PI / 2), ringMat); ring.position.y = -0.8; platform.add(disc, ring);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.7, R - 0.7, 0.3, 120), new THREE.MeshStandardMaterial({ color: 0x3a3468, roughness: 0.7 })); foot.position.y = GROUND + 0.1; platform.add(foot); platform.position.y = TOP - 0.18; scene.add(platform);

  /* ---- things that come and go ---- */
  const table = createTable(); table.group.visible = false; scene.add(table.group);
  const holder = new THREE.Group(); scene.add(holder);
  const sign = createSign(); let signT = 0, signed = "", screenArt: THREE.Texture | null = null, plainArt: THREE.Texture | null = null;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), rooms = new Map<string, Promise<Room>>();
  let want: Scene = { room: null, layer: -1, tags: [], map: false, emirate: null, pins: [], view: "open", brand: null }, room: Room | null = null, roomName: Family | null = null, city: City | null = null, cityName = "", cityAsked = "", cityWant = "Dubai", cityT = 0, mapT = 0, lampT = 0, shownE: string | null = null, hover: string | null = null;
  const landing = new THREE.Vector3(0, 2.4, 0);
  const load = (name: Family) => {
    let r = rooms.get(name);
    if (!r) rooms.set(name, (r = loader.loadAsync(`${o.base}media/simulator/${name}.glb`).then((g) => {
      const group = new THREE.Group(), info = (g.scene.userData ?? {}) as { w: number; d: number; floor: string }, pieces: Piece[] = [], order = [0, 0, 0, 0], w = info.w ?? 11, d = info.d ?? 7.6;
      for (const node of [...g.scene.children]) {
        const [, l, , mode, tag] = (node.userData.name ?? node.name).split("|"), layer = +l, bb = new THREE.Box3().setFromObject(node);
        node.traverse((q) => { const m = q as THREE.Mesh; if (!m.isMesh) return; const name2 = (m.material as THREE.Material).name; m.material = mats.get(name2); const see = /^(pane|glass|sheer|contact|glow|strip|screen)$/.test(name2) || /^glow|^strip/.test(name2); m.castShadow = !see; m.receiveShadow = !see && name2 !== "metalPanel"; /* ribs finer than the shadow map */ if (/^(pane|glass|sheer|contact)$/.test(name2)) m.renderOrder = name2 === "contact" ? 1 : 3; });
        pieces.push({ node, layer, mode, tag, home: node.position.clone(), h: bb.max.y - bb.min.y, t: 0, delay: order[layer]++ }); group.add(node); node.visible = false;
      }
      const f = mats.floor(info.floor ?? "oak", name, w, d), slab = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), f.material); slab.receiveShadow = true; slab.position.y = 0.001; slab.visible = false; group.add(slab);
      return { top: Math.max(...pieces.filter((p) => p.layer === 0).map((p) => p.home.y + p.h)), group, pieces, floor: f.stage, slab };
    }).catch((e) => { rooms.delete(name); throw e; })));
    return r;
  };
  const show = (name: Family) => load(name).then((r) => { if (dead || want.room !== name) return; if (room && room !== r) return; room = r; roomName = name; holder.add(r.group); wake(); }).catch(() => { if (!dead && !rooms.has(name)) o.onFail(); });
  const fetchCity = (name: string) => { cityAsked = name; return loadCity(name, o.base, o.small).then((c) => { if (dead || cityWant !== name) { disposeCity(c); return; } if (city) disposeCity(city); city = c; cityName = name; cityT = 0; riseCity(c, 0); scene.add(c.group); wake(); }).catch(() => {}); };

  /* ---- camera ---- */
  let safeR: Rect = { x: 0, y: 0, w: 1, h: 1 }, W = 1, H = 1;
  interface Cam { az: number; el: number; hw: number; hh: number; y: number; ox: number; oy: number; sw: number; sh: number }
  const goal = (): Cam => { const s = safeR, base = { ox: s.x + s.w / 2, oy: s.y + s.h / 2, sw: s.w, sh: s.h };
    if (want.map) return { az: 0.05, el: 0.86, hw: o.small ? 8.3 : 7.4, hh: 6.3, y: 0.4, ...base };
    if (want.view === "open") return { az: 0.44, el: o.small ? 0.24 : 0.175, hw: o.small ? 9.9 : 12.4, hh: o.small ? 4.4 : 3.3, y: o.small ? 0.8 : 1.1, ...base };
    return { az: want.view === "plan" ? 0.62 : 0.52, el: want.view === "plan" ? 0.44 : 0.5, hw: 7.7, hh: (want.room === "logistics" ? 5.5 : 5.1) + (want.brand ? 0.65 : 0), y: want.brand ? 1.85 : 1.25, ...base }; };
  const cam: Cam = goal(); let first = true;
  const drag = { az: 0, el: 0, on: false, x: 0, y: 0, moved: 0, vx: 0 }, ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  const place = () => {
    const f = H / 2 / Math.tan((FOV * Math.PI) / 360), dist = Math.max(17, f * Math.max(cam.hw / (cam.sw / 2), cam.hh / (cam.sh / 2)));
    const idle = o.calm ? 0 : Math.sin(now * 0.16) * 0.045, az = cam.az + drag.az + idle + ptr.sx * 0.05, el = Math.min(1.2, Math.max(0.12, cam.el + drag.el - ptr.sy * 0.025));
    camera.position.set(Math.sin(az) * Math.cos(el) * dist, cam.y + Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist); camera.lookAt(0, cam.y, 0);
    camera.near = Math.max(1, dist * 0.22); camera.far = dist + 190; camera.setViewOffset(W, H, W / 2 - cam.ox, H / 2 - cam.oy, W, H); camera.updateMatrixWorld();
    lens.focus.set(dist + 9, dist + 42, 5.5 + 1.5 * mapT); (scene.fog as THREE.Fog).near = dist + 12; (scene.fog as THREE.Fog).far = dist + 74;
  };
  const lens = new Lens(renderer, cv, root, () => wake(), o.small ? 2 : 4);
  const resize = () => {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; W = w; H = h;
    const cap = o.small ? 2.2e6 : 3.4e6; ratio = Math.min(devicePixelRatio || 1, 2, Math.max(0.8, Math.sqrt((cap * (1 - slow * 0.28)) / (w * h))));
    renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); lens.resize(w, h, ratio); camera.aspect = w / h; wake();
  };
  const ro = new ResizeObserver(resize); ro.observe(cv);

  /* ---- one moment ---- */
  const v = new THREE.Vector3(), project = (x: number, y: number, z: number): [number, number] => { v.set(x, y, z).project(camera); return [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H]; };
  let still = false;
  const advance = (dt: number) => {
    now += dt; let move = false; const ease = (k: number) => 1 - Math.exp(-dt * k);
    // rooms
    const leaving = room && roomName !== want.room;
    if (room) {
      let any = false, stageGoal = Math.max(0, Math.min(3, want.layer)), arrived = -1; const spd = o.calm ? 99 : leaving ? 2.6 : 1;
      for (const p of room.pieces) {
        const on = !leaving && p.layer <= want.layer && (!p.tag || want.tags.includes(p.tag)), lead = o.calm ? 0 : leaving ? 0 : p.delay * (p.layer === 0 ? 0.16 : p.layer === 1 ? 0.13 : p.layer === 2 ? 0.055 : 0.07), len = p.layer === 0 ? 1.25 : 0.95, span = lead + len, was = p.t;
        p.t = Math.max(0, Math.min(span, p.t + (on ? dt : -dt * 2.4) * spd)); if (!on && p.t > len && p.t < span) p.t = Math.min(p.t, len + 0.0);
        if (p.t !== was) { move = true; shadow = true; }
        const u = out(Math.max(0, Math.min(1, (p.t - lead * (on ? 1 : 0)) / len))); if (on && u > 0.9) arrived = Math.max(arrived, p.layer);
        p.node.visible = u > 0.004; if (!p.node.visible) continue; any = true; p.node.position.copy(p.home); p.node.scale.setScalar(1);
        if (p.mode === "up") p.node.position.y -= (1 - u) * (p.h + 0.4 - Math.min(0, p.home.y)); else if (p.mode === "down") { p.node.position.y += (1 - u) * 2.6; p.node.scale.setScalar(0.35 + 0.65 * u); if (u < 0.35) p.node.scale.multiplyScalar(u / 0.35); } else if (p.mode === "grow") p.node.scale.setScalar(Math.max(0.001, u)); else if (p.mode === "slide") { p.node.position.z += (1 - u) * 7; p.node.scale.setScalar(Math.max(0.001, Math.min(1, u * 1.5))); }
      }
      const shell = room.pieces[0].t; room.slab.visible = shell > 0.12; room.slab.position.y = room.pieces[0].node.position.y - room.pieces[0].home.y + 0.001; if (!room.pieces[0].node.visible) room.slab.visible = false;
      stageGoal = Math.min(stageGoal, 2); const fs = room.floor.value; if (Math.abs(stageGoal - fs) > 0.002) { room.floor.value = fs + (stageGoal - fs) * ease(2.6); move = true; }
      if (leaving && !any) { holder.remove(room.group); room = null; roomName = null; if (want.room) show(want.room); move = true; }
    }
    const lampGoal = want.layer >= 3 && room && !leaving && room.pieces.every((p) => p.layer !== 3 || (p.tag && !want.tags.includes(p.tag)) || p.t > 0.5) ? 1 : 0; if (Math.abs(lampGoal - lampT) > 0.001) { lampT += Math.sign(lampGoal - lampT) * Math.min(Math.abs(lampGoal - lampT), dt * (o.calm ? 99 : 0.75)); mats.lamps(io(lampT)); move = true; }
    // sign
    const signKey = want.brand && want.room ? JSON.stringify([want.brand, want.room]) : "", signGoal = signKey && room && !leaving && room.pieces[0].t > 1 ? 1 : 0;
    if (signKey && signKey !== signed && !leaving) { signed = signKey; sign.draw(want.brand!, want.room!); if (want.room === "office") { const m = mats.get("screenWall") as THREE.MeshBasicMaterial; plainArt ??= m.map; screenArt?.dispose(); m.map = screenArt = brandScreen(want.brand!, "office"); } move = true; }
    else if (!signKey && signed) { signed = ""; if (plainArt) (mats.get("screenWall") as THREE.MeshBasicMaterial).map = plainArt; move = true; }
    if (Math.abs(signGoal - signT) > 0.001) { signT += Math.sign(signGoal - signT) * Math.min(Math.abs(signGoal - signT), dt * (o.calm ? 99 : 1.3)); move = true; }
    if (room) { if (sign.group.parent !== room.group) room.group.add(sign.group); sign.group.position.set(0, room.top - 0.02, -3.8); } sign.set(out(signT), io(lampT));
    // As the lamps come on the studio dims a little, so the room becomes the brightest thing in it.
    const dusk = io(lampT); sun.intensity = 2.5 - 1.45 * dusk; mats.uniforms.uAmb.value = 0.92 + 0.62 * dusk; warm.value = dusk; renderer.toneMappingExposure = 1.05; scene.environmentIntensity = 0.62 - 0.16 * dusk;
    const eg = room && !leaving ? 0 : want.map ? 0 : 1; if (Math.abs(eg - empty.value) > 0.004) { empty.value += (eg - empty.value) * ease(3); move = true; }
    // map
    const mg = want.map ? 1 : 0; if (Math.abs(mg - mapT) > 0.0005) { mapT += Math.sign(mg - mapT) * Math.min(Math.abs(mg - mapT), dt * (o.calm ? 99 : 0.85)); move = shadow = true; }
    const m = io(mapT); table.group.visible = m > 0.002; if (table.group.visible) { table.group.scale.set(Math.max(0.001, 0.3 + 0.7 * out(m)), Math.max(0.001, m), Math.max(0.001, 0.3 + 0.7 * out(m))); table.group.position.y = 0.0 - 0.18 * (1 - m) - 0.15; if (table.step(want.emirate, hover, ease(7))) move = shadow = true; }
    // The business itself becomes a small model held over the map, then comes down on the emirate that was chosen.
    if (want.emirate && want.map) landing.lerp(emiratePoint(want.emirate).add(v.set(0, 0.35, 0)), ease(4)); else if (want.map) landing.lerp(v.set(-4.1, 1.5, -2.6), ease(3));
    holder.scale.setScalar(1 - 0.82 * m); holder.position.copy(landing).multiplyScalar(m); if (m > 0.02) holder.position.y += Math.sin(now * 1.3) * 0.05 * m; holder.rotation.y = m * (0.5 + (o.calm ? 0 : now * 0.12) % 6.283);
    if (want.map) shadow = true;
    // city
    if (city && cityName !== cityWant) { cityT = Math.max(0, cityT - dt * (o.calm ? 99 : 1.5)); riseCity(city, cityT); move = true; if (!cityT) { disposeCity(city); city = null; } }
    else if (city && cityT < 1) { cityT = Math.min(1, cityT + dt * (o.calm ? 99 : 0.42)); riseCity(city, cityT); move = true; }
    if (!city && cityAsked !== cityWant) fetchCity(cityWant);
    // camera
    const g = goal(), k = first || o.calm ? 1 : ease(1.9); first = false; for (const key of Object.keys(g) as (keyof Cam)[]) { const d = g[key] - cam[key]; if (Math.abs(d) > 0.0008 * Math.max(1, Math.abs(g[key]))) { cam[key] += d * k; move = true; } else cam[key] = g[key]; }
    if (!drag.on) { drag.az += drag.vx * dt; drag.vx *= Math.exp(-dt * 3); if (want.view === "open" || want.map) { drag.az *= Math.exp(-dt * 0.8); } drag.el *= Math.exp(-dt * 0.6); if (Math.abs(drag.vx) > 0.002) move = true; }
    ptr.sx += (ptr.x - ptr.sx) * ease(2.5); ptr.sy += (ptr.y - ptr.sy) * ease(2.5);
    still = !move; return move;
  };
  let shadow = true;
  const draw = () => {
    place(); if (shadow) { renderer.shadowMap.needsUpdate = true; shadow = false; }
    lens.render(scene, camera, now);
    const ls = o.labels(); if (ls.size) for (const l of table.lands) { const el = ls.get(l.name); if (!el) continue; const p = emiratePoint(l.name), [x, y] = project(p.x, table.group.position.y + 0.5 + l.lift * 0.3, p.z); el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; el.style.opacity = String(Math.max(0, mapT * 2 - 1)); }
  };
  let acc = 0, frames = 0, spent = 0;
  const tick = (t: number) => {
    raf = 0; if (dead || !visible) return; const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016); last = t; acc += dt;
    if (frames++ > 20) { spent += dt; if (frames === 80) { if (spent / 59 > 0.034 && slow < 2) { slow++; resize(); } frames = 0; spent = 0; } }
    const move = advance(dt); // when nothing changes the slow drift is drawn at half rate
    if (move || dirty || acc > 0.03) { acc = 0; dirty = false; draw(); }
    if (move || !o.calm) raf = requestAnimationFrame(tick);
  };
  const wake = () => { dirty = true; if (!raf && !dead && visible && !manual) { last = 0; raf = requestAnimationFrame(tick); } };
  let manual = false;

  /* ---- hands ---- */
  const ray = new THREE.Raycaster(), hit = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera); return (ray.intersectObjects(table.lands.map((l) => l.mesh), true)[0]?.object.userData.emirate as string) ?? null; };
  const down = (e: PointerEvent) => { drag.on = true; drag.x = e.clientX; drag.y = e.clientY; drag.moved = 0; drag.vx = 0; };
  const mv = (e: PointerEvent) => {
    if (e.pointerType === "mouse") { ptr.x = (e.clientX / innerWidth) * 2 - 1; ptr.y = (e.clientY / innerHeight) * 2 - 1; }
    if (drag.on) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; const lim = want.room && !want.map ? 0.75 : 0.35; drag.az = Math.max(-lim, Math.min(lim, drag.az - dx * 0.0045)); drag.vx = -dx * 0.05; if (e.pointerType === "mouse") drag.el = Math.max(-0.25, Math.min(0.35, drag.el + dy * 0.003)); wake(); }
    else if (want.map && e.target === cv) { const h = hit(e); if (h !== hover) { hover = h; cv.style.cursor = h ? "pointer" : ""; wake(); } }
  };
  const up = (e: PointerEvent) => { if (drag.on && drag.moved < 7 && want.map && e.target === cv) { const h = hit(e); if (h) o.onEmirate(h); } drag.on = false; };
  cv.addEventListener("pointerdown", down); addEventListener("pointermove", mv, { passive: true }); addEventListener("pointerup", up); addEventListener("pointercancel", up);
  const io2 = new IntersectionObserver(([e]) => { visible = e.isIntersecting && !document.hidden; if (visible) wake(); }); io2.observe(cv);
  const vis = () => { visible = !document.hidden; if (visible) wake(); }; document.addEventListener("visibilitychange", vis);
  const lost = (e: Event) => { e.preventDefault(); o.onFail(); }; cv.addEventListener("webglcontextlost", lost);

  resize(); fetchCity("Dubai").finally(() => { if (dead) return; o.onReady(); }); wake();
  return {
    set(s) {
      want = s; if (s.room && s.room !== roomName) { load(s.room).catch(() => {}); if (!room) show(s.room); }
      if (s.emirate && s.emirate !== cityWant) { cityWant = s.emirate; }
      if (shownE !== s.pins.join()) { shownE = s.pins.join(); table.pins(s.pins); }
      if (!s.map) { hover = null; cv.style.cursor = ""; } wake();
    },
    safe(r) { safeR = r; wake(); },
    step(dt, d = true) { manual = true; cancelAnimationFrame(raf); raf = 0; for (let t = 0; t < dt; t += 0.05) advance(0.05); if (d) draw(); },
    settled: () => still,
    dispose() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); io2.disconnect(); document.removeEventListener("visibilitychange", vis); removeEventListener("pointermove", mv); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); cv.removeEventListener("pointerdown", down); cv.removeEventListener("webglcontextlost", lost); lens.dispose(); table.dispose(); sign.dispose(); screenArt?.dispose(); if (city) disposeCity(city); rooms.forEach((r) => r.then((x) => x.group.traverse((q) => (q as THREE.Mesh).geometry?.dispose())).catch(() => {})); mats.dispose(); scene.environment?.dispose(); renderer.dispose(); },
  };
}
