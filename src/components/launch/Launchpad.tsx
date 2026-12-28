// The opening of the homepage: three tall windows in a white wall, one for each country. A chosen window opens until its
// view fills the screen and the country's own page takes over. "Help me choose" asks a few questions in place of the
// headline; the windows that do not fit frost over while the visitor answers.
import * as React from "react";
import { useRouter } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, X } from "lucide-react";
import { PATH, PRICE, SOURCES } from "@/data/global";
import { LICENCE_FROM, aed } from "@/data/packages";
import { briefFrom, saveBrief } from "@/lib/brief";
import { PLACE_NAME, advise, chooseAsks, chooseLines, chooseTotal, leaning, readChoice, tripReplies, type Choices, type ChooseId, type Place } from "@/lib/choose";
import { readIntent } from "@/lib/intent";
import { saveTrip } from "@/lib/told";
import { expand, view, warm } from "./expand";
import "./launch.css";

export const UAE_PATH = "/uae-company-formation";
export const HREF: Record<Place, string> = { uae: UAE_PATH, usa: PATH.usa, uk: PATH.uk };
const WINDOWS: { id: Place; name: string; full: string; from?: boolean; price: string; what: string; alt: string }[] = [
  { id: "uae", name: "UAE", full: "United Arab Emirates", from: true, price: aed(LICENCE_FROM), what: "Licence only", alt: "Dubai and the Burj Khalifa at sunrise" },
  { id: "usa", name: "USA", full: "United States", price: PRICE.usa.text, what: "LLC, EIN and banking assistance", alt: "New York and the Empire State Building in morning light" },
  { id: "uk", name: "UK", full: "United Kingdom", price: PRICE.uk.text, what: "Full company formation package", alt: "Big Ben in London under a violet sky" },
];
type Go = (href: string) => Promise<unknown> | void;

/** `onGo` replaces the site's own navigation, for the isolated preview. */
export function Launchpad({ onGo }: { onGo?: Go }) {
  const router = useRouter({ warn: false }), [c, setC] = React.useState<Choices | null>(null), glass = React.useRef(new Map<Place, HTMLElement>());
  const q = c ? chooseAsks(c)[0] : null, advice = c && !q ? advise(c) : null, lead = advice?.place ?? (c ? leaning(c) : null);
  const go: Go = onGo ?? ((href) => { const [to, hash] = href.split("#"); return router.navigate({ to, hash }); });
  const interest = (id: Place) => { warm(id); if (!onGo) router.preloadRoute({ to: HREF[id] }).catch(() => {}); };
  const open = (id: Place, href = HREF[id]) => { interest(id); void expand(id, glass.current.get(id) ?? null, () => go(href)); };
  /** Take the answers along, so the country's own journey goes on where this one stopped. */
  const carry = (id: Place) => {
    if (!c?.idea) return;
    if (id === "uae") { const text = c.idea.text, visas = c.visa?.key === "yes" ? 1 : c.visa?.key === "no" ? 0 : undefined, a = visas === undefined ? {} : { visas }; saveBrief(briefFrom(readIntent(text, a), a)); }
    else saveTrip(id, { country: id, replies: tripReplies(c) });
  };
  const look = (e: React.PointerEvent<HTMLElement>) => { if (e.pointerType !== "mouse") return; const b = e.currentTarget.getBoundingClientRect(), s = e.currentTarget.style; s.setProperty("--px", ((e.clientX - b.left) / b.width - 0.5).toFixed(3)); s.setProperty("--py", ((e.clientY - b.top) / b.height - 0.5).toFixed(3)); };
  return (
    <section className="lp" data-mode={advice ? "advice" : c ? "ask" : "open"} aria-label="Choose your country" onPointerMove={look}>
      <div className="lp-in">
        <div className="lp-words">
          <div className="lp-open" hidden={!!c}>
            <h1>Your ambition. <span>No borders.</span></h1>
            <p className="lp-lead">Launch your company in the UAE, USA or UK.</p>
            <a href="/book-consultation" className="lp-btn" onClick={(e) => { e.preventDefault(); setC({}); }}>Help me choose<ArrowRight aria-hidden /></a>
          </div>
          {c && <Chooser c={c} set={setC} onOpen={(id) => { carry(id); open(id, id === "uae" ? UAE_PATH : `${PATH[id]}#start`); }} />}
        </div>
        <ul className="lp-wall">
          {WINDOWS.map((w) => (
            <li key={w.id} className="lp-bay" data-fit={lead ? (lead === w.id ? "yes" : "no") : undefined}>
              <a href={HREF[w.id]} className="lp-window" onPointerEnter={() => interest(w.id)} onFocus={() => interest(w.id)} onTouchStart={() => interest(w.id)}
                onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return; e.preventDefault(); if (advice?.place === w.id) carry(w.id); open(w.id); }}>
                <span className="lp-glass" ref={(el) => { if (el) glass.current.set(w.id, el); else glass.current.delete(w.id); }}>
                  <img src={view(w.id)} srcSet={`${view(w.id, "-s")} 540w, ${view(w.id)} 1080w`} sizes="(max-width: 899px) 82vw, 700px" alt={w.alt} width={1080} height={1500} fetchPriority="high" decoding="async" />
                  <i className="lp-edge" aria-hidden style={{ backgroundImage: `url(${view(w.id, "-s")})` }} />
                </span>
                <span className="lp-film">
                  <strong>{w.name}<span className="sr-only">, {w.full}</span></strong>
                  <span className="lp-price"><small data-empty={!w.from || undefined}>{w.from ? "From" : "\u00a0"}</small><b>{w.price}</b></span>
                  <span className="lp-what">{w.what}</span>
                  <i className="lp-go" aria-hidden><ArrowRight /></i>
                </span>
              </a>
              <span className="lp-floor" aria-hidden><img src={view(w.id, "-s")} alt="" /></span>
            </li>
          ))}
        </ul>
        <p className="lp-terms">US and UK prices cover the first year. {PRICE.usa.text} is for Wyoming or Delaware. Banks make their own decisions.</p>
      </div>
    </section>
  );
}

function Chooser({ c, set, onOpen }: { c: Choices; set: (c: Choices | null) => void; onOpen: (p: Place) => void }) {
  const [past, setPast] = React.useState<Choices[]>([]), [draft, setDraft] = React.useState(""), heading = React.useRef<HTMLHeadingElement>(null), id = React.useId();
  const q = chooseAsks(c)[0], a = q ? null : advise(c);
  const say = (k: ChooseId, text: string, key?: string) => { setPast([...past, c]); setDraft(""); set({ ...c, [k]: { text, key: key ?? readChoice(k, text) } }); };
  const back = () => { setDraft(""); if (!past.length) { set(null); return; } set(past[past.length - 1]); setPast(past.slice(0, -1)); };
  React.useEffect(() => { heading.current?.focus({ preventScroll: true }); const top = heading.current?.getBoundingClientRect().top ?? 100; if (top < 80) scrollBy({ top: top - 120, behavior: "smooth" }); }, [q?.id]);
  if (q) return (
    <div className="lp-ask" key={q.id}>
      <div className="lp-bar"><button type="button" className="lp-round" onClick={back} aria-label="Back"><ArrowLeft aria-hidden /></button><p>Question {Object.keys(c).length + 1} of {chooseTotal(c)}</p><button type="button" className="lp-round" onClick={() => set(null)} aria-label="Close and show all countries"><X aria-hidden /></button></div>
      <h2 ref={heading} tabIndex={-1}>{q.ask}</h2>
      <p className="lp-why">{q.why}</p>
      <div className="lp-chips" role="group" aria-label={q.ask}>{q.options.map((o) => <button key={o.label} type="button" onClick={() => say(q.id, o.label, o.key)}>{o.label}</button>)}</div>
      <form className="lp-field" onSubmit={(e) => { e.preventDefault(); const t = draft.trim(); if (t.length > 1) say(q.id, t); }}>
        <label className="sr-only" htmlFor={id}>{q.ask} In your own words</label>
        <input id={id} value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={300} autoComplete="off" enterKeyHint="next" placeholder={q.field} list={q.list ? `${id}-l` : undefined} />
        {q.list && <datalist id={`${id}-l`}>{q.list.map((x) => <option key={x} value={x} />)}</datalist>}
        <button type="submit" disabled={draft.trim().length < 2} aria-label="Continue"><ArrowRight aria-hidden /></button>
      </form>
    </div>
  );
  const lines = chooseLines(c, a!), book = `/book-consultation?mode=online&topic=${encodeURIComponent("Which country for my company")}&details=${encodeURIComponent(lines.map(([k, v]) => `${k}: ${v}`).join("\n").slice(0, 1500))}`, Name = PLACE_NAME[a!.place];
  return (
    <div className="lp-ask lp-advice">
      <div className="lp-bar"><button type="button" className="lp-round" onClick={back} aria-label="Back"><ArrowLeft aria-hidden /></button><p>Our suggestion</p><button type="button" className="lp-round" onClick={() => set(null)} aria-label="Close and show all countries"><X aria-hidden /></button></div>
      <h2 ref={heading} tabIndex={-1}>Start in <span>{Name}</span></h2>
      <p className="lp-why">{a!.why}</p>
      <p className="lp-cost"><b>{a!.price}</b><span>{a!.priceNote}</span></p>
      {a!.checks.length > 0 && <ul className="lp-checks">{a!.checks.map((x) => <li key={x}>{x}</li>)}</ul>}
      <div className="lp-next"><button type="button" className="lp-btn" onClick={() => onOpen(a!.place)}>Continue in {Name}<ArrowRight aria-hidden /></button><a href={book} className="lp-btn-2">Ask a consultant</a></div>
      <details className="lp-needs" open={a!.checks.length < 2}>
        <summary>What {Name} asks of you</summary>
        <ul>{a!.needs.map((n) => <li key={n.t}><Check aria-hidden /><div><strong>{n.t}</strong> {n.d} {n.source ? <a href={SOURCES[n.source].href} target="_blank" rel="noopener noreferrer">Official page</a> : <a href={n.href}>{n.label}</a>}</div></li>)}</ul>
        <p>{a!.read}. General guidance, not legal or tax advice.</p>
      </details>
      {a!.also && <p className="lp-also">{a!.also.why} <button type="button" onClick={() => onOpen(a!.also!.place)}>See {PLACE_NAME[a!.also.place]}</button></p>}
    </div>
  );
}
