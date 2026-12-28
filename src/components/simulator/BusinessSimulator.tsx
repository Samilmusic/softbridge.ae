// The UAE journey (/uae-company-formation): a visitor describes a business and is taken through the formation of the company that runs it,
// in a district of the UAE: activity, jurisdiction, licence, approvals, visas, cost, launch.
// The district only illustrates. Every recommendation, activity, approval and price comes from the same rules and data as
// the setup finder and the price page (src/lib/simulator.ts).
import * as React from "react";
import { ArrowLeft, ArrowRight, Check, ChevronDown, Cpu, Download, RotateCcw, Scissors, ShoppingBag, Truck, UtensilsCrossed } from "lucide-react";
import { EMIRATES } from "@/data";
import { LICENCE_FROM, ZONE_PRICES, aed } from "@/data/packages";
import { briefBooking, briefFrom, briefWhatsApp, loadBrief, saveBrief, type Brand } from "@/lib/brief";
import { estimateFor } from "@/lib/estimate";
import { readIntent, type Answers } from "@/lib/intent";
import { readOwn, readRemark } from "@/lib/own-words";
import { BASIS, FAMILY_NAME, STAGES, factsFor, familyOf, settled as certain, stepsFor, verifiedActivity, type Fact, type Family, type PlanFacts, type StageId, type Step, type StepId } from "@/lib/simulator";
import { drawLogo, logoFonts, LOGO_COLORS, LOGO_STYLES } from "./artwork";
import type { Scene, Stage } from "./stage";
import { Illustration } from "./Illustration";
import { Logo } from "./Logo";
import "./simulator.css";
import "./first.css";

const EXAMPLES: [string, string, typeof Truck][] = [["Restaurant", "Restaurant", UtensilsCrossed], ["Shop", "Clothing shop", ShoppingBag], ["Salon", "Beauty salon", Scissors], ["Software", "Software development company", Cpu], ["Trading", "Trading company", Truck]];
const BASE = import.meta.env.BASE_URL, CHEAPEST = ZONE_PRICES.find((z) => z.licence === LICENCE_FROM)!;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const canDraw = () => { try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; } };
/** On a slow or metered connection the pictures stay and the live district is not fetched. Safari does not name the kind of
 *  connection, so the speed of the first picture decides there: below 120 kB a second. */
const slowNet = () => {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection; if (c?.saveData || /2g|3g/.test(c?.effectiveType ?? "")) return true;
  const first = (performance.getEntriesByType("resource") as PerformanceResourceTiming[]).find((e) => e.name.includes("/still-") && e.transferSize > 20000 && e.responseEnd > e.requestStart); return !!first && first.transferSize / (first.responseEnd - first.requestStart) < 120;
};
interface Journey { text: string; answers: Answers; past: { id: StepId; answers: Answers }[] }
/** What was made of the last typed answer; `heard` is null when the words are only passed on. */
interface Echo { said: string; heard: string | null; link?: { label: string; href: string } }
const NEW: Journey = { text: "", answers: {}, past: [] }, NO_BRAND: Brand = { name: "", style: 0, color: 0 };
/** Where the camera stands while a question is open. */
const STAGE_OF: Record<StepId, StageId> = { nature: "activity", extra: "activity", kind: "activity", detail: "activity", emirate: "jurisdiction", market: "jurisdiction", office: "licence", visas: "visas", remote: "cost" };
/** One moment of the tour: in the district, over the map, or at the landmark of the emirate. */
type Beat = [at: StageId, ms: number, view?: "map" | "arrival"];
const slugOf = (emirate: string) => emirate.toLowerCase().replace(/ /g, "-");
const index = (s: StageId) => STAGES.findIndex(([id]) => id === s);

export function BusinessSimulator() {
  const [draft, setDraft] = React.useState(""), [j, setJ] = React.useState<Journey>(NEW), [brand, setBrand] = React.useState<Brand>(NO_BRAND), [naming, setNaming] = React.useState(false);
  const [placeKey, setPlaceKey] = React.useState<string | null>(null), [mode, setMode] = React.useState<"still" | "3d" | "flat">("still"), [ready, setReady] = React.useState(false), [covered, setCovered] = React.useState(false), [echo, setEcho] = React.useState<Echo | null>(null);
  /** A short tour the camera takes by itself; a stage the visitor picked stops it. */
  const [beat, setBeat] = React.useState<Beat | null>(null), [picked, setPicked] = React.useState<StageId | null>(null);
  const root = React.useRef<HTMLElement>(null), canvas = React.useRef<HTMLCanvasElement>(null), room = React.useRef<HTMLDivElement>(null), stage = React.useRef<Stage | null>(null), labels = React.useRef(new Map<string, HTMLElement>()), heading = React.useRef<HTMLHeadingElement>(null), input = React.useRef<HTMLInputElement>(null);

  const started = j.text !== "", i = React.useMemo(() => readIntent(j.text, j.answers), [j.text, j.answers]), est = React.useMemo(() => estimateFor(i), [i]);
  const steps = React.useMemo(() => (started ? stepsFor(i, j.answers) : []), [started, i, j.answers]), step = steps[0], family = started ? familyOf(i) : null;
  const reserved = started && !!i.reserved && i.confidence === "low", phase: "open" | "ask" | "plan" = !started ? "open" : step ? "ask" : "plan";
  const places = React.useMemo(() => (started && !reserved && i.kind && i.confidence !== "low" ? est.rec.shortlist.slice(0, 3) : []), [started, reserved, i, est]);
  const place = places.find((p) => p.key === placeKey) ?? places[0] ?? null, facts = React.useMemo(() => (place ? factsFor(i, est, place) : null), [i, est, place]);
  const chosen = i.emirate && !i.emirateIsMarket ? i.emirate : null, knowsPlace = !!chosen || i.anyEmirate, emirate = chosen ?? (knowsPlace && place ? place.emirate : null), arrival = beat ? beat[2] === "arrival" : phase === "plan" && picked === "jurisdiction" && !!emirate;
  const at: StageId = beat?.[0] ?? picked ?? (phase === "plan" ? "launch" : step ? STAGE_OF[step.id] : "activity"), map = phase !== "open" && (!!family || i.kind === null) && (beat ? beat[2] === "map" : phase === "ask" && step?.id === "emirate");
  const typed = React.useDeferredValue(draft), guess = React.useMemo(() => (started || typed.trim().length < 4 ? null : familyOf(readIntent(typed))), [typed, started]);

  /* Answers go with the visitor to the quotation form, WhatsApp, the finder and the booking page. */
  const brief = React.useMemo(() => {
    if (!started) return null; const a = place && phase === "plan" ? verifiedActivity(place.key, i.kind ?? "", i.detail) : null, q = place ? est.priceAt(place.key) : null, name = brand.name.trim();
    return briefFrom(i, j.answers, { options: place ? [place.name, ...places.filter((p) => p !== place).map((p) => p.name)] : [], activity: a ? `${a.code} ${a.name}` : "", price: phase === "plan" && place && q ? `${place.name}, from ${aed(q.from)}` : "", brand: name ? { ...brand, name } : { ...NO_BRAND } });
  }, [started, i, j.answers, brand, place, places, est, phase]);
  React.useEffect(() => { if (brief) saveBrief(brief); }, [brief]);
  React.useEffect(() => { const b = loadBrief(); if (b?.text) { setDraft(b.text); if (b.brand) setBrand(b.brand); setJ({ text: b.text, answers: b.answers, past: [] }); } }, []);

  /* ---- the tour ---- */
  const timer = React.useRef(0), tour = (list: Beat[]) => { clearTimeout(timer.current); if (calm() || !list.length) { setBeat(null); return; } setBeat(list[0]); timer.current = window.setTimeout(() => tour(list.slice(1)), list[0][1]); }, halt = () => { clearTimeout(timer.current); setBeat(null); };
  React.useEffect(() => () => clearTimeout(timer.current), []);
  /** What is shown between one answer and the next question, or before the finished plan. */
  const travel = (from: Answers | null, a: Answers, text: string) => {
    const before = from ? stepsFor(readIntent(text, from), from) : [], n = readIntent(text, a), next = stepsFor(n, a)[0], fam = familyOf(n); setPicked(null); if (!fam) { halt(); return; }
    const knew = from ? before[0]?.id : null, list: Beat[] = [], put = (...b: Beat[]) => list.push(...b);
    if (!from) put(["activity", 3000]);
    const there = n.emirate && !n.emirateIsMarket, told = there && !(from && readIntent(text, from).emirate);
    if (told && (from || !["kind", "emirate", "detail"].includes(next?.id ?? ""))) put(["jurisdiction", from ? 1500 : 3000, "map"], ["jurisdiction", 4400, "arrival"], ["jurisdiction", 3400]);
    else if (knew === "emirate") put(["jurisdiction", 1500, "map"], ["jurisdiction", 3600]);
    if (next?.id === "visas") put(["licence", 2600], ["approvals", 3000]);
    if (!next) { if (!from || (n.visas !== null && knew !== "visas" && knew !== "remote")) put(["licence", 2600], ["approvals", 3000]); put(["visas", 3200], ["cost", 2600]); }
    tour(list);
  };
  const begin = (t: string) => { const text = t.trim(); if (text.length < 2) return; input.current?.blur(); setPlaceKey(null); setDraft(text); setNaming(false); setEcho(null); setJ({ text, answers: {}, past: [] }); travel(null, {}, text); };
  const answer = (id: StepId, a: Answers, e: Echo | null = null) => { setEcho(e); const next = { ...j.answers, ...a }; setPlaceKey(null); setJ({ ...j, answers: next, past: [...j.past, { id, answers: j.answers }] }); travel(j.answers, next, j.text); };
  const tell = (id: StepId, words: string) => { const w = words.trim(); if (!w) return; const x = readOwn(id, w, j.text, j.answers); answer(id, x.set, { said: w, heard: x.heard, link: x.link }); };
  const remark = (words: string) => { const w = words.trim(); if (!w) return; const x = readRemark(w, j.answers); setEcho({ said: w, heard: x.heard }); if (x.set.emirate) setPlaceKey(null); setJ({ ...j, answers: { ...j.answers, ...x.set } }); };
  const back = () => { halt(); setPicked(null); setEcho(null); if (j.past.length) setJ({ ...j, answers: j.past[j.past.length - 1].answers, past: j.past.slice(0, -1) }); else again(true); };
  const again = (keep = false) => { halt(); setPicked(null); setEcho(null); setNaming(false); saveBrief(null); setJ(NEW); setPlaceKey(null); if (!keep) { setDraft(""); setBrand(NO_BRAND); } requestAnimationFrame(() => input.current?.focus({ preventScroll: true })); };
  /** Ask one thing again and keep every other answer. */
  const change = (id: StepId) => { halt(); setPicked(null); setEcho(null); const { [id]: _drop, ...rest } = j.answers as Record<string, unknown>; if (id === "emirate") { delete rest.zone; delete rest.between; } if (j.answers.own) rest.own = { ...j.answers.own, [id]: undefined }; setJ({ ...j, answers: rest as Answers, past: [...j.past, { id, answers: j.answers }] }); };
  const visit = (s: StageId) => { halt(); setPicked(s); if (s !== "launch") setNaming(false); };

  // Screen readers and keyboards follow the conversation; the page itself does not jump.
  const stepKey = `${phase}-${step?.id ?? ""}`, firstKey = React.useRef(true);
  React.useEffect(() => { if (firstKey.current) { firstKey.current = false; return; } if (phase === "open") return; heading.current?.focus({ preventScroll: true }); const top = root.current?.getBoundingClientRect().top ?? 0; if (Math.abs(top) > 4) scrollBy({ top, behavior: calm() ? "auto" : "smooth" }); }, [stepKey, phase]);

  /* The live district is fetched when the browser is idle; until then, and where it cannot run, a picture of it stands in. */
  React.useEffect(() => {
    if (mode !== "still") return; const start = () => setMode(canDraw() && !slowNet() ? "3d" : "flat");
    if (started || draft || document.readyState === "complete") { const t = window.setTimeout(start, 60); return () => clearTimeout(t); }
    // The first picture comes before the live district, also on a slow connection.
    let t = 0; const go = () => { t = window.setTimeout(start, 60); }; addEventListener("load", go, { once: true }); return () => { removeEventListener("load", go); clearTimeout(t); };
  }, [mode, started, draft]);
  const pick = React.useRef((_: string) => {}); pick.current = (e) => { if (step?.id === "emirate" && !beat) answer("emirate", { emirate: e as Answers["emirate"] }); };
  React.useEffect(() => {
    if (mode !== "3d") return; let gone = false; const fail = () => { if (!gone) { setReady(false); setMode("flat"); } };
    Promise.all([import("./stage"), logoFonts()]).then(([{ createStage }]) => {
      if (gone || !canvas.current || !root.current) return;
      const s = createStage(canvas.current, root.current, { base: BASE, small: innerWidth < 768, calm: calm(), onReady: () => !gone && setReady(true), onFail: fail, onEmirate: (e) => pick.current(e), labels: () => labels.current });
      if (!s) { fail(); return; } stage.current = s; if (import.meta.env.DEV || import.meta.env.MODE === "preview") (window as unknown as { __stage: Stage }).__stage = s; sync.current();
    }).catch(fail);
    return () => { gone = true; stage.current?.dispose(); stage.current = null; };
  }, [mode]);
  // The picture stays under the live district until that has faded in completely.
  React.useEffect(() => { if (!ready) { setCovered(false); return; } const t = window.setTimeout(() => setCovered(true), 1500); return () => clearTimeout(t); }, [ready]);
  const shown = React.useDeferredValue(brand), scene: Scene = { business: family ?? guess, at: family ? at : null, map, arrival: arrival && !!emirate, where: slugOf(emirate ?? "Dubai"), emirate: chosen ?? (beat?.[2] ? emirate : null), pins: map && place && knowsPlace ? places.map((p) => p.key) : [], team: i.visas ?? 0, brand: family && shown.name.trim() ? { ...shown, name: shown.name.trim() } : null, plan: phase === "plan" };
  const sceneKey = JSON.stringify(scene), sync = React.useRef(() => {});
  sync.current = () => { const a = canvas.current?.getBoundingClientRect(), b = room.current?.getBoundingClientRect(); if (!stage.current || !a || !b) return; if (b.width > 40 && b.height > 40) stage.current.safe({ x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height }); stage.current.set(scene); };
  React.useEffect(() => { sync.current(); }, [sceneKey, mode]);
  React.useEffect(() => { const ro = new ResizeObserver(() => sync.current()); if (room.current) ro.observe(room.current); if (root.current) ro.observe(root.current); return () => ro.disconnect(); }, []);

  const label = i.label || i.reserved || (j.text.length > 40 ? `${j.text.slice(0, 40)}…` : j.text), tag = (key: string) => (el: HTMLElement | null) => { if (el) labels.current.set(key, el); else labels.current.delete(key); };
  /** How far the formation is known. */
  const open = new Set(steps.map((q) => q.id)), settled = !!facts && !(["kind", "emirate", "detail", "market", "office"] as StepId[]).some((q) => open.has(q));
  const known: Record<StageId, string | null> = { activity: family || i.kind === null ? label : null, jurisdiction: settled && facts ? (facts.place.type === "mainland" ? `${facts.where.value} Mainland` : facts.place.name) : chosen, licence: settled && facts ? facts.licence.value : null, approvals: settled && facts ? facts.approvals.value : null, visas: i.visas !== null && facts ? facts.visas.value : null, cost: facts && phase === "plan" ? facts.cost.value : null, launch: null };
  /** A tick is only for what an authority's list, our price list or the visitor has settled. */
  const sure = (s: StageId) => !facts ? s === "visas" && i.visas !== null : s !== "launch" && certain(s === "jurisdiction" ? facts.where.basis : facts[s].basis);
  return (
    <section ref={root} className="sim" data-phase={phase} data-mode={mode} data-live={ready || undefined} data-map={map || undefined} data-at={family ? at : undefined} aria-label="Company formation simulator">
      <div className="sim-ground" aria-hidden={!map || undefined}>
        {mode !== "3d" || !covered ? <Illustration family={family} evening={phase === "plan" && at === "launch"} where={slugOf(emirate ?? "Dubai")} arrival={arrival && !!emirate} map={map && mode === "flat"} emirate={emirate} onEmirate={(e) => pick.current(e)} base={BASE} flat={mode === "flat"} /> : null}
        {mode === "3d" && <canvas ref={canvas} className="sim-canvas" />}
        {mode === "3d" && <div className="sim-labels">
          {EMIRATES.map((e) => <button key={e} type="button" tabIndex={-1} ref={tag(e)} data-on={emirate === e || undefined} data-e={e} onClick={() => pick.current(e)}><span>{e}</span></button>)}
          {knowsPlace && facts?.approvals.bodies.map((b, k) => <span key={b} ref={tag(`@${k}`)} className="sim-tag"><i /><b>{b.replace(/ \(.*$/, "")}</b></span>)}
        </div>}
      </div>

      <div className="sim-ui">
        <div className="sim-words"><h1>Your business. <span>Built in the UAE.</span></h1><p>Describe it. See the activity, the jurisdiction, the licence, the visas and the cost of your UAE company.</p></div>
        {phase !== "open" && family && <Rail at={at} known={known} sure={sure} open={phase === "plan"} onPick={visit} />}
        <div ref={room} className="sim-room" />

        {phase === "open" && (
          <div className="sim-dock sim-start">
            {/* Pressed before the page has finished loading, the browser sends the words to the setup finder by itself. */}
            <form action="/calculator" onSubmit={(e) => { e.preventDefault(); begin(draft); }} className="sim-glass sim-field" data-glass="3.2,0.34">
              <label htmlFor="sim-idea" className="sr-only">What business do you want to build?</label>
              <input ref={input} id="sim-idea" name="q" maxLength={500} autoComplete="off" enterKeyHint="go" placeholder="What business do you want to build?" value={draft} onChange={(e) => setDraft(e.target.value)} />
              <button type="submit" className="sim-go" aria-label="Start"><span>Start</span><ArrowRight aria-hidden /></button>
            </form>
            <div className="sim-examples" role="group" aria-label="Examples">{EXAMPLES.map(([t, q, Icon]) => <button key={t} type="button" onClick={() => begin(q)}><Icon aria-hidden />{t}</button>)}</div>
            <p className="sim-offer"><a href="/pricing">Company licence from <strong>{aed(LICENCE_FROM)}</strong></a><span>Professional website included</span><small>{CHEAPEST.name}, licence only, no visa</small></p>
          </div>
        )}

        {phase === "ask" && (
          <div className="sim-dock sim-ask sim-glass" data-glass="3.8,0.76">
            <div className="sim-ask-top">
              <button type="button" onClick={back} className="sim-round" aria-label="Back"><ArrowLeft aria-hidden /></button>
              <p>{family ? <>Forming your <strong>{label}</strong></> : <>“{label}”</>}</p>
            </div>
            <Heard echo={echo} />
            <h2 ref={heading} tabIndex={-1} key={step!.id + step!.ask}>{step!.ask}</h2>
            <p className="sim-why">{step!.why}</p>
            <div className="sim-chips" role="group" aria-label={step!.ask}>{step!.options.map((o) => <button key={o.label} type="button" onClick={() => answer(step!.id, o.set)}>{o.label}</button>)}</div>
            <OwnWords key={`own ${step!.id} ${step!.ask}`} step={step!} onTell={(w) => tell(step!.id, w)} />
            {step!.id === "emirate" && <a href="/atlas" className="sim-atlas">Compare them in the Business Atlas</a>}
          </div>
        )}

        {phase === "plan" && brief && (
          <div className="sim-plan sim-glass" data-glass="4,0.76" data-short={!facts || undefined}>
            <div className="sim-plan-head"><p>{!facts ? "A consultant checks this first" : "Your company formation plan"}</p><button type="button" onClick={() => again()} className="sim-again"><RotateCcw aria-hidden />Start again</button></div>
            <h2 ref={heading} tabIndex={-1}>{reserved ? i.reserved : !facts ? "Your business, in your words" : `${label} in ${facts.where.value}`}</h2>
            {reserved && <p className="sim-lead">This field has its own regulator. We do not name a jurisdiction or a price until a consultant has checked your exact activity with it.</p>}
            {!reserved && !facts && <><p className="sim-lead">We could not match this to a licensed activity, so we do not show an activity, a licence or a price as if it were certain. A consultant classifies it with the authority and sends you the answer in writing.</p>
              <dl className="sim-said">{([["Business", j.text], ...(brief.words ?? []), ["Place", brief.place], ["Workspace", brief.premises], ["Visas", brief.visas === null ? "" : String(brief.visas)]] as [string, string][]).filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></>}
            {facts && <div className="sim-price"><p>{facts.cost.quote ? <><small>From</small>{aed(facts.cost.quote.from)}</> : facts.cost.value}</p><span>{facts.cost.note}</span></div>}
            <div className="sim-actions"><a href="#quote" className="sim-cta">Get my quotation</a><a href={briefBooking(brief)} className="sim-cta sim-cta-2">Meet my consultant</a></div>
            {facts && places.length > 1 && (
              <div className="sim-places" role="radiogroup" aria-label="Where to license it">
                {places.map((p) => <button key={p.key} type="button" role="radio" aria-checked={p === place} onClick={() => setPlaceKey(p.key)}><strong>{p.name}</strong><span>{est.priceAt(p.key) ? `From ${aed(est.priceAt(p.key)!.from)}` : "By quotation"}</span></button>)}
              </div>
            )}
            {facts && <Steps facts={facts} at={at} onPick={visit} change={(id) => (id in j.answers || j.answers.own?.[id] ? () => change(id) : undefined)}>
              <NamePart brand={brand} setBrand={setBrand} family={family!} open={naming} setOpen={(on) => { setNaming(on); if (on) { halt(); setPicked("launch"); } }} />
            </Steps>}
            <Remark onTell={remark} echo={echo} />
            <p className="sim-small">{facts ? "Prices are confirmed starting points. The authority decides every activity, name and approval. " : ""}<a href={briefWhatsApp(brief)} data-own target="_blank" rel="noopener noreferrer">Send this on WhatsApp</a></p>
          </div>
        )}
        {phase !== "open" && <p className="sr-only" aria-live="polite">{family ? `The scene shows a ${FAMILY_NAME[family]}${emirate ? ` for ${emirate}` : ""}.` : ""}</p>}
      </div>
    </section>
  );
}

/** The seven stages of the formation. In the plan they also lead the camera. */
function Rail({ at, known, sure, open, onPick }: { at: StageId; known: Record<StageId, string | null>; sure: (s: StageId) => boolean; open: boolean; onPick: (s: StageId) => void }) {
  const row = React.useRef<HTMLOListElement>(null), n = index(at);
  React.useEffect(() => { const el = row.current, on = el?.children[n] as HTMLElement | undefined; if (el && on) el.scrollTo({ left: on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2, behavior: calm() ? "auto" : "smooth" }); }, [n]);
  return (
    <nav className="sim-rail sim-glass" data-glass="3.2,0.66" aria-label="Steps of the company formation">
      <ol ref={row}>{STAGES.map(([id, t], k) => { const v = known[id], held = open && !!v && !sure(id), done = !!v && k !== n && sure(id), inside = <><i aria-hidden>{done ? <Check /> : k + 1}</i><span>{t}</span><b>{held ? (id === "cost" ? "To be quoted" : "To confirm") : v ?? (id === "launch" ? (open ? "Next steps" : "") : k === n ? "Now" : "")}</b></>;
        return <li key={id} data-on={k === n || undefined} data-done={done || undefined} data-held={held || undefined} aria-current={k === n ? "step" : undefined}>{open ? <button type="button" onClick={() => onPick(id)}>{inside}</button> : <div>{inside}</div>}</li>; })}</ol>
    </nav>
  );
}

const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const NEXT = ["You send your passport copy and sign the papers.", "We file, follow every approval and collect the licence.", "Visas, tax registration and the bank file follow."];
/** What we made of the last typed answer. */
function Heard({ echo }: { echo: Echo | null }) {
  return echo ? <p className="sim-heard" role="status">{echo.heard ? <>We read “{echo.said}” as <strong>{echo.heard}</strong>.</> : <>“{echo.said}” goes to your consultant exactly as you wrote it.</>}{echo.link && <> <a href={echo.link.href}>{echo.link.label}</a></>}</p> : null;
}
/** Every question can be answered in the visitor's own words. */
function OwnWords({ step, onTell }: { step: Step; onTell: (words: string) => void }) {
  const [words, setWords] = React.useState("");
  return (
    <form className="sim-own" onSubmit={(e) => { e.preventDefault(); onTell(words); }}>
      <label htmlFor="sim-own">Other: describe it in your own words</label>
      <div className="sim-own-field"><input id="sim-own" value={words} maxLength={300} autoComplete="off" enterKeyHint="send" placeholder={step.hint} onChange={(e) => setWords(e.target.value)} /><button type="submit" disabled={!words.trim()} aria-label="Send this answer"><ArrowRight aria-hidden /></button></div>
    </form>
  );
}
function Remark({ onTell, echo }: { onTell: (words: string) => void; echo: Echo | null }) {
  const [words, setWords] = React.useState(""), [sent, setSent] = React.useState(false);
  return (
    <form className="sim-own" onSubmit={(e) => { e.preventDefault(); if (!words.trim()) return; onTell(words); setWords(""); setSent(true); }}>
      <label htmlFor="sim-remark">Anything to add or change?</label>
      <div className="sim-own-field"><input id="sim-remark" value={words} maxLength={400} autoComplete="off" enterKeyHint="send" placeholder="For example: 4 visas, and we open in May" onChange={(e) => setWords(e.target.value)} /><button type="submit" disabled={!words.trim()} aria-label="Add this to my plan"><ArrowRight aria-hidden /></button></div>
      {sent && <Heard echo={echo} />}
    </form>
  );
}

/** One stage at a time, so that the plan never needs a scroll bar of its own. */
function Steps({ facts, at, onPick, change, children }: { facts: PlanFacts; at: StageId; onPick: (s: StageId) => void; change: (id: StepId) => (() => void) | undefined; children: React.ReactNode }) {
  const f: Record<StageId, [Omit<Fact, "basis"> & { basis?: Fact["basis"] }, StepId?]> = {
    activity: [facts.activity], jurisdiction: [{ ...facts.where, value: facts.place.name, note: facts.place.type === "mainland" ? `${facts.where.value}, mainland` : `${facts.where.value}, free zone` }, "emirate"], licence: [facts.licence, "office"], approvals: [facts.approvals], visas: [facts.visas, "visas"],
    cost: [{ basis: facts.cost.basis, value: facts.cost.value, note: facts.cost.note, more: [...facts.cost.includes, ...(facts.cost.more ?? [])] }], launch: [{ value: "What happens next", note: "", more: NEXT }],
  };
  return (
    <div className="sim-steps">
      {STAGES.map(([id, t]) => { const [x, q] = f[id], again = q && change(q), on = id === at, more = x.more ?? [];
        return (
          <section key={id} data-on={on || undefined}>
            <h3><button type="button" aria-expanded={on} onClick={() => onPick(id)}><span>{t}</span><b>{id === "launch" ? "Next steps" : x.value}</b>{x.basis && <em data-sure={certain(x.basis) || undefined}>{certain(x.basis) ? <><Check aria-hidden /><span className="sr-only">Settled</span></> : x.basis === "quote" ? "To quote" : "To confirm"}</em>}<ChevronDown aria-hidden /></button></h3>
            <div className="sim-step" hidden={!on}>
              {x.basis && <p className="sim-basis" data-sure={certain(x.basis) || undefined}>{certain(x.basis) ? <Check aria-hidden /> : <i aria-hidden />}{BASIS[x.basis]}</p>}
              <p className="sim-fact"><strong>{x.value}</strong>{x.note && <span>{x.note}</span>}</p>
              {more.length > 0 && <ul>{more.slice(0, id === "cost" ? 9 : 4).map((m, n) => <li key={m} data-tick={(id === "cost" && n < facts.cost.includes.length) || undefined}>{id === "cost" && n < facts.cost.includes.length && <Check aria-hidden />}{id === "launch" && <i aria-hidden>{n + 1}</i>}{m}</li>)}</ul>}
              {x.source && <p className="sim-source">Read from <a href={x.source.href} target="_blank" rel="noopener noreferrer nofollow">{x.source.label}</a>, checked on {day(x.source.read)}</p>}
              {!x.source && x.ask && x.basis === "confirm" && id !== "jurisdiction" && <p className="sim-source">To be confirmed with <a href={x.ask.href} target="_blank" rel="noopener noreferrer nofollow">{x.ask.label}</a></p>}
              {id === "launch" && children}
              {again && <button type="button" onClick={again} className="sim-change">Change<span className="sr-only"> {t.toLowerCase()}</span></button>}
            </div>
          </section>
        ); })}
    </div>
  );
}

/** Optional, and last: a working name and a first logo for the sign. */
function NamePart({ brand, setBrand, family, open, setOpen }: { brand: Brand; setBrand: React.Dispatch<React.SetStateAction<Brand>>; family: Family; open: boolean; setOpen: (on: boolean) => void }) {
  const name = brand.name.trim(), field = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => { if (open) field.current?.focus({ preventScroll: true }); }, [open]);
  const save = () => drawLogo({ ...brand, name }, family, 640, brand.color === 0 ? "#10162B" : undefined).toBlob((b) => { if (!b) return; const a = document.createElement("a"), u = URL.createObjectURL(b); a.href = u; a.download = `${name.replace(/[\\/:*?"<>|]+/g, " ").trim() || "logo"} logo.png`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); });
  if (!open) return name ? <div className="sim-named"><Logo brand={{ ...brand, name }} family={family} /><p><button type="button" onClick={() => setOpen(true)}>Change name</button><button type="button" onClick={save}><Download aria-hidden />Save the logo</button></p><small>A proposal. The authority checks that the name is free and allowed.</small></div> : <button type="button" className="sim-addname" onClick={() => setOpen(true)}>Add a company name and logo <span>Optional</span></button>;
  return (
    <form className="sim-name" onSubmit={(e) => { e.preventDefault(); setBrand((b) => ({ ...b, name: b.name.trim() })); setOpen(false); }}>
      <label htmlFor="sim-name">Company name <span>Optional</span></label>
      <div className="sim-name-field"><input ref={field} id="sim-name" value={brand.name} maxLength={32} autoComplete="off" autoCapitalize="words" spellCheck={false} enterKeyHint="done" onChange={(e) => setBrand((b) => ({ ...b, name: e.target.value }))} /><button type="submit">Done</button></div>
      {name && <div className="sim-logos">
        <div role="radiogroup" aria-label="Logo">{LOGO_STYLES.map((s, k) => <button key={s} type="button" role="radio" aria-checked={brand.style === k} aria-label={s} onClick={() => setBrand((b) => ({ ...b, style: k }))}><Logo brand={{ ...brand, name, style: k }} family={family} /></button>)}</div>
        <div role="radiogroup" aria-label="Colour" className="sim-inks">{LOGO_COLORS.map(([n, c], k) => <button key={n} type="button" role="radio" aria-checked={brand.color === k} aria-label={n} onClick={() => setBrand((b) => ({ ...b, color: k }))}><i style={{ background: c }} /></button>)}</div>
      </div>}
    </form>
  );
}
