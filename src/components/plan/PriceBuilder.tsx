// Instant estimate: the visitor sets the business, people, visas and workspace, and sees the confirmed starting price
// or a plain statement that this case has to be quoted. No contact details are asked for here.
import * as React from "react";
import { Check, Minus, Plus } from "lucide-react";
import { FollowUp } from "@/components/plan/FollowUp";
import { aed } from "@/data/packages";
import { EMIRATES } from "@/data";
import { briefBooking, briefFrom, briefWhatsApp, loadBrief, saveBrief } from "@/lib/brief";
import { CATEGORY_LABEL, formatAed, priceShortlist, type PublicPricingItem } from "@/lib/calculator";
import { estimateFor, type LineState } from "@/lib/estimate";
import { intentToInput, readIntent, type Answers, type Office } from "@/lib/intent";
import { needsPremises } from "@/lib/kinds";

const OFFICES: [Office, string][] = [["none", "No office"], ["flexi", "Shared desk"], ["office", "Private office"], ["warehouse", "Warehouse or workshop"]];
const STATE: Record<LineState, string> = { included: "In the starting price", quoted: "Quoted for you", none: "Not needed" };

function Stepper({ label, hint, value, min, max, onChange }: { label: string; hint: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  const b = "grid h-11 w-11 place-items-center rounded-full bg-white shadow-sm disabled:opacity-35";
  return (
    <div className="flex items-center justify-between gap-4">
      <div><p className="text-[16px] font-medium">{label}</p><p className="text-[14.5px] text-muted-foreground">{hint}</p></div>
      <div className="flex shrink-0 items-center rounded-full bg-[#F1F3F8] p-1" role="group" aria-label={label}>
        <button type="button" className={b} aria-label={`Fewer: ${label.toLowerCase()}`} disabled={value <= min} onClick={() => onChange(value - 1)}><Minus className="h-4 w-4" aria-hidden /></button>
        <span className="w-10 text-center text-[18px] font-medium tabular-nums" aria-live="polite">{value}</span>
        <button type="button" className={b} aria-label={`More: ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onChange(value + 1)}><Plus className="h-4 w-4" aria-hidden /></button>
      </div>
    </div>
  );
}

export function PriceBuilder({ items }: { items: PublicPricingItem[] }) {
  const [text, setText] = React.useState("");
  const [answers, setAnswers] = React.useState<Answers>({});
  React.useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q")?.slice(0, 500);
    const b = loadBrief();
    if (b && (!q || q === b.text)) { setText(b.text); setAnswers(b.answers); } else if (q) setText(q);
  }, []);
  const i = React.useMemo(() => readIntent(text, answers), [text, answers]);
  const est = React.useMemo(() => estimateFor(i), [i]);
  const visas = i.visas ?? 0, owners = i.shareholders ?? 1;
  const premises = !!i.kind && needsPremises(i.kind);
  const office = i.office ?? "flexi";
  const options = i.confidence === "low" ? [] : est.rec.shortlist.map((o) => o.name);
  const brief = briefFrom({ ...i, visas, shareholders: owners, office: i.kind || answers.office ? office : i.office }, answers, { options, price: est.fits && text ? `${est.pack.name}, from ${aed(est.pack.from)}` : "" });
  const briefKey = JSON.stringify(brief);
  React.useEffect(() => { if (text.trim().length > 1) saveBrief(brief);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [briefKey]);
  const set = (a: Answers) => { setAnswers((x) => ({ ...x, ...a })); };
  const verified = i.confidence === "low" ? [] : priceShortlist(est.rec.shortlist, items, intentToInput(i)).filter((x) => x.priced);
  const q = i.questions.find((x) => x.id !== "emirate");
  const has = text.trim().length > 1;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-start">
      <div className="sb-card space-y-6 p-5 sm:p-7">
        <div>
          <label htmlFor="pb-idea" className="sb-label !text-[17px]">Your business</label>
          <textarea id="pb-idea" rows={2} className="sb-input !min-h-[76px] resize-none !py-3 !text-[17px]" maxLength={500} placeholder="For example: consultancy for clients in Europe" value={text} onChange={(e) => { setText(e.target.value); setAnswers(({ kind: _k, detail: _d, market: _m, ...rest }) => rest); }} />
          <p className="mt-1.5 min-h-[22px] text-[15px] text-muted-foreground" aria-live="polite">{!has ? "" : i.confidence === "low" ? (i.reserved ? `${i.reserved}: a consultant checks this first.` : "We cannot place this yet. Say what you sell or do.") : <>We read this as: <span className="font-medium text-foreground">{i.label}</span></>}</p>
          {has && q && i.confidence !== "low" && <div className="mt-2"><FollowUp q={q} onAnswer={set} /></div>}
        </div>
        <div>
          <label htmlFor="pb-em" className="sb-label !text-[16px]">Where will you be based?</label>
          <select id="pb-em" className="sb-input !text-[16px]" value={i.emirateIsMarket ? "any" : i.emirate ?? "any"} onChange={(e) => set({ emirate: e.target.value as Answers["emirate"] })}>
            <option value="any">Not decided yet</option>{EMIRATES.map((e) => <option key={e} value={e}>{e}</option>)}
          </select>
        </div>
        <Stepper label="Shareholders" hint="People or companies who own it" value={owners} min={1} max={20} onChange={(n) => set({ shareholders: n })} />
        <Stepper label="Residence visas" hint="You, partners and staff" value={visas} min={0} max={20} onChange={(n) => set({ visas: n })} />
        <fieldset>
          <legend className="text-[16px] font-medium">Workspace</legend>
          {premises ? <p className="mt-1 text-[15px] leading-relaxed text-muted-foreground">Your own premises, because customers come to you.</p> : (
            <div className="mt-2.5 flex flex-wrap gap-1.5">{OFFICES.map(([v, t]) => <button key={v} type="button" aria-pressed={office === v} className="sb-chip !min-h-[44px] !px-4" onClick={() => set({ office: v })}>{t}</button>)}</div>
          )}
        </fieldset>
        <label className="flex items-start gap-3 text-[16px] leading-snug"><input type="checkbox" className="mt-0.5 h-5 w-5 accent-[var(--night)]" checked={!!i.remote} onChange={(e) => set({ remote: e.target.checked })} />I want to set up without travelling to the UAE</label>
      </div>

      <div className="sb-card overflow-hidden lg:sticky lg:top-24" aria-live="polite">
        <div className="sb-dark p-5 sm:p-7">
          <p className="text-[15px] text-white/90">Instant estimate. Not a quotation.</p>
          {est.fits ? (
            <><p className="mt-2 text-[17px]">{est.pack.name}, from</p><p className="text-[44px] font-medium leading-none tracking-[-0.045em] tabular-nums sm:text-[56px]">{aed(est.pack.from)}</p></>
          ) : <p className="mt-2 text-[30px] font-medium leading-tight tracking-[-0.035em] sm:text-[36px]">This needs a written quotation</p>}
          <p className="mt-3 text-[16px] leading-relaxed">{est.why}</p>
        </div>
        <div className="p-5 sm:p-7">
          <table className="w-full text-left">
            <caption className="sr-only">What the estimate covers, line by line</caption>
            <thead><tr className="text-[14px] text-muted-foreground"><th scope="col" className="pb-2 font-normal">Cost</th><th scope="col" className="pb-2 text-right font-normal">First year</th></tr></thead>
            <tbody className="divide-y divide-foreground/10 border-t border-foreground/10">
              {est.lines.map((l) => (
                <tr key={l.group + l.what} className="align-top">
                  <th scope="row" className="py-3 pr-4 font-normal"><span className="block text-[16px] font-medium leading-snug">{l.group}</span><span className="block text-[14.5px] leading-snug text-muted-foreground">{l.what}{l.yearly && l.state !== "none" ? `. Again: ${l.yearly.charAt(0).toLowerCase() + l.yearly.slice(1)}` : ""}</span></th>
                  <td className={`w-[132px] py-3 text-right text-[15px] leading-snug ${l.state === "included" ? "font-medium text-primary" : "text-muted-foreground"}`}>{l.state === "included" && <Check className="mr-1 inline h-4 w-4" aria-hidden />}{STATE[l.state]}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {verified.map((o) => (
            <div key={o.key} className="mt-5 border-t border-foreground/10 pt-4">
              <h3 className="text-[17px] font-medium">Verified fees, {o.name}</h3>
              <ul className="mt-2 space-y-1.5 text-[15px]">{o.lines.map((l, k) => <li key={k} className="flex justify-between gap-4"><span>{l.label}{l.qty > 1 ? ` × ${l.qty}` : ""} <span className="text-muted-foreground">({CATEGORY_LABEL[l.category].toLowerCase()}, checked {l.verifiedOn})</span></span><span className="tabular-nums">{formatAed(l.amount)}</span></li>)}
                <li className="flex justify-between gap-4 border-t border-foreground/10 pt-1.5 font-medium"><span>With VAT where it applies</span><span className="tabular-nums">{formatAed(o.total)}</span></li></ul>
            </div>
          ))}
          <p className="mt-4 text-[15px] leading-relaxed"><span className="font-medium">Next year</span> you renew the licence{visas > 0 ? ", the establishment card" : ""}{office === "none" && !premises ? "" : " and the workspace"}. Your quotation puts that amount in its own column.</p>
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            <a href="#quote" className="sb-btn sm:col-span-2">Get the exact price in writing</a>
            <a data-own href={briefWhatsApp(brief)} target="_blank" rel="noopener noreferrer" className="sb-btn-outline">Send on WhatsApp</a>
            <a href={briefBooking(brief)} className="sb-btn-outline">Meet a consultant</a>
          </div>
        </div>
      </div>
    </div>
  );
}
