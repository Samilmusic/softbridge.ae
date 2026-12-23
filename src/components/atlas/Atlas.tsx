// Soft Bridge Business Atlas: the map, its controls and the detail panel.
// The 3D scene is loaded only when the atlas is near the screen; until then (and whenever WebGL is
// unavailable or the visitor prefers it) the 2D map does the same job.
import * as React from "react";
import { X, Plus, Check, ArrowUpRight } from "lucide-react";
import { EMIRATES, FREE_ZONES, MAINLAND, freeZoneBySlug, zonesIn } from "@/data";
import { PLACES, placeByKey } from "@/data/geo";
import { sourcesFor } from "@/lib/activities";
import Atlas2D from "./Atlas2D";
import { useCompare } from "./compare";

const Atlas3D = React.lazy(() => import("./Atlas3D"));

export interface AtlasProps {
  emirate: string | null;
  onEmirate: (e: string | null) => void;
  selectedKey: string | null;
  onSelect: (key: string | null) => void;
  highlight?: string[];
  /** Why the highlighted places are highlighted, e.g. "for a barbershop in Dubai". */
  highlightLabel?: string;
  className?: string;
  /** Extra query string carried to jurisdiction and quotation links. */
  context?: string;
  showList?: boolean;
  focus?: { x: number; y: number };
  /** Scroll-driven camera travel (see AtlasViewProps). */
  travel?: { scenes: string[]; t: number };
  /** Hides the emirate selector and hints while something else is laid over the map. */
  bare?: boolean;
}

/** Keeps a chosen place clear of the detail panel (right side on wide screens, bottom sheet on phones). */
const PANEL_FOCUS = { wide: { x: 0.37, y: 0.56 }, narrow: { x: 0.5, y: 0.2 } };

function webglOk() {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; }
}

export function Atlas({ emirate, onEmirate, selectedKey, onSelect, highlight = [], highlightLabel, className = "", context, showList = true, focus, travel, bare = false }: AtlasProps) {
  const host = React.useRef<HTMLDivElement>(null);
  const [wide, setWide] = React.useState(true);
  const [near, setNear] = React.useState(false);
  const [mode, setMode] = React.useState<"3d" | "2d">("2d");
  const [can3d, setCan3d] = React.useState(false);
  const [ready3d, setReady3d] = React.useState(false);

  React.useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)"), onMq = () => setWide(mq.matches);
    onMq(); mq.addEventListener("change", onMq);
    const ok = webglOk();
    setCan3d(ok);
    if (ok && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) setMode("3d");
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setNear(true); io.disconnect(); } }, { rootMargin: "500px" });
    if (host.current) io.observe(host.current);
    return () => { io.disconnect(); mq.removeEventListener("change", onMq); };
  }, []);

  // Keep the active emirate visible in the button row as the page travels between stops.
  const chipRow = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const row = chipRow.current, on = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row && on) row.scrollTo({ left: on.offsetLeft - row.offsetLeft - (row.clientWidth - on.clientWidth) / 2, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [emirate, bare]);

  const selectEmirate = (e: string | null) => { onSelect(null); onEmirate(e); };
  const selectPlace = (key: string) => { const p = placeByKey(key); if (p && p.emirate !== emirate) onEmirate(p.emirate); onSelect(key); };
  const view = { emirate, selectedKey, highlight, onSelectEmirate: selectEmirate, onSelectPlace: selectPlace, focus: selectedKey ? PANEL_FOCUS[wide ? "wide" : "narrow"] : focus, travel };
  const use3d = mode === "3d" && can3d && near;
  const listed = emirate ? PLACES.filter((p) => p.emirate === emirate) : [];

  return (
    <div ref={host} className={`sb-atlas-stage relative isolate overflow-hidden text-white ${className}`}>
      {(!use3d || !ready3d) && <Atlas2D {...view} />}
      {use3d && (
        <React.Suspense fallback={null}>
          <div className={`absolute inset-0 transition-opacity duration-700 ${ready3d ? "opacity-100" : "opacity-0"}`}>
            <Atlas3D {...view} onReady={() => setReady3d(true)} onFail={() => { setMode("2d"); setCan3d(false); }} />
          </div>
        </React.Suspense>
      )}

      {/* Emirate selector */}
      <div className={`pointer-events-none absolute inset-x-0 top-0 z-20 items-start justify-between gap-3 p-3 sm:p-4 ${bare ? "hidden" : "flex"}`}>
        <div ref={chipRow} className="sb-scroll-x pointer-events-auto -mx-1 flex max-w-full gap-1.5 overflow-x-auto px-1 pb-1" role="group" aria-label="Choose an emirate">
          <Chip on={!emirate} onClick={() => selectEmirate(null)}>All UAE</Chip>
          {EMIRATES.map((e) => <Chip key={e} on={emirate === e} onClick={() => selectEmirate(e)}>{e}</Chip>)}
        </div>
        {can3d && (
          <div className="pointer-events-auto hidden shrink-0 overflow-hidden sb-glass-dark !rounded-2xl text-[12px] font-semibold sm:flex" role="group" aria-label="Map style">
            {(["3d", "2d"] as const).map((m) => (
              <button key={m} type="button" aria-pressed={mode === m} onClick={() => { setMode(m); if (m === "2d") setReady3d(false); }} className={`h-9 px-3 ${mode === m ? "bg-white text-[var(--navy)]" : "text-white/80 hover:bg-white/10"}`}>{m.toUpperCase()}</button>
            ))}
          </div>
        )}
      </div>

      {highlight.length > 0 && !selectedKey && (
        <p className="pointer-events-none absolute bottom-4 left-4 z-10 max-w-[70%] sb-glass-dark !rounded-2xl px-3.5 py-2 text-[12.5px] text-white/90">
          <span className="mr-2 inline-block h-2 w-2 rounded-full bg-[var(--gold-soft)] shadow-[0_0_10px_2px_oklch(0.74_0.18_290)]" aria-hidden />
          {highlight.length} location{highlight.length > 1 ? "s" : ""} highlighted {highlightLabel}
        </p>
      )}
      {!highlight.length && !selectedKey && !bare && !travel && !(showList && emirate) && (
        <p className="pointer-events-none absolute bottom-4 left-4 z-10 hidden max-w-[60%] text-[12px] text-white/55 md:block">
          {use3d ? "Drag to move. Shift-drag to turn. Ctrl + scroll or the buttons to zoom." : "Choose an emirate, then a marker."}
        </p>
      )}

      {selectedKey && <PlacePanel placeKey={selectedKey} onClose={() => onSelect(null)} context={context} highlighted={highlight.includes(selectedKey)} highlightLabel={highlightLabel} />}

      {/* Text list of what the map shows: the keyboard and screen-reader route to every place */}
      {showList && emirate && !selectedKey && (
        <div className="sb-glass-dark absolute bottom-3 left-3 right-16 z-10 max-h-[38%] overflow-y-auto p-3 md:bottom-auto md:left-4 md:right-auto md:top-[68px] md:max-h-[calc(100%-96px)] md:w-[250px]">
          <h3 className="font-display text-[19px] leading-tight">{emirate}</h3>
          <p className="mt-0.5 text-[12px] text-white/60">{MAINLAND.some((m) => m.emirate === emirate) ? "Mainland" : ""} and {zonesIn(emirate).length} free zone{zonesIn(emirate).length === 1 ? "" : "s"}</p>
          <ul className="mt-2 -mx-1">
            {listed.map((p) => (
              <li key={p.key}>
                <button type="button" onClick={() => selectPlace(p.key)} className={`flex w-full items-center gap-2 rounded-xl px-1.5 py-1.5 text-left text-[13.5px] hover:bg-white/10 ${highlight.length && !highlight.includes(p.key) ? "text-white/45" : ""}`}>
                  <span aria-hidden className={`h-2 w-2 shrink-0 ${p.type === "mainland" ? "rotate-45 bg-[var(--gold-soft)]" : "rounded-full bg-white/80"}`} />
                  <span className="min-w-0 flex-1 truncate">{p.short}</span>
                  {highlight.includes(p.key) && <span className="text-[11px] text-[var(--gold-soft)]">match</span>}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={`h-9 shrink-0 whitespace-nowrap rounded-full border px-3.5 text-[13px] font-medium backdrop-blur-md transition-colors ${on ? "border-white bg-white text-[var(--primary)]" : "border-white/25 bg-[oklch(0.24_0.07_272/0.62)] text-white/90 shadow-[inset_0_1px_0_rgb(255_255_255/0.2)] hover:bg-white/20"}`}>
      {children}
    </button>
  );
}

function PlacePanel({ placeKey, onClose, context, highlighted, highlightLabel }: { placeKey: string; onClose: () => void; context?: string; highlighted: boolean; highlightLabel?: string }) {
  const place = placeByKey(placeKey);
  const compare = useCompare();
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  if (!place) return null;
  const zone = place.type !== "mainland" ? freeZoneBySlug(place.key) : null;
  const ml = place.type === "mainland" ? MAINLAND.find((m) => m.emirate === place.emirate) : null;
  const srcs = sourcesFor(place.key);
  const inCompare = compare.keys.includes(place.key);
  const q = context ? `?${context}` : "";
  const authority = zone ? zone.authority : ml?.licensingAuthority;
  const facts: [string, string][] = zone
    ? [["Suited to", zone.sectors.slice(0, 4).join(", ")], ["Licence types", zone.licenseTypes.slice(0, 4).join(", ")], ["Workspace", zone.officeOptions.slice(0, 3).join(", ")], ["Where", zone.location ?? ""]]
    : ml ? [["Suited to", "Shops, restaurants, salons, clinics, contracting and any business serving customers across the UAE"], ["Licence types", ml.licenseTypes.map((l) => l.name).join(", ")], ["Premises", ml.premisesNote ?? ""]] : [];
  return (
    <div ref={ref} role="dialog" aria-label={place.name}
      className="sb-glass-dark sb-sheet absolute inset-x-0 bottom-0 z-30 max-h-[72%] overflow-y-auto rounded-b-none p-5 md:inset-x-auto md:bottom-4 md:right-4 md:top-[68px] md:max-h-none md:w-[372px] md:rounded-b-[20px]">
      <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"><X className="h-4 w-4" /></button>
      <p className="text-[12.5px] text-[var(--gold-soft)]">{place.type === "mainland" ? "Mainland licensing" : place.type === "offshore" ? "Offshore registry" : "Free zone"}, {place.emirate}</p>
      <h3 className="mt-1 pr-8 font-display text-[26px] leading-[1.1]">{place.name}</h3>
      {authority && <p className="mt-2 text-[13px] leading-snug text-white/65">Licensing authority: {authority}</p>}
      {highlighted && <p className="mt-3 border-l-2 border-[var(--accent)] pl-3 text-[13px] text-white/90">A match {highlightLabel}</p>}
      <dl className="mt-4 space-y-3 border-t border-white/12 pt-4">
        {facts.filter(([, v]) => v).map(([k, v]) => (
          <div key={k}><dt className="text-[12px] text-white/50">{k}</dt><dd className="mt-0.5 text-[14px] leading-snug text-white/90 [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:3] overflow-hidden">{v}</dd></div>
        ))}
        <div>
          <dt className="text-[12px] text-white/50">Official activity list</dt>
          <dd className="mt-0.5 text-[14px] leading-snug text-white/90">
            {srcs.length ? <>{srcs.reduce((a, s) => a + s.count, 0).toLocaleString("en")} activities{srcs.some((s) => s.hasCodes) ? " with codes" : ""}, searchable on the profile page</> : <>Not yet in our catalogue. We confirm the activity with the authority for you.</>}
          </dd>
        </div>
        <div>
          <dt className="text-[12px] text-white/50">Cost</dt>
          <dd className="mt-0.5 text-[14px] leading-snug text-white/90">Shown only when verified against the authority's current fee schedule. Ask for an itemised quotation.</dd>
        </div>
      </dl>
      <div className="mt-5 grid gap-2">
        <a href={`${place.href}${q}`} className="sb-btn-glow justify-between">Explore {place.short} <ArrowUpRight className="h-4 w-4" aria-hidden /></a>
        <button type="button" onClick={() => compare.toggle(place.key)} aria-pressed={inCompare} className="inline-flex min-h-[46px] items-center justify-between gap-2 rounded-xl border border-white/25 px-4 text-[14px] font-semibold hover:bg-white/10">
          {inCompare ? "Added to comparison" : "Add to comparison"} {inCompare ? <Check className="h-4 w-4" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
        </button>
      </div>
      <p className="mt-3 text-[11.5px] leading-snug text-white/45">Marker placed at the district the authority names as its location. Soft Bridge is an independent consultancy, not part of any authority.</p>
    </div>
  );
}

export const ATLAS_COUNTS = { zones: FREE_ZONES.length, mainland: MAINLAND.length };
