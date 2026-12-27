// Path-traced pictures of the same district: seen for the first moments, and instead of the live scene where WebGL is missing.
// They are drawn by scripts/simulator/district/stills.py from the models the live scene uses.
import * as React from "react";
import type { Family } from "@/lib/simulator";
import relief from "@/assets/atlas/relief-2k.webp";

type Land = { name: string; d: string; x: number; y: number };
/** The seven emirates over the satellite relief of the Business Atlas. Loaded only when it is needed. */
function FlatMap({ emirate, onEmirate }: { emirate: string | null; onEmirate: (e: string) => void }) {
  const [geo, setGeo] = React.useState<{ lands: Land[]; w: number; h: number; view: string } | null>(null);
  React.useEffect(() => { let on = true; import("@/data/geo").then(({ GEO, MAINLAND_POINT }) => { if (!on) return; const B = GEO.bounds, k = Math.cos((24.4 * Math.PI) / 180), at = ([lon, lat]: [number, number]) => [(lon - B.w) * 100 * k, (B.n - lat) * 100]; const all = GEO.emirates.flatMap((e) => e.rings.flat()).map(at), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys); setGeo({ view: `${x0 - 6} ${y0 - 6} ${Math.max(...xs) - x0 + 12} ${Math.max(...ys) - y0 + 12}`, w: (B.e - B.w) * 100 * k, h: (B.n - B.s) * 100, lands: GEO.emirates.map((e) => ({ name: e.name, d: e.rings.map((r) => `M${r.map((p) => at(p).map((n) => n.toFixed(1)).join(" ")).join("L")}Z`).join(""), x: at(MAINLAND_POINT[e.name])[0], y: at(MAINLAND_POINT[e.name])[1] })) }); }); return () => { on = false; }; }, []);
  if (!geo) return null;
  return <svg className="sim-flatmap" viewBox={geo.view} preserveAspectRatio="xMidYMid meet" role="group" aria-label="Map of the emirates"><image href={relief} className="sim-relief" width={geo.w} height={geo.h} preserveAspectRatio="none" />{geo.lands.map((l) => <path key={l.name} d={l.d} data-on={l.name === emirate || undefined} onClick={() => onEmirate(l.name)}><title>{l.name}</title></path>)}{geo.lands.map((l) => <circle key={l.name} cx={l.x} cy={l.y} r={3} />)}</svg>;
}

export function Illustration({ family, evening, map, emirate, onEmirate, base, flat }: { family: Family | null; evening: boolean; map: boolean; emirate: string | null; onEmirate: (e: string) => void; base: string; flat: boolean }) {
  const m = `${base}media/district/still-`;
  if (flat && map) return <div className="sim-still"><img src={relief} alt="" className="sim-around" /><FlatMap emirate={emirate} onEmirate={onEmirate} /></div>;
  if (flat && family) return <div className="sim-still"><picture key={`${family}${evening}`} className="sim-shot"><source media="(max-width: 1023px)" srcSet={`${m}${family}${evening ? "-evening" : ""}-tall.webp`} /><img src={`${m}${family}${evening ? "-evening" : ""}.webp`} alt="" width={1920} height={1200} /></picture></div>;
  return <div className="sim-still"><picture><source media="(max-width: 1023px) and (orientation: portrait)" srcSet={`${m}open-tall.webp`} /><img src={`${m}open.webp`} alt="" width={2400} height={1350} fetchPriority="high" /></picture></div>;
}
