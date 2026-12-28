// The camera of the Business Simulator: draws the scene, softens what is far behind the subject the way a long lens
// does, lets bright lamps bloom, and refracts the picture through every [data-glass] panel of the
// page. The refraction is done here because Safari cannot bend light with CSS backdrop-filter.
import * as THREE from "three";

const MAX = 9;
const FRAG = `
precision highp float;
uniform sampler2D uScene; uniform sampler2D uLast; uniform float uMix; uniform highp sampler2D uDepth; uniform vec2 uRes; uniform float uDpr; uniform int uCount; uniform vec2 uClip; uniform vec3 uFocus; uniform float uDusk; uniform float uSharp;
uniform vec4 uRect[${MAX}]; uniform vec4 uGlass[${MAX}]; // rect: centre, half size in px. glass: radius, blur, tint, presence
varying vec2 vUv;
float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float dist(vec2 uv) { float z = texture2D(uDepth, uv).r * 2.0 - 1.0; return 2.0 * uClip.x * uClip.y / (uClip.y + uClip.x - z * (uClip.y - uClip.x)); }
// While one place turns into another, the last picture of the old one stays until the new one has come through.
vec3 pic(vec2 uv, float lod) { vec3 c = textureLod(uScene, uv, lod).rgb; return uMix < 0.999 ? mix(textureLod(uLast, uv, lod).rgb, c, uMix) : c; }
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 soft(vec2 uv, float lod) {
  if (lod < 0.05) return pic(uv, 0.0);
  vec3 c = vec3(0.0); vec2 r = exp2(lod) * 0.85 / uRes;
  for (int i = 0; i < 12; i++) { float a = float(i) * 2.39996, k = sqrt((float(i) + 0.5) / 12.0); c += min(pic(clamp(uv + vec2(cos(a), sin(a)) * k * r * 1.6, 0.001, 0.999), lod), vec3(3.0)); }
  return c / 12.0;
}
// Out of focus: gather only from points that are themselves out of focus, so the subject keeps a clean edge.
vec3 lens(vec2 uv) {
  float d = dist(uv), coc = smoothstep(uFocus.x, uFocus.y, d) * uFocus.z * uDpr;
  if (coc < 0.6 || uSharp > 0.5) return pic(uv, 0.0);
  vec3 c = pic(uv, 0.0); float w = 1.0, turn = hash(uv * uRes) * 6.283;
  for (int i = 0; i < 18; i++) { float a = float(i) * 2.39996 + turn, k = sqrt((float(i) + 0.5) / 18.0); vec2 q = uv + vec2(cos(a), sin(a)) * k * coc / uRes; float m = smoothstep(uFocus.x, uFocus.y, dist(q)); c += min(pic(q, log2(max(1.0, coc * 0.22))), vec3(4.0)) * m; w += m; }
  return c / w;
}
void main() {
  vec2 px = vUv * uRes;
  vec3 col = lens(vUv);
  vec3 bloom = max(pic(vUv, 3.0) - 0.9, 0.0) * 0.10 + max(pic(vUv, 5.0) - 0.75, 0.0) * 0.16 + max(pic(vUv, 6.6) - 0.6, 0.0) * 0.14;
  col += min(bloom, vec3(0.6));
  for (int i = 0; i < ${MAX}; i++) {
    if (i >= uCount) break;
    vec2 c = uRect[i].xy, b = uRect[i].zw, p = px - c; float r = min(uGlass[i].x, min(b.x, b.y)), on = uGlass[i].w;
    float d = box(p, b, r);
    if (d > 60.0 * uDpr) continue;
    if (d > 0.0) { col *= 1.0 - 0.26 * on * exp(-d / (16.0 * uDpr)); continue; }
    vec2 e = vec2(1.0, 0.0);
    vec2 n = normalize(vec2(box(p + e.xy, b, r) - box(p - e.xy, b, r), box(p + e.yx, b, r) - box(p - e.yx, b, r)) + 1e-5);
    float bezel = min(24.0 * uDpr, min(b.x, b.y) * 0.9), t = clamp(1.0 + d / bezel, 0.0, 1.0);
    float slope = 1.0 - sqrt(max(0.0, 1.0 - t * t * t));
    vec2 bend = -n * slope * 84.0 * uDpr / uRes;
    float lod = uGlass[i].y * (1.0 - 0.5 * t * t);
    vec3 g = vec3(soft(vUv + bend * 0.86, lod).r, soft(vUv + bend, lod).g, soft(vUv + bend * 1.16, lod).b);
    float grey = dot(g, vec3(0.2126, 0.7152, 0.0722));
    g = max(mix(vec3(grey), g, 1.22), 0.0);
    // Bright things behind the panel are held back so white words always stay readable.
    g = g / (1.0 + grey * 2.1);
    g = mix(g, vec3(0.020, 0.022, 0.040), uGlass[i].z) + vec3(0.010, 0.010, 0.014) * (1.0 + 1.6 * (p.y / b.y * 0.5 + 0.5));
    float rim = smoothstep(-2.2 * uDpr, -0.5 * uDpr, d), inner = pow(t, 6.0), facing = dot(n, normalize(vec2(-0.55, 0.83)));
    g += vec3(0.97, 0.96, 1.0) * (rim * (0.10 + 0.75 * pow(abs(facing), 2.2)) + inner * 0.13 * max(facing, 0.0) + inner * 0.06 * max(-facing, 0.0));
    col = mix(col, g, on * (1.0 - smoothstep(-1.0 * uDpr, 0.0, d)));
  }
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  // The contrast of a printed photograph on top of the film response.
  { vec3 t = max(gl_FragColor.rgb, 0.0); float g = dot(t, vec3(0.2126, 0.7152, 0.0722)); t = mix(vec3(g), t, 1.16); t = pow(max(t, 0.0), vec3(1.22)) * 1.16; gl_FragColor.rgb = min(t, 1.0); }
  vec2 q = vUv - 0.5; gl_FragColor.rgb *= 1.0 - dot(q, q) * 0.34;
  #include <colorspace_fragment>
  gl_FragColor.rgb += (hash(px) - 0.5) / 110.0;
}`;

export class Lens {
  private rt: THREE.WebGLRenderTarget; private quad: THREE.Mesh; private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private scene = new THREE.Scene(); private mat: THREE.ShaderMaterial;
  private born = new WeakMap<Element, number>(); private seen: Element[] = []; private mo: MutationObserver;
  /** Distances where the blur starts and is complete, and its size in px. */
  focus = new THREE.Vector3(40, 80, 7);
  /** How much of the new picture shows over the one that was held; evening, 0 to 1; no blur by distance. */
  mix = 1; dusk = 0; sharp = false;

  constructor(private renderer: THREE.WebGLRenderer, private canvas: HTMLCanvasElement, private root: HTMLElement, changed: () => void, samples = 4) {
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uScene: { value: this.rt.texture }, uDepth: { value: this.rt.depthTexture }, uRes: { value: new THREE.Vector2(4, 4) }, uDpr: { value: 1 }, uCount: { value: 0 }, uClip: { value: new THREE.Vector2(1, 100) }, uFocus: { value: this.focus }, uLast: { value: null as THREE.Texture | null }, uMix: { value: 1 }, uDusk: { value: 0 }, uSharp: { value: 0 },
        uRect: { value: Array.from({ length: MAX }, () => new THREE.Vector4()) }, uGlass: { value: Array.from({ length: MAX }, () => new THREE.Vector4()) } },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: FRAG, depthTest: false, depthWrite: false,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.quad.frustumCulled = false; this.scene.add(this.quad);
    this.mo = new MutationObserver(() => { this.find(); changed(); });
    this.mo.observe(root, { childList: true, subtree: true }); this.find();
  }
  private find() { const now = [...this.root.querySelectorAll("[data-glass]")]; for (const el of this.seen) if (!now.includes(el)) el.removeAttribute("data-lens"); this.seen = now; }
  private last: THREE.WebGLRenderTarget | null = null; private drawn = false;
  /** Keeps the picture that is on the screen now, so that the next one can come through it. */
  hold() {
    if (!this.drawn) return; const u = this.mat.uniforms, { x, y } = u.uRes.value as THREE.Vector2; const was = this.last; if (!was || was.width !== x || was.height !== y) { was?.dispose(); this.last = new THREE.WebGLRenderTarget(x, y, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }); }
    this.copy.uniforms.t.value = this.rt.texture; this.quad.material = this.copy; this.renderer.setRenderTarget(this.last); this.renderer.render(this.scene, this.cam); this.renderer.setRenderTarget(null); this.quad.material = this.mat; u.uLast.value = this.last!.texture; this.mix = 0;
  }
  private copy = new THREE.ShaderMaterial({ uniforms: { t: { value: null as THREE.Texture | null } }, vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: "uniform sampler2D t; varying vec2 vUv; void main() { gl_FragColor = texture2D(t, vUv); }", depthTest: false, depthWrite: false, toneMapped: false });
  resize(w: number, h: number, dpr: number) { const W = Math.round(w * dpr), H = Math.round(h * dpr); this.rt.setSize(W, H); this.mat.uniforms.uRes.value.set(W, H); this.mat.uniforms.uDpr.value = dpr; }
  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera, now: number) {
    const u = this.mat.uniforms, dpr = u.uDpr.value as number, H = u.uRes.value.y as number, c = this.canvas.getBoundingClientRect(); let n = 0;
    for (const el of this.seen) {
      const r = el.getBoundingClientRect();
      // The shader can only draw glass that lies wholly on the canvas. Anything else keeps the CSS surface.
      const whole = n < MAX && r.width > 0 && r.left >= c.left - 1 && r.right <= c.right + 1 && r.top >= c.top - 1 && r.bottom <= c.bottom + 1;
      if (whole !== el.hasAttribute("data-lens")) el.toggleAttribute("data-lens", whole);
      if (!whole) { this.born.delete(el); continue; }
      if (!this.born.has(el)) this.born.set(el, now);
      const [blur, tint] = (el as HTMLElement).dataset.glass!.split(",").map(Number), on = Math.min(1, (now - this.born.get(el)!) / 0.45);
      (u.uRect.value as THREE.Vector4[])[n].set((r.left - c.left + r.width / 2) * dpr, H - (r.top - c.top + r.height / 2) * dpr, (r.width / 2) * dpr, (r.height / 2) * dpr);
      (u.uGlass.value as THREE.Vector4[])[n].set(parseFloat(getComputedStyle(el).borderTopLeftRadius) * dpr, blur + Math.log2(dpr), tint, on); n++;
    }
    u.uCount.value = n; u.uMix.value = this.last ? this.mix : 1; u.uDusk.value = this.dusk; u.uSharp.value = this.sharp ? 1 : 0; u.uClip.value.set(camera.near, camera.far);
    this.drawn = true; this.renderer.setRenderTarget(this.rt); this.renderer.render(scene, camera); this.renderer.setRenderTarget(null); this.renderer.render(this.scene, this.cam);
  }
  dispose() { for (const el of this.seen) el.removeAttribute("data-lens"); this.mo.disconnect(); this.rt.depthTexture?.dispose(); this.rt.dispose(); this.last?.dispose(); this.copy.dispose(); this.mat.dispose(); this.quad.geometry.dispose(); }
}
