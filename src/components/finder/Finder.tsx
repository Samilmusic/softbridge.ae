// The setup finder: one question at a time, only the questions that matter for this business,
// then a reasoned result. Contact details are asked for at the end, never before the answer.
import * as React from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ArrowRight, Loader2, Check, Download, Pencil } from "lucide-react";
import { runCalculator, saveCalculation } from "@/lib/enquiry.functions";
import { CATEGORY_LABEL, formatAed, type CalcInput, type PricedShortlistItem } from "@/lib/calculator";
import { EMIRATES, INDUSTRY_GROUPS, MAINLAND, freeZoneBySlug, industryBySlug } from "@/data";
import { termFor } from "@/lib/activities";
import { approvalsFor } from "@/lib/approvals";
import { briefBooking, briefFrom, briefWhatsApp, loadBrief, saveBrief } from "@/lib/brief";
import { intentToInput, readIntent, type Answers, type Intent } from "@/lib/intent";
import { needsPremises, needsWorkshop, profileBySlug, tagsFor } from "@/lib/kinds";
import { FollowUp } from "@/components/plan/FollowUp";
import { aed } from "@/data/packages";
import { estimateFor } from "@/lib/estimate";
import { readUtm, track } from "@/components/platform/EnquiryForm";
import { Atlas } from "@/components/atlas/Atlas";
import { useCompare } from "@/components/atlas/compare";
import { OfficialActivity, type ChosenActivity } from "./OfficialActivity";

type Result = Awaited<ReturnType<typeof runCalculator>>;
type StepId = "idea" | "kind" | "goods" | "customers" | "location" | "premises" | "visas" | "budget";

export const EXAMPLES = ["Restaurant", "Salon", "Online shop", "AI company", "Trading business", "Exhibition design studio"];
const MARKETS: [CalcInput["market"], string, string][] = [
  ["uae_public", "People in the UAE", "Walk-in or local customers: a shop, salon, clinic or restaurant"],
  ["uae_b2b", "Companies in the UAE", "You invoice other businesses or work on their sites"],
  ["international", "Clients outside the UAE", "Your customers and contracts are abroad"],
  ["uae_online", "Shoppers online in the UAE", "You sell through a website, an app or marketplaces and deliver here"],
  ["online", "Online customers abroad", "You sell online and ship or deliver outside the UAE"],
];
const PREMISES: [CalcInput["office"], string, string][] = [
  ["none", "No premises", "I work remotely and only need the licence"],
  ["flexi", "A shared desk", "A flexi desk or co-working space is enough"],
  ["office", "A private office", "My own office for a team or for meeting clients"],
  ["retail", "A shop or outlet", "Customers come to my premises"],
  ["warehouse", "A warehouse or workshop", "Storage, light industry or fulfilment"],
];
const BUDGETS: [number | null, string][] = [[null, "I don't know yet"], [20000, "Up to AED 20,000"], [40000, "AED 20,000 to 40,000"], [80000, "AED 40,000 to 80,000"], [200000, "More than AED 80,000"]];
const VISAS = [0, 1, 2, 3, 5, 10];

/** The visitor's own words plus every answer given since. All other values are read from these two. */
interface State { text: string; answers: Answers; banking: boolean; budget: number | null | undefined; asked: StepId[] }
const blank: State = { text: "", answers: {}, banking: false, budget: undefined, asked: [] };
const read = (s: State) => readIntent(s.text, s.answers);

/** Which questions this business actually needs. Anything the visitor already told us is skipped. */
function planSteps(s: State): StepId[] {
  const i = read(s), slug = i.kind ?? "";
  const need = (id: StepId, missing: boolean) => missing || s.asked.includes(id);
  const steps: StepId[] = ["idea"];
  if (need("kind", !s.answers.kind && (i.confidence !== "high" || i.questions.some((q) => q.id === "kind")))) steps.push("kind");
  if (need("goods", i.questions.some((q) => q.id === "detail"))) steps.push("goods");
  const premises = !!slug && needsPremises(slug);
  if (!premises && need("customers", !i.market)) steps.push("customers");
  if (need("location", i.emirateIsMarket || (!i.emirate && !i.anyEmirate))) steps.push("location");
  if (!premises && !(slug && needsWorkshop(slug)) && need("premises", !i.office)) steps.push("premises");
  if (need("visas", i.visas === null)) steps.push("visas");
  steps.push("budget");
  return steps;
}
function toInput(s: State): CalcInput {
  const i = read(s);
  return { ...intentToInput(i), banking: s.banking, budgetAed: s.budget ?? undefined };
}
const labelOf = (s: State) => read(s).label || (s.text.length > 60 ? `${s.text.slice(0, 60)}…` : s.text) || "Your business";
const lowerName = (n: string) => n.replace(/^(?!(AI|IT|HR)\b)./, (c) => c.toLowerCase());

function Option({ selected, onClick, title, hint }: { selected: boolean; onClick: () => void; title: string; hint?: string }) {
  return (
    <button type="button" aria-pressed={selected} onClick={onClick}
      className={`group flex w-full items-center gap-4 sb-option px-4 py-3.5 text-left sm:px-5 ${selected ? "is-on" : ""}`}>
      <span aria-hidden className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border ${selected ? "border-primary bg-primary text-white" : "border-primary/40 bg-white/60"}`}>{selected && <Check className="h-3.5 w-3.5" />}</span>
      <span className="min-w-0 flex-1"><span className="block text-[18px] font-medium leading-snug">{title}</span>{hint && <span className="mt-0.5 block text-[14.5px] text-muted-foreground">{hint}</span>}</span>
      <ArrowRight className="h-4 w-4 shrink-0 text-foreground/30 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" aria-hidden />
    </button>
  );
}

export function Finder() {
  const run = useServerFn(runCalculator);
  const save = useServerFn(saveCalculation);
  const [s, setS] = React.useState<State>(blank);
  const [step, setStep] = React.useState<StepId>("idea");
  const [result, setResult] = React.useState<Result | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [mapEmirate, setMapEmirate] = React.useState<string | null>(null);
  const [mapSel, setMapSel] = React.useState<string | null>(null);
  const [chosen, setChosen] = React.useState<ChosenActivity | null>(null);
  const top = React.useRef<HTMLDivElement>(null);
  const heading = React.useRef<HTMLHeadingElement>(null);

  const i = React.useMemo(() => read(s), [s]);
  const steps = planSteps(s);
  const idx = Math.max(0, steps.indexOf(step));

  const go = (given: State, from: StepId) => {
    const next = given.asked.includes(from) || from === "idea" ? given : { ...given, asked: [...given.asked, from] };
    setS(next); setError(null);
    const plan = planSteps(next);
    const nextStep = plan[plan.indexOf(from) + 1];
    if (nextStep) { setStep(nextStep); focusTop(); } else compute(next);
  };
  const focusTop = () => requestAnimationFrame(() => { top.current?.scrollIntoView({ block: "start", behavior: "auto" }); heading.current?.focus({ preventScroll: true }); });
  const compute = async (state: State) => {
    setBusy(true); setError(null);
    try {
      const r = await run({ data: toInput(state) });
      setResult(r); setChosen(null); setMapSel(null);
      const first = r.shortlist[0];
      const j = read(state);
      setMapEmirate(j.emirate && !j.emirateIsMarket ? j.emirate : first && r.shortlist.every((x) => x.emirate === first.emirate) ? first.emirate : null);
      track("calculator_result", { route: r.route, activity: j.kind ?? "other" });
      saveBrief(briefFrom(j, state.answers, { options: r.shortlist.map((x) => x.name) }));
      focusTop();
    } catch { setError("We could not work out a recommendation just now. Please try again."); }
    finally { setBusy(false); }
  };
  const submitIdea = (text: string) => {
    const t = text.trim();
    if (t.length < 2) { setError("Tell us in a few words what the business will do."); return; }
    go(t === s.text ? s : { ...blank, text: t }, "idea");
  };
  const edit = (to: StepId) => { setResult(null); setS((x) => (x.asked.includes(to) ? x : { ...x, asked: [...x.asked, to] })); setStep(to); focusTop(); };
  const back = () => { if (result) { edit("budget"); return; } const prev = steps[idx - 1]; if (prev) { setStep(prev); focusTop(); } };

  // Prefill from a link such as /calculator?q=barbershop&emirate=Dubai
  React.useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const q = p.get("q")?.slice(0, 500).trim() ?? "", e = p.get("emirate"), a = p.get("activity");
    const em = EMIRATES.find((x) => x === e), saved = p.get("resume") ? loadBrief() : null;
    const start: Answers = { ...(saved && saved.text === q ? saved.answers : {}), ...(em ? { emirate: em } : {}) };
    if (a && industryBySlug(a)) { const next = { ...blank, text: q || industryBySlug(a)!.name, answers: { ...start, kind: a } }; setS(next); setStep(planSteps(next)[1]); }
    else if (q.length > 1) { const next = { ...blank, text: q, answers: start }; setS(next); setStep(planSteps(next)[1]); }
    else if (em) setS((x) => ({ ...x, answers: start }));
  }, []);

  const answers: { id: StepId; label: string }[] = [];
  if (s.text) answers.push({ id: "idea", label: labelOf(s) });
  const walkIn = !!i.kind && needsPremises(i.kind), workshop = !!i.kind && needsWorkshop(i.kind);
  if (!walkIn && i.market) answers.push({ id: "customers", label: MARKETS.find((m) => m[0] === i.market)![1] });
  if (i.anyEmirate) answers.push({ id: "location", label: "Any emirate" }); else if (i.emirate && !i.emirateIsMarket) answers.push({ id: "location", label: i.area && i.area !== i.emirate ? `${i.area}, ${i.emirate}` : i.emirate });
  if (!walkIn && !workshop && i.office) answers.push({ id: "premises", label: PREMISES.find((m) => m[0] === i.office)![1] });
  if (i.visas !== null) answers.push({ id: "visas", label: i.visas === 0 ? "No visas" : `${i.visas} visa${i.visas > 1 ? "s" : ""}` });
  if (s.budget !== undefined) answers.push({ id: "budget", label: BUDGETS.find((b) => b[0] === s.budget)?.[1] ?? "Budget" });
  const set = (a: Answers): State => ({ ...s, answers: { ...s.answers, ...a } });
  const kindQ = i.questions.find((q) => q.id === "kind"), goodsQ = readIntent(s.text, { ...s.answers, detail: undefined }).questions.find((q) => q.id === "detail");
  const stopped = i.reserved && i.confidence === "low" && !s.answers.kind;

  const tags = i.kind ? tagsFor(i.kind) : [];
  const premises = PREMISES.filter(([v]) => v !== "warehouse" || tags.some((t) => ["trading", "logistics", "industrial", "ecommerce"].includes(t)) || !i.kind);
  const highlight = result ? result.shortlist.map((x) => x.key) : [];

  return (
    <div ref={top} className="scroll-mt-[72px]">
      {!result ? (
        <div className="sb-container grid min-h-[calc(100svh-72px)] gap-10 py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:gap-16 lg:py-14">
          <div className="flex max-w-[620px] flex-col">
            <div className="flex items-center gap-4">
              {idx > 0 && <button type="button" onClick={back} className="inline-flex items-center gap-1.5 text-[14.5px] text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" aria-hidden />Back</button>}
              <div className="flex-1" role="progressbar" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={idx + 1} aria-label={`Question ${idx + 1} of ${steps.length}`}>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-primary/12"><div className="h-full rounded-full bg-gradient-to-r from-[var(--primary)] to-[var(--accent)] transition-[width] duration-500" style={{ width: `${((idx + 1) / steps.length) * 100}%` }} /></div>
              </div>
              <span className="text-[13.5px] tabular-nums text-muted-foreground">{idx + 1} of {steps.length}</span>
            </div>

            {answers.length > 0 && step !== "idea" && (
              <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Your answers so far">
                {answers.filter((a) => a.id !== step).map((a) => (
                  <li key={a.id}><button type="button" onClick={() => edit(a.id)} className="sb-chip group" aria-label={`Change: ${a.label}`}>{a.label}<Pencil className="h-3 w-3 opacity-40 group-hover:opacity-100" aria-hidden /></button></li>
                ))}
              </ul>
            )}

            <div className="mt-8 flex-1 lg:mt-14">
              {step === "idea" && <IdeaStep headingRef={heading} initial={s.text} onSubmit={submitIdea} error={error} />}
              {step === "kind" && stopped && (
                <>
                  <h1 ref={heading} tabIndex={-1} className="sb-h1 outline-none">{i.reserved}: a consultant checks this first</h1>
                  <p className="sb-lead mt-3">This field has its own regulator. Naming a jurisdiction from one sentence would be a guess, so a consultant checks your exact activity before anything else.</p>
                  <div className="mt-7 flex flex-wrap gap-3">
                    <a className="sb-btn" href={briefBooking(briefFrom(i, s.answers))}>Meet a consultant</a>
                    <a data-own className="sb-btn-light" target="_blank" rel="noopener noreferrer" href={briefWhatsApp(briefFrom(i, s.answers))}>Send this on WhatsApp</a>
                  </div>
                  <p className="mt-8 text-[16px] text-muted-foreground">Did we misread it? Pick what you do instead.</p>
                  <KindList onPick={(slug) => go(set({ kind: slug }), "kind")} />
                </>
              )}
              {step === "kind" && !stopped && (
                <>
                  <h1 ref={heading} tabIndex={-1} className="sb-h1 outline-none">{kindQ ? kindQ.ask : "Which of these is closest?"}</h1>
                  <p className="sb-lead mt-3">{kindQ ? kindQ.why : `We could not place “${s.text}” with confidence. Pick the nearest type, or carry on and a consultant will classify it with you.`}</p>
                  {kindQ
                    ? <div className="mt-7">{kindQ.options.filter((o) => o.set.kind !== "other").map((o) => <Option key={o.label} selected={s.answers.kind === o.set.kind} title={o.label} onClick={() => go(set(o.set), "kind")} />)}
                        <details className="mt-5"><summary className="cursor-pointer text-[16px] text-muted-foreground">None of these</summary><KindList onPick={(slug) => go(set({ kind: slug }), "kind")} /></details></div>
                    : <KindList onPick={(slug) => go(set({ kind: slug }), "kind")} />}
                  <button type="button" className="sb-btn-outline mt-8" onClick={() => go(set({ kind: "other" }), "kind")}>Let a consultant classify it</button>
                </>
              )}
              {step === "goods" && goodsQ && (
                <>
                  <h1 ref={heading} tabIndex={-1} className="sb-h1 outline-none">{goodsQ.ask}</h1>
                  <p className="sb-lead mt-3">{goodsQ.why}</p>
                  <div className="mt-7">{goodsQ.options.map((o) => <Option key={o.label} selected={s.answers.detail === o.set.detail} title={o.label} onClick={() => go(set(o.set), "goods")} />)}</div>
                </>
              )}
              {step === "customers" && (
                <>
                  <h1 ref={heading} tabIndex={-1} className="sb-h1 outline-none">Who will pay you?</h1>
                  <p className="sb-lead mt-3">This decides more than anything else whether you need a mainland licence or can use a free zone.</p>
                  <div className="mt-7">{MARKETS.map(([v, t, h]) => <Option key={v} selected={i.market === v} title={t} hint={h} onClick={() => go(set({ market: v }), "customers")} />)}</div>
                </>
              )}
              {step === "location" && (
                <>
                  <h1 ref={heading} tabIndex={-1} className="sb-h1 outline-none">Where do you want to be based?</h1>
                  <p className="sb-lead mt-3">{i.emirateIsMarket ? `You told us your customers are in ${i.emirate}. Your licence follows your own office, so tell us where that will be.` : "Choose an emirate here or on the map. If you have no preference we compare across the country."}</p>
                  <div className="mt-7">
                    <Option selected={i.anyEmirate} title="No preference" hint="Show me what fits best" onClick={() => go(set({ emirate: "any" }), "location")} />
                    {EMIRATES.map((e) => <Option key={e} selected={i.emirate === e && !i.emirateIsMarket} title={e} onClick={() => go(set({ emirate: e }), "location")} />)}
                  </div>
                </>
              )}
              {step === "premises" && (
                <>
                  <h1 ref={heading} tabIndex={-1} className="sb-h1 outline-none">What premises do you need?</h1>
                  <p className="sb-lead mt-3">Your visa allowance is usually tied to the space you take.</p>
                  <div className="mt-7">{premises.map(([v, t, h]) => <Option key={v} selected={i.office === v} title={t} hint={h} onClick={() => go(set({ office: v }), "premises")} />)}</div>
                </>
              )}
              {step === "visas" && (
                <>
                  <h1 ref={heading} tabIndex={-1} className="sb-h1 outline-none">How many residence visas?</h1>
                  <p className="sb-lead mt-3">Count yourself, partners and staff who will live in the UAE in the first year.</p>
                  <div className="mt-7 grid grid-cols-3 gap-2 sm:grid-cols-6" role="group" aria-label="Number of visas">
                    {VISAS.map((n) => (
                      <button key={n} type="button" aria-pressed={i.visas === n} onClick={() => go(set({ visas: n }), "visas")}
                        className={`sb-option h-[72px] font-display text-[26px] ${i.visas === n ? "is-on" : ""}`}>
                        {n === 10 ? "10+" : n}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {step === "budget" && (
                <>
                  <h1 ref={heading} tabIndex={-1} className="sb-h1 outline-none">What is your setup budget?</h1>
                  <p className="sb-lead mt-3">For the first year, licence and visas together. It is fine not to know.</p>
                  <div className="mt-7">{BUDGETS.map(([v, t]) => <Option key={t} selected={s.budget === v} title={t} onClick={() => go({ ...s, budget: v }, "budget")} />)}</div>
                </>
              )}
              {busy && <p className="mt-6 flex items-center gap-2 text-muted-foreground" role="status"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />Working out your options</p>}
              {error && step !== "idea" && <p role="alert" className="mt-4 text-[15px] text-destructive">{error} <button type="button" className="underline" onClick={() => compute(s)}>Try again</button></p>}
            </div>
            <p className="mt-10 text-[13px] leading-relaxed text-muted-foreground">No sign-up. We ask for contact details only if you want the result sent to you or a written quotation.</p>
          </div>

          <div className="hidden lg:block">
            <Atlas className="sticky top-[96px] h-[calc(100svh-140px)] min-h-[480px] rounded-2xl" emirate={i.emirate && !i.emirateIsMarket ? i.emirate : mapEmirate}
              onEmirate={(e) => { setMapEmirate(e); if (step === "location" && e) go(set({ emirate: e as Answers["emirate"] }), "location"); }}
              selectedKey={mapSel} onSelect={setMapSel} showList={false} />
          </div>
        </div>
      ) : (
        <ResultView s={s} i={i} setS={(n) => { setS(n); compute(n); }} result={result} answers={answers} onEdit={edit} onRestart={() => { setS(blank); setResult(null); setStep("idea"); focusTop(); }}
          headingRef={heading} highlight={highlight} mapEmirate={mapEmirate} setMapEmirate={setMapEmirate} mapSel={mapSel} setMapSel={setMapSel} chosen={chosen} setChosen={setChosen} save={save} busy={busy} />
      )}
    </div>
  );
}

function KindList({ onPick }: { onPick: (slug: string) => void }) {
  return (
    <div className="mt-7 space-y-6">
      {INDUSTRY_GROUPS.map((g) => (
        <div key={g.title}><h2 className="text-[14.5px] text-muted-foreground">{g.title}</h2>
          <div className="mt-2 flex flex-wrap gap-2">{g.slugs.map((slug) => <button key={slug} type="button" className="sb-chip" onClick={() => onPick(slug)}>{industryBySlug(slug)?.name}</button>)}</div></div>
      ))}
    </div>
  );
}

function IdeaStep({ headingRef, initial, onSubmit, error }: { headingRef: React.RefObject<HTMLHeadingElement | null>; initial: string; onSubmit: (t: string) => void; error: string | null }) {
  const [text, setText] = React.useState(initial);
  const j = text.trim().length > 2 ? readIntent(text) : null;
  const found = j && j.confidence !== "low" ? j : null;
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(text); }}>
      <h1 ref={headingRef} tabIndex={-1} className="sb-display outline-none"><label htmlFor="idea">What kind of business do you want to start?</label></h1>
      <p className="sb-lead mt-4">Say it in your own words. We match it to the activities the UAE authorities actually license.</p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <input id="idea" className="sb-input !h-[58px] flex-1 !text-[19px]" maxLength={500} autoComplete="off" placeholder="A barbershop in Sharjah" value={text} onChange={(e) => setText(e.target.value)} aria-describedby="idea-hint" />
        <button type="submit" className="sb-btn !h-[58px] !px-7">Continue <ArrowRight className="h-4 w-4" aria-hidden /></button>
      </div>
      <p id="idea-hint" className="mt-2 min-h-[22px] text-[14px] text-muted-foreground" aria-live="polite">{found ? <>We read this as: <strong className="font-medium text-foreground">{found.label}{found.emirate && !found.emirateIsMarket ? `, ${found.emirate}` : ""}</strong></> : error ? <span className="text-destructive">{error}</span> : ""}</p>
      <div className="mt-6">
        <p className="text-[14px] text-muted-foreground">Or start from an example</p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {EXAMPLES.map((x) => <button key={x} type="button" className="sb-chip !min-h-[44px] !px-4 !text-[15px]" onClick={() => onSubmit(x)}>{x}</button>)}
        </div>
      </div>
    </form>
  );
}

interface ResultProps {
  s: State; i: Intent; setS: (s: State) => void; result: Result; answers: { id: StepId; label: string }[]; onEdit: (id: StepId) => void; onRestart: () => void;
  headingRef: React.RefObject<HTMLHeadingElement | null>; highlight: string[]; mapEmirate: string | null; setMapEmirate: (e: string | null) => void;
  mapSel: string | null; setMapSel: (k: string | null) => void; chosen: ChosenActivity | null; setChosen: (c: ChosenActivity | null) => void;
  save: ReturnType<typeof useServerFn<typeof saveCalculation>>; busy: boolean;
}

function ResultView({ s, i, setS, result, answers, onEdit, onRestart, headingRef, highlight, mapEmirate, setMapEmirate, mapSel, setMapSel, chosen, setChosen, save, busy }: ResultProps) {
  const ind = i.kind ? profileBySlug(i.kind) : undefined;
  const term = i.kind ? termFor(i.kind, i.detail, i.label) : null;
  const emirate = i.emirate && !i.emirateIsMarket ? i.emirate : null;
  const bodies = ind ? approvalsFor(ind.approvalBodies, emirate) : [];
  const est = estimateFor(i);
  const owners = i.shareholders ?? 1;
  const local = !emirate || emirate === "Dubai";
  const compare = useCompare();
  const name = labelOf(s);
  const routeTitle = !i.kind ? "A consultant has to classify this" : result.route === "mainland" ? "A mainland licence" : result.route === "free_zone" ? "A free zone company" : "Mainland or free zone: both can work";
  const where = emirate ? ` in ${emirate}` : "";
  const shopAnswer = result.route === "mainland"
    ? { ok: true, text: "Yes. A mainland licence lets you open premises to the public anywhere in the emirate, once the tenancy contract is registered and the premises pass inspection." }
    : result.route === "free_zone"
      ? { ok: false, text: "Only inside the free zone's own area. A free zone licence does not by itself allow a shop or branch on the mainland; trading with mainland customers normally goes through a distributor, a branch or a mainland permit where the authority offers one." }
      : { ok: null, text: "On the mainland, yes. From a free zone you can work with UAE companies in many service activities, but you cannot open public premises outside the zone." };
  const brief = briefFrom(i, s.answers, { options: result.shortlist.map((x) => x.name), activity: chosen ? `${chosen.name}${chosen.code ? ` (${chosen.code})` : ""}, ${chosen.authority}` : "", price: est.fits ? `${est.pack.name}, from ${aed(est.pack.from)}` : "" });
  const briefKey = JSON.stringify(brief);
  React.useEffect(() => { saveBrief(brief);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [briefKey]);

  return (
    <div>
      <section className="sb-container py-8 lg:py-12">
        <ul className="flex flex-wrap items-center gap-1.5" aria-label="Your answers">
          {answers.map((a) => <li key={a.id}><button type="button" onClick={() => onEdit(a.id)} className="sb-chip group" aria-label={`Change: ${a.label}`}>{a.label}<Pencil className="h-3 w-3 opacity-40 group-hover:opacity-100" aria-hidden /></button></li>)}
          <li><button type="button" onClick={onRestart} className="ml-2 text-[14px] text-muted-foreground underline underline-offset-4 hover:text-foreground">Start again</button></li>
        </ul>
        <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] lg:gap-16">
          <div>
            <p className="sb-eyebrow">{i.kind ? <>For {/^[aeiou]/i.test(name) ? "an" : "a"} {lowerName(name)}{where}</> : <>“{name}”</>}</p>
            <h1 ref={headingRef} tabIndex={-1} className="sb-display mt-3 outline-none" aria-live="polite">{routeTitle}</h1>
            <p className="sb-lead mt-5">{result.routeReason}</p>
            {i.confidence === "medium" && i.questions[0] && <div className="mt-5"><FollowUp q={i.questions[0]} onAnswer={(a) => setS({ ...s, answers: { ...s.answers, ...a } })} /></div>}
            {i.notes.length > 0 && <ul className="mt-5 space-y-2 text-[16px] leading-relaxed">{i.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
            {busy && <p className="mt-4 flex items-center gap-2 text-muted-foreground" role="status"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />Updating</p>}

            <dl className="mt-9 divide-y divide-foreground/12 border-y border-foreground/12">
              {i.kind && <Row k="Can I open premises to the public?" v={<><strong className="font-semibold">{shopAnswer.ok === true ? "Yes." : shopAnswer.ok === false ? "Not on the mainland." : "It depends on the route."}</strong> {shopAnswer.text.replace(/^Yes\. /, "")}</>} />}
              {ind && <Row k="Licence type" v={ind.licenseType} />}
              {ind?.premisesNote && local && <Row k="Premises" v={ind.premisesNote} />}
              {bodies.length > 0 && (
                <Row k={ind!.regulated ? "Approvals before you open" : "Bodies involved"} v={<><ul className="space-y-1">{bodies.slice(0, 5).map((b) => <li key={b}>{b}</li>)}</ul><p className="mt-2 text-[14px] text-muted-foreground">{emirate ? "Typical bodies for this business; the licensing authority confirms the final list." : "Dubai bodies shown; other emirates have their own equivalents."} Each body decides for itself, and nobody can promise its approval.</p></>} />
              )}
              {local && (ind?.keyRequirements.length ?? 0) > 0 && <Row k="What you will need" v={<ul className="space-y-1.5">{ind!.keyRequirements.slice(0, 5).map((b) => <li key={b}>{b}</li>)}</ul>} />}
              <Row k="Visas" v={i.visas ? `You asked for ${i.visas}${i.visas === 10 ? " or more" : ""}. The allowance depends on the package or the size of the premises, and each visa needs a medical test and Emirates ID.` : "None requested. You can add visas later if the licence and premises allow it."} />
            </dl>
          </div>

          <div>
            <Atlas className="h-[420px] rounded-2xl lg:sticky lg:top-[96px] lg:h-[calc(100svh-150px)] lg:min-h-[520px]" emirate={mapEmirate} onEmirate={setMapEmirate} selectedKey={mapSel} onSelect={setMapSel}
              highlight={highlight} highlightLabel={`for ${/^[aeiou]/i.test(name) ? "an" : "a"} ${lowerName(name)}`} showList={false} />
          </div>
        </div>
      </section>

      <section className="sb-tint border-y border-foreground/10 py-12 lg:py-16">
        <div className="sb-container">
          <h2 className="sb-h2">{!result.shortlist.length ? "What happens next" : result.shortlist.length === 1 ? "Where to license it" : `Your ${result.shortlist.length} best options`}</h2>
          {result.shortlist.length > 0 && <p className="sb-lead mt-3 max-w-2xl">Ranked by fit with your answers, not by price. Each one says why it is here, what it does not cover and how sure we are.</p>}
          <div className="mt-8 divide-y divide-foreground/15 border-y border-foreground/15">
            {result.shortlist.map((o, i) => (
              <OptionRow key={o.key} o={o} rank={result.shortlist.length > 1 ? i + 1 : 0} query={term?.slug ? "" : s.text} term={term} est={est} chosen={chosen} setChosen={setChosen} onShow={() => { setMapEmirate(o.emirate); setMapSel(o.key); }} inCompare={compare.keys.includes(o.key)} toggleCompare={() => compare.toggle(o.key)} />
            ))}
          </div>
          {result.shortlist.length > 1 && (
            <p className="mt-6"><a className="sb-btn-outline" href={`/compare?items=${result.shortlist.map((x) => x.key).join(",")}&q=${encodeURIComponent(s.text)}&activity=${i.kind ?? ""}&detail=${i.detail ?? ""}`}>Compare these side by side</a></p>
          )}
          {result.shortlist.length === 0 && <p className="mt-6 text-[16px]">We do not name a jurisdiction for an activity we have not identified. Send us your description below and a consultant will match it to the authority's own list first.</p>}

          <div className="mt-10 grid gap-8 md:grid-cols-2">
            <div>
              <h3 className="sb-h3">Adjust the details</h3>
              <div className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-4 text-[15px]">
                <label className="flex items-center gap-3">Shareholders
                  <span className="inline-flex items-center rounded-2xl border border-foreground/25">
                    <button type="button" aria-label="Fewer shareholders" className="h-10 w-10 text-lg disabled:opacity-30" disabled={owners <= 1} onClick={() => setS({ ...s, answers: { ...s.answers, shareholders: owners - 1 } })}>−</button>
                    <span className="w-8 text-center font-semibold tabular-nums" aria-live="polite">{owners}</span>
                    <button type="button" aria-label="More shareholders" className="h-10 w-10 text-lg disabled:opacity-30" disabled={owners >= 20} onClick={() => setS({ ...s, answers: { ...s.answers, shareholders: owners + 1 } })}>+</button>
                  </span>
                </label>
                <label className="flex items-center gap-2.5"><input type="checkbox" className="h-5 w-5 accent-[var(--navy)]" checked={s.banking} onChange={(e) => setS({ ...s, banking: e.target.checked })} />I need a UAE business bank account</label>
              </div>
            </div>
            {result.notes.length > 0 && (
              <div>
                <h3 className="sb-h3">Worth knowing</h3>
                <ul className="mt-4 space-y-2.5 text-[15px] leading-relaxed">{result.notes.map((n) => <li key={n} className="border-l border-[var(--accent)] pl-3">{n}</li>)}</ul>
              </div>
            )}
          </div>
        </div>
      </section>

      <NextStep s={s} result={result} save={save} brief={brief} chosen={chosen} />
    </div>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return <div className="grid gap-1 py-4 sm:grid-cols-[200px_1fr] sm:gap-6"><dt className="text-[14.5px] text-muted-foreground">{k}</dt><dd className="text-[16px] leading-relaxed">{v}</dd></div>;
}

const CERTAINTY: Record<PricedShortlistItem["evidence"], string> = {
  listed: "How sure we are: the authority's own list names this activity.",
  nearest: "How sure we are: the list has a similar activity, which the authority has to confirm.",
  sector: "How sure we are: the zone works in this sector, but the exact activity is not confirmed yet.",
  authority: "How sure we are: this is the right authority. The exact activity is confirmed with it.",
};

function OptionRow({ o, rank, query, term, est, chosen, setChosen, onShow, inCompare, toggleCompare }: { o: PricedShortlistItem; rank: number; query: string; est: ReturnType<typeof estimateFor>; term: ReturnType<typeof termFor>; chosen: ChosenActivity | null; setChosen: (c: ChosenActivity | null) => void; onShow: () => void; inCompare: boolean; toggleCompare: () => void }) {
  const zone = o.type === "free_zone" ? freeZoneBySlug(o.key) : null;
  const ml = o.type === "mainland" ? MAINLAND.find((m) => m.emirate === o.emirate) : null;
  const renewal = zone?.renewalNote ?? ml?.renewalNote;
  return (
    <article className="grid gap-6 py-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-12">
      <div>
        <p className="text-[14px] text-muted-foreground">{rank > 0 && <span className="sb-num mr-2">{rank}</span>}{o.type === "mainland" ? "Mainland" : "Free zone"}, {o.emirate}</p>
        <h3 className="mt-1 font-display text-[32px] leading-[1.08]">{o.name}</h3>
        <ul className="mt-4 space-y-2 text-[15.5px] leading-relaxed">
          {o.reasons.map((r) => <li key={r} className="flex gap-2.5"><Check className="mt-1 h-4 w-4 shrink-0 text-[var(--primary)]" aria-hidden />{r}</li>)}
        </ul>
        {o.limits.length > 0 && <><h4 className="mt-5 text-[14.5px] text-muted-foreground">Keep in mind</h4><ul className="mt-1.5 space-y-1.5 text-[15.5px] leading-relaxed">{o.limits.map((r) => <li key={r}>{r}</li>)}</ul></>}
        <p className="mt-4 text-[15px] text-muted-foreground">{CERTAINTY[o.evidence]}</p>
        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[14.5px]">
          <a className="sb-link" href={`${o.href}?q=${encodeURIComponent(query)}`}>Read the full profile</a>
          <button type="button" className="sb-link" onClick={onShow}>Show on the map</button>
          <button type="button" className="sb-link" aria-pressed={inCompare} onClick={toggleCompare}>{inCompare ? "In your comparison" : "Add to comparison"}</button>
        </div>
      </div>
      <div className="space-y-6">
        <OfficialActivity jurisdictionKey={o.key} jurisdictionName={o.name} query={query} term={term} chosen={chosen} onChoose={setChosen} />
        <div>
          <h4 className="text-[14.5px] text-muted-foreground">First-year cost</h4>
          {o.priced ? (
            <div className="mt-2">
              <table className="w-full text-[15px]">
                <caption className="sr-only">Itemised estimate for {o.name}</caption>
                <tbody>
                  {o.lines.map((l, k) => (
                    <tr key={k} className="align-top"><td className="py-1 pr-3">{l.label}{l.qty > 1 ? ` × ${l.qty}` : ""}<span className="block text-[12.5px] text-muted-foreground">{CATEGORY_LABEL[l.category]}{l.recurring ? ", every year" : ""}, verified {l.verifiedOn}{l.sourceUrl && <>, <a className="underline" href={l.sourceUrl} target="_blank" rel="noopener noreferrer nofollow">source</a></>}</span></td><td className="py-1 text-right tabular-nums">{formatAed(l.amount)}</td></tr>
                  ))}
                  <tr><td className="py-1 pr-3 text-muted-foreground">VAT 5% where it applies</td><td className="py-1 text-right tabular-nums">{formatAed(o.vat)}</td></tr>
                  <tr className="border-t border-foreground/20 font-semibold"><td className="py-2 pr-3">Estimated total</td><td className="py-2 text-right tabular-nums">{formatAed(o.total)}</td></tr>
                </tbody>
              </table>
              {o.withinBudget !== null && <p className="mt-1 text-[14px] text-muted-foreground">{o.withinBudget ? "Within the budget you gave." : "Above the budget you gave."}</p>}
              <p className="mt-1 text-[13px] text-muted-foreground">Only the verified items listed. Premises, external approvals and medical tests can add to this.</p>
            </div>
          ) : (
            <p className="mt-1.5 text-[15.5px] leading-relaxed">{est.fits ? <>Our packages start at {aed(est.pack.from)} in selected jurisdictions. Whether {o.name} is one of them, and its exact amount, is confirmed in your written quotation.</> : <>This case needs more than a starting package covers. The amount for {o.name} is confirmed in your written quotation.</>} <a className="sb-link" href="/pricing?resume=1#estimate">See your price, line by line</a>.</p>
          )}
        </div>
        {renewal && <div><h4 className="text-[14.5px] text-muted-foreground">Renewal</h4><p className="mt-1.5 text-[15.5px] leading-relaxed">{renewal}</p></div>}
      </div>
    </article>
  );
}

function NextStep({ s, result, save, brief, chosen }: { s: State; result: Result; save: ResultProps["save"]; brief: ReturnType<typeof briefFrom>; chosen: ChosenActivity | null }) {
  const [contact, setContact] = React.useState({ fullName: "", email: "", phone: "", website: "" });
  const [saving, setSaving] = React.useState(false);
  const [saved, setSaved] = React.useState<{ reference: string; result: Result } | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const ok = contact.fullName.trim().length >= 2 && /^\S+@\S+\.\S+$/.test(contact.email);
  const input = (): CalcInput => { const i = toInput(s); return chosen ? { ...i, operations: `Official activity chosen: ${chosen.name}${chosen.code ? ` (${chosen.code})` : ""}, ${chosen.authority}`.slice(0, 1000) } : i; };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ok) { setError("Enter your name and a valid email address."); return; }
    setSaving(true); setError(null);
    try {
      const r = await save({ data: { input: input(), ...contact, wantsCustomQuote: true, sourcePage: "/calculator", utm: readUtm() } });
      setSaved({ reference: r.reference, result: r.result }); track("generate_lead", { lead_source: "calculator_quote" });
    } catch (err) { const m = err instanceof Error ? err.message : ""; setError(/Too many|valid/i.test(m) ? m : "We could not send your request. Please check your details and try again."); }
    finally { setSaving(false); }
  };
  return (
    <section className="sb-dark py-14 lg:py-20">
      <div className="sb-container grid gap-12 lg:grid-cols-2 lg:gap-20">
        <div>
          <h2 className="sb-h2">Your next step</h2>
          <p className="sb-lead mt-4">Sit down with a consultant, with these answers already in front of us. You leave with the exact activity, the route and a written, itemised quotation.</p>
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <a href={briefBooking(brief, "in_person")} className="sb-glass-dark block p-5 transition-colors hover:bg-white/10">
              <span className="font-display text-[24px] leading-tight text-white">Meet us in Business Bay</span>
              <span className="mt-2 block text-[14.5px] text-white/70">Office 1017, Park Lane Tower, Dubai</span>
            </a>
            <a href={briefBooking(brief, "online")} className="sb-glass-dark block p-5 transition-colors hover:bg-white/10">
              <span className="font-display text-[24px] leading-tight text-white">Meet us online</span>
              <span className="mt-2 block text-[14.5px] text-white/70">A video call from wherever you are</span>
            </a>
          </div>
          <a data-own className="sb-btn-light mt-4" target="_blank" rel="noopener noreferrer" href={briefWhatsApp(brief)}>Send these answers on WhatsApp</a>
        </div>
        <div>
          {saved ? (
            <div role="status">
              <h3 className="sb-h3">Request received</h3>
              <p className="mt-3 text-[16px] leading-relaxed text-white/80">Your reference is <strong className="text-white">{saved.reference}</strong>. A consultant will send your itemised quotation to {contact.email}.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button type="button" className="sb-btn-glow" onClick={async () => { const { downloadPdf } = await import("@/lib/estimate-pdf"); downloadPdf(saved.reference, contact.fullName, input(), saved.result); }}><Download className="h-4 w-4" aria-hidden />Download this result</button>
                <a className="sb-btn-light" href={briefBooking(brief).replace(/topic=[^&]*/, `topic=${encodeURIComponent(`Estimate ${saved.reference}`)}`)}>Book a consultation</a>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              <h3 className="sb-h3">Or have a written quotation sent to you</h3>
              <p className="mt-2 text-[15px] text-white/70">Your answers{result.shortlist[0] ? ` and the ${result.shortlist.length > 1 ? "options" : "option"} above` : ""} are attached automatically.</p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2"><label className="sb-label" htmlFor="n-n">Full name</label><input id="n-n" className="sb-input" autoComplete="name" maxLength={200} value={contact.fullName} onChange={(e) => setContact({ ...contact, fullName: e.target.value })} /></div>
                <div><label className="sb-label" htmlFor="n-e">Email</label><input id="n-e" type="email" className="sb-input" autoComplete="email" maxLength={320} value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} /></div>
                <div><label className="sb-label" htmlFor="n-p">Phone or WhatsApp (optional)</label><input id="n-p" type="tel" className="sb-input" autoComplete="tel" maxLength={40} value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} /></div>
                <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden"><label>Website<input tabIndex={-1} autoComplete="off" value={contact.website} onChange={(e) => setContact({ ...contact, website: e.target.value })} /></label></div>
              </div>
              {error && <p role="alert" className="mt-3 text-[15px] text-[#FFB4A8]">{error}</p>}
              <button type="submit" className="sb-btn-glow mt-5" disabled={saving}>{saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}Send me the quotation</button>
              <p className="mt-3 text-[13px] leading-relaxed text-white/50">This result is guidance, not a quotation or a promise of eligibility. Licences, visas and bank accounts are decided by the authority or the bank. See our <a className="underline" href="/privacy-policy">privacy policy</a>.</p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
