// Still views of the same studio: shown for the first moments, and instead of the live model where WebGL is missing.
// The pictures are made from the real scenes by scripts/simulator/stills.cjs.
import * as React from "react";
import type { Family } from "@/lib/simulator";
import type { Brand } from "@/lib/brief";
import { Logo } from "./Logo";

type Land = { name: string; d: string; x: number; y: number };
/** The seven emirates from the Business Atlas borders, drawn flat. Loaded only when it is needed. */
function FlatMap({ emirate, onEmirate }: { emirate: string | null; onEmirate: (e: string) => void }) {
  const [lands, setLands] = React.useState<Land[]>([]);
  React.useEffect(() => { let on = true; import("@/data/geo").then(({ GEO, MAINLAND_POINT }) => { if (!on) return; const at = ([lon, lat]: [number, number]) => [(lon - 51.4) * 91, (26.2 - lat) * 100]; setLands(GEO.emirates.map((e) => ({ name: e.name, d: e.rings.map((r) => `M${r.map((p) => at(p).map((n) => n.toFixed(1)).join(" ")).join("L")}Z`).join(""), x: at(MAINLAND_POINT[e.name])[0], y: at(MAINLAND_POINT[e.name])[1] }))); }); return () => { on = false; }; }, []);
  return <svg className="sim-flatmap" viewBox="0 0 470 370" role="group" aria-label="Map of the emirates">{lands.map((l) => <path key={l.name} d={l.d} data-on={l.name === emirate || undefined} onClick={() => onEmirate(l.name)}><title>{l.name}</title></path>)}{lands.map((l) => <circle key={l.name} cx={l.x} cy={l.y} r={3.2} />)}</svg>;
}

export function Illustration({ family, done, map, emirate, onEmirate, base, flat, phase, brand }: { brand: Brand | null; family: Family | null; done: boolean; map: boolean; emirate: string | null; onEmirate: (e: string) => void; base: string; flat: boolean; phase: string }) {
  const m = `${base}media/simulator/still-`;
  if (!flat || !family) return <div className="sim-still" data-phase={phase}>{(phase === "open" || flat) && <picture><source media="(max-width: 1023px)" srcSet={`${m}empty-tall.webp`} /><img src={`${m}empty.webp`} alt="" fetchPriority="high" /></picture>}</div>;
  return (
    <div className="sim-still" data-phase={phase}>
      {map ? <FlatMap emirate={emirate} onEmirate={onEmirate} /> : <div key={`${family}${done}`} className="sim-scene"><img src={`${m}${family}${done ? "" : "-build"}.webp`} alt="" width={1200} height={900} />{brand && <span className="sim-sign" data-room={family}><Logo brand={brand} family={family} /></span>}</div>}
    </div>
  );
}
