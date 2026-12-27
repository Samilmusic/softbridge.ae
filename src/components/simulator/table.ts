// The Business Atlas as a relief model on the platform: the same borders, satellite relief and places as /atlas.
import * as THREE from "three";
import reliefUrl from "@/assets/atlas/relief-2k.webp";
import { GEO, MAINLAND_POINT, placeByKey, type LngLat } from "@/data/geo";

const K = Math.cos((24.4 * Math.PI) / 180), C: LngLat = [54.02, 24.42], U = 2.86; // units per degree of latitude
const xz = ([lon, lat]: LngLat): [number, number] => [(lon - C[0]) * K * U, -(lat - C[1]) * U];
export const emiratePoint = (e: string) => new THREE.Vector3(xz(MAINLAND_POINT[e])[0], 0.62, xz(MAINLAND_POINT[e])[1]);

export function createTable() {
  const group = new THREE.Group(), lands: { name: string; mesh: THREE.Group; top: THREE.MeshStandardMaterial; side: THREE.MeshStandardMaterial; lift: number }[] = [];
  const tex = new THREE.TextureLoader().load(reliefUrl); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const B = GEO.bounds;
  for (const e of GEO.emirates) {
    const top = new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 5, color: 0xffffff, roughness: 0.85, emissive: 0x6a4dff, emissiveIntensity: 0 }), side = new THREE.MeshStandardMaterial({ color: 0x8f86c0, roughness: 0.5, emissive: 0x7a5cff, emissiveIntensity: 0.25 }), mesh = new THREE.Group();
    // Lift the satellite colours to the light tones of a plaster model.
    top.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n float sbG = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)); diffuseColor.rgb = mix(vec3(sbG), diffuseColor.rgb, 0.7) * vec3(0.80, 0.76, 0.84);"); };
    for (const ring of e.rings) {
      if (ring.length < 5) continue;
      const pts = ring.map((p) => { const [x, z] = xz(p); return new THREE.Vector2(x, -z); }), g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.34, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.02, bevelSegments: 1, curveSegments: 1 });
      const P = g.attributes.position, uv = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < P.count; i++) uv.setXY(i, (P.getX(i) / (K * U) + C[0] - B.w) / (B.e - B.w), (P.getY(i) / U + C[1] - B.s) / (B.n - B.s));
      const m = new THREE.Mesh(g.rotateX(-Math.PI / 2), [top, side]); m.castShadow = m.receiveShadow = true; m.userData.emirate = e.name; mesh.add(m);
    }
    group.add(mesh); lands.push({ name: e.name, mesh, top, side, lift: 0 });
  }
  const sea = new THREE.Mesh(new THREE.CylinderGeometry(8.0, 8.0, 0.05, 96), new THREE.MeshStandardMaterial({ color: 0x1e2050, roughness: 0.22, metalness: 0.1, envMapIntensity: 0.55 })); sea.position.y = 0.03; sea.receiveShadow = true; group.add(sea);
  const beamMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: "varying float h; void main(){ h = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "varying float h; void main(){ gl_FragColor = vec4(vec3(0.72,0.62,1.0) * pow(1.0 - h, 1.6) * 1.6, 1.0); }" });
  const beams: THREE.Mesh[] = [];
  return {
    group, lands,
    pins(keys: string[]) { beams.splice(0).forEach((b) => { b.removeFromParent(); b.geometry.dispose(); }); for (const k of keys) { const p = placeByKey(k); if (!p) continue; const [x, z] = xz(p.point), b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 1.9, 10, 1, true), beamMat); b.position.set(x, 1.3, z); beams.push(b); group.add(b); } },
    /** Chosen and pointed-at emirates stand up from the rest. */
    step(sel: string | null, hover: string | null, k: number) { let moving = false; for (const l of lands) { const to = l.name === sel ? 1 : l.name === hover ? 0.55 : 0; if (Math.abs(to - l.lift) > 0.003) { l.lift += (to - l.lift) * k; moving = true; } l.mesh.position.y = 0.04 + l.lift * 0.3; l.top.emissiveIntensity = l.lift * 0.34; l.side.emissiveIntensity = 0.12 + l.lift * 1.5; } return moving; },
    dispose() { group.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); tex.dispose(); lands.forEach((l) => { l.top.dispose(); l.side.dispose(); }); },
  };
}
