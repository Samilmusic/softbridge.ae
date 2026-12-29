// The guided setup for the US, the UK and Singapore. One question at a time, always with room for the visitor's own words, while the
// scene travels through the country. The answers go to the quotation form, WhatsApp and the booking page (src/lib/brief.ts).
import * as React from "react";
import { ArrowLeft, ArrowRight, Check, RotateCcw } from "lucide-react";
import { PRICE, SOURCES, type TripId } from "@/data/global";
import { loadTrip, saveTrip, toldBooking, toldTrip, toldWhatsApp } from "@/lib/told";
import { asks, countAsks, planPrice, stages, understand, type AskId, type Replies } from "@/lib/global";
import { Scenes, preloadScene } from "./Scenes";

const EXAMPLES: Record<TripId, [string, string][]> = {
  usa: [["Online store", "Online store selling to American customers"], ["Software", "Software company with monthly subscriptions"], ["Agency", "Marketing agency with American clients"], ["Consulting", "Consulting for companies"]],
  uk: [["Online store", "Online store selling to British customers"], ["Consulting", "Consulting for companies"], ["Software", "Software and app development"], ["Trading", "Import and wholesale trading"]],
  singapore: [["Software", "Software company with monthly subscriptions"], ["AI", "AI tools for companies in Asia"], ["Online store", "Online store selling to customers in Asia"], ["Trading", "Import and wholesale trading between the Gulf and Asia"]],
};
/** One real place for each stage. */
const SCENE: Record<TripId, Record<string, [string, string]>> = {
  usa: { idea: ["us-street", "A Manhattan avenue with the Chrysler Building"], owners: ["us-empire", "The Empire State Building at sunset"], state: ["us-golden", "The Golden Gate Bridge, San Francisco"], formation: ["us-chicago", "Downtown Chicago and Lake Michigan"], ein: ["us-wtc", "One World Trade Center from the Hudson"], bank: ["us-midtown", "Midtown Manhattan in evening light"] },
  uk: { idea: ["uk-regent", "Regent Street, London"], owners: ["uk-stpauls", "St Paul's Cathedral from the Millennium Bridge"], sic: ["uk-city", "The Thames and Canary Wharf from above"], name: ["uk-tower", "Tower Bridge, London"], incorporation: ["uk-westminster", "Westminster Bridge and Big Ben"], after: ["uk-bigben", "Big Ben and a red London bus"] },
  singapore: { idea: ["sg-street", "People crossing a street in Singapore between shophouses and towers"], owners: ["sg-cbd", "The Singapore business district behind Marina Bay"], markets: ["sg-port", "Containers and cranes at the port of Singapore"], bank: ["sg-dusk", "The Singapore skyline at dusk"], move: ["sg-gardens", "The Supertrees at Gardens by the Bay, Singapore"], register: ["sg-quay", "Bank towers on the Singapore River"] },
};
const STAGE_OF: Record<AskId, string> = { idea: "idea", more: "idea", owners: "owners", home: "owners", place: "state", state: "state", pay: "bank", clients: "sic", name: "name", shares: "owners", nation: "owners", markets: "markets", turnover: "markets", bank: "bank", move: "move" };
const STATUS = { ready: "Ready", confirm: "To confirm", next: "We do this" };
/** Answers that no longer hold once an earlier one changes. */
const AFTER: Partial<Record<AskId, AskId[]>> = { idea: ["more", "place", "state"], more: ["place", "state"], place: ["state"] };
const EDIT: Record<string, AskId> = { idea: "idea", owners: "owners", state: "state", bank: "pay", sic: "idea", name: "name", after: "clients", markets: "markets", move: "move" };
/** Stages whose answer can stand in the rail while later questions are still open. */
const ANSWERED = ["idea", "owners", "state", "sic", "name", "markets", "move"];
const PLAN: Record<TripId, string> = { usa: "Your American company plan", uk: "Your British company plan", singapore: "Your Singapore company plan" };

export function Journey({ country, title, lead, pay }: { country: TripId; title: string; lead: string; pay: boolean }) {
  const [r, setR] = React.useState<Replies>({}), [past, setPast] = React.useState<Replies[]>([]), [draft, setDraft] = React.useState(""), [look, setLook] = React.useState<string | null>(null);
  const heading = React.useRef<HTMLHeadingElement>(null), moved = React.useRef(false), rail = React.useRef<HTMLOListElement>(null), id = React.useId();
  React.useEffect(() => { const t = loadTrip(country); if (t) setR(t.replies); }, [country]);

  const list = React.useMemo(() => asks(country, r), [country, r]), q = list[0], started = !!r.idea, total = countAsks(country, r), n = Object.keys(r).length + 1;
  const plan = React.useMemo(() => stages(country, r), [country, r]), at = look ?? (q ? STAGE_OF[q.id] : "idea"), scene = SCENE[country][at], trip = { country, replies: r };
  const set = (next: Replies) => { moved.current = true; setPast([...past, r]); setR(next); setDraft(""); setLook(null); saveTrip(country, { country, replies: next }); };
  const reply = (key: AskId, text: string, known?: string) => set({ ...r, [key]: { text, key: known ?? understand(key, text) } });
  const say = (e: React.FormEvent) => { e.preventDefault(); const t = draft.trim(); if (q && t.length > 1) reply(q.id, t); };
  const back = () => { const p = past[past.length - 1]; if (!p) { again(); return; } moved.current = true; setPast(past.slice(0, -1)); setDraft(q ? "" : ""); setR(p); setLook(null); saveTrip(country, p.idea ? { country, replies: p } : null); };
  const again = () => { moved.current = true; setPast([]); setR({}); setDraft(""); setLook(null); saveTrip(country, null); };
  const asia = country === "singapore", editOf = (s: string): AskId | undefined => (asia && s === "bank" ? "bank" : EDIT[s]);
  const change = (key: AskId) => { const next = { ...r }, old = r[key]?.text ?? ""; for (const k of [key, ...(asia && key === "owners" ? (["shares", "nation", "home"] as const) : asia && key === "markets" ? (["turnover"] as const) : (AFTER[key] ?? []))]) delete next[k]; if (key === "idea") delete next.idea; set(next); setDraft(old); };

  // Keyboards and screen readers follow the questions. The page moves only if the question is out of view.
  React.useEffect(() => { if (!moved.current) return; heading.current?.focus({ preventScroll: true }); const top = heading.current?.getBoundingClientRect().top ?? 100; if (top < 90 || top > innerHeight - 160) heading.current?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, [q?.id]);
  React.useEffect(() => { const el = rail.current?.querySelector<HTMLElement>("[data-on]"); if (el && rail.current) rail.current.scrollTo({ left: el.offsetLeft - 12, behavior: "smooth" }); }, [at]);
  // Fetch the next scene while the visitor is reading.
  React.useEffect(() => { if (!started) return; const next = list[1] && SCENE[country][STAGE_OF[list[1].id]]?.[0]; if (next) preloadScene(next); }, [started, list, country]);

  const known = (s: string) => (q ? plan.find((p) => p.id === s)?.value && !list.some((x) => STAGE_OF[x.id] === s) && started && (ANSWERED.includes(s) || (asia && s === "bank")) : true);
  const told = started ? toldTrip(trip) : null;
  return (
    <section id="start" className="gb-journey" data-plan={!q || undefined} aria-label={title}>
      <Scenes name={scene[0]} alt={scene[1]} />
      <div className="gb-journey-ui">
        <div className="gb-journey-head"><h2>{title}</h2><p>{lead}</p></div>
        <ol ref={rail} className="gb-rail gb-glass">
          {plan.map((s, i) => { const done = known(s.id), here = at === s.id, ok = done && s.status === "ready"; return (
            <li key={s.id} data-on={here || undefined} data-done={ok || undefined}><button type="button" disabled={!!q} onClick={() => setLook(s.id)} aria-current={here ? "step" : undefined}><i>{ok ? <Check aria-hidden /> : i + 1}</i><span>{s.name}</span><b>{done ? (q && s.status === "confirm" && !asia && s.id !== "idea" && s.id !== "owners" ? "To be confirmed" : s.value) : "\u00a0"}</b></button></li>
          ); })}
        </ol>
        {q ? (
          <div className="gb-dock gb-glass" key={q.id}>
            <div className="gb-dock-top">{started && <button type="button" onClick={back} className="gb-round" aria-label="Back"><ArrowLeft aria-hidden /></button>}<p>{started ? `Question ${n} of ${total}` : "A few short questions. No account needed."}</p></div>
            <h3 ref={heading} tabIndex={-1}>{q.ask}</h3>
            <p className="gb-why">{q.why}</p>
            {q.options.length > 0 && <div className="gb-chips" role="group" aria-label={q.ask}>{q.options.map((o) => <button key={o.label} type="button" onClick={() => reply(q.id, o.label, o.key)}>{o.label}</button>)}</div>}
            <form onSubmit={say} className="gb-field">
              <label className="sr-only" htmlFor={id}>{q.options.length ? `${q.ask} In your own words` : q.ask}</label>
              <input id={id} value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={400} autoComplete="off" enterKeyHint="next" placeholder={q.field} list={q.list ? `${id}-l` : undefined} />
              {q.list && <datalist id={`${id}-l`}>{q.list.map((c) => <option key={c} value={c} />)}</datalist>}
              <button type="submit" disabled={draft.trim().length < 2} aria-label="Continue"><ArrowRight aria-hidden /></button>
            </form>
            {q.id === "idea" && <div className="gb-chips gb-chips-quiet" role="group" aria-label="Examples">{EXAMPLES[country].map(([t, text]) => <button key={t} type="button" onClick={() => reply("idea", text)}>{t}</button>)}</div>}
            {q.skip && <button type="button" className="gb-skip" onClick={() => reply(q.id, q.skip!, q.id === "more" ? undefined : "")}>{q.skip}</button>}
          </div>
        ) : (
          <div className="gb-dock gb-plan gb-glass">
            <div className="gb-dock-top"><p>{PLAN[country]}</p><button type="button" onClick={again} className="gb-again"><RotateCcw aria-hidden />Start again</button></div>
            <h3 ref={heading} tabIndex={-1}>{plan[0].value}</h3>
            <p className="gb-plan-price"><b>{planPrice(country, r).text}</b><span>{planPrice(country, r).note}</span></p>
            <div className="gb-plan-go"><a href="#quote" className="gb-cta">{country === "singapore" ? "Get my Singapore setup quote" : pay && planPrice(country, r).text === PRICE[country].text ? `Order for ${PRICE[country].text}` : "Start my company"}</a><a href={toldBooking(told!)} className="gb-cta gb-cta-2">Meet a consultant</a></div>
            <ol className="gb-steps">
              {plan.map((s) => { const e = editOf(s.id), can = e && r[e]; return (
                <li key={s.id} data-on={look === s.id || undefined}>
                  <div><span>{s.name}</span><strong>{s.value}</strong><em data-status={s.status}>{STATUS[s.status]}</em></div>
                  <p>{s.text}{s.source && <> <a href={SOURCES[s.source].href} target="_blank" rel="noopener noreferrer">Official source</a></>}</p>
                  {can && <button type="button" onClick={() => change(e!)}>Change my answer</button>}
                </li>
              ); })}
            </ol>
            <p className="gb-small">General guidance, not legal or tax advice. The authorities and the bank make their own decisions. <a data-own="" href={toldWhatsApp(told!)} target="_blank" rel="noopener noreferrer">Send this on WhatsApp</a></p>
          </div>
        )}
      </div>
    </section>
  );
}
