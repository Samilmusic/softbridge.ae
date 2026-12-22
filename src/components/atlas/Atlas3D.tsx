// Interactive 3D map of the UAE. Real terrain and emirate outlines, real jurisdiction positions.
// Renders on demand only (when the camera moves or the selection changes).
import * as React from "react";
import * as THREE from "three";
import terrainUrl from "@/assets/atlas/terrain.png";
import { GEO, LANDMARKS, URBAN, SCENES, PLACES, type LngLat } from "@/data/geo";
import { EMIRATES } from "@/data";
import type { AtlasViewProps } from "./types";
import { MarkerLayer, type MarkerLayerHandle } from "./MarkerLayer";

const LON0 = 54.0, LAT0 = 24.4;
const KX = 111.32 * Math.cos((LAT0 * Math.PI) / 180), KZ = 110.57;
const toX = (lon: number) => (lon - LON0) * KX;
const toZ = (lat: number) => -(lat - LAT0) * KZ;
const EXAG = 5.5; // vertical exaggeration of terrain
const FOV = 32;
const LAND_SINK = 0.22; // UAE terrain is lowered this much so flat coastal ground lies under the vector land shape

const C = {
  sea: new THREE.Color("#0B1634"), foreign: new THREE.Color("#18223F"),
  sandLow: new THREE.Color("#EFE5CF"), sandMid: new THREE.Color("#DCC9A2"), rock: new THREE.Color("#9A8468"), peak: new THREE.Color("#6B5C4C"),
  dim: new THREE.Color("#4A4F66"),
};

function seeded(seed: number) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

interface Cam { x: number; z: number; dist: number; tilt: number; bearing: number }
function sceneCam(name: string, aspect: number): Cam {
  const s = SCENES[name] ?? SCENES.UAE;
  const widthKm = s.span * KX;
  const hfov = 2 * Math.atan(Math.tan((FOV * Math.PI) / 360) * aspect);
  // On tall screens frame by a wider span so the subject is not cropped at the sides.
  const dist = widthKm / 2 / Math.tan(hfov / 2);
  if (name === "UAE" && aspect < 1) return { x: toX(54.25), z: toZ(24.45), dist: (5.6 * KX) / 2 / Math.tan(hfov / 2), tilt: s.tilt, bearing: 0 };
  return { x: toX(s.center[0]), z: toZ(s.center[1]), dist, tilt: s.tilt, bearing: s.bearing };
}

export default function Atlas3D({ emirate, selectedKey, highlight, onSelectEmirate, onSelectPlace, onReady, onFail, focus }: AtlasViewProps) {
  const focusRef = React.useRef(focus);
  focusRef.current = focus;
  const wrap = React.useRef<HTMLDivElement>(null);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const markers = React.useRef<MarkerLayerHandle>(null);
  const api = React.useRef<{ fly: (name: string) => void; recolor: (e: string | null) => void; zoom: (f: number) => void; reset: () => void; render: () => void; refit: () => void } | null>(null);
  const emirateRef = React.useRef(emirate);
  emirateRef.current = emirate;

  React.useEffect(() => {
    const el = wrap.current!, cv = canvas.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch { onFail?.(); return; }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.matchMedia("(max-width: 768px)").matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x0a1226, 500, 1500);
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 4000);
    scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x1a1f33, 0.85));
    const sun = new THREE.DirectionalLight(0xffe9c4, 2.3);
    sun.position.set(-260, 210, 180);
    scene.add(sun);
    const rim = new THREE.DirectionalLight(0x7f8fd8, 0.55);
    rim.position.set(300, 120, -260);
    scene.add(rim);

    // Sea
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ color: C.sea, roughness: 0.42, metalness: 0.35 }));
    sea.rotation.x = -Math.PI / 2; sea.position.y = -0.12;
    scene.add(sea);

    let disposed = false, raf = 0, dirty = true;
    const cam: Cam = sceneCam(emirateRef.current ?? "UAE", 1.6);
    let tween: { from: Cam; to: Cam; t0: number; dur: number } | null = null;
    let heights: Float32Array | null = null, ids: Uint8Array | null = null;
    const [GW, GH] = GEO.grid, B = GEO.bounds;
    const heightAt = (lon: number, lat: number) => {
      if (!heights) return 0;
      const fx = ((lon - B.w) / (B.e - B.w)) * GW - 0.5, fy = ((B.n - lat) / (B.n - B.s)) * GH - 0.5;
      const x = Math.max(0, Math.min(GW - 1, Math.round(fx))), y = Math.max(0, Math.min(GH - 1, Math.round(fy)));
      return heights[y * GW + x];
    };

    let terrain: THREE.Mesh | null = null, colorAttr: THREE.BufferAttribute | null = null, vId: Uint8Array | null = null, vH: Float32Array | null = null;
    const recolor = (sel: string | null) => {
      if (!colorAttr || !vId || !vH) return;
      const selId = sel ? EMIRATES.indexOf(sel as (typeof EMIRATES)[number]) + 1 : 0;
      const col = new THREE.Color();
      for (let i = 0; i < vId.length; i++) {
        const id = vId[i], h = vH[i];
        if (!id) col.copy(h <= 0 ? C.sea : C.foreign).lerp(C.dim, h > 0 ? Math.min(0.35, h / 4000) : 0);
        else {
          if (h < 120) col.copy(C.sandLow).lerp(C.sandMid, h / 120);
          else if (h < 600) col.copy(C.sandMid).lerp(C.rock, (h - 120) / 480);
          else col.copy(C.rock).lerp(C.peak, Math.min(1, (h - 600) / 900));
          if (selId && id !== selId) col.lerp(C.foreign, 0.62);
        }
        colorAttr.setXYZ(i, col.r, col.g, col.b);
      }
      colorAttr.needsUpdate = true;
      tintLand(sel);
      dirty = true;
    };

    // Buildings
    const city = new THREE.Group();
    scene.add(city);
    const bMat = new THREE.MeshStandardMaterial({ color: 0xf7f1e3, roughness: 0.55, metalness: 0.1 });
    const gMat = new THREE.MeshStandardMaterial({ color: 0xd9c08f, roughness: 0.35, metalness: 0.55 });
    const blocks: { x: number; z: number; y: number; w: number; d: number; h: number; rot: number }[] = [];
    let inst: THREE.InstancedMesh | null = null;
    const landmarkGroups: THREE.Group[] = [];
    let cityScale = 0;
    const applyCityScale = () => {
      // Miniatures stay legible: real proportions near the ground, exaggerated from far away.
      const k = Math.max(1.5, Math.min(34, cam.dist * 0.085));
      if (Math.abs(k - cityScale) / (cityScale || 1) < 0.03) return;
      cityScale = k;
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
      if (inst) {
        blocks.forEach((b, i) => {
          q.setFromAxisAngle(up, b.rot);
          m.compose(new THREE.Vector3(b.x, b.y + (b.h * k) / 2, b.z), q, new THREE.Vector3(b.w * k, b.h * k, b.d * k));
          inst!.setMatrixAt(i, m);
        });
        inst.instanceMatrix.needsUpdate = true;
      }
      landmarkGroups.forEach((g) => g.scale.setScalar(k));
    };
    const buildCity = () => {
      const rnd = seeded(20261225);
      for (const u of URBAN) {
        for (let i = 0; i < u.count; i++) {
          const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * u.radiusKm;
          const lon = u.point[0] + (Math.cos(a) * r) / KX, lat = u.point[1] + (Math.sin(a) * r) / KZ;
          const h = heightAt(lon, lat);
          if (h <= 0) continue;
          const tall = Math.pow(rnd(), 2.6) * (1 - r / u.radiusKm / 1.4);
          blocks.push({ x: toX(lon), z: toZ(lat), y: Math.max(0.02, (Math.max(0, h) / 1000) * EXAG - LAND_SINK), w: 0.05 + rnd() * 0.06, d: 0.05 + rnd() * 0.06, h: (0.03 + tall * u.max / 1000), rot: rnd() * Math.PI });
        }
      }
      inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), bMat, blocks.length);
      city.add(inst);
      for (const l of LANDMARKS) {
        const g = new THREE.Group();
        const H = l.height / 1000;
        const add = (geo: THREE.BufferGeometry, y: number, mat = bMat, x = 0) => { const mesh = new THREE.Mesh(geo, mat); mesh.position.set(x, y, 0); g.add(mesh); return mesh; };
        if (l.kind === "spire") {
          // Stepped, tapering tower with a needle: the Burj Khalifa silhouette.
          const steps = [[0.075, 0.3], [0.058, 0.2], [0.042, 0.16], [0.028, 0.14], [0.014, 0.1]] as const;
          let y = 0;
          for (const [r, f] of steps) { const h = H * f; add(new THREE.CylinderGeometry(r * 0.78, r, h, 3), y + h / 2); y += h; }
          add(new THREE.CylinderGeometry(0.002, 0.008, H * 0.1, 6), y + (H * 0.1) / 2, gMat);
        } else if (l.kind === "sail") {
          const s = add(new THREE.SphereGeometry(H * 0.5, 20, 12, 0, Math.PI), H * 0.5); s.scale.set(0.42, 1, 0.3); s.rotation.y = Math.PI / 2;
          add(new THREE.CylinderGeometry(0.004, 0.004, H * 1.08, 6), H * 0.54, gMat);
        } else if (l.kind === "twin") {
          add(new THREE.CylinderGeometry(0.018, 0.034, H, 3), H / 2, bMat, -0.04);
          add(new THREE.CylinderGeometry(0.016, 0.03, H * 0.87, 3), (H * 0.87) / 2, bMat, 0.04);
        } else if (l.kind === "wheel") {
          const w = add(new THREE.TorusGeometry(H * 0.46, 0.008, 6, 40), H * 0.52, gMat); w.rotation.y = 0.6;
        } else {
          add(new THREE.BoxGeometry(0.06, H, 0.06), H / 2);
          add(new THREE.BoxGeometry(0.05, H * 0.72, 0.05), (H * 0.72) / 2, bMat, 0.075);
          add(new THREE.BoxGeometry(0.045, H * 0.55, 0.045), (H * 0.55) / 2, bMat, -0.07);
        }
        const h0 = Math.max(0.02, (Math.max(0, heightAt(l.point[0], l.point[1])) / 1000) * EXAG - LAND_SINK);
        g.position.set(toX(l.point[0]), h0, toZ(l.point[1]));
        landmarkGroups.push(g);
        city.add(g);
      }
      applyCityScale();
    };

    // Crisp land: each emirate as a flat vector shape. Low coastal terrain sits just beneath it, so the
    // coastline is the surveyed outline rather than the edge of a terrain grid cell.
    const landMats = new Map<string, THREE.MeshStandardMaterial>();
    const DIM = C.sandLow.clone().lerp(C.foreign, 0.62);
    const buildLand = () => {
      for (const e of GEO.emirates) {
        const mat = new THREE.MeshStandardMaterial({ color: C.sandLow.clone(), roughness: 0.92, metalness: 0 });
        landMats.set(e.name, mat);
        for (const ring of e.rings) {
          const shape = new THREE.Shape(ring.map(([lon, lat]) => new THREE.Vector2(toX(lon), -toZ(lat))));
          const g = new THREE.ShapeGeometry(shape);
          g.rotateX(-Math.PI / 2);
          const m = new THREE.Mesh(g, mat);
          m.position.y = 0.04;
          scene.add(m);
        }
      }
    };
    const tintLand = (sel: string | null) => landMats.forEach((m, name) => m.color.copy(!sel || sel === name ? C.sandLow : DIM));

    const buildBorders = () => {
      const mat = new THREE.LineBasicMaterial({ color: 0xc9ad76, transparent: true, opacity: 0.9 });
      for (const e of GEO.emirates) for (const ring of e.rings) {
        const pts: THREE.Vector3[] = [];
        for (const [lon, lat] of ring) pts.push(new THREE.Vector3(toX(lon), Math.max(0.06, (Math.max(0, heightAt(lon, lat)) / 1000) * EXAG - LAND_SINK + 0.12), toZ(lat)));
        scene.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), mat));
      }
    };

    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      if (disposed) return;
      const c2 = document.createElement("canvas"); c2.width = GW; c2.height = GH;
      const ctx = c2.getContext("2d", { willReadFrequently: true })!;
      ctx.drawImage(img, 0, 0);
      const px = ctx.getImageData(0, 0, GW, GH).data;
      heights = new Float32Array(GW * GH); ids = new Uint8Array(GW * GH);
      for (let i = 0; i < GW * GH; i++) {
        const v = px[i * 4], id = Math.round(px[i * 4 + 1] / 32);
        heights[i] = v === 0 ? -1 : Math.pow(v / 255, 2) * GEO.maxElevation;
        ids[i] = id;
      }
      const SX = small ? 2 : 1;
      const nx = Math.floor(GW / SX), ny = Math.floor(GH / SX);
      const geo = new THREE.PlaneGeometry(toX(B.e) - toX(B.w), toZ(B.s) - toZ(B.n), nx - 1, ny - 1);
      geo.rotateX(-Math.PI / 2);
      geo.translate((toX(B.e) + toX(B.w)) / 2, 0, (toZ(B.s) + toZ(B.n)) / 2);
      const pos = geo.attributes.position as THREE.BufferAttribute;
      vId = new Uint8Array(pos.count); vH = new Float32Array(pos.count);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const k = j * nx + i, gx = Math.min(GW - 1, i * SX), gy = Math.min(GH - 1, j * SX);
        const h = heights[gy * GW + gx];
        vId[k] = ids[gy * GW + gx]; vH[k] = h;
        const e = (h / 1000) * EXAG;
        // Inside the UAE, low ground stays well under the flat land shape (no flicker where the two would meet);
        // only real relief rises through it.
        pos.setY(k, h <= 0 ? -0.6 : !vId[k] ? e : e < 0.9 ? -0.6 : Math.min(e - LAND_SINK, -0.6 + (e - 0.9) * 6));
      }
      geo.computeVertexNormals();
      colorAttr = new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3);
      geo.setAttribute("color", colorAttr);
      terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 }));
      scene.add(terrain);
      buildLand();
      recolor(emirateRef.current);
      buildBorders();
      buildCity();
      dirty = true;
      loop();
      onReady?.();
    };
    img.onerror = () => onFail?.();
    img.src = terrainUrl;

    const v = new THREE.Vector3();
    const project = (p: LngLat): [number, number, boolean] => {
      const h = (Math.max(0, heightAt(p[0], p[1])) / 1000) * EXAG;
      v.set(toX(p[0]), h + 0.2, toZ(p[1])).project(camera);
      const w = el.clientWidth, hh = el.clientHeight;
      return [(v.x * 0.5 + 0.5) * w, (-v.y * 0.5 + 0.5) * hh, v.z < 1 && v.x > -1.15 && v.x < 1.15 && v.y > -1.15 && v.y < 1.15];
    };

    const place = () => {
      const t = (cam.tilt * Math.PI) / 180, b = (cam.bearing * Math.PI) / 180;
      const y = Math.sin(t) * cam.dist, r = Math.cos(t) * cam.dist;
      camera.position.set(cam.x + Math.sin(b) * r, y, cam.z + Math.cos(b) * r);
      camera.lookAt(cam.x, 0, cam.z);
      // Keep the depth range tight around the scene so flat layers (sea, land) never flicker against each other.
      const nr = Math.max(0.2, cam.dist * 0.08), fr = cam.dist * 12;
      if (Math.abs(camera.near - nr) > nr * 0.05) { camera.near = nr; camera.far = fr; camera.updateProjectionMatrix(); }
      const f = scene.fog as THREE.Fog; f.near = cam.dist * 1.1; f.far = cam.dist * 3.4 + 300;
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
        if (p >= 1) tween = null;
        dirty = true;
      }
      if (!dirty) return false;
      dirty = false;
      place();
      applyCityScale();
      renderer.render(scene, camera);
      markers.current?.layout(project, cam.dist);
      return true;
    };
    const loop = () => {
      cancelAnimationFrame(raf);
      const tick = () => { if (disposed) return; frame(); if (tween || dirty) raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    };
    const invalidate = () => { dirty = true; loop(); };

    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const f = focusRef.current;
      if (f) camera.setViewOffset(w, h, (0.5 - f.x) * w, (0.5 - f.y) * h, w, h); else camera.clearViewOffset();
      camera.updateProjectionMatrix();
      if (!tween && !userMoved) Object.assign(cam, sceneCam(emirateRef.current ?? "UAE", camera.aspect));
      invalidate();
    };
    let userMoved = false;
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const clampCam = () => {
      cam.dist = Math.max(9, Math.min(1500, cam.dist));
      cam.tilt = Math.max(24, Math.min(82, cam.tilt));
      cam.x = Math.max(toX(B.w), Math.min(toX(B.e), cam.x)); cam.z = Math.max(toZ(B.n), Math.min(toZ(B.s), cam.z));
    };
    // Pointer interaction. Vertical touch drags are left to the page so scrolling is never trapped.
    const pts = new Map<number, { x: number; y: number }>();
    let pinch = 0;
    const down = (e: PointerEvent) => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); cv.setPointerCapture(e.pointerId); pinch = 0; };
    const move = (e: PointerEvent) => {
      const p = pts.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      tween = null; userMoved = true;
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
    const wheel = (e: WheelEvent) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); tween = null; userMoved = true; cam.dist *= Math.exp(e.deltaY * 0.0022); clampCam(); invalidate(); };
    const key = (e: KeyboardEvent) => {
      const step = cam.dist * 0.08; let used = true;
      if (e.key === "ArrowLeft") cam.x -= step; else if (e.key === "ArrowRight") cam.x += step; else if (e.key === "ArrowUp") cam.z -= step; else if (e.key === "ArrowDown") cam.z += step;
      else if (e.key === "+" || e.key === "=") cam.dist *= 0.82; else if (e.key === "-") cam.dist *= 1.22; else used = false;
      if (used) { e.preventDefault(); tween = null; userMoved = true; clampCam(); invalidate(); }
    };
    cv.addEventListener("pointerdown", down); cv.addEventListener("pointermove", move); cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
    cv.addEventListener("wheel", wheel, { passive: false }); cv.addEventListener("keydown", key); cv.addEventListener("contextmenu", (e) => e.preventDefault());
    const lost = (e: Event) => { e.preventDefault(); onFail?.(); };
    cv.addEventListener("webglcontextlost", lost);

    api.current = {
      fly: (name) => {
        const to = sceneCam(name, camera.aspect || 1.6);
        userMoved = false;
        if (reduce) { Object.assign(cam, to); tween = null; } else tween = { from: { ...cam }, to, t0: performance.now(), dur: 1500 };
        invalidate();
      },
      recolor,
      zoom: (f) => { tween = null; userMoved = true; cam.dist *= f; clampCam(); invalidate(); },
      reset: () => api.current?.fly(emirateRef.current ?? "UAE"),
      render: invalidate,
      refit: () => resize(),
    };
    resize();

    return () => {
      disposed = true; cancelAnimationFrame(raf); ro.disconnect();
      cv.removeEventListener("pointerdown", down); cv.removeEventListener("pointermove", move); cv.removeEventListener("pointerup", up); cv.removeEventListener("pointercancel", up);
      cv.removeEventListener("wheel", wheel); cv.removeEventListener("keydown", key); cv.removeEventListener("webglcontextlost", lost);
      scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose?.(); const mat = m.material as THREE.Material | THREE.Material[] | undefined; (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose()); });
      renderer.dispose();
      api.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => { api.current?.recolor(emirate); api.current?.fly(emirate ?? "UAE"); }, [emirate]);
  React.useEffect(() => { api.current?.render(); }, [selectedKey, highlight]);
  React.useEffect(() => { api.current?.refit(); }, [focus?.x, focus?.y]);

  return (
    <div ref={wrap} className="absolute inset-0">
      <canvas
        ref={canvas} tabIndex={0} aria-label="3D map of the United Arab Emirates. Use the arrow keys to move and plus or minus to zoom. All locations are also listed beside the map."
        className="absolute inset-0 h-full w-full cursor-grab touch-pan-y outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-[var(--champagne)]"
      />
      <MarkerLayer ref={markers} places={PLACES} emirate={emirate} selectedKey={selectedKey} highlight={highlight} onSelectEmirate={onSelectEmirate} onSelectPlace={onSelectPlace} />
      <div className="absolute bottom-4 right-4 z-10 flex flex-col overflow-hidden rounded-[4px] border border-white/20 bg-[rgb(10_18_38/0.7)] text-white backdrop-blur">
        <button type="button" aria-label="Zoom in" className="grid h-10 w-10 place-items-center text-lg hover:bg-white/10" onClick={() => api.current?.zoom(0.72)}>+</button>
        <button type="button" aria-label="Zoom out" className="grid h-10 w-10 place-items-center border-t border-white/15 text-lg hover:bg-white/10" onClick={() => api.current?.zoom(1.38)}>−</button>
        <button type="button" aria-label="Reset the view" className="grid h-10 w-10 place-items-center border-t border-white/15 text-[11px] font-semibold hover:bg-white/10" onClick={() => api.current?.reset()}>Reset</button>
      </div>
    </div>
  );
}
