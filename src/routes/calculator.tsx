import { createFileRoute } from "@tanstack/react-router";
import * as React from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Download, CheckCircle2 } from "lucide-react";
import { PageShell, PageHero, Section, Notice, CheckList, seo, breadcrumbJsonLd } from "@/components/platform/ui";
import { readUtm, track } from "@/components/platform/EnquiryForm";
import { runCalculator, saveCalculation } from "@/lib/enquiry.functions";
import { CATEGORY_LABEL, formatAed, type CalcInput, type PricedShortlistItem } from "@/lib/calculator";
import { EMIRATES, INDUSTRY_GROUPS, industryBySlug } from "@/data";
import { SITE, OFFICE } from "@/lib/site";

export const Route = createFileRoute("/calculator")({
  head: () => seo({
    title: "UAE Business Setup Calculator — Mainland vs Free Zone | Soft Bridge",
    description: "Answer ten questions about your activity, emirate, visas and office needs to get a recommended UAE jurisdiction shortlist, the approvals involved and an itemised estimate.",
    path: "/calculator",
    extraScripts: [breadcrumbJsonLd([{ name: "Setup calculator", path: "/calculator" }])],
  }),
  component: Page,
});

type Result = Awaited<ReturnType<typeof runCalculator>>;
const initial: CalcInput = { activity: "consultancy", activityText: "", emirate: "any", structure: "not_sure", shareholders: 1, visas: 1, office: "flexi", banking: true, market: "international", operations: "" };

const MARKETS: [CalcInput["market"], string][] = [["uae_public", "The public in the UAE (shop, outlet, walk-in)"], ["uae_b2b", "Businesses in the UAE"], ["international", "Clients outside the UAE"], ["online", "Online customers"]];
const OFFICES: [CalcInput["office"], string][] = [["none", "No office needed"], ["flexi", "Flexi desk / co-working"], ["office", "Private office"], ["retail", "Shop or outlet"], ["warehouse", "Warehouse / industrial unit"]];
const STRUCTS: [CalcInput["structure"], string][] = [["not_sure", "Not sure — recommend one"], ["mainland", "Mainland"], ["free_zone", "Free zone"]];

function Seg<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: [T, string][]; label: string }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
      {options.map(([v, l]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={`rounded-lg border px-3.5 py-2 text-sm transition-colors ${value === v ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-foreground/40"}`}>{l}</button>
      ))}
    </div>
  );
}
function Num({ value, onChange, min, max, id }: { value: number; onChange: (n: number) => void; min: number; max: number; id: string }) {
  return (
    <div className="inline-flex items-center rounded-lg border border-input">
      <button type="button" aria-label="Decrease" className="h-10 w-10 text-lg disabled:opacity-30" disabled={value <= min} onClick={() => onChange(value - 1)}>−</button>
      <input id={id} inputMode="numeric" className="h-10 w-12 border-x border-input bg-transparent text-center text-sm font-semibold tabular-nums outline-none" value={value} onChange={(e) => { const n = parseInt(e.target.value.replace(/\D/g, "") || "0", 10); onChange(Math.max(min, Math.min(max, n))); }} />
      <button type="button" aria-label="Increase" className="h-10 w-10 text-lg disabled:opacity-30" disabled={value >= max} onClick={() => onChange(value + 1)}>+</button>
    </div>
  );
}
const Q = ({ n, label, children, htmlFor }: { n: number; label: string; children: React.ReactNode; htmlFor?: string }) => (
  <div className="border-t border-border py-6 first:border-t-0 first:pt-0">
    <label htmlFor={htmlFor} className="mb-3 flex items-baseline gap-3 text-[15px] font-semibold"><span className="font-display text-sm tabular-nums text-brass">{String(n).padStart(2, "0")}</span>{label}</label>
    {children}
  </div>
);

async function downloadPdf(ref: string, name: string, input: CalcInput, result: Result) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = 595, M = 48; let y = 56;
  const line = (t: string, size = 10, bold = false, color: [number, number, number] = [30, 34, 54]) => {
    doc.setFont("helvetica", bold ? "bold" : "normal"); doc.setFontSize(size); doc.setTextColor(...color);
    for (const l of doc.splitTextToSize(t, W - M * 2) as string[]) { if (y > 780) { doc.addPage(); y = 56; } doc.text(l, M, y); y += size + 4; }
  };
  line("SOFT BRIDGE", 9, true, [91, 33, 182]); line("Business setup estimate", 20, true); y += 4;
  line(`Reference ${ref}  ·  Prepared for ${name}  ·  ${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`, 9, false, [100, 110, 130]); y += 10;
  line("Your requirements", 12, true);
  line(`Activity: ${industryBySlug(input.activity)?.name ?? "Other"}${input.activityText ? ` — ${input.activityText}` : ""}`);
  line(`Emirate: ${input.emirate === "any" ? "No preference" : input.emirate}   Shareholders: ${input.shareholders}   Visas: ${input.visas}`);
  line(`Office: ${OFFICES.find((o) => o[0] === input.office)![1]}   Market: ${MARKETS.find((m) => m[0] === input.market)![1]}`); y += 10;
  line("Recommended route", 12, true);
  line(`${result.route === "mainland" ? "Mainland" : result.route === "free_zone" ? "Free zone" : "Mainland or free zone"}. ${result.routeReason}`); y += 10;
  line("Shortlist", 12, true);
  for (const s of result.shortlist) {
    y += 4; line(`${s.name} (${s.emirate})`, 11, true);
    s.reasons.forEach((r) => line(`•  ${r}`));
    if (s.priced) {
      s.lines.forEach((l) => line(`${l.label}${l.qty > 1 ? ` × ${l.qty}` : ""} — ${formatAed(l.amount)}  [${CATEGORY_LABEL[l.category]}, verified ${l.verifiedOn}]`, 9));
      line(`VAT (5% where applicable): ${formatAed(s.vat)}   Estimated total: ${formatAed(s.total)}`, 10, true);
    } else line("Fees: to be confirmed in a written, itemised quotation.", 9, false, [100, 110, 130]);
  }
  y += 10; line("Important notes", 12, true);
  result.notes.forEach((n) => line(`•  ${n}`, 9));
  line("•  This document is an estimate, not a quotation or an offer. Authority fees are set by the authorities and may change. Eligibility, licences, visas and bank accounts are decided by the relevant authority or bank.", 9);
  y += 14; line(`${SITE.name}  ·  ${OFFICE.full}`, 8, false, [100, 110, 130]);
  line(`${SITE.phone}  ·  ${SITE.email}  ·  softbridge.ae`, 8, false, [100, 110, 130]);
  doc.save(`soft-bridge-estimate-${ref}.pdf`);
}

function Page() {
  const run = useServerFn(runCalculator);
  const save = useServerFn(saveCalculation);
  const [input, setInput] = React.useState<CalcInput>(initial);
  const [budget, setBudget] = React.useState("");
  const [result, setResult] = React.useState<Result | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [contact, setContact] = React.useState({ fullName: "", email: "", phone: "", website: "" });
  const [saved, setSaved] = React.useState<{ reference: string; custom: boolean } | null>(null);
  const [saving, setSaving] = React.useState<"" | "save" | "quote">("");
  const set = <K extends keyof CalcInput>(k: K, v: CalcInput[K]) => { setInput((p) => ({ ...p, [k]: v })); setResult(null); setSaved(null); };
  const full = (): CalcInput => ({ ...input, budgetAed: budget ? parseInt(budget.replace(/\D/g, ""), 10) || undefined : undefined });
  const resRef = React.useRef<HTMLDivElement>(null);

  const calculate = async () => {
    setBusy(true); setError(null);
    try { const r = await run({ data: full() }); setResult(r); track("calculator_result", { route: r.route }); setTimeout(() => resRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); }
    catch { setError("The calculator could not run. Please try again."); }
    finally { setBusy(false); }
  };
  const persist = async (custom: boolean) => {
    setSaving(custom ? "quote" : "save"); setError(null);
    try {
      const r = await save({ data: { input: full(), ...contact, wantsCustomQuote: custom, sourcePage: "/calculator", utm: readUtm() } });
      setSaved({ reference: r.reference, custom }); setResult(r.result); track("generate_lead", { lead_source: custom ? "calculator_quote" : "calculator" });
    } catch (e) { setError(e instanceof Error && /Too many|valid/i.test(e.message) ? e.message : "We could not save your estimate. Please check your details and try again."); }
    finally { setSaving(""); }
  };
  const contactOk = contact.fullName.trim().length >= 2 && /^\S+@\S+\.\S+$/.test(contact.email);

  return (
    <PageShell>
      <PageHero eyebrow="Setup calculator" crumbs={[{ label: "Setup calculator" }]} title="Which UAE setup fits your business?" lead="Ten questions. You get a recommended route, a jurisdiction shortlist with the reasons behind it, the approvals your activity involves and, where fees have been verified, an itemised estimate." />
      <Section>
        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <Q n={1} label="What will the business do?" htmlFor="c-act">
              <select id="c-act" className="sb-input" value={input.activity} onChange={(e) => set("activity", e.target.value)}>
                {INDUSTRY_GROUPS.map((g) => <optgroup key={g.title} label={g.title}>{g.slugs.map((s) => <option key={s} value={s}>{industryBySlug(s)?.name}</option>)}</optgroup>)}
                <option value="other">Something else</option>
              </select>
              <input aria-label="Describe the activity (optional)" className="sb-input mt-2" maxLength={300} placeholder="Describe it in a few words (optional)" value={input.activityText} onChange={(e) => set("activityText", e.target.value)} />
            </Q>
            <Q n={2} label="Who are your customers?"><Seg label="Target market" value={input.market} onChange={(v) => set("market", v)} options={MARKETS} /></Q>
            <Q n={3} label="Preferred emirate" htmlFor="c-em">
              <select id="c-em" className="sb-input sm:max-w-xs" value={input.emirate} onChange={(e) => set("emirate", e.target.value as CalcInput["emirate"])}>
                <option value="any">No preference</option>{EMIRATES.map((e) => <option key={e} value={e}>{e}</option>)}
              </select>
            </Q>
            <Q n={4} label="Mainland or free zone?"><Seg label="Structure preference" value={input.structure} onChange={(v) => set("structure", v)} options={STRUCTS} /></Q>
            <div className="grid gap-x-10 sm:grid-cols-2">
              <Q n={5} label="Shareholders" htmlFor="c-sh"><Num id="c-sh" value={input.shareholders} onChange={(n) => set("shareholders", n)} min={1} max={20} /></Q>
              <Q n={6} label="Residence visas needed" htmlFor="c-vi"><Num id="c-vi" value={input.visas} onChange={(n) => set("visas", n)} min={0} max={50} /></Q>
            </div>
            <Q n={7} label="Office requirement"><Seg label="Office requirement" value={input.office} onChange={(v) => set("office", v)} options={OFFICES} /></Q>
            <Q n={8} label="Budget for setup (AED, optional)" htmlFor="c-bu"><input id="c-bu" inputMode="numeric" className="sb-input sm:max-w-xs" placeholder="e.g. 25,000" value={budget} onChange={(e) => { setBudget(e.target.value.replace(/[^\d,]/g, "")); setResult(null); }} /></Q>
            <Q n={9} label="Do you need a UAE corporate bank account?"><Seg label="Banking" value={input.banking ? "yes" : "no"} onChange={(v) => set("banking", v === "yes")} options={[["yes", "Yes"], ["no", "Not now"]]} /></Q>
            <Q n={10} label="Anything else about how you will operate? (optional)" htmlFor="c-op"><textarea id="c-op" className="sb-input min-h-[80px]" maxLength={1000} placeholder="Staff numbers, import/export, storage, partners abroad…" value={input.operations} onChange={(e) => set("operations", e.target.value)} /></Q>
            <button type="button" className="sb-btn mt-2" onClick={calculate} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}Show my recommendation</button>
            {error && !result && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
          </div>
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <Notice title="How this calculator works">
              Recommendations follow published licensing rules: who you sell to, what premises you need and what each zone focuses on. Fees appear only where our team has verified them against the authority's own source and dated the check. Where they have not, we say so and quote in writing instead of guessing.
            </Notice>
          </aside>
        </div>
      </Section>

      {result && (
        <section ref={resRef} className="scroll-mt-24 border-t border-border bg-muted/40 py-12 md:py-16" aria-live="polite">
          <div className="sb-container">
            <div className="sb-eyebrow">Your recommendation</div>
            <h2 className="sb-h2 mt-3">{result.route === "mainland" ? "A mainland company" : result.route === "free_zone" ? "A free zone company" : "Mainland or free zone — both can work"}</h2>
            <p className="sb-lead mt-3 max-w-3xl">{result.routeReason}</p>

            <div className="mt-8 grid gap-4 lg:grid-cols-2">
              {result.shortlist.map((s: PricedShortlistItem, i: number) => (
                <article key={s.key} className="sb-card flex flex-col p-6">
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="sb-h3"><span className="mr-2 font-display text-sm tabular-nums text-brass">{String(i + 1).padStart(2, "0")}</span>{s.name}</h3>
                    <span className="shrink-0 text-[13px] text-muted-foreground">{s.type === "mainland" ? "Mainland" : "Free zone"} · {s.emirate}</span>
                  </div>
                  <div className="mt-4"><CheckList items={s.reasons} /></div>
                  <div className="mt-5 border-t border-border pt-4 text-sm">
                    {s.priced ? (
                      <>
                        <table className="w-full">
                          <caption className="sr-only">Itemised estimate for {s.name}</caption>
                          <tbody>
                            {s.lines.map((l, k) => (
                              <tr key={k} className="align-top"><td className="py-1 pr-3">{l.label}{l.qty > 1 ? ` × ${l.qty}` : ""}<span className="block text-[11px] text-muted-foreground">{CATEGORY_LABEL[l.category]}{l.recurring ? " · recurs annually" : ""} · verified {l.verifiedOn}{l.sourceUrl && <> · <a className="underline" href={l.sourceUrl} target="_blank" rel="noopener noreferrer nofollow">source</a></>}</span></td><td className="py-1 text-right tabular-nums">{formatAed(l.amount)}</td></tr>
                            ))}
                            <tr><td className="py-1 pr-3 text-muted-foreground">VAT 5% (where applicable)</td><td className="py-1 text-right tabular-nums">{formatAed(s.vat)}</td></tr>
                            <tr className="border-t border-border font-semibold"><td className="py-2 pr-3">Estimated total</td><td className="py-2 text-right tabular-nums">{formatAed(s.total)}</td></tr>
                          </tbody>
                        </table>
                        {s.withinBudget !== null && <p className="mt-2 text-[13px] text-muted-foreground">{s.withinBudget ? "Within the budget you entered." : "Above the budget you entered. Ask us about a smaller package or staged payments."}</p>}
                        <p className="mt-2 text-[12px] text-muted-foreground">Only the verified items listed are included. Other costs (for example premises, external approvals or medical tests) may apply.</p>
                      </>
                    ) : (
                      <p className="text-muted-foreground"><strong className="text-foreground">Fees: confirmed in writing.</strong> We have not published verified fees for this jurisdiction yet, so we will not show a number we cannot stand behind. Request a custom quotation below and you will receive an itemised one.</p>
                    )}
                  </div>
                  <a href={s.href} className="sb-link mt-4 text-sm">Read the {s.name} profile</a>
                </article>
              ))}
            </div>

            {result.notes.length > 0 && <div className="mt-8"><h3 className="sb-h3 mb-3">Things to know</h3><CheckList items={result.notes} tone="dash" /></div>}

            <div className="mt-10 grid gap-8 rounded-xl border border-border bg-card p-6 md:p-8 lg:grid-cols-[1fr_1.2fr]">
              <div>
                <h3 className="sb-h3">{saved ? "Saved" : "Save this estimate"}</h3>
                {saved ? (
                  <p className="mt-2 flex gap-2 text-sm leading-relaxed text-muted-foreground" role="status"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden /><span>Reference <strong className="text-foreground">{saved.reference}</strong>. {saved.custom ? "A consultant will send your itemised quotation within one working day." : "Quote this reference when you speak to us."}</span></p>
                ) : (
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Get a reference number and a PDF copy, or ask for a custom quotation with every fee itemised for your exact case.</p>
                )}
                {saved && (
                  <div className="mt-5 flex flex-wrap gap-3">
                    <button type="button" className="sb-btn" onClick={() => downloadPdf(saved.reference, contact.fullName, full(), result)}><Download className="h-4 w-4" aria-hidden />Download PDF</button>
                    <a className="sb-btn-outline" href={`/book-consultation?topic=${encodeURIComponent(`Estimate ${saved.reference}`)}`}>Book a consultation</a>
                  </div>
                )}
              </div>
              {!saved && (
                <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); persist(false); }} noValidate>
                  <div className="sm:col-span-2"><label className="sb-label" htmlFor="s-n">Full name</label><input id="s-n" className="sb-input" autoComplete="name" maxLength={200} value={contact.fullName} onChange={(e) => setContact({ ...contact, fullName: e.target.value })} /></div>
                  <div><label className="sb-label" htmlFor="s-e">Email</label><input id="s-e" type="email" className="sb-input" autoComplete="email" maxLength={320} value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} /></div>
                  <div><label className="sb-label" htmlFor="s-p">Phone / WhatsApp (optional)</label><input id="s-p" type="tel" className="sb-input" autoComplete="tel" maxLength={40} value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} /></div>
                  <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden"><label>Website<input tabIndex={-1} autoComplete="off" value={contact.website} onChange={(e) => setContact({ ...contact, website: e.target.value })} /></label></div>
                  {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
                  <div className="flex flex-wrap gap-3 sm:col-span-2">
                    <button type="button" className="sb-btn" disabled={!contactOk || !!saving} onClick={() => persist(true)}>{saving === "quote" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}Request custom quotation</button>
                    <button type="submit" className="sb-btn-outline" disabled={!contactOk || !!saving}>{saving === "save" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}Save & get PDF</button>
                  </div>
                </form>
              )}
            </div>
            <div className="mt-6"><Notice>This is an estimate to help you compare options, not a quotation or a guarantee of eligibility. Licences, visas and bank accounts are granted by the relevant authority or bank.</Notice></div>
          </div>
        </section>
      )}
    </PageShell>
  );
}
