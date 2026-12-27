// The opening of the homepage: describe a business and watch it being built on a lit platform in a miniature UAE.
// The model shows the kind of business; every recommendation, activity, approval and price comes from the same rules
// and data as the setup finder and the price page (src/lib/simulator.ts).
import * as React from "react";
import { ArrowLeft, ArrowRight, Check, ChevronDown, Download, RotateCcw } from "lucide-react";
import { EMIRATES } from "@/data";
import { aed } from "@/data/packages";
import { officialMatches } from "@/lib/calculator";
import { briefBooking, briefFrom, briefWhatsApp, loadBrief, saveBrief, type Brand } from "@/lib/brief";
import { estimateFor } from "@/lib/estimate";
import { readIntent, type Answers } from "@/lib/intent";
import { FAMILY_NAME, factsFor, familyOf, stepsFor, tagsOf, type Fact, type Family, type StepId } from "@/lib/simulator";
import { drawLogo, logoFonts, LOGO_COLORS, LOGO_STYLES } from "./artwork";
import type { Scene, Stage } from "./stage";
import { Illustration } from "./Illustration";
import { Logo } from "./Logo";
import "./simulator.css";

const EXAMPLES: [string, string][] = [["Restaurant", "Restaurant"], ["Salon", "Beauty salon"], ["Software company", "Software development company"], ["Trading company", "Trading company"]];
const BASE = import.meta.env.BASE_URL;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const canDraw = () => { try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; } };
interface Journey { text: string; answers: Answers; past: { id: StepId | "name"; answers: Answers }[]; /** The name question was answered or skipped. */ named: boolean }
const NEW: Journey = { text: "", answers: {}, past: [], named: false };
const NO_BRAND: Brand = { name: "", style: 0, color: 0 };

export function BusinessSimulator() {
  const [draft, setDraft] = React.useState("");
  const [j, setJ] = React.useState<Journey>(NEW);
  const [brand, setBrand] = React.useState<Brand>(NO_BRAND);
  const [placeKey, setPlaceKey] = React.useState<string | null>(null);
  const [mode, setMode] = React.useState<"still" | "3d" | "flat">("still");
  const [ready, setReady] = React.useState(false);
  const [mapReady, setMapReady] = React.useState(false); // the building is seen before the map takes its place
  const [landing, setLanding] = React.useState(false);   // the map stays while the business comes down on the chosen emirate
  const root = React.useRef<HTMLElement>(null), canvas = React.useRef<HTMLCanvasElement>(null), room = React.useRef<HTMLDivElement>(null), stage = React.useRef<Stage | null>(null), labels = React.useRef(new Map<string, HTMLElement>()), heading = React.useRef<HTMLHeadingElement>(null), input = React.useRef<HTMLInputElement>(null);

  const started = j.text !== "";
  const i = React.useMemo(() => readIntent(j.text, j.answers), [j.text, j.answers]);
  const est = React.useMemo(() => estimateFor(i), [i]);
  const steps = React.useMemo(() => (started ? stepsFor(i, j.answers) : []), [started, i, j.answers]);
  const family = started ? familyOf(i) : null, naming = !!family && !j.named && steps[0]?.id !== "kind" && !(i.reserved && i.confidence === "low"), step = naming ? undefined : steps[0];
  const reserved = started && !!i.reserved && i.confidence === "low";
  const phase: "open" | "ask" | "plan" = !started ? "open" : step || naming ? "ask" : "plan";
  const places = React.useMemo(() => (started && !reserved && i.kind && i.confidence !== "low" ? est.rec.shortlist.slice(0, 3) : []), [started, reserved, i, est]);
  const place = places.find((p) => p.key === placeKey) ?? places[0] ?? null;
  const facts = React.useMemo(() => (place ? factsFor(i, est, place) : null), [i, est, place]);
  const emirate = i.emirate && !i.emirateIsMarket ? i.emirate : null;
  const knowsPlace = !!emirate || i.anyEmirate;
  const map = (landing || (step?.id === "emirate" && mapReady)) && phase !== "open";
  const typed = React.useDeferredValue(draft);
  const guess = React.useMemo(() => (started || typed.trim().length < 4 ? null : familyOf(readIntent(typed))), [typed, started]);

  /* Answers go with the visitor to the quotation form, WhatsApp, the finder and the booking page. */
  const brief = React.useMemo(() => {
    if (!started) return null;
    const a = place ? officialMatches(place.key, i.kind ?? "", i.detail)?.[0] : null, q = place ? est.priceAt(place.key) : null;
    return briefFrom(i, j.answers, { options: place ? [place.name, ...places.filter((p) => p !== place).map((p) => p.name)] : [], activity: phase === "plan" && a ? `${a.c ? `${a.c} ` : ""}${a.n}` : "", price: phase === "plan" && place && q ? `${place.name}, from ${aed(q.from)}` : "", brand: j.named ? { ...brand, name: brand.name.trim() } : undefined });
  }, [started, i, j.answers, j.named, brand, place, places, est, phase]);
  React.useEffect(() => { if (brief) saveBrief(brief); }, [brief]);
  React.useEffect(() => { const b = loadBrief(); if (b?.text) { setDraft(b.text); if (b.brand) setBrand(b.brand); setJ({ text: b.text, answers: b.answers, past: [], named: !!b.brand }); } }, []);

  const begin = (t: string) => { const text = t.trim(); if (text.length < 2) return; input.current?.blur(); setMapReady(false); setLanding(false); setPlaceKey(null); setDraft(text); setJ({ text, answers: {}, past: [], named: false }); };
  const nameIt = (name: string) => { setBrand((b) => ({ ...b, name: name.trim() })); setJ((x) => ({ ...x, named: true, past: [...x.past, { id: "name", answers: x.answers }] })); };
  const rename = () => setJ((x) => ({ ...x, named: false }));
  const answer = (id: StepId, a: Answers) => {
    if (a.emirate && a.emirate !== "any" && !calm()) { setLanding(true); window.setTimeout(() => setLanding(false), 1900); }
    setPlaceKey(null); setJ((x) => ({ ...x, answers: { ...x.answers, ...a }, past: [...x.past, { id, answers: x.answers }] }));
  };
  const back = () => { setLanding(false); if (j.past.length) setJ((x) => ({ ...x, answers: x.past[x.past.length - 1].answers, named: x.named && x.past[x.past.length - 1].id !== "name", past: x.past.slice(0, -1) })); else again(true); };
  const again = (keep = false) => { saveBrief(null); setJ(NEW); if (!keep) setBrand(NO_BRAND); setPlaceKey(null); setMapReady(false); if (!keep) setDraft(""); requestAnimationFrame(() => input.current?.focus({ preventScroll: true })); };
  /** Ask one thing again and keep every other answer. */
  const change = (id: StepId) => setJ((x) => { const { [id]: _drop, ...rest } = x.answers as Record<string, unknown>; return { ...x, answers: rest as Answers, past: [...x.past, { id, answers: x.answers }] }; });
  const changeable = (id: StepId) => id in j.answers;

  React.useEffect(() => { if (step?.id !== "emirate" || !family) { setMapReady(step?.id === "emirate"); return; } if (mapReady || calm()) { setMapReady(true); return; } const t = window.setTimeout(() => setMapReady(true), 4200); return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step?.id, family]);
  // Screen readers and keyboards follow the conversation; the page itself does not jump.
  const stepKey = `${phase}-${naming ? "name" : step?.id ?? ""}`, firstKey = React.useRef(true);
  React.useEffect(() => { if (firstKey.current) { firstKey.current = false; return; } if (phase === "open") return; heading.current?.focus({ preventScroll: true }); const top = root.current?.getBoundingClientRect().top ?? 0; if (Math.abs(top) > 4) scrollBy({ top, behavior: calm() ? "auto" : "smooth" }); }, [stepKey, phase]);

  /* The studio is fetched when the browser is idle; until then, and where it cannot run, a drawn view stands in. */
  React.useEffect(() => {
    if (mode !== "still") return;
    const save = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData, start = () => setMode(canDraw() && !save ? "3d" : "flat");
    if (started || draft) { start(); return; }
    const t = window.setTimeout(start, document.readyState === "complete" ? 60 : 700); return () => clearTimeout(t);
  }, [mode, started, draft]);
  const pick = React.useRef((_: string) => {}); pick.current = (e) => { if (step?.id === "emirate") answer("emirate", { emirate: e as Answers["emirate"] }); };
  React.useEffect(() => {
    if (mode !== "3d") return; let gone = false;
    const fail = () => { if (!gone) { setReady(false); setMode("flat"); } };
    Promise.all([import("./stage"), logoFonts()]).then(([m]) => m).then(({ createStage }) => {
      if (gone || !canvas.current || !root.current) return;
      const s = createStage(canvas.current, root.current, { base: BASE, small: innerWidth < 768, calm: calm(), onReady: () => !gone && setReady(true), onFail: fail, onEmirate: (e) => pick.current(e), labels: () => labels.current });
      if (!s) { fail(); return; } stage.current = s; if (import.meta.env.DEV || import.meta.env.MODE === "preview") (window as unknown as { __stage: Stage }).__stage = s; sync.current();
    }).catch(fail);
    return () => { gone = true; stage.current?.dispose(); stage.current = null; };
  }, [mode]);
  const shown = React.useDeferredValue(brand), left = steps.length + (naming ? 1 : 0);
  const asked = j.past.length, layer = phase === "open" ? -1 : phase === "plan" ? 3 : naming ? 1 : asked / Math.max(1, asked + left) >= 0.4 ? 2 : 1;
  const scene: Scene = { room: family ?? guess, layer: family ? layer : -1, tags: tagsOf(i), map, emirate, pins: map && place && knowsPlace ? places.map((p) => p.key) : [], view: phase === "plan" ? "plan" : phase === "ask" ? "build" : "open", brand: family && shown.name.trim() ? { ...shown, name: shown.name.trim() } : null };
  const sceneKey = JSON.stringify(scene), sync = React.useRef(() => {});
  sync.current = () => { const a = canvas.current?.getBoundingClientRect(), b = room.current?.getBoundingClientRect(); if (!stage.current || !a || !b) return; if (b.width > 40 && b.height > 40) stage.current.safe({ x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height }); stage.current.set(scene); };
  React.useEffect(() => { sync.current(); }, [sceneKey, mode]);
  React.useEffect(() => { const ro = new ResizeObserver(() => sync.current()); if (room.current) ro.observe(room.current); if (root.current) ro.observe(root.current); return () => ro.disconnect(); }, []);

  const label = i.label || i.reserved || (j.text.length > 40 ? `${j.text.slice(0, 40)}…` : j.text);
  return (
    <section ref={root} className="sim" data-phase={phase} data-mode={mode} data-live={ready || undefined} data-map={map || undefined} aria-label="Business simulator">
      <div className="sim-ground" aria-hidden={!map || undefined}>
        {mode !== "3d" || !ready ? <Illustration family={family ?? null} done={phase === "plan"} map={map && mode === "flat"} emirate={emirate} onEmirate={(e) => pick.current(e)} base={BASE} flat={mode === "flat"} phase={phase} brand={scene.brand} /> : null}
        {mode === "3d" && <canvas ref={canvas} className="sim-canvas" />}
        {mode === "3d" && <div className="sim-labels">{EMIRATES.map((e) => <button key={e} type="button" tabIndex={-1} ref={(el) => { if (el) labels.current.set(e, el); else labels.current.delete(e); }} data-on={emirate === e || undefined} data-e={e} onClick={() => pick.current(e)}><span>{e}</span></button>)}</div>}
      </div>

      <div className="sim-ui">
        <div className="sim-words">
          <h1>Imagine it. <span>Build it.</span> <span>Open it.</span></h1>
          <p>Tell us your business idea. Watch your UAE company take shape.</p>
        </div>
        <div ref={room} className="sim-room" />

        {phase === "open" && (
          <div className="sim-dock sim-start">
            {/* Pressed before the page has finished loading, the browser sends the words to the setup finder by itself. */}
            <form action="/calculator" onSubmit={(e) => { e.preventDefault(); begin(draft); }} className="sim-glass sim-field" data-glass="3.4,0.30">
              <label htmlFor="sim-idea" className="sr-only">What business do you want to build?</label>
              <input ref={input} id="sim-idea" name="q" maxLength={500} autoComplete="off" enterKeyHint="go" placeholder="What business do you want to build?" value={draft} onChange={(e) => setDraft(e.target.value)} />
              <button type="submit" className="sim-go" aria-label="Build it"><span>Build it</span><ArrowRight aria-hidden /></button>
            </form>
            <div className="sim-examples" role="group" aria-label="Examples">{EXAMPLES.map(([t, q]) => <button key={t} type="button" onClick={() => begin(q)}>{t}</button>)}</div>
          </div>
        )}

        {phase === "ask" && (
          <>
            {facts && <Panels facts={facts} show={{ place: knowsPlace, visas: i.visas !== null, cost: knowsPlace && i.visas !== null }} label={label} />}
            <div className="sim-dock sim-ask sim-glass" data-glass="4,0.56">
              <div className="sim-ask-top">
                <button type="button" onClick={back} className="sim-round" aria-label="Back"><ArrowLeft aria-hidden /></button>
                <p>{family ? <><span className="sim-wide">Building your </span><strong>{label}</strong></> : <>“{label}”</>}</p>
                <Progress done={asked} of={asked + left} />
              </div>
              {naming && <NameStep brand={brand} setBrand={setBrand} family={family!} heading={heading} onDone={nameIt} />}
              {step && <>
              <h2 ref={heading} tabIndex={-1} key={step!.id}>{step!.ask}</h2>
              <p className="sim-why">{step!.why}</p>
              <div className="sim-chips" role="group" aria-label={step!.ask}>{step!.options.map((o) => <button key={o.label} type="button" onClick={() => answer(step!.id, o.set)}>{o.label}</button>)}</div>
              {step!.id === "emirate" && <a href="/atlas" className="sim-atlas">Compare them in the Business Atlas</a>}
              </>}
            </div>
          </>
        )}

        {phase === "plan" && brief && (
          <div className="sim-plan sim-glass" data-glass="4.2,0.50" data-short={reserved || undefined}>
            <div className="sim-plan-in">
              <div className="sim-plan-head"><p>{reserved ? "A consultant checks this first" : "Your business plan"}</p><button type="button" onClick={() => again()} className="sim-again"><RotateCcw aria-hidden />Start again</button></div>
              <h2 ref={heading} tabIndex={-1}>{reserved ? i.reserved : brand.name.trim() || `${label}${facts ? ` in ${facts.where.value}` : ""}`}</h2>
              {!reserved && brand.name.trim() && <p className="sim-of">{label}{facts ? ` in ${facts.where.value}` : ""}</p>}
              {reserved && <p className="sim-lead">This field has its own regulator. We do not name a jurisdiction or a price until a consultant has checked your exact activity with it.</p>}
              {facts && (
                <div className="sim-price"><p>{facts.cost.quote ? <><small>From</small>{aed(facts.cost.quote.from)}</> : facts.cost.value}</p><span>{facts.cost.note}</span></div>
              )}
              <div className="sim-actions">
                <a href="#quote" className="sim-cta">Get my quotation</a>
                <a href={briefBooking(brief)} className="sim-cta sim-cta-2">Meet my consultant</a>
              </div>
              {facts && places.length > 1 && (
                <div className="sim-places" role="radiogroup" aria-label="Where to license it">
                  {places.map((p) => <button key={p.key} type="button" role="radio" aria-checked={p === place} onClick={() => setPlaceKey(p.key)}><strong>{p.name}</strong><span>{est.priceAt(p.key) ? `From ${aed(est.priceAt(p.key)!.from)}` : "By quotation"}</span></button>)}
                </div>
              )}
              {facts && (
                <dl className="sim-facts">
                  <NameRow brand={brand} family={family!} onChange={rename} />
                  <Row t="Where" f={facts.where} onChange={changeable("emirate") ? () => change("emirate") : undefined} />
                  <Row t="Activity" f={facts.activity} />
                  <Row t="Licence" f={facts.licence} />
                  <Row t="Visas" f={facts.visas} onChange={changeable("visas") ? () => change("visas") : undefined} />
                  {facts.cost.quote && <Row t="Cost" f={{ value: facts.cost.value, note: facts.cost.includes.length ? `${facts.cost.includes.length} items included` : facts.cost.note, more: [...facts.cost.includes, ...(facts.cost.more ?? [])] }} ticks={facts.cost.includes.length} />}
                </dl>
              )}
              <p className="sim-small">{facts ? "Starting points from our confirmed prices and the authorities' published lists. The authority decides every approval. " : ""}<a href={briefWhatsApp(brief)} data-own target="_blank" rel="noopener noreferrer">Send this on WhatsApp</a></p>
            </div>
          </div>
        )}
        {phase !== "open" && <p className="sr-only" aria-live="polite">{family ? `The model shows a ${FAMILY_NAME[family]}${emirate ? ` in ${emirate}` : ""}.` : ""}</p>}
      </div>
    </section>
  );
}

/** The name and a first logo, both visible on the model while they are being chosen. */
function NameStep({ brand, setBrand, family, heading, onDone }: { brand: Brand; setBrand: React.Dispatch<React.SetStateAction<Brand>>; family: Family; heading: React.RefObject<HTMLHeadingElement | null>; onDone: (name: string) => void }) {
  const ok = brand.name.trim().length > 0;
  return (
    <form className="sim-name" onSubmit={(e) => { e.preventDefault(); if (ok) onDone(brand.name); }}>
      <h2 ref={heading} tabIndex={-1}><label htmlFor="sim-name">What will you call it?</label></h2>
      <p className="sim-why">We put it on your {FAMILY_NAME[family]} with a first logo. You can change it later.</p>
      <div className="sim-name-field">
        <input id="sim-name" value={brand.name} maxLength={32} autoComplete="off" autoCapitalize="words" spellCheck={false} enterKeyHint="done" placeholder="Company name" onChange={(e) => setBrand((b) => ({ ...b, name: e.target.value }))} />
        {ok ? <button type="submit" className="sim-go" aria-label="Use this name"><span>Use this name</span><ArrowRight aria-hidden /></button> : <button type="button" className="sim-skip" onClick={() => onDone("")}>No name yet</button>}
      </div>
      {ok && (
        <div className="sim-logos">
          <div role="radiogroup" aria-label="Logo">{LOGO_STYLES.map((s, k) => <button key={s} type="button" role="radio" aria-checked={brand.style === k} aria-label={s} onClick={() => setBrand((b) => ({ ...b, style: k }))}><Logo brand={{ ...brand, style: k }} family={family} /></button>)}</div>
          <div role="radiogroup" aria-label="Colour" className="sim-inks">{LOGO_COLORS.map(([n, c], k) => <button key={n} type="button" role="radio" aria-checked={brand.color === k} aria-label={n} onClick={() => setBrand((b) => ({ ...b, color: k }))}><i style={{ background: c }} /></button>)}</div>
        </div>
      )}
    </form>
  );
}

function NameRow({ brand, family, onChange }: { brand: Brand; family: Family; onChange: () => void }) {
  const name = brand.name.trim();
  const save = () => drawLogo({ ...brand, name }, family, 640, brand.color === 0 ? "#10162B" : undefined).toBlob((b) => { if (!b) return; const a = document.createElement("a"), u = URL.createObjectURL(b); a.href = u; a.download = `${name.replace(/[\\/:*?"<>|]+/g, " ").trim() || "logo"} logo.png`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); });
  return (
    <div className="sim-row">
      <dt>Name</dt>
      <dd>
        {name ? <div className="sim-logo"><Logo brand={{ ...brand, name }} family={family} /><span>Your proposed name. The authority checks that it is free and allowed.</span><button type="button" onClick={save}><Download aria-hidden />Save the logo</button></div> : <p><strong>Not chosen yet</strong><span>The authority checks every name before it is reserved</span></p>}
        <button type="button" onClick={onChange}>{name ? "Change" : "Add"}<span className="sr-only"> name</span></button>
      </dd>
    </div>
  );
}

function Progress({ done, of }: { done: number; of: number }) {
  return <span className="sim-progress" role="img" aria-label={`Question ${done + 1} of ${of}`}>{Array.from({ length: of }, (_, k) => <i key={k} data-on={k <= done || undefined} />)}</span>;
}

const approval = (x: string) => !/lease|desk|office/i.test(x);
/** Compact panels beside the model while it is being built. */
function Panels({ facts, show, label }: { facts: NonNullable<ReturnType<typeof factsFor>>; show: { place: boolean; visas: boolean; cost: boolean }; label: string }) {
  const p: [string, string, Fact, boolean][] = [["l", "Activity", { ...facts.activity, value: show.place ? facts.activity.value : label, note: show.place ? facts.activity.note : "Checked against the authority's list" }, true], ["l", "Licence", facts.licence, true], ["r", "Where", facts.where, show.place], ["r", "Visas", facts.visas, show.visas], ["r", "Cost", facts.cost, show.cost]];
  // On phones the panels are one row: the newest one comes into view by itself.
  const row = React.useRef<HTMLDivElement>(null), n = p.filter((x) => x[3]).length;
  React.useEffect(() => { const el = row.current; if (el && n > 2) el.scrollTo({ left: el.scrollWidth, behavior: calm() ? "auto" : "smooth" }); }, [n]);
  return (
    <div ref={row} className="sim-panels">
      {(["l", "r"] as const).map((side) => (
        <div key={side} className="sim-side" data-side={side}>
          {p.filter((x) => x[0] === side && x[3]).map(([, t, f]) => (
            <div key={t} className="sim-glass sim-panel" data-glass="3.2,0.34"><p>{t}</p><h3>{f.value}</h3><span>{f.note}</span>{t === "Licence" && show.place && f.more?.some(approval) && <ul>{f.more.filter(approval).slice(0, 3).map((x) => <li key={x}>{x.replace(/ \(.*$/, "")}</li>)}</ul>}</div>
          ))}
        </div>
      ))}
    </div>
  );
}

function Row({ t, f, onChange, ticks = 0 }: { t: string; f: Fact; onChange?: () => void; ticks?: number }) {
  const more = f.more ?? [];
  return (
    <div className="sim-row">
      <dt>{t}</dt>
      <dd>
        {more.length ? <details><summary><strong>{f.value}</strong><span>{f.note}</span><ChevronDown aria-hidden /></summary><ul>{more.map((m, k) => <li key={m} data-tick={k < ticks || undefined}>{k < ticks && <Check aria-hidden />}{m}</li>)}</ul></details> : <p><strong>{f.value}</strong><span>{f.note}</span></p>}
        {onChange && <button type="button" onClick={onChange}>Change<span className="sr-only"> {t.toLowerCase()}</span></button>}
      </dd>
    </div>
  );
}
