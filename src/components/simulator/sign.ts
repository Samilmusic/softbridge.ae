// Raised letters on the building: a plain word for the trade at first, the visitor's own name once there is one.
import * as THREE from "three";
import type { Family } from "@/lib/simulator";
import type { Brand } from "@/lib/brief";
import { drawLogo, LOGO_COLORS } from "./artwork";

const LAYERS = 8;
/** Where the letters stand: x, y, z of the middle of their foot, greatest width and height, depth, in metres. */
const SPOT: Record<Family, [number, number, number, number, number, number]> = {
  restaurant: [-23, 6.74, -3.05, 13, 1.25, 0.16], shop: [18.5, 4.88, 0.1, 9.5, 0.95, 0.14], salon: [33.5, 4.88, 0.1, 9.5, 0.95, 0.14], office: [-21.7, 37.05, -46.25, 7.2, 2.1, 0.3] /* before its box from every camera */, logistics: [39, 8.85, -49.9, 24, 2.1, 0.2],
};
const WORD: Record<Family, string> = { restaurant: "Restaurant", shop: "Boutique", salon: "Beauty salon", office: "Technology", logistics: "Logistics" };

export function createSigns() {
  const group = new THREE.Group(), geo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), signs = new Map<Family, ReturnType<typeof one>>();
  function one(f: Family) {
    const g = new THREE.Group(), [x, y, z, , , deep] = SPOT[f], face = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }), side = new THREE.MeshBasicMaterial({ alphaTest: 0.5, side: THREE.DoubleSide }); let tex: THREE.CanvasTexture | null = null, key = "", ink = new THREE.Color(1, 1, 1);
    for (let i = 0; i < LAYERS; i++) { const m = new THREE.Mesh(geo, side); m.position.z = (i / LAYERS) * deep; g.add(m); }
    const front = new THREE.Mesh(geo, face); front.position.z = deep + 0.01; front.renderOrder = 2; g.add(front); g.position.set(x, y, z); group.add(g);
    return {
      draw(b: Brand | null) {
        const k = JSON.stringify(b); if (k === key) return; key = k; const [, , , wide, tall] = SPOT[f], logo = b ? drawLogo(b, f, 256, "#fff") : drawLogo({ name: WORD[f].toUpperCase(), style: 3, color: 0 }, f, 200, "#fff"), w = Math.min(2048, logo.width), h = Math.round((logo.height * w) / logo.width), el = document.createElement("canvas"); el.width = w; el.height = h;
        const c = el.getContext("2d")!; c.fillStyle = "#000"; c.fillRect(0, 0, w, h); c.drawImage(logo, 0, 0, w, h); tex?.dispose(); tex = new THREE.CanvasTexture(el); tex.anisotropy = 8; for (const m of [face, side]) { m.alphaMap = tex; m.needsUpdate = true; }
        const s = Math.min(tall * (b ? 1 : 0.8), (wide * h) / w); g.scale.set((s * w) / h, s, 1); ink = new THREE.Color(b ? LOGO_COLORS[b.color]?.[1] ?? "#fff" : "#fff1df");
      },
      /** `lit`: 0 by day, 1 in the evening. `dim`: another business is in focus. */
      set(lit: number, dim: number) { (f === "shop" || f === "salon" ? face.color.setRGB(0.055, 0.042, 0.034) : face.color.setRGB(0.72, 0.68, 0.64)).lerp(ink, lit).multiplyScalar((1 + 0.7 * lit) * (1 - 0.55 * dim)); side.color.setRGB(0.09, 0.07, 0.055).multiplyScalar(f === "shop" || f === "salon" ? 1 : 3).multiplyScalar((1 - 0.55 * lit) * (1 - 0.5 * dim)); },
      dispose() { tex?.dispose(); face.dispose(); side.dispose(); },
    };
  }
  (Object.keys(SPOT) as Family[]).forEach((f) => { const s = one(f); s.draw(null); s.set(0, 0); signs.set(f, s); });
  return { group, signs, dispose() { geo.dispose(); signs.forEach((s) => s.dispose()); } };
}
