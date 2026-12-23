// The working part of the homepage: describe a business and see where it can be licensed, why, and what to watch for.
// Every line comes from the same rules and official lists as the setup finder and the price page.
import * as React from "react";
import { ArrowRight, Building2, Search } from "lucide-react";
import { ZoneLogo } from "@/components/platform/ZoneLogo";
import { FollowUp } from "@/components/plan/FollowUp";
import { aed } from "@/data/packages";
import { briefFrom, briefWhatsApp, saveBrief } from "@/lib/brief";
import { estimateFor } from "@/lib/estimate";
import { readIntent, type Answers } from "@/lib/intent";

const EXAMPLES = ["Consultancy for clients abroad", "Restaurant in Dubai Marina", "Online clothing store", "Gents barbershop in Sharjah", "Trading company", "AI software reseller"];

export function AnswerCard() {
  const [text, setText] = React.useState("");
  const [plan, setPlan] = React.useState<{ text: string; answers: Answers }>({ text: EXAMPLES[0], answers: {} });
  const i = React.useMemo(() => readIntent(plan.text, plan.answers), [plan]);
  const est = React.useMemo(() => estimateFor(i), [i]);
  const { rec } = est;
  const unclear = i.confidence === "low";
  const options = unclear ? [] : rec.shortlist.slice(0, 3);
  const q = i.questions[0];
  const price = est.fits ? `${est.pack.name}, from ${aed(est.pack.from)}` : "";
  const brief = briefFrom(i, plan.answers, { options: options.map((o) => o.name), price });

  const go = (t: string, answers: Answers = {}) => {
    const next = { text: t, answers }; setPlan(next);
    const n = readIntent(t, answers), e = estimateFor(n);
    saveBrief(briefFrom(n, answers, { options: n.confidence === "low" ? [] : e.rec.shortlist.slice(0, 3).map((o) => o.name), price: e.fits ? `${e.pack.name}, from ${aed(e.pack.from)}` : "" }));
  };
  const submit = (e: React.FormEvent) => { e.preventDefault(); const t = text.trim(); if (t.length > 1) go(t); };
  const keep = () => saveBrief(brief);
  const place = i.emirate && !i.emirateIsMarket ? ` in ${i.emirate}` : "";
  const title = i.reserved && unclear ? `${i.reserved}: a consultant checks this first`
    : unclear ? "Tell us a little more"
      : rec.route === "mainland" ? `You need a mainland licence${place}`
        : rec.route === "free_zone" ? `A free zone company fits${place ? `, ${place.trim()}` : ""}` : "Mainland or free zone can both work";
  const why = i.reserved && unclear ? "This field has its own regulator. We do not name a jurisdiction until a consultant has checked your exact activity with it."
    : unclear ? "We could not match these words to a licensed activity with confidence, so we will not guess. Say what you sell or do, or answer a few short questions." : rec.routeReason;
  const qs = `q=${encodeURIComponent(plan.text)}&resume=1`;

  return (
    <div className="min-w-0 sb-panel p-5 sm:p-7">
      {/* Pressed before the page has finished loading, the browser sends the words to the setup finder by itself. */}
      <form onSubmit={submit} action="/calculator" className="relative">
        <label htmlFor="home-idea" className="sb-label !text-[17px]">What do you want to open?</label>
        <input id="home-idea" name="q" className="sb-input !min-h-[58px] !rounded-full !pl-5 !pr-[66px] !text-[17px]" maxLength={500} autoComplete="off" enterKeyHint="go" placeholder="Your business, and where" value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" aria-label="Show the answer" className="sb-btn absolute bottom-[6px] right-[6px] !h-[46px] !min-h-0 !w-[46px] !p-0"><Search className="h-5 w-5" aria-hidden /></button>
      </form>
      <div className="sb-scroll-x -mx-5 mt-3 flex gap-1.5 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Examples">
        {EXAMPLES.map((x) => <button key={x} type="button" aria-pressed={plan.text === x} className="sb-chip shrink-0 !px-3.5" onClick={() => { setText(""); go(x); }}>{x}</button>)}
      </div>

      <div className="mt-6" aria-live="polite">
        <div key={plan.text + JSON.stringify(plan.answers)} className="sb-answer">
          <p className="text-[15px] leading-snug text-muted-foreground">{i.label && !unclear ? <>{i.label}{place}</> : <>“{plan.text.length > 90 ? `${plan.text.slice(0, 90)}…` : plan.text}”</>}</p>
          <h2 className="mt-1 text-[25px] font-medium leading-[1.12] tracking-[-0.035em] sm:text-[29px]">{title}</h2>
          <p className="mt-2.5 text-[16px] leading-relaxed text-[#2F374E]">{why}</p>

          {q && !(i.reserved && unclear) && <div className="mt-4"><FollowUp q={q} onAnswer={(a) => go(plan.text, { ...plan.answers, ...a })} /></div>}

          {options.length > 0 && (
            <ul className="mt-3 divide-y divide-foreground/10" aria-label="Where to license it">
              {options.map((o) => (
                <li key={o.key}>
                  <a href={o.href} className="group grid grid-cols-[72px_1fr_auto] items-start gap-3.5 py-3.5">
                    <span className="block h-9 w-[72px]">{o.type === "mainland" ? <span className="grid h-full place-items-center"><Building2 className="h-6 w-6 text-primary" strokeWidth={1.6} aria-hidden /></span>
                      : <span className="grid h-14 w-28 origin-top-left scale-[0.643] place-items-center"><ZoneLogo slug={o.key} name={o.name} size="sm" decorative flush /></span>}</span>
                    <span className="min-w-0"><span className="block text-[17px] font-medium leading-tight">{o.name}</span>
                      <span className="mt-1 block text-[14.5px] leading-snug text-[#2F374E]">{o.reasons.find((r) => /list:/.test(r)) ?? o.reasons[0]}</span>
                      <span className="mt-1 block text-[14px] leading-snug text-muted-foreground">Keep in mind: {o.limits[0].charAt(0).toLowerCase() + o.limits[0].slice(1)}</span></span>
                    <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-foreground/35 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
          )}
          {!unclear && rec.regulated && rec.approvalBodies.length > 0 && <p className="border-t border-foreground/10 pt-3 text-[15px] leading-relaxed"><span className="font-medium">Approvals usually needed:</span> {rec.approvalBodies.slice(0, 3).join(", ")}{i.emirate ? "" : ". These are the Dubai bodies; other emirates have their own"}.</p>}
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        {unclear && i.reserved
          ? <><a data-own href={briefWhatsApp(brief)} onClick={keep} target="_blank" rel="noopener noreferrer" className="sb-btn flex-1">Ask on WhatsApp</a><a href="/book-consultation" onClick={keep} className="sb-btn-outline flex-1">Meet a consultant</a></>
          : unclear ? <a href={`/calculator?${qs}`} onClick={keep} className="sb-btn flex-1">Answer a few questions</a>
            : <><a href={`/pricing?${qs}#estimate`} onClick={keep} className="sb-btn flex-1">See my price</a><a href={`/calculator?${qs}`} onClick={keep} className="sb-btn-outline flex-1">Compare in detail</a></>}
      </div>
    </div>
  );
}
