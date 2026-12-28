// The glass Earth with its three markers. The still picture is there from the first paint and stays wherever the live
// ball cannot run well (no fast WebGL, a slow device, data saver). Markers and routes are ordinary links and lines above it.
import * as React from "react";
import type { Place } from "@/lib/choose";
import { FRAME, FRAME_H, FRAME_W, makeGlass, project, spot, type Glass } from "./glass";

const BASE = import.meta.env.BASE_URL;
/** How the ball stands at rest. The stills are drawn at the same angle (scripts/world-desk). */
export const REST = { lon: -12, lat: 24 };
const TOWARDS: Record<Place, [number, number]> = { uae: [2, 23], usa: [-40, 27], uk: [-6, 30] };
const PINS: { id: Place; name: string; at: [number, number, number] }[] = [
  { id: "usa", name: "USA", at: spot(-77, 38.9) }, { id: "uk", name: "UK", at: spot(-1.2, 52.2) }, { id: "uae", name: "UAE", at: spot(54.6, 24.4) },
];
const at = (id: Place) => PINS.find((p) => p.id === id)!.at;
/** A route rises above the ball between two places, along the shortest way round. */
function route(a: [number, number, number], b: [number, number, number]) {
  const w = Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]), n = 40;
  return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, p = Math.sin((1 - t) * w) / Math.sin(w), q = Math.sin(t * w) / Math.sin(w), h = 1 + 0.16 * w * Math.sin(Math.PI * t) * 0.6; return [0, 1, 2].map((k) => (a[k] * p + b[k] * q) * h) as [number, number, number]; });
}
const ROUTES = [route(at("uae"), at("usa")), route(at("uae"), at("uk"))];
const X = (x: number) => ((x - FRAME.left) / FRAME_W) * 100, Y = (y: number) => ((FRAME.top - y) / FRAME_H) * 100;
/** The visible part of a route. What lies behind the ball is left out. */
function line(r: [number, number, number][], lon: number, lat: number) {
  let d = "", pen = false;
  for (const p of r) { const [x, y, z] = project(p, lon, lat), seen = z > 0 || x * x + y * y > 1; d += seen ? `${pen ? "L" : "M"}${(X(x) * 10).toFixed(1)} ${(Y(y) * 10).toFixed(1)}` : ""; pen = seen; }
  return d;
}
const pinStyle = (p: [number, number, number], lon: number, lat: number) => { const [x, y, z] = project(p, lon, lat); return { left: `${X(x).toFixed(3)}%`, top: `${Y(y).toFixed(3)}%`, opacity: String(Math.min(1, Math.max(0, (z - 0.04) / 0.14)).toFixed(2)) }; };

type Net = { saveData?: boolean; effectiveType?: string };
/** Devices that should keep the still picture. */
function weak() { const n = navigator as Navigator & { deviceMemory?: number; connection?: Net }; return !!n.connection?.saveData || /2g/.test(n.connection?.effectiveType ?? "") || (n.deviceMemory ?? 8) <= 2 || (n.hardwareConcurrency ?? 8) <= 2; }

export function Globe({ focus, lit, href, says, onOpen, onNear }: { focus: Place | null; /** Countries shown in violet besides the Gulf. */ lit: Place[]; href: Record<Place, string>; says: Record<Place, string>; onOpen: (id: Place) => void; onNear: (id: Place) => void }) {
  const box = React.useRef<HTMLDivElement>(null), canvas = React.useRef<HTMLCanvasElement>(null), pins = React.useRef(new Map<Place, HTMLElement>()), paths = React.useRef<(SVGPathElement | null)[]>([]);
  const [live, setLive] = React.useState(false), wish = React.useRef({ focus, lit }), wake = React.useRef<() => void>(() => {});
  React.useEffect(() => { wish.current = { focus, lit }; wake.current(); }, [focus, lit]);

  React.useEffect(() => {
    const el = box.current!, cv = canvas.current!; if (weak()) return;
    let glass: Glass | null = null, raf = 0, dead = false, seen = true, scale = 1, last = 0, clock = 0, idle = 0, ticks: number[] = [], judged = 0;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, pos = { ...REST }, v = { lon: 0, lat: 0 }, tint: [number, number, number] = [1, 0, 0];
    let drag: { x: number; y: number; id: number; on: boolean; t: number } | null = null, free = 0, moved = false;
    const place = () => {
      for (const p of PINS) { const e = pins.current.get(p.id); if (!e) continue; const s = pinStyle(p.at, pos.lon, pos.lat); e.style.left = s.left; e.style.top = s.top; e.style.opacity = s.opacity; e.style.pointerEvents = +s.opacity < 0.4 ? "none" : ""; }
      ROUTES.forEach((r, i) => paths.current[i]?.setAttribute("d", line(r, pos.lon, pos.lat)));
    };
    const fit = () => { if (!glass) return; const w = el.clientWidth, dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(Math.min(w * dpr, 1500) * scale); if (w && W !== cv.width) glass.size(W, Math.round((W * FRAME_H) / FRAME_W)); };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    const go = () => { if (!raf && glass && seen && !document.hidden && !dead) { last = 0; raf = requestAnimationFrame(frame); } };
    const giveUp = () => { stop(); setLive(false); pos.lon = REST.lon; pos.lat = REST.lat; place(); glass?.free(); glass = null; };
    /** Real frame times decide: first fewer pixels, then the still picture. */
    const judge = (dt: number) => { if (judged > 2 || dt > 400) return; ticks.push(dt); if (ticks.length < 36) return; const mid = ticks.sort((a, b) => a - b)[18]; ticks = []; judged++; if (mid > 30) { if (scale > 0.6) { scale *= 0.7; fit(); } else giveUp(); } };
    function frame(now: number) {
      raf = 0; if (!glass) return;
      const dt = last ? now - last : 16; const busy = !!drag?.on || now < free || judged < 3;
      if (last && !busy && dt < 30) { raf = requestAnimationFrame(frame); return; } // at rest, half the frames are enough
      if (last) judge(dt); if (!glass) return;
      last = now; const s = Math.min(dt, 60) / 1000; clock += s;
      const { focus: f, lit: l } = wish.current, home = f ? TOWARDS[f] : [REST.lon, REST.lat], sway = calm ? 0 : 1;
      const to = { lon: home[0] + Math.sin(clock * 0.28) * 4 * sway, lat: home[1] + Math.sin(clock * 0.19) * 1.4 * sway };
      if (!drag?.on) {
        if (now < free) { pos.lon += v.lon * s; pos.lat += v.lat * s; v.lon *= Math.exp(-s * 2.2); v.lat *= Math.exp(-s * 2.2); idle = 0; }
        else { idle = Math.min(1, idle + s * 0.7); const k = calm ? 1 : 1 - Math.exp(-s * 1.9 * idle); let dl = ((to.lon - pos.lon + 540) % 360) - 180; if (dl < -180) dl += 360; pos.lon += dl * k; pos.lat += (to.lat - pos.lat) * k; }
        pos.lat = Math.max(-35, Math.min(62, pos.lat));
      }
      const want = [1, +l.includes("usa"), +l.includes("uk")]; let still = true;
      want.forEach((w, i) => { tint[i] += (w - tint[i]) * (calm ? 1 : 1 - Math.exp(-s * 5)); if (Math.abs(w - tint[i]) > 0.01) still = false; });
      glass.draw(pos.lon, pos.lat, tint, calm ? 0 : Math.sin(clock * 0.2) * 0.35); place();
      if (!cv.dataset.on) { cv.dataset.on = "1"; setLive(true); }
      if (calm && still && !drag?.on && now >= free) return; // nothing moves until somebody moves it
      raf = requestAnimationFrame(frame);
    }
    wake.current = go;
    const down = (e: PointerEvent) => { if (!glass || e.button) return; moved = false; drag = { x: e.clientX, y: e.clientY, id: e.pointerId, on: false, t: e.timeStamp }; };
    const move = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.on) { if (Math.hypot(dx, dy) < 6) return; drag.on = moved = true; el.setPointerCapture(e.pointerId); el.dataset.drag = ""; go(); }
      const k = 57.3 / (el.clientWidth / FRAME_W), t = Math.max(8, e.timeStamp - drag.t) / 1000, a = -dx * k * 0.9, b = dy * k * 0.7;
      pos.lon += a; pos.lat = Math.max(-35, Math.min(62, pos.lat + b)); v.lon = v.lon * 0.6 + (a / t) * 0.4; v.lat = v.lat * 0.6 + (b / t) * 0.4; Object.assign(drag, { x: e.clientX, y: e.clientY, t: e.timeStamp });
    };
    const up = (e: PointerEvent) => { if (!drag || e.pointerId !== drag.id) return; if (drag.on) { if (e.timeStamp - drag.t > 90) v.lon = v.lat = 0; v.lon = Math.max(-160, Math.min(160, v.lon)); v.lat = Math.max(-60, Math.min(60, v.lat)); free = performance.now() + 2600; } drag = null; delete el.dataset.drag; go(); };
    const click = (e: MouseEvent) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } };
    const vis = () => (document.hidden ? stop() : go()), lost = (e: Event) => { e.preventDefault(); giveUp(); };
    const io = new IntersectionObserver(([x]) => { seen = x.isIntersecting; if (seen) go(); else stop(); }), ro = new ResizeObserver(() => { fit(); go(); });
    const start = async () => {
      const map = new Image(); map.src = `${BASE}media/desk/earth.webp`; try { await map.decode(); } catch { return; } if (dead) return;
      try { glass = makeGlass(cv, map); } catch { return; } if (!glass) return; fit(); el.dataset.live = "";
      cv.addEventListener("webglcontextlost", lost); io.observe(el); ro.observe(el); go();
    };
    const later = "requestIdleCallback" in window ? requestIdleCallback(start, { timeout: 1500 }) : setTimeout(start, 300);
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up); el.addEventListener("click", click, true); document.addEventListener("visibilitychange", vis);
    return () => {
      dead = true; stop(); if ("cancelIdleCallback" in window) cancelIdleCallback(later as number); else clearTimeout(later); io.disconnect(); ro.disconnect(); cv.removeEventListener("webglcontextlost", lost); document.removeEventListener("visibilitychange", vis);
      el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); el.removeEventListener("click", click, true);
      delete cv.dataset.on; delete el.dataset.live; wake.current = () => {};
    };
  }, []);

  return (
    <div ref={box} className="wd-globe" style={{ aspectRatio: `${FRAME_W} / ${FRAME_H}` }} data-ready={live || undefined}>
      <img className="wd-still" src={`${BASE}media/desk/globe.webp`} srcSet={`${BASE}media/desk/globe-s.webp 760w, ${BASE}media/desk/globe.webp 1500w`} sizes="(max-width: 999px) 480px, 46vw" width={1500} height={Math.round((1500 * FRAME_H) / FRAME_W)} alt="A glass globe with the United Arab Emirates, the United Kingdom and the United States marked" fetchPriority="high" decoding="async" draggable={false} />
      <canvas ref={canvas} aria-hidden />
      <svg className="wd-routes" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden>
        {ROUTES.map((r, i) => <path key={i} ref={(e) => { paths.current[i] = e; }} d={line(r, REST.lon, REST.lat)} vectorEffect="non-scaling-stroke" />)}
      </svg>
      {PINS.map((p) => (
        <a key={p.id} href={href[p.id]} className="wd-pin" data-pin={p.id} data-on={(focus ?? "uae") === p.id || undefined} aria-label={says[p.id]} draggable={false} ref={(e) => { if (e) pins.current.set(p.id, e); else pins.current.delete(p.id); }} style={live ? undefined : pinStyle(p.at, REST.lon, REST.lat)}
          onPointerEnter={() => onNear(p.id)} onFocus={() => onNear(p.id)} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return; e.preventDefault(); onOpen(p.id); }}>
          <i aria-hidden /><svg viewBox="0 0 34 46" aria-hidden><path d="M17 45C13.5 36 1.5 28.5 1.5 16.7a15.5 15.5 0 0 1 31 0C32.5 28.5 20.5 36 17 45Z" fill="url(#wd-pin)" /><circle cx="17" cy="16.5" r="6.2" fill="#fff" /></svg><span>{p.name}</span>
        </a>
      ))}
      <svg width="0" height="0" className="absolute" aria-hidden><defs><linearGradient id="wd-pin" x1="0" y1="0" x2="0.7" y2="1"><stop offset="0" stopColor="#8A66F2" /><stop offset="1" stopColor="#4A1FC4" /></linearGradient></defs></svg>
    </div>
  );
}
