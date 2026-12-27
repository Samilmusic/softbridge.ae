// The company name as raised, lit letters standing on the back wall of the model.
import * as THREE from "three";
import type { Family } from "@/lib/simulator";
import type { Brand } from "@/lib/brief";
import { drawLogo, LOGO_COLORS } from "./artwork";

const LAYERS = 9, DEEP = 0.16, TALL = 1.3, WIDE = 7.6;

export function createSign() {
  const group = new THREE.Group(), geo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), letters = new THREE.Group();
  const face = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }), side = new THREE.MeshBasicMaterial({ alphaTest: 0.5, side: THREE.DoubleSide });
  for (let i = 0; i < LAYERS; i++) { const m = new THREE.Mesh(geo, side); m.position.z = (i / LAYERS) * DEEP; m.castShadow = false; letters.add(m); }
  const front = new THREE.Mesh(geo, face); front.position.z = DEEP; front.renderOrder = 4; letters.add(front);
  const steel = new THREE.MeshStandardMaterial({ color: 0x121026, roughness: 0.55, metalness: 0.2, envMapIntensity: 0.4 }), board = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.1), steel), posts = [0, 1, 2].map(() => new THREE.Mesh(new THREE.BoxGeometry(0.05, 1, 0.05), steel));
  board.castShadow = true; group.add(letters, board, ...posts); group.visible = false;
  let shape: THREE.CanvasTexture | null = null, ink = new THREE.Color(1, 1, 1);
  return {
    group,
    draw(b: Brand, family: Family) {
      const logo = drawLogo(b, family, 384, "#fff"), w = Math.min(4096, logo.width), h = Math.round((logo.height * w) / logo.width), el = document.createElement("canvas"); el.width = w; el.height = h;
      const c = el.getContext("2d")!; c.fillStyle = "#000"; c.fillRect(0, 0, w, h); c.drawImage(logo, 0, 0, w, h);
      shape?.dispose(); shape = new THREE.CanvasTexture(el); shape.anisotropy = 8; for (const m of [face, side]) { m.alphaMap = shape; m.needsUpdate = true; }
      const s = Math.min(TALL, (WIDE * h) / w), W = (s * w) / h; letters.scale.set(W, s, 1); letters.position.y = 0.3; ink = new THREE.Color(LOGO_COLORS[b.color]?.[1] ?? "#fff");
      board.scale.set(W + s * 0.3, s * 1.1, 1); board.position.set(0, 0.3 + s / 2, -0.09);
      posts.forEach((p, i) => { p.scale.y = 0.4; p.position.set((i - 1) * W * 0.4, 0.2, -0.09); });
    },
    /** `on`: how far the sign has risen. `lamps`: 0 by day, 1 when the room's lights are on. */
    set(on: number, lamps: number) { group.visible = on > 0.01; group.scale.set(1, Math.max(0.001, on), 1); face.color.copy(ink).multiplyScalar(0.9 + 0.3 * lamps); side.color.copy(ink).multiplyScalar(0.16 + 0.06 * lamps); },
    dispose() { shape?.dispose(); geo.dispose(); face.dispose(); side.dispose(); steel.dispose(); board.geometry.dispose(); posts.forEach((p) => p.geometry.dispose()); },
  };
}

/** The logo as a picture for the large screen on the office wall. */
export function brandScreen(b: Brand, family: Family) {
  const el = document.createElement("canvas"); el.width = 1024; el.height = 576; const c = el.getContext("2d")!, g = c.createLinearGradient(0, 0, 1024, 576);
  g.addColorStop(0, "#1a1440"); g.addColorStop(1, "#4a37b0"); c.fillStyle = g; c.fillRect(0, 0, 1024, 576);
  const l = drawLogo(b, family, 240), k = Math.min(1, 860 / l.width); c.drawImage(l, 512 - (l.width * k) / 2, 288 - (l.height * k) / 2, l.width * k, l.height * k);
  const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(32); t.offset.setScalar(-10); return t;
}
