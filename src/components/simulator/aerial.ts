// The UAE from the air: the satellite relief of the Business Atlas, its borders, and the chosen emirate in light.
import * as THREE from "three";
import relief2 from "@/assets/atlas/relief-2k.webp";
import relief4 from "@/assets/atlas/relief-4k.webp";
import { GEO, MAINLAND_POINT, placeByKey, type LngLat } from "@/data/geo";

const B = GEO.bounds, K = Math.cos((24.4 * Math.PI) / 180), U = 10, C: LngLat = [54.15, 24.45]; // units per degree
const xz = ([lon, lat]: LngLat): [number, number] => [(lon - C[0]) * K * U, -(lat - C[1]) * U];
export const emiratePoint = (e: string) => { const [x, z] = xz(MAINLAND_POINT[e]); return new THREE.Vector3(x, 0, z); };

export function createAerial(small: boolean, changed: () => void) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0.055, 0.085, 0.13);
  const tex = new THREE.TextureLoader().load(small ? relief2 : relief4, changed); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const W = 1536, H = Math.round((W * (B.n - B.s)) / ((B.e - B.w) * K)), px = ([lon, lat]: LngLat): [number, number] => [((lon - B.w) / (B.e - B.w)) * W, ((B.n - lat) / (B.n - B.s)) * H];
  const draw = (c: CanvasRenderingContext2D, names: string[] | null) => { c.beginPath(); for (const e of GEO.emirates) if (!names || names.includes(e.name)) for (const r of e.rings) { r.forEach((p, i) => { const [x, y] = px(p); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); } };
  const canvas = () => { const el = document.createElement("canvas"); el.width = W; el.height = H; return el.getContext("2d")!; };
  // red: inside the UAE. green: borders. blue: the chosen or pointed-at emirate.
  const c = canvas(), t = new THREE.CanvasTexture(c.canvas); t.anisotropy = 8; let was = " ";
  const paint = (sel: string | null, hover: string | null) => {
    const key = `${sel}|${hover}`; if (key === was) return; was = key; c.globalCompositeOperation = "source-over"; c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.fillStyle = "#f00"; draw(c, null); c.fill();
    c.globalCompositeOperation = "lighter"; c.strokeStyle = "#0f0"; c.lineWidth = 2.2; c.lineJoin = "round"; draw(c, null); c.stroke();
    if (sel || hover) { c.fillStyle = "#00f"; c.globalAlpha = sel ? 1 : 0.55; draw(c, [sel ?? hover!]); c.fill(); c.globalAlpha = 1; } t.needsUpdate = true;
  }; paint(null, null);
  const mat = new THREE.ShaderMaterial({ toneMapped: false, uniforms: { tMap: { value: tex }, tMark: { value: t }, uSel: { value: 0 }, uTime: { value: 0 }, uPx: { value: new THREE.Vector2(1 / W, 1 / H) } },
    vertexShader: "varying vec2 vU; varying vec3 vW; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform sampler2D tMap; uniform sampler2D tMark; uniform float uSel; uniform float uTime; uniform vec2 uPx; varying vec2 vU; varying vec3 vW;
      void main() { vec3 c = texture2D(tMap, vU).rgb, k = texture2D(tMark, vU).rgb; float sea = smoothstep(0.02, 0.10, c.b - c.r);
        // Relief from the picture itself: brighter towards the sun, darker away from it.
        float h0 = dot(texture2D(tMap, vU + vec2(-0.0011, -0.0011)).rgb, vec3(0.333)), h1 = dot(texture2D(tMap, vU + vec2(0.0011, 0.0011)).rgb, vec3(0.333)); c *= 1.0 + clamp((h0 - h1) * 3.0, -0.35, 0.45) * (1.0 - sea);
        float g = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(g), c, 0.92) * vec3(1.30, 1.14, 0.98); c = mix(c, c * vec3(0.55, 0.72, 0.86), sea);
        vec3 out_ = c * 0.40 + vec3(0.004, 0.006, 0.014); vec3 col = mix(out_, c, mix(k.r, 1.0, sea * 0.55)); col = mix(col, col * 0.46, uSel * (1.0 - k.b) * k.r);
        float near = 0.0; for (int i = 0; i < 12; i++) { float a = float(i) * 0.5236; near += texture2D(tMark, vU + vec2(cos(a), sin(a)) * uPx * 7.0).b; } near /= 12.0;
        float rim = k.b * (1.0 - near), halo = (1.0 - k.b) * near; col += vec3(1.0, 0.98, 1.0) * k.g * 0.16; col += vec3(0.62, 0.50, 1.0) * (rim * 1.5 + halo * 0.7) * uSel; col *= 1.0 + 0.28 * k.b * uSel;
        // The edge of the picture dissolves into haze.
        vec2 e = min(vU, 1.0 - vU); float edge = smoothstep(0.0, 0.16, min(e.x, e.y)); col = mix(vec3(0.055, 0.085, 0.13), col, edge); gl_FragColor = vec4(col, 1.0); }` });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry((B.e - B.w) * K * U, (B.n - B.s) * U).rotateX(-Math.PI / 2), mat); const [mx, mz] = xz([(B.w + B.e) / 2, (B.s + B.n) / 2]); plane.position.set(mx, 0, mz); scene.add(plane);
  const beamMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: "varying float h; void main(){ h = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "varying float h; void main(){ gl_FragColor = vec4(vec3(0.85, 0.80, 1.0) * pow(1.0 - h, 1.7) * 1.7, 1.0); }" }), beamGeo = new THREE.CylinderGeometry(0.05, 0.08, 3.4, 12, 1, true).translate(0, 1.7, 0), beams: THREE.Mesh[] = [];
  let sel = 0;
  return {
    scene, paint,
    pins(keys: string[]) { beams.splice(0).forEach((b) => b.removeFromParent()); for (const k of keys) { const p = placeByKey(k); if (!p) continue; const [x, z] = xz(p.point), b = new THREE.Mesh(beamGeo, beamMat); b.position.set(x, 0, z); beams.push(b); scene.add(b); } },
    step(chosen: boolean, k: number) { const to = chosen ? 1 : 0; if (Math.abs(to - sel) < 0.004) return false; sel += (to - sel) * k; mat.uniforms.uSel.value = sel; return true; },
    /** The emirate under a ray, if any. */
    at(ray: THREE.Ray): string | null {
      const p = ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3()); if (!p) return null; const lon = p.x / (K * U) + C[0], lat = -p.z / U + C[1];
      for (const e of GEO.emirates) for (const r of e.rings) { let on = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > lat !== r[j][1] > lat && lon < ((r[j][0] - r[i][0]) * (lat - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) on = !on; if (on) return e.name; } return null;
    },
    dispose() { tex.dispose(); t.dispose(); mat.dispose(); beamMat.dispose(); beamGeo.dispose(); plane.geometry.dispose(); },
  };
}
