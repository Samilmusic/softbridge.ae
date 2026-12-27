// Surfaces of the Business Simulator. The models carry their own light: vertex colour rgb is what each point receives
// with the room's lamps on, alpha with them off (scripts/simulator/build.mjs). Only the sun is computed live.
import * as THREE from "three";

export const MEDIA = `${import.meta.env.BASE_URL}media/simulator/`.replace(/^\.\//, "");
interface Look { c: number; tex?: string; m?: number; r?: number; metal?: number; env?: number; bump?: number }
const L: Record<string, Look> = {
  oak: { c: 0xc79a6b, tex: "wood", m: 1.6, r: 0.55 }, oakPale: { c: 0xdcc09a, tex: "wood", m: 1.6, r: 0.6 }, walnut: { c: 0x7d5238, tex: "wood", m: 1.4, r: 0.48 }, pine: { c: 0xd8b07c, tex: "wood", m: 1.2, r: 0.8 },
  plaster: { c: 0xe9e2d8, tex: "plaster", m: 2.5, r: 0.92 }, plasterBlush: { c: 0xe6c9bf, tex: "plaster", m: 2.5, r: 0.92 }, stone: { c: 0xcfc7be, tex: "concrete", m: 1.8, r: 0.8 }, travertine: { c: 0xe6d6c4, tex: "travertine", m: 2.4, r: 0.4 },
  marble: { c: 0xf4f2f4, tex: "marble", m: 1.4, r: 0.18 }, tile: { c: 0xf0ede4, tex: "tile", m: 0.9, r: 0.2, env: 1.2 }, tilePink: { c: 0xe0b3ab, tex: "tile", m: 0.9, r: 0.2 }, concrete: { c: 0xb4b2b6, tex: "concrete", m: 3, r: 0.5 },
  steel: { c: 0xb9bdc6, r: 0.36, metal: 0.9 }, steelBright: { c: 0xdadde4, r: 0.24, metal: 0.95 }, nickel: { c: 0xcfc8c6, r: 0.22, metal: 0.95 }, black: { c: 0x17171c, r: 0.42, metal: 0.25 }, white: { c: 0xeeeef2, r: 0.5 },
  greenDark: { c: 0x2c4a3f, r: 0.38 }, greyDark: { c: 0x34343e, r: 0.5, metal: 0.3 }, violet: { c: 0x6f58d9, r: 0.42 }, violetDeep: { c: 0x3b2c8c, r: 0.45 }, containerViolet: { c: 0x6450c4, r: 0.55, metal: 0.2 }, metalPanel: { c: 0xccd0db, r: 0.45, metal: 0.35 },
  fabricLilac: { c: 0x8f7fd6, tex: "cloth", m: 0.5, r: 0.95 }, fabricCream: { c: 0xece0cf, tex: "rug", m: 0.45, r: 1 }, fabricGrey: { c: 0x6d6d7c, tex: "cloth", m: 0.5, r: 0.95 }, fabricBlush: { c: 0xdba9a3, tex: "rug", m: 0.45, r: 1 }, linen: { c: 0xe9dfcf, tex: "cloth", m: 0.5, r: 0.95 },
  leather: { c: 0x9a5c38, tex: "leather", m: 0.6, r: 0.5 }, leatherRose: { c: 0xc99089, tex: "leather", m: 0.6, r: 0.5 }, rug: { c: 0xd9d0de, tex: "rug", m: 0.5, r: 1 }, rugGrey: { c: 0x8b88a0, tex: "rug", m: 0.5, r: 1 },
  ceramic: { c: 0xf3efe8, r: 0.28 }, ceramicDark: { c: 0x4c4663, r: 0.35 }, cardboard: { c: 0xc4935f, tex: "plaster", m: 0.8, r: 0.9 }, tape: { c: 0xe6d3ae, r: 0.35 },
  bark: { c: 0x6f5d4d, r: 0.95 }, stem: { c: 0x6f8456, r: 0.8 }, leaf: { c: 0x3f6b41, r: 0.5 }, leafLight: { c: 0x86a35d, r: 0.55 }, leafOlive: { c: 0x7e9068, r: 0.6 }, soil: { c: 0x3a2d26, r: 1 }, blossom: { c: 0xdba0b8, r: 0.7 }, fruit: { c: 0xe9a03b, r: 0.5 }, tomato: { c: 0xc8402f, r: 0.35 },
};
export const FLOORS: Record<string, Look> = {
  oak: { c: 0xb98a5e, tex: "boards", m: 1.5, r: 0.42 }, oakPale: { c: 0xdabd97, tex: "boards", m: 1.5, r: 0.5 }, travertine: { c: 0xe9dccd, tex: "travertine", m: 2.4, r: 0.26 }, concreteLight: { c: 0xd3d1d6, tex: "concrete", m: 4, r: 0.36 }, concrete: { c: 0xa3a1a8, tex: "concrete", m: 5, r: 0.3 },
};

const AMBIENT = `
  vec4 sbL = clamp(vColor, 0.0, 1.0); sbL *= sbL * 2.6;
  vec3 sbAmb = mix(sbL.a * uSkyTint, sbL.rgb, uLamps);`;
const LIT = `#include <lights_fragment_maps>
  irradiance = vec3(0.0); iblIrradiance = sbAmb * PI * uAmb; radiance *= clamp(dot(sbAmb, vec3(0.5)), 0.05, 1.1);`;

/** One set of surfaces, shared by every room. `lamps` goes from 0 to 1 when the lights are switched on. */
export function createMaterials(maxAniso: number) {
  const uniforms = { uLamps: { value: 0 }, uAmb: { value: 0.92 }, uSkyTint: { value: new THREE.Color(0.8, 0.79, 1.02) } };
  const loader = new THREE.TextureLoader(), textures = new Map<string, THREE.Texture>(), made = new Map<string, THREE.Material>();
  const tex = (name: string, file = `tex-${name}.webp`) => {
    let t = textures.get(name);
    if (!t) { t = loader.load(MEDIA + file); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, maxAniso); textures.set(name, t); }
    return t;
  };
  const baked = (m: THREE.MeshStandardMaterial) => {
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, uniforms);
      sh.fragmentShader = "uniform float uLamps; uniform float uAmb; uniform vec3 uSkyTint;\n" + sh.fragmentShader.replace("#include <opaque_fragment>", "#include <opaque_fragment>\n gl_FragColor.rgb = min(gl_FragColor.rgb, vec3(1.8)); // no sparkling pixels on fine edges").replace("#include <color_fragment>", AMBIENT).replace("#include <lights_fragment_maps>", LIT);
    };
    m.customProgramCacheKey = () => "sb-baked";
    return m;
  };
  const surface = (k: Look) => {
    let map: THREE.Texture | null = null;
    if (k.tex) { const base = tex(k.tex), key = `${k.tex}@${k.m}`; map = textures.get(key) ?? null; if (!map) { map = base.clone(); map.repeat.setScalar(32 / k.m!); textures.set(key, map); loader.load(MEDIA + `tex-${k.tex}.webp`, (t) => { map!.image = t.image; map!.needsUpdate = true; }); } }
    return new THREE.MeshStandardMaterial({ color: k.c, map, bumpMap: k.r! > 0.85 ? map : null, bumpScale: 0.6, roughness: k.r ?? 0.6, metalness: k.metal ?? 0, envMapIntensity: k.env ?? 1, vertexColors: true });
  };
  const glow = (c: number, power: number, off: number) => { const m = new THREE.MeshBasicMaterial({ color: c, toneMapped: true }); m.userData = { on: new THREE.Color(c).multiplyScalar(power), off: new THREE.Color(c).multiplyScalar(off) }; return m; };
  const get = (name: string): THREE.Material => {
    const have = made.get(name); if (have) return have;
    let m: THREE.Material;
    if (L[name]) { const s = baked(surface(L[name])); if (/^leaf|^sheer/.test(name)) s.side = THREE.DoubleSide; m = s; }
    else if (name === "pane") m = new THREE.MeshStandardMaterial({ color: 0xcfd2ff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.13, envMapIntensity: 1.6, depthWrite: false });
    else if (name === "paneDark") m = new THREE.MeshStandardMaterial({ color: 0x15162a, roughness: 0.08, metalness: 0.2, envMapIntensity: 1.5 });
    else if (name === "glass") m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.04, transparent: true, opacity: 0.24, envMapIntensity: 1.8, depthWrite: false });
    else if (name === "sheer") m = new THREE.MeshStandardMaterial({ color: 0xfff6f0, roughness: 1, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, emissive: 0x9a86a6, emissiveIntensity: 0.4 });
    else if (name === "mirror") m = new THREE.MeshStandardMaterial({ color: 0xe9e6f6, roughness: 0.06, metalness: 1, envMapIntensity: 1.35 });
    else if (name === "contact") m = new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false, color: 0x000000, opacity: 0.5 });
    else if (name === "glow") m = glow(0xffc68a, 7, 0.55); else if (name === "glowSoft") m = glow(0xffc890, 5, 0.35); else if (name === "glowShade") m = glow(0xffcf9e, 3.2, 0.5); else if (name === "glowHalo") m = glow(0xffdcba, 4.5, 0.5); else if (name === "glowWhite") m = glow(0xffeeda, 5, 0.5); else if (name === "stripViolet") m = glow(0x8f7bff, 1.9, 1.1);
    else if (/^screen/.test(name)) { m = new THREE.MeshBasicMaterial({ map: screenTexture(name), color: 0xffffff }); m.userData = { on: new THREE.Color(1.15, 1.15, 1.15), off: new THREE.Color(0.5, 0.5, 0.55) }; }
    else if (/^art/.test(name)) { const s = surface({ c: 0xffffff, r: 0.8 }), t = tex("art").clone(); const n = "ABC".indexOf(name[3]); t.repeat.set(32 / 3, 32); t.offset.set((n - 10) / 3, 0); loader.load(MEDIA + "tex-art.webp", (q) => { t.image = q.image; t.needsUpdate = true; }); s.map = t; m = baked(s); }
    else m = baked(surface({ c: 0xb9b6c4 }));
    m.name = name; made.set(name, m); return m;
  };
  /** Floor of a room: material picture in metres, baked light from a sheet of four stages. */
  const floor = (kind: string, room: string, w: number, d: number) => {
    const k = FLOORS[kind] ?? FLOORS.concrete, light = loader.load(`${MEDIA}${room}-floor.webp`), map = loader.load(`${MEDIA}tex-${k.tex}.webp`); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = Math.min(16, maxAniso); map.repeat.set(w / k.m!, d / k.m!);
    const stage = { value: 0 }, m = new THREE.MeshStandardMaterial({ color: k.c, map, roughness: k.r, envMapIntensity: 0.8 });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, uniforms, { uSheet: { value: light }, uStage: stage });
      sh.vertexShader = "varying vec2 vPlan;\n" + sh.vertexShader.replace("#include <uv_vertex>", "#include <uv_vertex>\n vPlan = uv;");
      sh.fragmentShader = `varying vec2 vPlan; uniform sampler2D uSheet; uniform float uStage; uniform float uLamps; uniform float uAmb; uniform vec3 uSkyTint;
vec3 sbSheet(float i) { vec2 q = clamp(vec2(vPlan.x, 1.0 - vPlan.y), 0.004, 0.996); vec3 c = texture2D(uSheet, vec2((q.x + mod(i, 2.0)) * 0.5, 1.0 - (q.y + floor(i / 2.0)) * 0.5)).rgb; return c * c * 2.6; }
` + sh.fragmentShader.replace("#include <color_fragment>", ` float sbS = min(uStage, 2.0); vec3 sbAmb = mix(mix(sbSheet(floor(sbS)), sbSheet(min(2.0, floor(sbS) + 1.0)), fract(sbS)) * uSkyTint, sbSheet(3.0), uLamps);`).replace("#include <lights_fragment_maps>", LIT);
    };
    return { material: m, stage };
  };
  const lamps = (v: number) => { uniforms.uLamps.value = v; for (const m of made.values()) if (m.userData.on) (m as THREE.MeshBasicMaterial).color.lerpColors(m.userData.off, m.userData.on, v); };
  return { get, floor, lamps, uniforms, dispose: () => { made.forEach((m) => m.dispose()); textures.forEach((t) => t.dispose()); } };
}
export type Materials = ReturnType<typeof createMaterials>;

function canvas(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement("canvas"); el.width = w; el.height = h; draw(el.getContext("2d")!);
  const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const blobTexture = () => canvas(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });

/** What is on the screens: shapes only, no words or figures. */
function screenTexture(name: string) {
  let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const t = canvas(512, 288, (c) => {
    const W = 512, H = 288, box = (x: number, y: number, w: number, h: number, r: number, f: string | CanvasGradient) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
    if (name === "screenOven") { box(0, 0, W, H, 0, "#120b08"); const g = c.createRadialGradient(W / 2, H * 0.6, 20, W / 2, H * 0.6, 260); g.addColorStop(0, "#ff9b45"); g.addColorStop(1, "#1a0d07"); c.fillStyle = g; c.fillRect(30, 30, W - 60, H - 60); c.fillStyle = "#2a1a12"; for (let y = 90; y < 250; y += 50) c.fillRect(30, y, W - 60, 5); return; }
    if (name === "screenA") { box(0, 0, W, H, 0, "#14142b"); box(0, 0, 92, H, 0, "#1b1b3a"); for (let i = 0; i < 11; i++) box(14, 20 + i * 24, 30 + rnd() * 40, 7, 3, "#54549a"); for (let i = 0; i < 17; i++) { let x = 112 + [0, 18, 36, 18][i % 4]; for (let k = 0; k < 2 + (i % 3); k++) { const w = 26 + rnd() * 74; box(x, 20 + i * 15.5, w, 6.5, 3, ["#a99bff", "#7fd6e8", "#f0a9c4", "#d8d6ff"][(i + k) % 4]); x += w + 9; } } return; }
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#efeaff"); g.addColorStop(1, "#d8d2ff");
    if (name === "screenB") { box(0, 0, W, H, 0, g); box(18, 16, 110, 12, 6, "#3b2f86"); for (let i = 0; i < 3; i++) { box(18 + i * 162, 44, 150, 66, 12, "#fff"); box(32 + i * 162, 58, 60, 7, 3, "#b7adf0"); box(32 + i * 162, 76, 88, 16, 5, "#5a46c8"); } box(18, 122, 312, 150, 14, "#fff"); for (let i = 0; i < 12; i++) { const h = 24 + rnd() * 84; box(38 + i * 24, 256 - h, 13, h, 5, i % 4 === 3 ? "#5a46c8" : "#c3baf7"); } box(342, 122, 152, 150, 14, "#3b2f86"); c.strokeStyle = "#a99bff"; c.lineWidth = 15; c.beginPath(); c.arc(418, 197, 42, -1.57, 2.9); c.stroke(); return; }
    if (name === "screenC") { box(0, 0, W, H, 0, "#23233a"); box(80, 18, 352, 252, 10, g); box(104, 40, 150, 22, 6, "#2e2470"); box(104, 72, 190, 8, 4, "#a79be8"); box(104, 88, 160, 8, 4, "#a79be8"); box(104, 112, 72, 24, 12, "#5a46c8"); box(312, 40, 98, 98, 49, "#8f7bff"); for (let i = 0; i < 3; i++) box(104 + i * 104, 160, 92, 88, 10, ["#fff", "#cfc6ff", "#fff"][i]); for (let i = 0; i < 8; i++) box(14, 22 + i * 30, 46, 18, 5, i === 2 ? "#6f58d9" : "#38385a"); return; }
    const d = c.createLinearGradient(0, 0, W, H); d.addColorStop(0, "#1a1440"); d.addColorStop(0.55, "#4a37b0"); d.addColorStop(1, "#b38fe0"); box(0, 0, W, H, 0, d); // wall
    for (let i = 0; i < 26; i++) { const a = i * 0.42, x = W * 0.62 + Math.cos(a) * (30 + i * 5), y = H * 0.5 + Math.sin(a) * (16 + i * 3.6); c.fillStyle = `rgba(255,255,255,${0.25 + rnd() * 0.6})`; c.beginPath(); c.arc(x, y, 1.5 + rnd() * 4.5, 0, 7); c.fill(); c.strokeStyle = "rgba(220,210,255,.22)"; c.beginPath(); c.moveTo(x, y); c.lineTo(W * 0.62 + (rnd() - 0.5) * 220, H * 0.5 + (rnd() - 0.5) * 150); c.stroke(); }
    box(30, 34, 130, 16, 8, "rgba(255,255,255,.92)"); box(30, 62, 170, 8, 4, "rgba(255,255,255,.5)"); box(30, 78, 140, 8, 4, "rgba(255,255,255,.5)"); box(30, 204, 150, 54, 14, "rgba(255,255,255,.16)"); box(46, 222, 84, 8, 4, "#fff");
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(32); t.offset.setScalar(-10); return t;
}
