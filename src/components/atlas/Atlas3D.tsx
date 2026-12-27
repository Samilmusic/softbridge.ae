// Interactive 3D map of the UAE.
// Terrain and sea floor: real elevation and bathymetry (Mapzen/AWS Terrain Tiles), baked into a relief texture.
// Buildings and roads: real footprints, heights and centre lines from Overture Maps. Landmarks: scale models.
// Renders on demand only (when the camera moves or the selection changes).
import * as React from "react";
import * as THREE from "three";
import heightUrl from "@/assets/atlas/height.png";
import relief4k from "@/assets/atlas/relief-4k.webp";
import relief2k from "@/assets/atlas/relief-2k.webp";
import surfaceUrl from "@/assets/atlas/surface.webp";
import insetDubai from "@/assets/atlas/inset-dubai.webp";
import insetAbuDhabi from "@/assets/atlas/inset-abudhabi.webp";
import { GEO, SCENES, PLACES, placeByKey, type LngLat } from "@/data/geo";
import type { AtlasViewProps } from "./types";
import { MarkerLayer, type MarkerLayerHandle } from "./MarkerLayer";
import { LABEL_ROOM, fitCam } from "./fit";
import { DUSK, DUSK_GRADE, GlassPass, duskReach } from "./dusk";
import { LANDMARK_MODELS, landmarkMaterials } from "./landmarks";

const LON0 = 54.0, LAT0 = 24.4;
const KX = 111.32 * Math.cos((LAT0 * Math.PI) / 180), KZ = 110.57;
const toX = (lon: number) => (lon - LON0) * KX;
const toZ = (lat: number) => -(lat - LAT0) * KZ;
const EXAG = 4; // vertical exaggeration of terrain relief
const FOV = 32;
const HW = 1024, HH = 796; // height grid
/** High-detail relief for the two city regions: west, east, south, north. */
const INSETS = [
  { url: insetDubai, box: [54.88, 55.68, 24.88, 25.52] },
  { url: insetAbuDhabi, box: [54.15, 54.85, 24.2, 24.76] },
];

const DAY_VOID = 0x8fa8c2; // haze space beyond the mapped area

/** k, ox, oy: focal length and target position in pixels, only when the page gives a safe rectangle. */
interface Cam { x: number; z: number; dist: number; tilt: number; bearing: number; k?: number; ox?: number; oy?: number }
function sceneCam(name: string, aspect: number): Cam {
  const s = SCENES[name] ?? SCENES.UAE;
  const hfov = 2 * Math.atan(Math.tan((FOV * Math.PI) / 360) * aspect);
  // On tall screens the coast from Abu Dhabi to Ras Al Khaimah runs up the screen, so the land fills it.
  const tall = name === "UAE" && aspect < 1;
  const span = tall ? 1.75 : aspect < 1 ? s.span * (name.endsWith("skyline") ? 0.55 : 0.8) : s.span;
  const c = tall ? [55.3, 24.85] : s.center;
  return { x: toX(c[0]), z: toZ(c[1]), dist: (span * KX) / 2 / Math.tan(hfov / 2), tilt: tall ? 56 : s.tilt, bearing: tall ? -46 : s.bearing };
}
const mix = (a: Cam, b: Cam, t: number): Cam => {
  let db = b.bearing - a.bearing; db = ((db + 540) % 360) - 180;
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, tilt: a.tilt + (b.tilt - a.tilt) * t, bearing: a.bearing + db * t, dist: Math.exp(Math.log(a.dist) + (Math.log(b.dist) - Math.log(a.dist)) * t) };
};

async function loadImage(url: string) {
  const img = new Image();
  img.decoding = "async";
  img.src = url;
  await img.decode();
  return img;
}
async function loadBin(url: string) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url);
  return new DataView(await r.arrayBuffer());
}

export default function Atlas3D({ emirate, selectedKey, highlight, onSelectEmirate, onSelectPlace, onReady, onFail, focus, travel, safe, dusk, glassRoot }: AtlasViewProps) {
  const focusRef = React.useRef(focus);
  focusRef.current = focus;
  const safeRef = React.useRef(safe);
  safeRef.current = safe;
  const wrap = React.useRef<HTMLDivElement>(null);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const markers = React.useRef<MarkerLayerHandle>(null);
  const api = React.useRef<{ fly: (name: string) => void; flyPlace: (p: LngLat) => void; follow: (scenes: string[], t: number) => void; recolor: (e: string | null) => void; zoom: (f: number) => void; reset: () => void; render: () => void; refit: () => void } | null>(null);
  const emirateRef = React.useRef(emirate);
  emirateRef.current = emirate;
  const travelRef = React.useRef(travel);
  travelRef.current = travel;
  const selRef = React.useRef(selectedKey);
  selRef.current = selectedKey;

  React.useEffect(() => {
    const el = wrap.current!, cv = canvas.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch { onFail?.(); return; }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.matchMedia("(max-width: 768px)").matches;
    const VOID = new THREE.Color(dusk ? DUSK.void : DAY_VOID);
    // The evening map also holds a second copy of the picture for the glass, so its size is capped on large screens.
    const ratio = (w: number, h: number) => { const d = window.devicePixelRatio || 1; return dusk ? Math.min(d, 2, Math.max(1, Math.sqrt(4.2e6 / Math.max(1, w * h)))) : Math.min(d, small ? 1.5 : 2); };
    renderer.setPixelRatio(ratio(el.clientWidth, el.clientHeight));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(VOID.getHex(), 500, 1500);
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 4000);
    // Daylight: blue sky light, a low warm sun for long shadows, and a cool rim from behind.
    scene.add(dusk ? new THREE.HemisphereLight(DUSK.sky, DUSK.ground, 0.75) : new THREE.HemisphereLight(0xdfeaf7, 0xa8937a, 1.75));
    const sun = new THREE.DirectionalLight(dusk ? DUSK.key : 0xfff0dc, dusk ? 2.7 : 2.3);
    sun.castShadow = true;
    sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 5;
    scene.add(sun, sun.target);
    const rim = new THREE.DirectionalLight(dusk ? DUSK.rim : 0xbfd4ee, dusk ? 0.5 : 0.35);
    rim.position.set(300, 160, -260);
    scene.add(rim);

    let disposed = false, raf = 0, dirty = true, shadowDirty = true;
    const normalK = () => el.clientHeight / 2 / Math.tan((FOV * Math.PI) / 360);
    const scenic = (name: string, aspect: number): Cam => (safeRef.current ? fitCam(name, safeRef.current, normalK()) : sceneCam(name, aspect));
    const glass = glassRoot?.current ? new GlassPass(renderer, cv, glassRoot.current, () => invalidate()) : null;
    const cam: Cam = scenic(emirateRef.current ?? "UAE", 1.6);
    let tween: { from: Cam; to: Cam; t0: number; dur: number } | null = null;
    let chaseAt = 0;
    let chase: Cam | null = null; // scroll-driven target the camera eases towards
    let heights: Float32Array | null = null;
    let sky: THREE.Mesh | null = null;
    const B = GEO.bounds;
    const heightAt = (lon: number, lat: number) => {
      if (!heights) return 0;
      const fx = Math.max(0, Math.min(HW - 1.001, ((lon - B.w) / (B.e - B.w)) * HW - 0.5)), fy = Math.max(0, Math.min(HH - 1.001, ((B.n - lat) / (B.n - B.s)) * HH - 0.5));
      const x = Math.floor(fx), y = Math.floor(fy), tx = fx - x, ty = fy - y, i = y * HW + x;
      return (heights[i] * (1 - tx) + heights[i + 1] * tx) * (1 - ty) + (heights[i + HW] * (1 - tx) + heights[i + HW + 1] * tx) * ty;
    };
    const groundY = (lon: number, lat: number) => (Math.max(0, heightAt(lon, lat)) / 1000) * EXAG;
    const xzToLngLat = (x: number, z: number): LngLat => [LON0 + x / KX, LAT0 - z / KZ];

    // Selection mask: the chosen emirate stays lit, everything else falls back.
    const SW = 1024, SH = 796;
    const selCanvas = document.createElement("canvas"); selCanvas.width = SW; selCanvas.height = SH;
    const selCtx = selCanvas.getContext("2d")!;
    const selTex = new THREE.CanvasTexture(selCanvas);
    const reach = dusk ? duskReach() : null;
    const uniforms = { uSel: { value: selTex }, uSurface: { value: null as THREE.Texture | null }, uReach: { value: reach?.texture ?? null }, uDim: { value: dusk ? 0.3 : 0.62 }, uPick: { value: 0 },
      uIn0: { value: null as THREE.Texture | null }, uIn1: { value: null as THREE.Texture | null }, uBox0: { value: new THREE.Vector4(2, 3, 2, 3) }, uBox1: { value: new THREE.Vector4(2, 3, 2, 3) } };
    const recolor = (sel: string | null) => {
      selCtx.filter = "none";
      // In the evening the whole country stands out from its neighbours, not only a chosen emirate.
      const lit = sel ? GEO.emirates.filter((x) => x.name === sel) : dusk ? GEO.emirates : [];
      uniforms.uPick.value = sel ? 1 : 0;
      selCtx.fillStyle = lit.length ? "#000" : "#fff";
      selCtx.fillRect(0, 0, SW, SH);
      for (const e of lit) {
        selCtx.filter = dusk ? "blur(5px)" : "blur(1.5px)"; selCtx.fillStyle = "#fff"; selCtx.strokeStyle = "#fff"; selCtx.lineWidth = 9; selCtx.lineJoin = "round";
        for (const ring of e.rings) {
          selCtx.beginPath();
          ring.forEach(([lon, lat], i) => { const x = ((lon - B.w) / (B.e - B.w)) * SW, y = ((B.n - lat) / (B.n - B.s)) * SH; if (i) selCtx.lineTo(x, y); else selCtx.moveTo(x, y); });
          selCtx.closePath(); selCtx.fill(); selCtx.stroke();
        }
      }
      selTex.needsUpdate = true;
      borderMats.forEach((m, name) => { m.userData.o = !sel ? 0.5 : name === sel ? 0.95 : 0.18; });
      dirty = true;
    };

    // ---- Terrain and sea -------------------------------------------------------------
    const borderMats = new Map<string, THREE.LineBasicMaterial>();
    const buildTerrain = (relief: THREE.Texture, surface: THREE.Texture) => {
      const nx = small ? 384 : 768, ny = Math.round((nx * HH) / HW);
      const geo = new THREE.PlaneGeometry(toX(B.e) - toX(B.w), toZ(B.s) - toZ(B.n), nx - 1, ny - 1);
      geo.rotateX(-Math.PI / 2);
      geo.translate((toX(B.e) + toX(B.w)) / 2, 0, (toZ(B.s) + toZ(B.n)) / 2);
      const pos = geo.attributes.position as THREE.BufferAttribute;
      for (let k = 0; k < pos.count; k++) { const [lon, lat] = xzToLngLat(pos.getX(k), pos.getZ(k)); pos.setY(k, groundY(lon, lat)); }
      geo.computeVertexNormals();
      if (dusk) { // a low sun should pick out the dunes and the Hajar range, which are faint at country scale
        const nm = geo.attributes.normal as THREE.BufferAttribute, q = new THREE.Vector3();
        for (let k = 0; k < nm.count; k++) { q.fromBufferAttribute(nm, k); q.set(q.x * 2.2, q.y, q.z * 2.2).normalize(); nm.setXYZ(k, q.x, q.y, q.z); }
      }
      uniforms.uSurface.value = surface;
      const mat = new THREE.MeshStandardMaterial({ map: relief, roughnessMap: surface, roughness: 1, metalness: 0 });
      mat.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, uniforms);
        sh.fragmentShader = `uniform sampler2D uSel; uniform sampler2D uSurface; uniform sampler2D uIn0; uniform sampler2D uIn1;
uniform vec4 uBox0; uniform vec4 uBox1; uniform float uDim; uniform float uPick; ${dusk ? "uniform sampler2D uReach;" : ""}
` + sh.fragmentShader
          .replace("#include <map_pars_fragment>", `#include <map_pars_fragment>
vec3 sbInset(vec3 base, sampler2D t, vec4 box) {
  vec2 q = vec2((vMapUv.x - box.x) / (box.y - box.x), (vMapUv.y - box.z) / (box.w - box.z));
  vec2 e = smoothstep(0.0, 0.05, q) * smoothstep(0.0, 0.05, 1.0 - q);
  return mix(base, texture2D(t, clamp(q, 0.0, 1.0)).rgb, e.x * e.y);
}
`)
          .replace("#include <map_fragment>", `#include <map_fragment>
  vec4 sbSurf = texture2D(uSurface, vMapUv);
  diffuseColor.rgb = sbInset(diffuseColor.rgb, uIn0, uBox0);
  diffuseColor.rgb = sbInset(diffuseColor.rgb, uIn1, uBox1);
${dusk ? DUSK_GRADE : ""}
  float sbLit = mix(uDim, 1.0, texture2D(uSel, vMapUv).r);
  diffuseColor.rgb *= mix(1.0, sbLit, smoothstep(0.3, 0.7, sbSurf.r));`)
          .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
  totalEmissiveRadiance += vec3(0.022, 0.018, 0.075) * uPick * ${dusk ? "0.08" : "1.0"} * texture2D(uSel, vMapUv).r * smoothstep(0.3, 0.7, sbSurf.r);`)
          // Water reflects more sky at grazing angles, so the sea reads as water rather than a flat fill.
          // The mapped area dissolves into open space instead of ending in a hard rectangle.
          .replace("#include <opaque_fragment>", `  float sbFres = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.0);
  outgoingLight += (1.0 - sbSurf.r) * sbFres * ${dusk ? "vec3(0.05, 0.08, 0.18) * 0.2; outgoingLight = mix(outgoingLight, dot(outgoingLight, vec3(0.3, 0.55, 0.15)) * vec3(0.35, 1.0, 2.6), (1.0 - sbSurf.r) * 0.25)" : "vec3(0.55, 0.72, 0.9) * 0.18"};
#include <opaque_fragment>`)
          // After tone mapping and fog, so the faded edge is exactly the colour of the space around it.
          .replace("#include <fog_fragment>", `#include <fog_fragment>
  vec2 sbE = smoothstep(0.0, ${dusk ? "0.095" : "0.13"}, vMapUv) * smoothstep(0.0, ${dusk ? "0.095" : "0.13"}, 1.0 - vMapUv);
  gl_FragColor.rgb = mix(fogColor, gl_FragColor.rgb, sbE.x * sbE.y${dusk ? " * texture2D(uReach, vMapUv).r" : ""});`);
      };
      const terrain = new THREE.Mesh(geo, mat);
      terrain.receiveShadow = true; terrain.castShadow = true;
      scene.add(terrain);
      // Beyond the mapped area: open water / distant land in the same tones.
      // Sky: haze at the horizon rising to clear blue, so the ground meets it without an edge.
      const sg = new THREE.SphereGeometry(3000, 24, 32), sp = sg.attributes.position, sc = new Float32Array(sp.count * 3), hi = new THREE.Color(dusk ? DUSK.zenith : 0x2f6296), sco = new THREE.Color();
      for (let i = 0; i < sp.count; i++) { const h = Math.max(0, sp.getY(i) / 3000); sco.copy(VOID).lerp(hi, Math.min(1, h * 2.2)); sc.set([sco.r, sco.g, sco.b], i * 3); }
      sg.setAttribute("color", new THREE.BufferAttribute(sc, 3));
      sky = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, toneMapped: false, depthWrite: false }));
      sky.renderOrder = -1; sky.frustumCulled = false; scene.add(sky);
      const apron = new THREE.Mesh(new THREE.PlaneGeometry(12000, 12000), new THREE.MeshBasicMaterial({ color: VOID, toneMapped: false }));
      apron.rotation.x = -Math.PI / 2; apron.position.y = -0.35;
      scene.add(apron);

      for (const e of GEO.emirates) {
        const m = new THREE.LineBasicMaterial({ color: dusk ? DUSK.border : 0xffffff, transparent: true, opacity: 0.55, depthWrite: false });
        borderMats.set(e.name, m);
        for (const ring of e.rings) {
          const pts = ring.map(([lon, lat]) => new THREE.Vector3(toX(lon), groundY(lon, lat) + 0.14, toZ(lat)));
          scene.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), m));
        }
      }
    };

    // ---- Roads (real centre lines) -----------------------------------------------------
    let roadMat: THREE.LineBasicMaterial | null = null;
    const buildRoads = (d: DataView) => {
      const pos: number[] = [], col: number[] = [];
      const cols = dusk ? [[1, 0.95, 1], [0.55, 0.5, 0.75], [0.3, 0.27, 0.45]] : [[1, 0.97, 0.9], [0.95, 0.9, 0.82], [0.85, 0.8, 0.72]];
      let o = 0;
      while (o < d.byteLength) {
        const cls = d.getUint8(o), n = d.getUint8(o + 1); let x = d.getInt32(o + 2, true), z = d.getInt32(o + 6, true); o += 10;
        let px = x / 1000, pz = z / 1000, [lon, lat] = xzToLngLat(px, pz), py = groundY(lon, lat) + 0.012;
        for (let i = 1; i < n; i++) {
          x += d.getInt16(o, true); z += d.getInt16(o + 2, true); o += 4;
          const qx = x / 1000, qz = z / 1000; [lon, lat] = xzToLngLat(qx, qz); const qy = groundY(lon, lat) + 0.012;
          if (!(small && cls === 2)) { pos.push(px, py, pz, qx, qy, qz); const f = reach ? reach.at(lon, lat) ** 3 : 1, c = cols[cls].map((v) => v * f); col.push(...c, ...c); }
          px = qx; py = qy; pz = qz;
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      roadMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false, blending: dusk ? THREE.AdditiveBlending : THREE.NormalBlending });
      scene.add(new THREE.LineSegments(g, roadMat));
      dirty = true; loop();
    };

    // ---- Buildings (real footprints and heights) ---------------------------------------
    const yScale = { value: 1 };
    const towerMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1 });
    towerMat.onBeforeCompile = (sh) => {
      sh.uniforms.uY = yScale;
      sh.vertexShader = "attribute float aBase;\nuniform float uY;\nvarying vec3 vSb;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vSb = position * 1000.0;\n transformed.y = aBase + transformed.y * uY;");
      // Facade: floor bands and window bays on the walls, fading out before they would shimmer.
      sh.fragmentShader = "varying vec3 vSb;\n" + sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
  vec3 sbN = normalize(cross(dFdx(vSb), dFdy(vSb)));
  float sbWall = 1.0 - step(0.6, abs(sbN.y));
  float sbU = abs(sbN.x) > abs(sbN.z) ? vSb.z : vSb.x;
  float sbFy = fwidth(vSb.y) / 4.0, sbFu = fwidth(sbU) / 6.0;
  float sbBand = smoothstep(0.3, 0.42, abs(fract(vSb.y / 4.0) - 0.5)) , sbBay = smoothstep(0.36, 0.46, abs(fract(sbU / 6.0) - 0.5));
  float sbGlass = (1.0 - max(sbBand * 1.0, sbBay)) * (1.0 - smoothstep(0.25, 0.7, max(sbFy, sbFu)));
  diffuseColor.rgb *= 1.0 - 0.42 * sbGlass * sbWall;`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
  ${dusk ? "vec2 sbCell = floor(vec2(sbU / 6.0, vSb.y / 4.0)); totalEmissiveRadiance += vec3(0.95, 0.86, 1.0) * sbGlass * sbWall * step(0.62, fract(sin(dot(sbCell, vec2(12.9898, 78.233))) * 43758.5453)) * 0.75;" : ""}`);
    };
    const clearSpots = LANDMARK_MODELS.map((l) => ({ x: toX(l.point[0]) * 1000, z: toZ(l.point[1]) * 1000, r2: l.clear * l.clear }));
    const buildBuildings = (d: DataView, lowRise: boolean) => {
      const pos: number[] = [], col: number[] = [], base: number[] = [], idx: number[] = [];
      const top = lowRise ? [0.74, 0.69, 0.61] : [0.8, 0.82, 0.84], bot = lowRise ? [0.5, 0.45, 0.38] : [0.4, 0.42, 0.45];
      let o = 0;
      while (o < d.byteLength) {
        const ox = d.getInt32(o, true), oz = d.getInt32(o + 4, true), h = d.getUint16(o + 8, true) / 10000, n = d.getUint8(o + 10); o += 11;
        const start = o; o += n * 4;
        if (clearSpots.some((c) => (c.x - ox) ** 2 + (c.z - oz) ** 2 < c.r2)) continue;
        const [lon, lat] = xzToLngLat(ox / 1000, oz / 1000), y0 = groundY(lon, lat);
        const ring: THREE.Vector2[] = [];
        for (let i = 0; i < n; i++) ring.push(new THREE.Vector2((ox + d.getInt16(start + i * 4, true) / 2) / 1000, (oz + d.getInt16(start + i * 4 + 2, true) / 2) / 1000));
        // Taller buildings read lighter at the crown, like glass catching the sky.
        const lift = Math.min(1, h / 0.3), tc = top.map((c, i) => bot[i] + (c - bot[i]) * (0.55 + 0.45 * lift));
        const v0 = pos.length / 3;
        for (let i = 0; i < n; i++) {
          const a = ring[i], b = ring[(i + 1) % n], w = pos.length / 3;
          pos.push(a.x, 0, a.y, b.x, 0, b.y, b.x, h, b.y, a.x, h, a.y);
          col.push(...bot, ...bot, ...tc, ...tc); base.push(y0, y0, y0, y0);
          idx.push(w, w + 2, w + 1, w, w + 3, w + 2);
        }
        const r0 = pos.length / 3;
        for (const p of ring) { pos.push(p.x, h, p.y); col.push(...top); base.push(y0); }
        for (const t of THREE.ShapeUtils.triangulateShape(ring, [])) idx.push(r0 + t[0], r0 + t[2], r0 + t[1]);
        void v0;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      g.setAttribute("aBase", new THREE.Float32BufferAttribute(base, 1));
      g.setIndex(idx);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, towerMat);
      m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
      scene.add(m);
      shadowDirty = dirty = true; loop();
    };

    // ---- Landmark models -----------------------------------------------------------------
    const landmarkGroups: THREE.Group[] = [];
    const buildLandmarks = () => {
      const mats = landmarkMaterials();
      for (const l of LANDMARK_MODELS) {
        const g = l.build(mats);
        g.rotation.y = ((l.turn ?? 0) * Math.PI) / 180;
        g.position.set(toX(l.point[0]), groundY(l.point[0], l.point[1]), toZ(l.point[1]));
        landmarkGroups.push(g);
        scene.add(g);
      }
    };
    let modelScale = 0;
    const applyScale = () => {
      // Real size when close. From further away buildings are stretched upwards and landmark models enlarged,
      // otherwise a 300 m tower would be a fraction of a pixel.
      const k = Math.max(1, Math.min(4, cam.dist / 40));
      if (Math.abs(k - modelScale) / (modelScale || 1) < 0.03) return;
      modelScale = k; shadowDirty = true;
      yScale.value = Math.max(1, Math.min(2.2, cam.dist / 40));
      landmarkGroups.forEach((g) => g.scale.setScalar(k));
    };

    let detail: (() => void) | null = null;
    const start = async () => {
      try {
        const [hImg, rImg, sImg] = await Promise.all([loadImage(heightUrl), loadImage(small ? relief2k : relief4k), loadImage(surfaceUrl)]);
        if (disposed) return;
        const c2 = document.createElement("canvas"); c2.width = HW; c2.height = HH;
        const ctx = c2.getContext("2d", { willReadFrequently: true })!;
        ctx.drawImage(hImg, 0, 0);
        const px = ctx.getImageData(0, 0, HW, HH).data;
        heights = new Float32Array(HW * HH);
        for (let i = 0; i < HW * HH; i++) heights[i] = (px[i * 4] * 256 + px[i * 4 + 1]) / 10;
        const tex = (img: HTMLImageElement, srgb: boolean) => { const t = new THREE.Texture(img); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t; };
        buildTerrain(tex(rImg, true), tex(sImg, false));
        recolor(emirateRef.current);
        buildLandmarks();
        resize();
        const sel = selRef.current && placeByKey(selRef.current);
        if (sel) Object.assign(cam, placeCam(sel.point));
        dirty = true;
        loop();
        onReady?.();
        // Real buildings and roads arrive after the first frame; low-rise blocks only on larger screens.
        detail = () => { detail = null;
        INSETS.forEach((n, i) => loadImage(n.url).then((img) => {
          if (disposed) return;
          const [w, e, so, no] = n.box, u = (lon: number) => (lon - B.w) / (B.e - B.w), v2 = (lat: number) => (lat - B.s) / (B.n - B.s);
          const box = new THREE.Vector4(u(w), u(e), v2(so), v2(no)), t = tex(img, true);
          if (i) { uniforms.uIn1.value = t; uniforms.uBox1.value = box; } else { uniforms.uIn0.value = t; uniforms.uBox0.value = box; }
          invalidate();
        }).catch(() => {}));
        loadBin("/data/atlas/towers.bin").then((d) => !disposed && buildBuildings(d, false)).catch(() => {});
        if (!small) loadBin("/data/atlas/blocks.bin").then((d) => !disposed && buildBuildings(d, true)).catch(() => {});
        };
        // On the homepage the city models are fetched only when someone flies to a city.
        if (!dusk || emirateRef.current || selRef.current) detail();
        loadBin("/data/atlas/roads.bin").then((d) => !disposed && buildRoads(d)).catch(() => {});
      } catch { if (!disposed) onFail?.(); }
    };

    const placeCam = (p: LngLat): Cam => ({ x: toX(p[0]), z: toZ(p[1]), dist: small ? 15 : 13, tilt: 27, bearing: SCENES[emirateRef.current ?? ""]?.bearing ?? cam.bearing,
      ...(safeRef.current && { k: normalK(), ox: safeRef.current.x + safeRef.current.w / 2, oy: safeRef.current.y + safeRef.current.h / 2 }) });

    const v = new THREE.Vector3();
    const project = (p: LngLat): [number, number, boolean] => {
      const h = groundY(p[0], p[1]);
      v.set(toX(p[0]), h + 0.2, toZ(p[1])).project(camera);
      const w = el.clientWidth, hh = el.clientHeight;
      return [(v.x * 0.5 + 0.5) * w, (-v.y * 0.5 + 0.5) * hh, v.z < 1 && v.x > -1.15 && v.x < 1.15 && v.y > -1.15 && v.y < 1.15];
    };

    const lens = () => {
      if (!cam.k) return;
      const w = el.clientWidth, h = el.clientHeight;
      camera.fov = (Math.atan(h / 2 / cam.k) * 360) / Math.PI;
      camera.setViewOffset(w, h, w / 2 - cam.ox!, h / 2 - cam.oy!, w, h);
    };
    const place = () => {
      lens();
      const t = (cam.tilt * Math.PI) / 180, b = (cam.bearing * Math.PI) / 180;
      const y = Math.sin(t) * cam.dist, r = Math.cos(t) * cam.dist;
      camera.position.set(cam.x + Math.sin(b) * r, y, cam.z + Math.cos(b) * r);
      camera.lookAt(cam.x, 0, cam.z);
      // Keep the depth range tight around the scene so flat layers (sea, land) never flicker against each other.
      const nr = Math.max(0.2, cam.dist * 0.08), fr = Math.max(cam.dist * 12, 7000);
      sky?.position.copy(camera.position);
      if (Math.abs(camera.near - nr) > nr * 0.05) { camera.near = nr; camera.far = fr; camera.updateProjectionMatrix(); }
      const f = scene.fog as THREE.Fog; f.near = cam.dist * 1.3; f.far = cam.dist * 5 + 60;
      // The sun and its shadow frustum follow the area in view.
      const sd = Math.max(6, cam.dist * 0.75);
      sun.target.position.set(cam.x, 0, cam.z); sun.position.set(cam.x - sd * 1.5, sd * (dusk ? 0.62 : 1.15), cam.z + sd * (dusk ? -0.5 : 0.9));
      const sc = sun.shadow.camera; sc.left = -sd; sc.right = sd; sc.top = sd; sc.bottom = -sd; sc.near = sd * 0.1; sc.far = sd * 5; sc.updateProjectionMatrix();
      // Emirate outlines are country-scale data: they fade out close up, where the surveyed coast takes over.
      const bf = Math.max(0, Math.min(1, (cam.dist - 90) / 120));
      borderMats.forEach((m) => { m.opacity = (m.userData.o ?? 0.5) * bf * (dusk ? 0.6 : 1); m.visible = bf > 0; });
      if (roadMat) roadMat.opacity = dusk ? Math.max(0.12, Math.min(0.2, 60 / cam.dist)) : Math.max(0.12, Math.min(0.7, 60 / cam.dist));
      renderer.shadowMap.needsUpdate = true;
    };
    const frame = () => {
      if (tween) {
        const p = Math.min(1, (performance.now() - tween.t0) / tween.dur), e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        const { from: a, to: b } = tween;
        let db = b.bearing - a.bearing; db = ((db + 540) % 360) - 180;
        cam.x = a.x + (b.x - a.x) * e; cam.z = a.z + (b.z - a.z) * e; cam.tilt = a.tilt + (b.tilt - a.tilt) * e; cam.bearing = a.bearing + db * e;
        // Travel along an arc: pull back mid-flight on long moves.
        const lift = Math.min(1.6, Math.hypot(b.x - a.x, b.z - a.z) / 320);
        cam.dist = Math.exp(Math.log(a.dist) + (Math.log(b.dist) - Math.log(a.dist)) * e) * (1 + Math.sin(Math.PI * p) * 0.22 * lift);
        if (a.k && b.k) { cam.k = a.k * Math.pow(b.k / a.k, e); cam.ox = a.ox! + (b.ox! - a.ox!) * e; cam.oy = a.oy! + (b.oy! - a.oy!) * e; }
        if (p >= 1) tween = null;
        dirty = true;
      }
      if (chase && !tween) {
        const now = performance.now(), dt = Math.min(0.25, (now - chaseAt) / 1000), k = reduce ? 1 : 1 - Math.exp(-dt * 7), n = mix(cam, chase, k);
        const done = Math.abs(n.x - chase.x) + Math.abs(n.z - chase.z) < chase.dist * 0.002 && Math.abs(Math.log(n.dist / chase.dist)) < 0.004;
        chaseAt = now;
        Object.assign(cam, done ? chase : n);
        if (done) chase = null;
        dirty = true;
      }
      if (!dirty) return false;
      dirty = false;
      applyScale();
      place();
      if (glass) { if (glass.render(scene, camera)) dirty = true; } else renderer.render(scene, camera);
      markers.current?.layout(project, cam.dist);
      return true;
    };
    const loop = () => {
      cancelAnimationFrame(raf);
      const tick = () => { if (disposed) return; frame(); if (tween || chase || dirty) raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    };
    const invalidate = () => { dirty = true; loop(); };

    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      if (dusk) renderer.setPixelRatio(ratio(w, h));
      renderer.setSize(w, h, false);
      glass?.resize(w, h, renderer.getPixelRatio());
      camera.aspect = w / h;
      const f = focusRef.current;
      if (f) camera.setViewOffset(w, h, (0.5 - f.x) * w, (0.5 - f.y) * h, w, h); else camera.clearViewOffset();
      camera.updateProjectionMatrix();
      if (travelRef.current && !selRef.current) { if (heights) api.current?.follow(travelRef.current.scenes, travelRef.current.t); else Object.assign(cam, scenic(travelRef.current.scenes[Math.round(travelRef.current.t)], camera.aspect)); }
      else if (!tween && !userMoved) Object.assign(cam, scenic(emirateRef.current ?? "UAE", camera.aspect));
      else if (tween && safeRef.current && !selRef.current) tween.to = scenic(emirateRef.current ?? "UAE", camera.aspect);
      if (dusk && heights) { dirty = true; frame(); } // same frame, so a resize never shows an empty canvas
      invalidate();
    };
    let userMoved = false;
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const clampCam = () => {
      cam.dist = Math.max(4, Math.min(1500, cam.dist));
      cam.tilt = Math.max(18, Math.min(82, cam.tilt));
      cam.x = Math.max(toX(B.w), Math.min(toX(B.e), cam.x)); cam.z = Math.max(toZ(B.n), Math.min(toZ(B.s), cam.z));
    };
    // Pointer interaction. Vertical touch drags are left to the page so scrolling is never trapped.
    const pts = new Map<number, { x: number; y: number }>();
    let pinch = 0;
    const down = (e: PointerEvent) => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); cv.setPointerCapture(e.pointerId); pinch = 0; };
    const move = (e: PointerEvent) => {
      const p = pts.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      tween = null; chase = null; userMoved = true;
      if (pts.size === 2) {
        const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch) cam.dist *= pinch / d;
        pinch = d;
      } else if (e.pointerType === "touch") {
        cam.bearing -= dx * 0.35;
      } else if (e.shiftKey || e.buttons === 2) {
        cam.bearing -= dx * 0.3; cam.tilt += dy * 0.2;
      } else {
        const k = (cam.dist * 2 * Math.tan((FOV * Math.PI) / 360)) / el.clientHeight, b = (cam.bearing * Math.PI) / 180;
        cam.x -= (dx * Math.cos(b) + dy * Math.sin(b)) * k; cam.z -= (-dx * Math.sin(b) + dy * Math.cos(b)) * k;
      }
      clampCam(); invalidate();
    };
    const up = (e: PointerEvent) => { pts.delete(e.pointerId); pinch = 0; };
    const wheel = (e: WheelEvent) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); tween = null; chase = null; userMoved = true; cam.dist *= Math.exp(e.deltaY * 0.0022); clampCam(); invalidate(); };
    const key = (e: KeyboardEvent) => {
      const step = cam.dist * 0.08; let used = true;
      if (e.key === "ArrowLeft") cam.x -= step; else if (e.key === "ArrowRight") cam.x += step; else if (e.key === "ArrowUp") cam.z -= step; else if (e.key === "ArrowDown") cam.z += step;
      else if (e.key === "+" || e.key === "=") cam.dist *= 0.82; else if (e.key === "-") cam.dist *= 1.22; else used = false;
      if (used) { e.preventDefault(); tween = null; chase = null; userMoved = true; clampCam(); invalidate(); }
    };
    cv.addEventListener("pointerdown", down); cv.addEventListener("pointermove", move); cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
    cv.addEventListener("wheel", wheel, { passive: false }); cv.addEventListener("keydown", key); cv.addEventListener("contextmenu", (e) => e.preventDefault());
    const lost = (e: Event) => { e.preventDefault(); onFail?.(); };
    cv.addEventListener("webglcontextlost", lost);

    api.current = {
      flyPlace: (p) => {
        const to = placeCam(p);
        userMoved = true; chase = null;
        if (reduce) { Object.assign(cam, to); tween = null; } else tween = { from: { ...cam }, to, t0: performance.now(), dur: 1700 };
        invalidate();
      },
      follow: (scenes, t) => {
        const i = Math.max(0, Math.min(scenes.length - 1, Math.floor(t))), j = Math.min(scenes.length - 1, i + 1), f = Math.max(0, Math.min(1, t - i));
        const e = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2, a = scenic(scenes[i], camera.aspect || 1.6), b = scenic(scenes[j], camera.aspect || 1.6);
        const to = mix(a, b, e);
        // Long hops rise and come back down, like a flight between cities.
        to.dist *= 1 + Math.sin(Math.PI * f) * Math.min(0.9, Math.hypot(b.x - a.x, b.z - a.z) / 260);
        userMoved = false; tween = null; if (!chase) chaseAt = performance.now() - 16; chase = to;
        invalidate();
      },
      fly: (name) => {
        const to = scenic(name, camera.aspect || 1.6);
        userMoved = false; chase = null;
        if (reduce) { Object.assign(cam, to); tween = null; } else tween = { from: { ...cam }, to, t0: performance.now(), dur: 1500 };
        invalidate();
      },
      recolor: (e) => { recolor(e); if (e) detail?.(); },
      zoom: (f) => { tween = null; chase = null; userMoved = true; cam.dist *= f; clampCam(); invalidate(); },
      reset: () => api.current?.fly(emirateRef.current ?? "UAE"),
      render: invalidate,
      refit: () => resize(),
    };
    resize();
    void start();

    return () => {
      disposed = true; cancelAnimationFrame(raf); ro.disconnect(); glass?.dispose();
      cv.removeEventListener("pointerdown", down); cv.removeEventListener("pointermove", move); cv.removeEventListener("pointerup", up); cv.removeEventListener("pointercancel", up);
      cv.removeEventListener("wheel", wheel); cv.removeEventListener("keydown", key); cv.removeEventListener("webglcontextlost", lost);
      scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose?.(); const mat = m.material as THREE.Material | THREE.Material[] | undefined; (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose()); });
      renderer.dispose();
      api.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const travelling = !!travel;
  React.useEffect(() => { api.current?.recolor(emirate); if (!travelling && !selRef.current) api.current?.fly(emirate ?? "UAE"); }, [emirate, travelling]);
  React.useEffect(() => { if (travel && !selRef.current) api.current?.follow(travel.scenes, travel.t); }, [travel?.t, travel?.scenes]); // eslint-disable-line react-hooks/exhaustive-deps
  // Choosing a place flies down to it; closing it returns to the emirate.
  const hadSel = React.useRef(false);
  React.useEffect(() => {
    const p = selectedKey ? placeByKey(selectedKey) : null;
    if (p) { api.current?.flyPlace(p.point); hadSel.current = true; }
    else if (hadSel.current) { hadSel.current = false; if (travel) api.current?.follow(travel.scenes, travel.t); else api.current?.fly(emirateRef.current ?? "UAE"); }
    api.current?.render();
  }, [selectedKey]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { api.current?.render(); }, [highlight]);
  React.useEffect(() => { api.current?.refit(); }, [focus?.x, focus?.y, safe?.x, safe?.y, safe?.w, safe?.h]);

  return (
    <div ref={wrap} className="absolute inset-0">
      <canvas
        ref={canvas} tabIndex={0} aria-label="3D map of the United Arab Emirates. Use the arrow keys to move and plus or minus to zoom. All locations are also listed beside the map."
        className="absolute inset-0 h-full w-full cursor-grab touch-pan-y outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
      />
      <MarkerLayer ref={markers} places={PLACES} emirate={emirate} selectedKey={selectedKey} highlight={highlight} onSelectEmirate={onSelectEmirate} onSelectPlace={onSelectPlace} keepClear={glassRoot} callouts={safe && { top: safe.y - LABEL_ROOM }} />
      <div className={`absolute bottom-4 right-4 z-10 flex-col ${travel || selectedKey ? "hidden lg:flex" : "flex"} overflow-hidden sb-glass-dark !rounded-2xl text-white`}>
        <button type="button" aria-label="Zoom in" className="grid h-10 w-10 place-items-center text-lg hover:bg-white/10" onClick={() => api.current?.zoom(0.72)}>+</button>
        <button type="button" aria-label="Zoom out" className="grid h-10 w-10 place-items-center border-t border-white/15 text-lg hover:bg-white/10" onClick={() => api.current?.zoom(1.38)}>−</button>
        <button type="button" aria-label="Reset the view" className="grid h-10 w-10 place-items-center border-t border-white/15 text-[11px] font-semibold hover:bg-white/10" onClick={() => api.current?.reset()}>Reset</button>
      </div>
    </div>
  );
}
