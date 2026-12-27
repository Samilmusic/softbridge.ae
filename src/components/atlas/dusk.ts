// Evening version of the Business Atlas, used by the homepage opening. Same terrain, coast, roads and buildings
// as the day map: only the light and the colour grade change, and the picture passes through real glass.
//
// The glass is optical. The scene is drawn into a texture, and wherever a page element marked [data-glass] lies
// over the map, a lens of that exact shape bends, softens and disperses what is behind it. It is done here and not
// with CSS because Safari cannot refract through backdrop-filter.
import * as THREE from "three";
import { GEO } from "@/data/geo";

export const DUSK = {
  // Comes out as #0B0D26, the night of the page around it, once the picture has been tone mapped.
  void: 0x1d1f38, zenith: 0x060818,
  sky: 0xb4c4e6, ground: 0x2c2734, key: 0xfff0dc, rim: 0x8872ff,
  border: 0xc9c2ff,
};

/** Runs after the satellite colour has been read. Ground and water keep their own colours, only darker: violet comes from the rim light. */
export const DUSK_GRADE = `
  float sbIsLand = smoothstep(0.3, 0.7, sbSurf.r);
  float sbL = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  vec3 sbLandC = mix(vec3(sbL), diffuseColor.rgb, 0.80) * vec3(0.72, 0.69, 0.73);
  vec3 sbSeaC = diffuseColor.rgb * vec3(0.34, 0.42, 0.62) + vec3(0.002, 0.003, 0.014);
  diffuseColor.rgb = mix(sbSeaC, sbLandC, sbIsLand);
`;

/** How much of the picture remains at each point: all of it over the country and its waters, none 80 km further out. Same rule in scripts/atlas/bake_dusk_2d.py. */
export function duskReach() {
  const w = 256, h = 200, B = GEO.bounds, KX = 101.4, KZ = 110.57, data = new Uint8Array(w * h * 4);
  const pts = GEO.emirates.flatMap((e) => e.rings.flat()).map(([a, b]): [number, number] => [a * KX, b * KZ]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: [number, number][]) => { const o: [number, number][] = []; for (const p of list) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (p[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (p[0] - o[o.length - 2][0]) <= 0) o.pop(); o.push(p); } return o.slice(0, -1); };
  const hull = [...half(pts), ...half([...pts].reverse())]; // counter-clockwise
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const px = (B.w + ((x + 0.5) / w) * (B.e - B.w)) * KX, py = (B.s + ((y + 0.5) / h) * (B.n - B.s)) * KZ;
    let inside = true, d = Infinity;
    for (let i = 0; i < hull.length; i++) {
      const [ax, ay] = hull[i], [bx, by] = hull[(i + 1) % hull.length], ex = bx - ax, ey = by - ay;
      if (ex * (py - ay) - ey * (px - ax) < 0) inside = false;
      const t = Math.max(0, Math.min(1, ((px - ax) * ex + (py - ay) * ey) / (ex * ex + ey * ey)));
      d = Math.min(d, Math.hypot(px - ax - ex * t, py - ay - ey * t));
    }
    const u = inside ? 1 : Math.max(0, 1 - d / 80);
    data[(y * w + x) * 4] = Math.round(u * u * (3 - 2 * u) * 255);
  }
  const t = new THREE.DataTexture(data, w, h);
  t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  const at = (lon: number, lat: number) => data[(Math.max(0, Math.min(h - 1, Math.floor(((lat - B.s) / (B.n - B.s)) * h))) * w + Math.max(0, Math.min(w - 1, Math.floor(((lon - B.w) / (B.e - B.w)) * w)))) * 4] / 255;
  return { texture: t, at };
}

const MAX = 6;
const FRAG = `
precision highp float;
uniform sampler2D uScene; uniform vec2 uRes; uniform float uDpr; uniform int uCount;
uniform vec4 uRect[${MAX}]; uniform vec4 uGlass[${MAX}]; // rect: centre and half size in px. glass: radius, blur, tint, presence
varying vec2 vUv;
float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
vec3 soft(vec2 uv, float lod) {
  if (lod < 0.05) return texture2D(uScene, uv).rgb;
  vec3 c = vec3(0.0); vec2 r = exp2(lod) * 0.85 / uRes;
  for (int i = 0; i < 12; i++) { float a = float(i) * 2.39996, k = sqrt((float(i) + 0.5) / 12.0); c += textureLod(uScene, clamp(uv + vec2(cos(a), sin(a)) * k * r * 1.6, 0.001, 0.999), lod).rgb; }
  return c / 12.0;
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 px = vUv * uRes;
  vec3 col = texture2D(uScene, vUv).rgb;
  // City lights and the lit coast bloom a little, as they do through evening haze.
  col += max(textureLod(uScene, vUv, 4.0).rgb - 0.10, 0.0) * 0.16 + max(textureLod(uScene, vUv, 6.0).rgb - 0.08, 0.0) * 0.16;
  for (int i = 0; i < ${MAX}; i++) {
    if (i >= uCount) break;
    vec2 c = uRect[i].xy, b = uRect[i].zw, p = px - c; float r = min(uGlass[i].x, min(b.x, b.y)), on = uGlass[i].w;
    float d = box(p, b, r);
    if (d > 46.0 * uDpr) continue;
    if (d > 0.0) { col *= 1.0 - 0.34 * on * exp(-d / (13.0 * uDpr)); continue; }
    vec2 e = vec2(1.0, 0.0);
    vec2 n = normalize(vec2(box(p + e.xy, b, r) - box(p - e.xy, b, r), box(p + e.yx, b, r) - box(p - e.yx, b, r)) + 1e-5);
    float bezel = min(26.0 * uDpr, min(b.x, b.y) * 0.9), t = clamp(1.0 + d / bezel, 0.0, 1.0);
    // Slope of a rounded bevel: flat in the middle, steep at the rim.
    float slope = 1.0 - sqrt(max(0.0, 1.0 - t * t * t));
    vec2 bend = -n * slope * 74.0 * uDpr / uRes;
    float lod = uGlass[i].y * (1.0 - 0.55 * t * t);
    vec3 g = vec3(soft(vUv + bend * 0.88, lod).r, soft(vUv + bend, lod).g, soft(vUv + bend * 1.14, lod).b);
    float grey = dot(g, vec3(0.2126, 0.7152, 0.0722));
    g = mix(vec3(grey), g, 1.25);
    g = mix(g, vec3(0.012, 0.014, 0.052), uGlass[i].z) + vec3(0.010, 0.009, 0.022);
    // Light from the upper left catches the rim, and leaves again at the opposite corner.
    float rim = smoothstep(-2.0 * uDpr, -0.4 * uDpr, d), inner = pow(t, 7.0), facing = dot(n, normalize(vec2(-0.55, 0.83)));
    g += vec3(0.80, 0.78, 1.0) * (rim * (0.10 + 0.62 * pow(abs(facing), 2.5)) + inner * 0.10 * max(facing, 0.0) + inner * 0.05 * max(-facing, 0.0));
    col = mix(col, g, on * (1.0 - smoothstep(-1.0 * uDpr, 0.0, d)));
  }
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb += (hash(px) - 0.5) / 160.0;
}`;

/** Draws the scene through every [data-glass="blur,tint"] element found under root. */
export class GlassPass {
  private rt: THREE.WebGLRenderTarget;
  private quad: THREE.Mesh;
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private scene = new THREE.Scene();
  private mat: THREE.ShaderMaterial;
  private born = new WeakMap<Element, number>();
  private seen = new Map<Element, void>();
  private ro: ResizeObserver;
  private mo: MutationObserver;

  constructor(private renderer: THREE.WebGLRenderer, private canvas: HTMLCanvasElement, private root: HTMLElement, private changed: () => void) {
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uScene: { value: this.rt.texture }, uRes: { value: new THREE.Vector2(4, 4) }, uDpr: { value: 1 }, uCount: { value: 0 },
        uRect: { value: Array.from({ length: MAX }, () => new THREE.Vector4()) }, uGlass: { value: Array.from({ length: MAX }, () => new THREE.Vector4()) } },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: FRAG, depthTest: false, depthWrite: false,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
    this.ro = new ResizeObserver(changed);
    // Anything that can move a glass element changes the page inside root, so one look per change is enough.
    this.mo = new MutationObserver(() => { this.find(); changed(); });
    this.mo.observe(root, { childList: true, subtree: true, characterData: true });
    this.ro.observe(root);
    this.find();
  }
  private find() {
    const now = new Set(this.root.querySelectorAll("[data-glass]"));
    for (const el of this.seen.keys()) if (!now.has(el)) { this.ro.unobserve(el); this.seen.delete(el); }
    for (const el of now) if (!this.seen.has(el)) { this.seen.set(el); this.ro.observe(el); }
  }
  resize(w: number, h: number, dpr: number) {
    this.rt.setSize(Math.round(w * dpr), Math.round(h * dpr));
    this.mat.uniforms.uRes.value.set(Math.round(w * dpr), Math.round(h * dpr));
    this.mat.uniforms.uDpr.value = dpr;
  }
  /** Returns true while a piece of glass is still fading in. */
  render(scene: THREE.Scene, camera: THREE.Camera): boolean {
    const u = this.mat.uniforms, dpr = u.uDpr.value as number, H = u.uRes.value.y as number, now = performance.now();
    const c = this.canvas.getBoundingClientRect();
    let n = 0, moving = false;
    for (const el of this.seen.keys()) {
      if (n >= MAX) { el.removeAttribute("data-lens"); continue; }
      const r = el.getBoundingClientRect();
      // The shader can only draw glass that lies wholly on the canvas. Anything else keeps the CSS surface.
      const whole = r.width > 0 && r.left >= c.left - 1 && r.right <= c.right + 1 && r.top >= c.top - 1 && r.bottom <= c.bottom + 1;
      if (whole !== el.hasAttribute("data-lens")) el.toggleAttribute("data-lens", whole);
      if (!whole) { this.born.delete(el); continue; }
      if (!this.born.has(el)) this.born.set(el, now);
      const on = Math.min(1, (now - this.born.get(el)!) / 320);
      if (on < 1) moving = true;
      const [blur, tint] = (el as HTMLElement).dataset.glass!.split(",").map(Number);
      (u.uRect.value as THREE.Vector4[])[n].set((r.left - c.left + r.width / 2) * dpr, H - (r.top - c.top + r.height / 2) * dpr, (r.width / 2) * dpr, (r.height / 2) * dpr);
      (u.uGlass.value as THREE.Vector4[])[n].set(parseFloat(getComputedStyle(el).borderTopLeftRadius) * dpr, blur + Math.log2(dpr), tint, on);
      n++;
    }
    u.uCount.value = n;
    this.renderer.setRenderTarget(this.rt);
    this.renderer.render(scene, camera);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.scene, this.cam);
    return moving;
  }
  dispose() { for (const el of this.seen.keys()) el.removeAttribute("data-lens"); this.ro.disconnect(); this.mo.disconnect(); this.rt.dispose(); this.mat.dispose(); this.quad.geometry.dispose(); }
}
