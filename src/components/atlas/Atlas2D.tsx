// Flat, fully interactive version of the map. Used until the 3D scene has loaded, when WebGL is
// unavailable, and whenever the visitor prefers it. Same outlines, same markers, same actions.
import * as React from "react";
import { GEO, SCENES, PLACES, placeByKey, type LngLat } from "@/data/geo";
import type { AtlasViewProps } from "./types";
import reliefUrl from "@/assets/atlas/relief-2k.webp";
import dubaiUrl from "@/assets/atlas/inset-dubai.webp";
import abuDhabiUrl from "@/assets/atlas/inset-abudhabi.webp";
import duskUrl from "@/assets/atlas/dusk-3k.webp";
import duskDubaiUrl from "@/assets/atlas/dusk-dubai.webp";
import duskAbuDhabiUrl from "@/assets/atlas/dusk-abudhabi.webp";
import { LABEL_ROOM, fitFlat, type SafeRect } from "./fit";
import { MarkerLayer, type MarkerLayerHandle } from "./MarkerLayer";

const LON0 = 54.0, LAT0 = 24.4;
const KX = 111.32 * Math.cos((LAT0 * Math.PI) / 180), KZ = 110.57;
const toX = (lon: number) => (lon - LON0) * KX;
const toY = (lat: number) => -(lat - LAT0) * KZ;
type Rings = [number, number][][];
const toPath = (rings: Rings) => rings.map((r) => "M" + r.map(([a, b]) => `${toX(a).toFixed(2)},${toY(b).toFixed(2)}`).join("L") + "Z").join("");
const PATHS = GEO.emirates.map((e) => ({ name: e.name, d: toPath(e.rings as Rings) }));
let fine: { name: string; d: string }[] | null = null; // surveyed coastline, fetched only if the flat map stays in use

// Sharper pictures of the two big cities, loaded when one of them is opened.
const CLOSE: Record<string, { url: string; dusk: string; w: number; e: number; s: number; n: number }> = {
  Dubai: { url: dubaiUrl, dusk: duskDubaiUrl, w: 54.88, e: 55.68, s: 24.88, n: 25.52 },
  "Abu Dhabi": { url: abuDhabiUrl, dusk: duskAbuDhabiUrl, w: 54.15, e: 54.85, s: 24.2, n: 24.76 },
};

/** fx, fy: where the centre sits in the frame, 0 to 1. */
interface View { cx: number; cy: number; w: number; fx: number; fy: number }
type Framing = Pick<View, "cx" | "cy" | "w">;
const sceneView = (name: string, aspect: number): Framing => {
  const s = SCENES[name] ?? SCENES.UAE;
  return { cx: toX(s.center[0]), cy: toY(s.center[1]) + (name === "UAE" ? 40 : 0), w: (name === "UAE" ? s.span * 1.15 : Math.max(0.3, s.span * 1.6)) * KX * (aspect < 1 ? 0.8 : 1) };
};

export default function Atlas2D({ emirate, selectedKey, highlight, onSelectEmirate, onSelectPlace, onReady, focus, safe, dusk, glassRoot }: AtlasViewProps) {
  const focusRef = React.useRef(focus);
  focusRef.current = focus;
  const safeRef = React.useRef<SafeRect | undefined>(safe);
  safeRef.current = safe;
  const wrap = React.useRef<HTMLDivElement>(null);
  const svg = React.useRef<SVGSVGElement>(null);
  const markers = React.useRef<MarkerLayerHandle>(null);
  const view = React.useRef<View>({ ...sceneView(emirate ?? "UAE", 1.6), fx: 0.5, fy: 0.5 });
  const anim = React.useRef(0);
  const [paths, setPaths] = React.useState(fine ?? PATHS);
  React.useEffect(() => {
    if (fine) return;
    const t = setTimeout(() => {
      fetch("/data/atlas/coast.json").then((r) => (r.ok ? r.json() : Promise.reject(new Error("coast"))))
        .then((j: Record<string, Rings>) => { fine = Object.entries(j).map(([name, rings]) => ({ name, d: toPath(rings) })); setPaths(fine); }).catch(() => {});
    }, 2500);
    return () => clearTimeout(t);
  }, []);

  const apply = React.useCallback(() => {
    const el = wrap.current, s = svg.current;
    if (!el || !s) return;
    const W = el.clientWidth, H = el.clientHeight;
    if (!W || !H) return;
    const v0 = view.current, h = (v0.w * H) / W, f = safeRef.current ? { x: v0.fx, y: v0.fy } : focusRef.current;
    const v = f ? { ...v0, cx: v0.cx + (0.5 - f.x) * v0.w, cy: v0.cy + (0.5 - f.y) * h } : v0;
    s.setAttribute("viewBox", `${(v.cx - v.w / 2).toFixed(2)} ${(v.cy - h / 2).toFixed(2)} ${v.w.toFixed(2)} ${h.toFixed(2)}`);
    s.style.setProperty("--sw", String(v.w / W));
    const project = (p: LngLat): [number, number, boolean] => {
      const x = ((toX(p[0]) - (v.cx - v.w / 2)) / v.w) * W, y = ((toY(p[1]) - (v.cy - h / 2)) / h) * H;
      return [x, y, x > -20 && x < W + 20 && y > -20 && y < H + 20];
    };
    markers.current?.layout(project);
  }, []);

  const flyTo = React.useCallback((target: Framing, jump = false) => {
    cancelAnimationFrame(anim.current);
    const el = wrap.current, r = safeRef.current;
    const to: View = { ...target, fx: r && el ? (r.x + r.w / 2) / Math.max(1, el.clientWidth) : 0.5, fy: r && el ? (r.y + r.h / 2) / Math.max(1, el.clientHeight) : 0.5 };
    if (jump || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { view.current = to; apply(); return; }
    const from = { ...view.current }, t0 = performance.now();
    const tick = () => {
      const p = Math.min(1, (performance.now() - t0) / 900), e = 1 - Math.pow(1 - p, 3);
      view.current = { cx: from.cx + (to.cx - from.cx) * e, cy: from.cy + (to.cy - from.cy) * e, w: Math.exp(Math.log(from.w) + (Math.log(to.w) - Math.log(from.w)) * e), fx: from.fx + (to.fx - from.fx) * e, fy: from.fy + (to.fy - from.fy) * e };
      apply();
      if (p < 1) anim.current = requestAnimationFrame(tick);
    };
    anim.current = requestAnimationFrame(tick);
  }, [apply]);

  React.useEffect(() => {
    const el = wrap.current!;
    const ro = new ResizeObserver(() => apply());
    ro.observe(el);
    onReady?.();
    return () => { ro.disconnect(); cancelAnimationFrame(anim.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const placed = React.useRef(false);
  React.useEffect(() => {
    const el = wrap.current!;
    const p = selectedKey ? placeByKey(selectedKey) : null;
    const first = !placed.current;
    placed.current = true;
    if (p) flyTo({ cx: toX(p.point[0]), cy: toY(p.point[1]), w: el.clientWidth < 700 ? 12 : 22 });
    else if (safeRef.current) flyTo(fitFlat(emirate ?? "UAE", safeRef.current, el.clientWidth), first);
    else flyTo(sceneView(emirate ?? "UAE", el.clientWidth / Math.max(1, el.clientHeight)));
  }, [emirate, selectedKey, flyTo, safe?.x, safe?.y, safe?.w, safe?.h]);
  React.useEffect(() => { apply(); }, [selectedKey, highlight, apply, focus?.x, focus?.y]);

  const drag = React.useRef<{ x: number; y: number } | null>(null);
  const zoom = (f: number) => flyTo({ ...view.current, w: Math.max(12, Math.min(900, view.current.w * f)) });

  const close = emirate ? CLOSE[emirate] : undefined;

  return (
    <div ref={wrap} className="absolute inset-0">
      <svg ref={svg} role="img" aria-label="Map of the United Arab Emirates showing the seven emirates" className="absolute inset-0 h-full w-full cursor-grab touch-pan-y active:cursor-grabbing" preserveAspectRatio="xMidYMid slice"
        onPointerDown={(e) => { if (e.pointerType !== "touch") { drag.current = { x: e.clientX, y: e.clientY }; (e.target as Element).setPointerCapture?.(e.pointerId); } }}
        onPointerMove={(e) => { const d = drag.current; if (!d) return; const k = view.current.w / (wrap.current?.clientWidth || 1); view.current.cx -= (e.clientX - d.x) * k; view.current.cy -= (e.clientY - d.y) * k; d.x = e.clientX; d.y = e.clientY; apply(); }}
        onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
        {/* The same satellite picture as the 3D map, seen from straight above. */}
        <rect x="-3000" y="-3000" width="7000" height="7000" fill={dusk ? "#0B0D26" : "#0F3B60"} />
        <image href={dusk ? duskUrl : reliefUrl} x={toX(GEO.bounds.w)} y={toY(GEO.bounds.n)} width={toX(GEO.bounds.e) - toX(GEO.bounds.w)} height={toY(GEO.bounds.s) - toY(GEO.bounds.n)} preserveAspectRatio="none" />
        {close && <image href={dusk ? close.dusk : close.url} x={toX(close.w)} y={toY(close.n)} width={toX(close.e) - toX(close.w)} height={toY(close.s) - toY(close.n)} preserveAspectRatio="none" />}
        {paths.map((p) => {
          const on = !emirate || emirate === p.name;
          return (
            <path key={p.name} d={p.d} fillRule="evenodd" fill={on ? "#FFFFFF" : dusk ? "#0B0D26" : "#1B1440"} fillOpacity={on ? (dusk ? 0 : 0.04) : 0.45} stroke={dusk ? "#C9C2FF" : "#FFFFFF"} strokeOpacity={dusk ? 0.6 : 0.7} strokeLinejoin="round" style={{ strokeWidth: "calc(var(--sw, 1) * 1.1)", cursor: "pointer", transition: "fill .4s, fill-opacity .4s" }}
              onClick={() => onSelectEmirate(p.name)}><title>{p.name}</title></path>
          );
        })}
      </svg>
      <MarkerLayer ref={markers} places={PLACES} emirate={emirate} selectedKey={selectedKey} highlight={highlight} onSelectEmirate={onSelectEmirate} onSelectPlace={onSelectPlace} keepClear={glassRoot} callouts={safe && { top: safe.y - LABEL_ROOM }} />
      <div className="absolute bottom-4 right-4 z-10 flex flex-col overflow-hidden sb-glass-dark !rounded-2xl text-white">
        <button type="button" aria-label="Zoom in" className="grid h-10 w-10 place-items-center text-lg hover:bg-white/10" onClick={() => zoom(0.7)}>+</button>
        <button type="button" aria-label="Zoom out" className="grid h-10 w-10 place-items-center border-t border-white/15 text-lg hover:bg-white/10" onClick={() => zoom(1.4)}>−</button>
      </div>
    </div>
  );
}
