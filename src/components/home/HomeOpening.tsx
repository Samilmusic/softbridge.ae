// The opening of the homepage: describe a business over the Business Atlas and see where it can be licensed.
// Recommendations come from the same rules and official lists as the setup finder and the price page.
import * as React from "react";
import { ArrowRight, Building2 } from "lucide-react";
import { ZoneLogo } from "@/components/platform/ZoneLogo";
import { EmirateOptions } from "@/components/home/EmirateOptions";
import { HomeMap } from "@/components/home/HomeMap";
import { EMIRATES, type Emirate } from "@/data";
import { placeByKey } from "@/data/geo";
import { LICENCE_FROM, aed } from "@/data/packages";
import { briefFrom, briefWhatsApp, saveBrief } from "@/lib/brief";
import { estimateFor, type Estimate } from "@/lib/estimate";
import { readIntent, type Answers, type Intent } from "@/lib/intent";

const EXAMPLES = ["Consultancy for clients abroad", "Restaurant in Dubai Marina", "Online clothing store"];

/** The options on screen, each with the confirmed price of that same place or none. */
const optionsFor = (i: Intent, est: Estimate) => (i.confidence === "low" ? [] : est.rec.shortlist.slice(0, 3).map((o) => ({ ...o, quote: est.priceAt(o.key) })));
type Option = ReturnType<typeof optionsFor>[number];
const briefOf = (i: Intent, answers: Answers, options: Option[]) =>
  briefFrom(i, answers, { options: options.map((o) => o.name), price: options.filter((o) => o.quote).map((o) => `${o.name}, from ${aed(o.quote!.from)}`).join("; ") });

export function HomeOpening() {
  const [text, setText] = React.useState("");
  const [plan, setPlan] = React.useState<{ text: string; answers: Answers }>({ text: "", answers: {} });
  const [emirate, setEmirate] = React.useState<string | null>(null);
  const [place, setPlace] = React.useState<string | null>(null);
  const [panel, setPanel] = React.useState(false);
  const root = React.useRef<HTMLElement>(null), form = React.useRef<HTMLFormElement>(null);
  const asked = plan.text !== "";
  const i = React.useMemo(() => readIntent(plan.text, plan.answers), [plan]);
  const est = React.useMemo(() => estimateFor(i), [i]);
  const options = React.useMemo(() => optionsFor(i, est), [i, est]);
  const highlight = React.useMemo(() => options.map((o) => o.key), [options]);

  const go = (t: string, answers: Answers = {}) => {
    setPlan({ text: t, answers });
    const n = readIntent(t, answers);
    saveBrief(briefOf(n, answers, optionsFor(n, estimateFor(n))));
    return n;
  };
  const describe = (t: string) => {
    const n = go(t);
    setPanel(false); setPlace(null);
    setEmirate(n.emirate && !n.emirateIsMarket ? n.emirate : null);
  };
  const submit = (e: React.FormEvent) => { e.preventDefault(); const t = text.trim(); if (t.length > 1) { (document.activeElement as HTMLElement | null)?.blur?.(); describe(t); } };
  const answer = (a: Answers) => {
    const n = go(plan.text, { ...plan.answers, ...a });
    if (a.emirate) { setPanel(false); setPlace(null); setEmirate(n.emirate); }
  };
  const chooseEmirate = (e: string | null) => {
    setEmirate(e); setPlace(null); setPanel(!!e);
    if (asked) { const rest = { ...plan.answers }; delete rest.emirate; go(plan.text, e ? { ...rest, emirate: e as Emirate } : rest); }
  };
  const choosePlace = (key: string | null) => {
    const p = key ? placeByKey(key) : null;
    if (p && p.emirate !== emirate) setEmirate(p.emirate);
    setPlace(key); if (key) setPanel(true);
  };

  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  /** Moves the page only as far as needed, and never puts `top` under the fixed header. */
  const reveal = (top: string, bottom: string) => {
    const a = root.current?.querySelector(top)?.getBoundingClientRect(), b = root.current?.querySelector(bottom)?.getBoundingClientRect();
    if (!a || !b) return;
    const room = a.top - (innerWidth < 1024 ? 80 : 96), by = innerWidth < 1024 ? room : Math.min(room, Math.max(0, b.bottom - innerHeight + 16));
    if (Math.abs(by) > 2) scrollBy({ top: by, behavior: calm() ? "auto" : "smooth" });
  };
  // The answer opens right under the search box, with the box still in view.
  React.useEffect(() => { if (plan.text) reveal(".hm-field", ".hm-tray"); }, [plan.text]);
  // On phones the options open under the map: the chosen emirate stays on screen above them.
  React.useEffect(() => { if (panel && innerWidth < 1024) reveal(".hm-map", ".hm-options"); }, [panel, emirate]);

  return (
    <section ref={root} className="hm" data-asked={asked || undefined} data-panel={panel || undefined} data-close={emirate ? "" : undefined} aria-label="Find your licence">
      <div className="sb-container hm-stage">
        <div className="hm-first">
        <div className="hm-words">
          <h1 data-clear>Start your business in the UAE.</h1>
          <p data-clear className="hm-lead">Find the right licence, compare free zones and mainland, and understand your costs before you commit.</p>
          {/* Pressed before the page has finished loading, the browser sends the words to the setup finder by itself. */}
          <form ref={form} onSubmit={submit} action="/calculator" className="hm-form">
            <label htmlFor="home-idea" className="sr-only">What do you want to open?</label>
            <div className="hm-glass hm-field" data-glass="2.2,0.3">
              <input id="home-idea" name="q" maxLength={500} autoComplete="off" enterKeyHint="search" placeholder="Describe your business idea" value={text} onChange={(e) => setText(e.target.value)} />
              <button type="submit" className="hm-go">Find my licence</button>
            </div>
          </form>
          {!asked && (
            <div data-clear className="hm-examples" role="group" aria-label="Examples">
              {EXAMPLES.map((x) => <button key={x} type="button" onClick={() => { setText(x); describe(x); }}>{x}</button>)}
            </div>
          )}
          {/* This is one free zone's price, so it leaves as soon as another place is on screen. */}
          {!asked && (!emirate || emirate === "Ajman") && <a href="/pricing#packages" data-clear className="hm-benefit">From {aed(LICENCE_FROM)} · Professional website included</a>}
        </div>

        <div className="hm-tray-slot" aria-live="polite">
          {asked && <Tray key={plan.text} i={i} est={est} options={options} plan={plan} onAnswer={answer} onKeep={() => saveBrief(briefOf(i, plan.answers, options))} />}
        </div>

        <HomeMap glassRoot={root} emirate={emirate} selectedKey={place} highlight={highlight} onSelectEmirate={chooseEmirate} onSelectPlace={choosePlace} />

        <div className="hm-emirates">
          <div className="hm-glass hm-bar" data-glass="2.6,0.34" role="group" aria-label="Choose an emirate">
            <div className="sb-scroll-x hm-bar-in">
              <button type="button" aria-pressed={!emirate} onClick={() => chooseEmirate(null)}>All UAE</button>
              {EMIRATES.map((e) => <button key={e} type="button" aria-pressed={emirate === e} onClick={() => chooseEmirate(e)}>{e}</button>)}
            </div>
          </div>
          <a href={emirate ? `/atlas?emirate=${encodeURIComponent(emirate)}` : "/atlas"} data-clear className="hm-atlas-link">Open the Business Atlas<ArrowRight className="h-4 w-4" aria-hidden /></a>
        </div>
        </div>

        <div className="hm-side">
          {panel && emirate && (
            <div className="hm-glass hm-options" data-glass="3.4,0.52" role="region" aria-label={`Licensing options in ${emirate}`}>
              <EmirateOptions key={emirate} emirate={emirate} open={place} onOpen={choosePlace} onClose={() => chooseEmirate(null)} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function Tray({ i, est, options, plan, onAnswer, onKeep }: { i: Intent; est: Estimate; options: Option[]; plan: { text: string; answers: Answers }; onAnswer: (a: Answers) => void; onKeep: () => void }) {
  const { rec } = est, unclear = i.confidence === "low", reserved = !!i.reserved && unclear, q = reserved ? undefined : i.questions[0];
  const where = i.emirate && !i.emirateIsMarket ? ` in ${i.emirate}` : "";
  const title = reserved ? `${i.reserved}: a consultant checks this first`
    : unclear ? "Tell us a little more"
      : rec.route === "mainland" ? `You need a mainland licence${where}`
        : rec.route === "free_zone" ? `A free zone company fits${where}` : "Mainland or free zone can both work";
  const why = reserved ? "This field has its own regulator. We do not name a jurisdiction until a consultant has checked your exact activity with it."
    : unclear ? "We could not match these words to a licensed activity with confidence, so we will not guess. Say what you sell or do, or answer a few short questions." : rec.routeReason;
  const qs = `q=${encodeURIComponent(plan.text)}&resume=1`;
  return (
    <div className="hm-glass hm-tray" data-glass="3.6,0.56" data-single={options.length < 2 || undefined}>
      <div className="hm-tray-main">
        <p className="text-[15px] leading-snug text-white/75">{i.label && !unclear ? `${i.label}${where}` : `“${plan.text.length > 90 ? `${plan.text.slice(0, 90)}…` : plan.text}”`}</p>
        <h2 className="mt-1.5 text-[26px] leading-[1.1] !text-white lg:text-[30px]">{title}</h2>
        <p className="mt-3 text-[15.5px] leading-relaxed text-white/85">{why}</p>
        {!unclear && rec.regulated && rec.approvalBodies.length > 0 && <p className="mt-3 text-[15px] leading-relaxed text-white/85"><span className="font-medium text-white">Approvals usually needed:</span> {rec.approvalBodies.slice(0, 3).join(", ")}{i.emirate ? "" : ". These are the Dubai bodies; other emirates have their own"}.</p>}
        {q && (
          <div className="mt-5" role="group" aria-label={q.ask}>
            <p className="text-[16px] font-medium leading-snug">{q.ask}</p>
            <div className="mt-2.5 flex flex-wrap gap-2">{q.options.map((o) => <button key={o.label} type="button" className="hm-chip" onClick={() => onAnswer(o.set)}>{o.label}</button>)}</div>
          </div>
        )}
        <div className="hm-tray-actions">
          {reserved
            ? <><a data-own href={briefWhatsApp(briefOf(i, plan.answers, options))} onClick={onKeep} target="_blank" rel="noopener noreferrer" className="hm-go">Ask on WhatsApp</a><a href="/book-consultation" onClick={onKeep} className="hm-second">Meet a consultant</a></>
            : unclear ? <a href={`/calculator?${qs}`} onClick={onKeep} className="hm-go">Answer a few questions</a>
              : <><a href={`/pricing?${qs}#estimate`} onClick={onKeep} className="hm-go">Work out my price</a><a href={`/calculator?${qs}`} onClick={onKeep} className="hm-second">Compare in detail</a></>}
        </div>
      </div>
      {options.length > 0 && (
        <ul className="hm-picks" aria-label="Where to license it">
          {options.map((o) => (
            <li key={o.key}>
              <a href={o.href} onClick={onKeep} className="hm-pick group">
                <span className="hm-pick-mark">{o.type === "mainland" ? <span className="hm-pick-ml"><Building2 className="h-6 w-6" strokeWidth={1.5} aria-hidden /></span> : <ZoneLogo slug={o.key} name={o.name} size="sm" decorative />}</span>
                <span className="block min-w-0">
                  <span className="flex items-center justify-between gap-2 text-[18px] font-medium leading-tight tracking-[-0.02em]">{o.name}<ArrowRight className="h-4 w-4 shrink-0 text-white/60 transition-transform group-hover:translate-x-1" aria-hidden /></span>
                  <span className="mt-0.5 block text-[14px] text-white/70">{o.type === "mainland" ? "Mainland licence" : `Free zone in ${o.emirate}`}</span>
                </span>
                <span className="hm-pick-why">{o.reasons.find((r) => /list:/.test(r)) ?? o.reasons[0]}</span>
                <span className="hm-pick-limit">Keep in mind: {o.limits[0].charAt(0).toLowerCase() + o.limits[0].slice(1)}</span>
                <span className="hm-pick-price">{o.quote ? <>{what(o)} <strong>from {aed(o.quote.from)}</strong></> : "Quoted for you in writing"}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
const what = (o: Option) => ({ licence: "Licence only", one: "With one visa", two: "With two visas", mainland: "Mainland company" })[o.quote!.scope];

