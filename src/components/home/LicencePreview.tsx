// The picture in the homepage opening: a licence that fills itself in for the business being described.
// Its lines come from the same rules as the answer below the search box, so it never shows an invented result.
import * as React from "react";
import { Pause, Play } from "lucide-react";
import { aed } from "@/data/packages";
import { estimateFor } from "@/lib/estimate";
import { readIntent } from "@/lib/intent";

const EVERY = 5200;
const f = (n: number) => n.toFixed(1);

/** Fine interlaced lines, the way certificates and banknotes are engraved. */
function rosette(turns: number, r: number, depth: number, phase = 0) {
  const steps = 360;
  return Array.from({ length: steps + 1 }, (_, k) => {
    const t = (k / steps) * Math.PI * 2, d = r + depth * Math.cos(turns * t + phase);
    return `${k ? "L" : "M"}${f(60 + d * Math.cos(t))} ${f(60 + d * Math.sin(t))}`;
  }).join("");
}
const ROSETTE = [0, 1, 2, 3, 4, 5].map((k) => rosette(12, 42, 11, (k / 6) * Math.PI * 2));

function waves(width: number, height: number, count: number, swing: number, length: number) {
  return Array.from({ length: count }, (_, k) => {
    const p = k / count, pts: string[] = [];
    for (let x = 0; x <= width; x += length / 46) {
      const y = height / 2 + swing * Math.sin((x / length) * Math.PI * 2 + p * Math.PI * 2) * Math.cos((x / width) * Math.PI * 1.5 + p * 2.2);
      pts.push(`${pts.length ? "L" : "M"}${f(x)} ${f(y)}`);
    }
    return pts.join("");
  });
}
const FIELD = waves(1600, 800, 30, 330, 1150);
const EDGE = waves(400, 22, 7, 9, 50);

export function EngravedField() {
  return (
    <svg aria-hidden viewBox="0 0 1600 800" preserveAspectRatio="none" className="sb-engraved" fill="none">
      {FIELD.map((d, k) => <path key={k} d={d} vectorEffect="non-scaling-stroke" />)}
    </svg>
  );
}

/** Steps through the examples until someone types, presses pause or scrolls away. */
export function useExampleTour(count: number, stopped: boolean) {
  const [at, setAt] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || stopped || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let seen = true;
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; });
    io.observe(el);
    const timer = setInterval(() => { if (seen && !document.hidden) setAt((n) => (n + 1) % count); }, EVERY);
    return () => { clearInterval(timer); io.disconnect(); };
  }, [count, stopped, paused]);
  return { at, paused, setPaused, ref };
}

function readLines(text: string) {
  const i = readIntent(text), est = estimateFor(i);
  if (i.confidence === "low") return { sure: false, licence: "Tell us a little more", places: "We check it with you", price: "In writing", note: "" };
  const { rec, pack } = est;
  return {
    sure: true,
    licence: rec.route === "mainland" ? "Mainland" : rec.route === "free_zone" ? "Free zone" : "Mainland or free zone",
    places: rec.shortlist.slice(0, 2).map((o) => o.name).join(", "),
    price: pack ? `From ${aed(pack.from)}` : "Itemised, in writing",
    note: pack ? (pack.scope === "mainland" ? pack.name : `Lowest: ${pack.name}`) : "",
  };
}

export function LicencePreview({ business, touring, paused, onPause, stageRef }: {
  business: string; touring: boolean; paused: boolean; onPause: (p: boolean) => void; stageRef: React.RefObject<HTMLDivElement | null>;
}) {
  const text = React.useDeferredValue(business);
  const l = React.useMemo(() => readLines(text), [text]);
  // Typed words appear as they are typed; only the examples are written out.
  const written = touring ? text : "typed";
  const rows: [string, string, string][] = [["Licence", l.licence, ""], ["Fits in", l.places, ""], ["Price", l.price, l.note]];

  return (
    <div ref={stageRef} className="sb-desk" data-still={paused || undefined}>
      <div aria-hidden className="sb-desk-inner">
        <div className="sb-doc sb-doc-visa">
          <div className="sb-doc-float">
            <p>Residence visa</p>
            <svg viewBox="0 0 48 56" className="sb-visa-face"><circle cx="24" cy="20" r="10" /><path d="M4 56c0-13 9-21 20-21s20 8 20 21z" /></svg>
            <span className="sb-visa-lines"><i /><i /><i /></span>
            <small>When you need one</small>
          </div>
        </div>
        <div className="sb-doc sb-doc-site">
          <div className="sb-doc-float">
            <span className="sb-site-bar"><i /><i /><i /></span>
            <span className="sb-site-page"><b key={written} className="sb-write">{text}</b><span className="sb-site-button" /></span>
            <small>Your website, included</small>
          </div>
        </div>
        <div className="sb-doc sb-doc-licence">
          <svg viewBox="0 0 400 22" preserveAspectRatio="none" className="sb-licence-edge" fill="none">{EDGE.map((d, k) => <path key={k} d={d} vectorEffect="non-scaling-stroke" />)}</svg>
          <p className="sb-licence-title">Trade licence preview</p>
          <p className="sb-licence-name"><span key={written} className="sb-write">{text}</span></p>
          <dl>
            {rows.map(([k, v, note], n) => (
              <div key={k}><dt>{k}</dt><dd><span key={v + note + (touring ? text : "")} className="sb-write" style={{ "--n": n + 1 } as React.CSSProperties}>{k === "Price" ? <span className="whitespace-nowrap">{v}</span> : v}{note && <small>{note}</small>}</span></dd></div>
            ))}
          </dl>
          {l.sure && (
            <svg key={touring ? text : l.licence} viewBox="0 0 120 120" className="sb-seal" fill="none">
              {ROSETTE.map((d, k) => <path key={k} d={d} pathLength={1} className="sb-seal-line" />)}
              <circle cx="60" cy="60" r="25" className="sb-seal-core" /><path d="M49 61l8 8 15-17" pathLength={1} className="sb-seal-tick" />
            </svg>
          )}
        </div>
      </div>
      {touring && (
        <button type="button" onClick={() => onPause(!paused)} className="sb-desk-pause" aria-label={paused ? "Play the examples" : "Pause the examples"}>
          {paused ? <Play className="h-4 w-4" aria-hidden /> : <Pause className="h-4 w-4" aria-hidden />}
        </button>
      )}
    </div>
  );
}
