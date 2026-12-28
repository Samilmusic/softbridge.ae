// Pictures of the same district: seen for the first moments, and instead of the live scene where WebGL is missing.
// scripts/simulator/stills.cjs takes them from the live scene itself.
import * as React from "react";
import type { Family } from "@/lib/simulator";
import relief from "@/assets/atlas/relief-2k.webp";

type Land = { name: string; d: string; x: number; y: number };
/** The seven emirates over the satellite relief of the Business Atlas. Loaded only when it is needed. */
function FlatMap({ emirate, onEmirate }: { emirate: string | null; onEmirate: (e: string) => void }) {
  const [geo, setGeo] = React.useState<{ lands: Land[]; w: number; h: number; view: string } | null>(null);
  React.useEffect(() => { let on = true; const picture = new Image(); picture.src = relief; // the lines never come before the land they lie on
    Promise.all([import("@/data/geo"), picture.decode().catch(() => {})]).then(([{ GEO, MAINLAND_POINT }]) => { if (!on) return; const B = GEO.bounds, k = Math.cos((24.4 * Math.PI) / 180), at = ([lon, lat]: [number, number]) => [(lon - B.w) * 100 * k, (B.n - lat) * 100]; const all = GEO.emirates.flatMap((e) => e.rings.flat()).map(at), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys); setGeo({ view: `${x0 - 6} ${y0 - 6} ${Math.max(...xs) - x0 + 12} ${Math.max(...ys) - y0 + 12}`, w: (B.e - B.w) * 100 * k, h: (B.n - B.s) * 100, lands: GEO.emirates.map((e) => ({ name: e.name, d: e.rings.map((r) => `M${r.map((p) => at(p).map((n) => n.toFixed(1)).join(" ")).join("L")}Z`).join(""), x: at(MAINLAND_POINT[e.name])[0], y: at(MAINLAND_POINT[e.name])[1] })) }); }); return () => { on = false; }; }, []);
  if (!geo) return null;
  return <div className="sim-atlasflat"><img src={relief} alt="" className="sim-around" /><svg className="sim-flatmap" viewBox={geo.view} preserveAspectRatio="xMidYMid meet" role="group" aria-label="Map of the emirates"><image href={relief} className="sim-relief" width={geo.w} height={geo.h} preserveAspectRatio="none" />{geo.lands.map((l) => <path key={l.name} d={l.d} data-on={l.name === emirate || undefined} onClick={() => onEmirate(l.name)}><title>{l.name}</title></path>)}{geo.lands.map((l) => <circle key={l.name} cx={l.x} cy={l.y} r={3} />)}</svg></div>;
}

interface Shot { src: string; tall: string; at: string }
/** A picture that never leaves a hole: the one before it stays until the next is loaded and decoded, then the next fades in. */
function Blend({ shot }: { shot: Shot }) {
  const [below, setBelow] = React.useState(shot), [on, setOn] = React.useState(false), next = shot.src !== below.src ? shot : null;
  React.useEffect(() => { setOn(false); }, [shot.src]);
  React.useEffect(() => { if (!on || !next) return; const t = window.setTimeout(() => { setBelow(next); setOn(false); }, 950); return () => clearTimeout(t); }, [on, next?.src]); // eslint-disable-line react-hooks/exhaustive-deps
  const show = (im: HTMLImageElement) => { const src = shot.src; (im.decode?.() ?? Promise.resolve()).catch(() => {}).then(() => { if (src === shot.src) setOn(true); }); };
  const pic = (x: Shot, top: boolean) => <picture key={x.src} className={top ? "sim-shot" : undefined} data-far={x.src.includes("still-arrival") || undefined} data-on={(top && on) || undefined}><source media={x.at} srcSet={x.tall} /><img src={x.src} alt="" fetchPriority="high" onLoad={top ? (e) => show(e.currentTarget) : undefined} /></picture>;
  return <>{pic(below, false)}{next && pic(next, true)}</>;
}

export function Illustration({ family, evening, map, where, arrival, emirate, onEmirate, base, flat }: { family: Family | null; evening: boolean; map: boolean; /** The emirate in file names, and whether its landmark is to be seen. */ where: string; arrival: boolean; emirate: string | null; onEmirate: (e: string) => void; base: string; flat: boolean }) {
  const m = `${base}media/district/still-`, narrow = "(max-width: 1023px)";
  // The pictures of the district were taken in Dubai. Elsewhere the landmark of that emirate stands in for them.
  const name = !flat ? "open" : arrival || (family && where !== "dubai") ? `arrival-${where}` : family ? `${family}${evening ? "-evening" : ""}` : "open";
  return (
    <div className="sim-still">
      <Blend shot={{ src: `${m}${name}.webp`, tall: `${m}${name}-tall.webp`, at: name === "open" ? `${narrow} and (orientation: portrait)` : narrow }} />
      {flat && map && <FlatMap emirate={emirate} onEmirate={onEmirate} />}
    </div>
  );
}
