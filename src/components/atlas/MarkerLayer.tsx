// HTML markers drawn over the map. They are real buttons, so they work with keyboard and screen readers,
// and the same layer serves the 3D and the 2D map.
import * as React from "react";
import { EMIRATES } from "@/data";
import { MAINLAND_POINT, type AtlasPlace, type LngLat } from "@/data/geo";

export type Projector = (p: LngLat) => [number, number, boolean];
export interface MarkerLayerHandle { layout: (project: Projector, distance?: number) => void }

interface Props {
  places: AtlasPlace[];
  emirate: string | null;
  selectedKey: string | null;
  highlight: string[];
  onSelectEmirate: (e: string | null) => void;
  onSelectPlace: (key: string) => void;
  /** Page elements inside this one marked [data-glass] or [data-clear] cover the map: nothing is placed under them. */
  keepClear?: React.RefObject<HTMLElement | null>;
}

export const MarkerLayer = React.forwardRef<MarkerLayerHandle, Props>(function MarkerLayer({ places, emirate, selectedKey, highlight, onSelectEmirate, onSelectPlace, keepClear }, ref) {
  const host = React.useRef<HTMLDivElement>(null);
  const els = React.useRef(new Map<string, HTMLElement>());
  const shown = React.useMemo(() => (emirate ? places.filter((p) => p.emirate === emirate) : []), [places, emirate]);
  const hl = React.useMemo(() => new Set(highlight), [highlight]);

  React.useImperativeHandle(ref, () => ({
    layout(project) {
      const boxes: [number, number, number, number][] = [];
      const o = keepClear?.current && host.current?.getBoundingClientRect();
      const covers = o ? [...keepClear.current!.querySelectorAll("[data-glass], [data-clear]")].map((el) => el.getBoundingClientRect()).filter((r) => r.width).map((r): [number, number, number, number] => [r.left - o.left - 4, r.top - o.top - 4, r.right - o.left + 4, r.bottom - o.top + 4]) : [];
      boxes.push(...covers);
      const covered = (x: number, y: number) => covers.some((b) => x > b[0] - 6 && x < b[2] + 6 && y > b[1] - 6 && y < b[3] + 6);
      const order = [...els.current.entries()].sort(([a], [b]) => rank(b) - rank(a));
      function rank(k: string) { return (k === selectedKey ? 8 : 0) + (hl.has(k) ? 4 : 0) + (k.startsWith("mainland-") || k.startsWith("e:") ? 2 : 0) + (k === "e:Dubai" ? 1 : 0); }
      // Every dot is an obstacle, so a label never sits on top of a neighbouring location.
      const dots = order.flatMap(([key, el]) => { const [x, y, vis] = project(el.dataset.pt!.split(",").map(Number) as LngLat); return vis && !covered(x, y) ? [{ key, x, y }] : []; });
      for (const [key, el] of order) {
        const pt = el.dataset.pt!.split(",").map(Number) as LngLat;
        const [x, y, vis] = project(pt);
        if (!vis || covered(x, y)) { el.style.display = "none"; continue; }
        el.style.display = "";
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        const w = Number(el.dataset.w), pw = el.parentElement?.clientWidth ?? 0;
        let side = x > pw - w - 30 ? -1 : 1;
        const hh = key.startsWith("e:") ? 24 : 15; // emirate labels have two lines
        const boxOf = (sd: number): [number, number, number, number] => (sd > 0 ? [x - 8, y - hh, x + 14 + w, y + hh] : [x - 14 - w, y - hh, x + 8, y + hh]);
        const clash = (bx: [number, number, number, number]) => boxes.some((b) => bx[0] < b[2] && bx[2] > b[0] && bx[1] < b[3] && bx[3] > b[1])
          || dots.some((d) => d.key !== key && Math.hypot(d.x - x, d.y - y) > 6 && d.x + 9 > (bx[0] === x - 8 ? x + 12 : bx[0]) && d.x - 9 < (bx[2] === x + 8 ? x - 12 : bx[2]) && d.y + 9 > bx[1] && d.y - 9 < bx[3]);
        if (clash(boxOf(side)) && !clash(boxOf(-side)) && x - w - 20 > 0 && x + w + 20 < pw) side = -side;
        const box = boxOf(side);
        const hit = clash(box);
        const force = key === selectedKey;
        el.dataset.label = hit && !force ? "off" : side > 0 ? "right" : "left";
        boxes.push(hit && !force ? [x - 8, y - 8, x + 8, y + 8] : box);
      }
    },
  }), [selectedKey, hl, keepClear]);

  const reg = (key: string) => (el: HTMLElement | null) => { if (el) els.current.set(key, el); else els.current.delete(key); };

  return (
    <div ref={host} className="sb-markers pointer-events-none absolute inset-0 overflow-hidden">
      {!emirate && EMIRATES.map((e) => {
        const all = places.filter((p) => p.emirate === e && p.type !== "mainland");
        const matches = places.filter((p) => p.emirate === e && hl.has(p.key)).length;
        const sub = hl.size ? (matches ? `${matches} match${matches > 1 ? "es" : ""}` : "no match") : `${all.length} free zone${all.length === 1 ? "" : "s"}`;
        return (
          <button key={e} ref={reg(`e:${e}`)} type="button" data-pt={MAINLAND_POINT[e].join(",")} data-w={Math.max(e.length * 8.2, sub.length * 6.2) + 22}
            data-kind="emirate" data-dim={hl.size > 0 && !matches ? "1" : undefined} className="sb-marker" onClick={() => onSelectEmirate(e)} aria-label={`${e}: ${sub}. Open ${e}.`}>
            <span className="sb-marker-dot" aria-hidden />
            <span className="sb-marker-label"><strong>{e}</strong><small>{sub}</small></span>
          </button>
        );
      })}
      {shown.map((p) => (
        <button key={p.key} ref={reg(p.key)} type="button" data-pt={p.point.join(",")} data-w={p.short.length * 7.1 + 20}
          data-kind={p.type} data-selected={p.key === selectedKey ? "1" : undefined} data-hl={hl.has(p.key) ? "1" : undefined} data-dim={hl.size > 0 && !hl.has(p.key) ? "1" : undefined}
          className="sb-marker" onClick={() => onSelectPlace(p.key)} aria-label={`${p.name}, ${p.type === "mainland" ? "mainland licensing" : p.type === "offshore" ? "offshore registry" : "free zone"} in ${p.emirate}`} aria-pressed={p.key === selectedKey}>
          <span className="sb-marker-dot" aria-hidden />
          <span className="sb-marker-label"><strong>{p.short}</strong></span>
        </button>
      ))}
    </div>
  );
});
