// The opening of the homepage: a glass Earth and one panel. A visitor writes what the business does, says what they want
// (start in the UAE, expand abroad, or help with the choice) and gets a recommendation with the confirmed price.
import * as React from "react";
import { useRouter } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, FileText, Globe2, ShoppingBag, Building2 } from "lucide-react";
import { PATH, PRICE, SOURCES } from "@/data/global";
import { LICENCE_FROM, aed } from "@/data/packages";
import { briefFrom, saveBrief } from "@/lib/brief";
import { PLACE_NAME, readChoice, tripReplies, type ChooseId, type Place } from "@/lib/choose";
import { GOALS, deskAsks, deskLines, readGoal, setup, type Desk, type Goal } from "@/lib/desk";
import { readIntent } from "@/lib/intent";
import { saveTrip } from "@/lib/told";
import { Globe } from "./Globe";
import "./desk.css";

export const HREF: Record<Place, string> = { uae: "/uae-company-formation", usa: PATH.usa, uk: PATH.uk };
const OFFERS: { id: Place; name: string; from?: boolean; price: string; what: string; why: string }[] = [
  { id: "uae", name: "UAE", from: true, price: aed(LICENCE_FROM), what: "Licence only", why: "Establish your business locally." },
  { id: "usa", name: "USA", price: PRICE.usa.text, what: "LLC, EIN and banking assistance", why: "Build a US business presence and reach American customers." },
  { id: "uk", name: "UK", price: PRICE.uk.text, what: "Company formation", why: "Establish a British company and grow internationally." },
];
const SAYS: Record<Place, string> = { uae: `UAE: start a company, licence from ${aed(LICENCE_FROM)}`, usa: `USA: form an LLC, ${PRICE.usa.text}`, uk: `UK: form a limited company, ${PRICE.uk.text}` };
const EXAMPLE: Record<Goal, string> = { start: "I want to start a software company", expand: "My Dubai store sells online to American customers", choose: "I design furniture and sell it online" };
const KEEP = "sb-desk";
const EMPTY: Desk = { idea: "", goal: "start", place: "uae", said: {} };
type Go = (href: string) => Promise<unknown> | void;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** `onGo` replaces the site's own navigation, for the isolated preview. */
export function WorldDesk({ onGo }: { onGo?: Go }) {
  const router = useRouter({ warn: false }), [d, setD] = React.useState<Desk>(EMPTY), [asked, setAsked] = React.useState(false), [chosen, setChosen] = React.useState(false), [past, setPast] = React.useState<Desk[]>([]), [miss, setMiss] = React.useState(false), [bound, setBound] = React.useState<Place | null>(null);
  const field = React.useRef<HTMLTextAreaElement>(null), id = React.useId();
  // Coming back from a country page finds the panel as it was left.
  React.useEffect(() => { try { const k = JSON.parse(sessionStorage.getItem(KEEP) || "null"); if (k?.d?.idea) { setD(k.d); setChosen(true); setAsked(!!k.asked); } } catch { /* storage blocked */ } }, []);
  React.useEffect(() => { try { if (d.idea.trim()) sessionStorage.setItem(KEEP, JSON.stringify({ d, asked })); } catch { /* storage blocked */ } }, [d, asked]);
  React.useEffect(() => { const e = field.current; if (e) { e.style.height = "auto"; e.style.height = `${Math.min(e.scrollHeight, 132)}px`; } }, [d.idea, asked]);

  const go: Go = onGo ?? ((href) => { const [to, hash] = href.split("#"); return router.navigate({ to, hash }); });
  const near = (p: Place) => { if (!onGo) router.preloadRoute({ to: HREF[p] }).catch(() => {}); };
  /** The Earth turns to the country, then its own journey opens. */
  const open = (p: Place, href = HREF[p]) => { near(p); if (calm()) { void go(href); return; } setBound(p); setTimeout(() => { void Promise.resolve(go(href)).finally(() => setBound(null)); }, 520); };

  const q = asked ? deskAsks(d)[0] ?? null : null, s = asked && !q ? setup(d) : null;
  const pickGoal = (goal: Goal) => { setChosen(true); setD((o) => ({ ...o, goal, place: goal === "start" ? "uae" : goal === "expand" && o.place !== "uae" ? o.place : null })); };
  const pickPlace = (place: Place) => { setChosen(true); setD((o) => ({ ...o, place, goal: place === "uae" ? "start" : "expand" })); };
  const write = (idea: string) => { setMiss(false); setD((o) => { const g = chosen ? null : readGoal(idea); return { ...o, idea, ...(g ?? (chosen ? {} : { goal: EMPTY.goal, place: EMPTY.place })) }; }); };
  const submit = (e?: React.FormEvent) => { e?.preventDefault(); if (d.idea.trim().length < 3) { setMiss(true); field.current?.focus(); return; } setPast([]); setD((o) => ({ ...o, idea: o.idea.trim(), said: {} })); setAsked(true); };
  const say = (k: ChooseId, text: string, key?: string) => { setPast([...past, d]); setD({ ...d, said: { ...d.said, [k]: { text, key: key ?? readChoice(k, text) } } }); };
  const back = () => { const p = past[past.length - 1]; if (!p) { setAsked(false); setD({ ...d, said: {} }); return; } setD(p); setPast(past.slice(0, -1)); };
  const reset = () => { setAsked(false); setPast([]); setD({ ...d, said: {} }); };
  /** Take the answers along, so the country's own journey goes on where this one stopped. */
  const start = (p: Place) => {
    if (s) { const v = s.choices.visa?.key, a = v === "yes" ? { visas: 1 } : v === "no" ? { visas: 0 } : {}; if (p === "uae") saveBrief(briefFrom(readIntent(d.idea, a), a)); else saveTrip(p, { country: p, replies: tripReplies(s.choices) }); }
    open(p, p === "uae" ? HREF.uae : `${HREF[p]}#start`);
  };
  React.useEffect(() => {
    const f = () => { if (location.hash === "#desk") { document.getElementById("desk")?.scrollIntoView({ block: "center" }); field.current?.focus({ preventScroll: true }); } };
    f(); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f);
  }, []);
  const plan = (e: React.MouseEvent) => { e.preventDefault(); reset(); pickGoal("expand"); document.getElementById("desk")?.scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" }); requestAnimationFrame(() => field.current?.focus({ preventScroll: true })); };

  const may: Place[] = s ? [s.place] : d.place ? [d.place] : d.goal === "expand" ? ["usa", "uk"] : [], focus = bound ?? s?.place ?? (chosen ? d.place : null);
  return (
    <>
      <section className="wd" aria-label="Start or expand your company" data-stage={s ? "setup" : q ? "ask" : "open"}>
        <div className="wd-words"><h1>Build locally. <span>Expand globally.</span></h1><p>Start your company in the UAE or expand your business to the US and UK, with one team guiding you.</p></div>
        <div className="wd-in">
          <Globe focus={focus} lit={bound ? [bound] : may} href={HREF} says={SAYS} onOpen={(p) => open(p)} onNear={near} />
          <div className="wd-panel" id="desk">
            {!asked && (
              <form onSubmit={submit} noValidate>
                <h2><label htmlFor={id}>Tell us your business idea</label></h2>
                <div className="wd-field" data-miss={miss || undefined}><textarea ref={field} id={id} rows={1} value={d.idea} maxLength={400} placeholder={EXAMPLE[d.goal]} aria-invalid={miss || undefined} aria-describedby={miss ? `${id}-m` : undefined} enterKeyHint="go" onChange={(e) => write(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) submit(e); }} /></div>
                {miss && <p className="wd-miss" id={`${id}-m`} role="alert">Write a few words about the business first.</p>}
                <fieldset className="wd-goals"><legend className="sr-only">What would you like to do?</legend>{GOALS.map((g) => <label key={g.id}><input type="radio" name={`${id}-g`} checked={d.goal === g.id} onChange={() => pickGoal(g.id)} /><span>{g.label}</span></label>)}</fieldset>
                <button type="submit" className="wd-btn">Find my best setup<ArrowRight aria-hidden /></button>
                <fieldset className="wd-offers"><legend className="sr-only">Or choose a country</legend>
                  {OFFERS.map((o) => (
                    <label key={o.id} data-may={(d.goal === "expand" && !d.place && o.id !== "uae") || undefined}><input type="radio" name={`${id}-p`} checked={d.place === o.id} onChange={() => pickPlace(o.id)} />
                      <strong>{o.name}</strong><b>{o.from && <small>From </small>}{o.price}</b><em>{o.what}</em><span>{o.why}</span></label>
                  ))}
                </fieldset>
              </form>
            )}
            {q && <Question key={q.id} q={q} d={d} back={back} say={say} />}
            {s && <Result d={d} s={s} back={back} reset={reset} start={start} />}
          </div>
        </div>
        <p className="wd-terms">US and UK prices cover the first year. {PRICE.usa.text} is for Wyoming or Delaware. Banks make their own decisions.</p>
      </section>
      <section className="wd-abroad" aria-labelledby={`${id}-a`}>
        <div className="wd-abroad-in">
          <div><h2 id={`${id}-a`}>Your company runs in the Gulf. <span>Take it further.</span></h2><a href="#desk" className="wd-btn" onClick={plan}>Plan my expansion<ArrowRight aria-hidden /></a></div>
          <ul>
            {([[FileText, "International invoicing", "Bill clients in dollars or pounds from a US or UK company."], [Globe2, "New markets", "Reach American and British customers through a company in their country."], [Building2, "Professional presence", "A registered company behind your name where your clients are."], [ShoppingBag, "International e-commerce", "Sell to shoppers overseas through a company of your own."]] as const).map(([I, t, x]) => <li key={t}><I aria-hidden /><h3>{t}</h3><p>{x}</p></li>)}
          </ul>
          <p>For UAE and GCC companies. Banks and payment companies check every applicant and decide for themselves.</p>
        </div>
      </section>
    </>
  );
}

function useHeading(k: unknown) {
  const h = React.useRef<HTMLHeadingElement>(null);
  React.useEffect(() => { const e = h.current; if (!e) return; e.focus({ preventScroll: true }); const top = e.getBoundingClientRect().top; if (top < 90 || top > innerHeight * 0.75) e.scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" }); }, [k]);
  return h;
}
function Question({ q, d, back, say }: { q: NonNullable<ReturnType<typeof deskAsks>[0]>; d: Desk; back: () => void; say: (k: ChooseId, text: string, key?: string) => void }) {
  const [draft, setDraft] = React.useState(""), h = useHeading(q.id), id = React.useId(), n = Object.keys(d.said).length + 1, of = n - 1 + deskAsks(d).length;
  return (
    <div className="wd-step">
      <div className="wd-bar"><button type="button" onClick={back} aria-label="Back"><ArrowLeft aria-hidden /></button><p>{of > 1 ? `Question ${n} of ${of}` : "One question"}</p></div>
      <h2 ref={h} tabIndex={-1}>{q.ask}</h2><p className="wd-why">{q.why}</p>
      <div className="wd-chips" role="group" aria-label={q.ask}>{q.options.map((o) => <button key={o.label} type="button" onClick={() => say(q.id, o.label, o.key)}>{o.label}</button>)}</div>
      <form className="wd-own" onSubmit={(e) => { e.preventDefault(); const t = draft.trim(); if (t.length > 1) say(q.id, t); }}>
        <label className="sr-only" htmlFor={id}>{q.ask} In your own words</label><input id={id} value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={300} autoComplete="off" enterKeyHint="next" placeholder={q.field} list={q.list ? `${id}-l` : undefined} />
        {q.list && <datalist id={`${id}-l`}>{q.list.map((x) => <option key={x} value={x} />)}</datalist>}
        <button type="submit" disabled={draft.trim().length < 2} aria-label="Continue"><ArrowRight aria-hidden /></button>
      </form>
    </div>
  );
}
function Result({ d, s, back, reset, start }: { d: Desk; s: ReturnType<typeof setup>; back: () => void; reset: () => void; start: (p: Place) => void }) {
  const h = useHeading("setup"), Name = PLACE_NAME[s.place], lines = deskLines(d, s), book = `/book-consultation?mode=online&topic=${encodeURIComponent("Which country for my company")}&details=${encodeURIComponent(lines.map(([k, v]) => `${k}: ${v}`).join("\n").slice(0, 1500))}`;
  return (
    <div className="wd-step wd-setup">
      <div className="wd-bar"><button type="button" onClick={back} aria-label="Back"><ArrowLeft aria-hidden /></button><p>Our recommendation</p><button type="button" className="wd-again" onClick={reset}>Change answers</button></div>
      <h2 ref={h} tabIndex={-1}>{d.goal === "expand" ? "Expand to" : "Start in"} <span>{Name}</span></h2>
      <p className="wd-heard">{s.heard.join(" · ")}</p>
      <p className="wd-why">{s.why}</p>
      <p className="wd-cost"><b data-text={!/\d/.test(s.price) || undefined}>{s.price}</b><span>{s.priceNote}</span></p>
      {s.checks.length > 0 && <ul className="wd-checks">{s.checks.map((x) => <li key={x}>{x}</li>)}</ul>}
      <div className="wd-next"><button type="button" className="wd-btn" onClick={() => start(s.place)}>Continue in {Name}<ArrowRight aria-hidden /></button><a href={book} className="wd-btn-2">Ask a consultant</a></div>
      {s.also && <p className="wd-also">{s.also.why} <button type="button" onClick={() => start(s.also!.place)}>See {PLACE_NAME[s.also.place]}</button></p>}
      <details className="wd-needs"><summary>What {Name} asks of you</summary>
        <ul>{s.needs.map((n) => <li key={n.t}><Check aria-hidden /><div><strong>{n.t}</strong> {n.d} {n.source ? <a href={SOURCES[n.source].href} target="_blank" rel="noopener noreferrer">Official page</a> : <a href={n.href}>{n.label}</a>}</div></li>)}</ul>
        <p>{s.read}. General guidance, not legal or tax advice.</p></details>
    </div>
  );
}
