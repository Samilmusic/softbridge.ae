// The opening of the homepage: describe a business and see where it can be licensed, why, and what to watch for.
// Every line comes from the same rules and official lists as the setup finder and the price page.
import * as React from "react";
import { ArrowRight, Building2, Search } from "lucide-react";
import { ZoneLogo } from "@/components/platform/ZoneLogo";
import { FollowUp } from "@/components/plan/FollowUp";
import { LICENCE_FROM, aed } from "@/data/packages";
import { briefFrom, briefWhatsApp, saveBrief } from "@/lib/brief";
import { estimateFor } from "@/lib/estimate";
import { readIntent, type Answers } from "@/lib/intent";

const EXAMPLES = ["Restaurant in Dubai Marina", "Consultancy for clients abroad", "Online clothing store", "Barbershop in Sharjah"];

export function HomeOpening() {
  const [text, setText] = React.useState("");
  const [plan, setPlan] = React.useState<{ text: string; answers: Answers }>({ text: "", answers: {} });
  const panel = React.useRef<HTMLDivElement>(null);
  const asked = plan.text !== "";
  const i = React.useMemo(() => readIntent(plan.text, plan.answers), [plan]);
  const est = React.useMemo(() => estimateFor(i), [i]);
  const { rec } = est;
  const unclear = i.confidence === "low";
  const options = unclear ? [] : rec.shortlist.slice(0, 3);
  const q = i.questions[0];
  const price = est.pack ? `${est.pack.name}, from ${aed(est.pack.from)}` : "";
  const brief = briefFrom(i, plan.answers, { options: options.map((o) => o.name), price });

  const go = (t: string, answers: Answers = {}) => {
    const next = { text: t, answers }; setPlan(next);
    const n = readIntent(t, answers), e = estimateFor(n);
    saveBrief(briefFrom(n, answers, { options: n.confidence === "low" ? [] : e.rec.shortlist.slice(0, 3).map((o) => o.name), price: e.pack ? `${e.pack.name}, from ${aed(e.pack.from)}` : "" }));
  };
  // Bring a new answer into view; follow-up questions update it in place.
  React.useEffect(() => {
    if (!plan.text) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    panel.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  }, [plan.text]);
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
    <>
      <section className="px-2 md:px-4">
        <div className="sb-hero relative isolate flex min-h-[min(780px,calc(100svh-84px))] flex-col justify-end overflow-hidden rounded-[32px] text-white md:rounded-[36px]">
          <picture>
            <source media="(max-width: 760px)" srcSet="/media/hero-dubai-tall.webp" />
            <img src="/media/hero-dubai.webp" srcSet="/media/hero-dubai-1600.webp 1600w, /media/hero-dubai.webp 2400w" sizes="100vw" alt="Dubai under a low sun, with the Burj Khalifa above Sheikh Zayed Road" fetchPriority="high" className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_35%]" />
          </picture>
          {/* The shade is tied to the words, so the headline stays readable on short screens too. */}
          <div className="relative">
          <div aria-hidden className="absolute inset-x-0 bottom-0 -top-32" style={{ background: "linear-gradient(90deg, rgb(18 25 58 / 0.8), rgb(18 25 58 / 0.7) 640px, rgb(18 25 58 / 0.12) 1300px)", maskImage: "linear-gradient(transparent, #000 170px)", WebkitMaskImage: "linear-gradient(transparent, #000 170px)" }} />
          <div className="sb-container sb-hero-in relative py-8 md:py-14">
            <h1 className="sb-display max-w-[12.5em] !text-white !text-[clamp(2.4rem,min(5.2vw,9svh),4.9rem)]">Your UAE company, with the full price first</h1>
            <p className="mt-5 text-[19px] leading-snug text-white md:text-[24px]">Company setup from <strong className="whitespace-nowrap font-medium">{aed(LICENCE_FROM)}</strong>, website included. <a href="/pricing#packages" className="whitespace-nowrap underline decoration-white/50 underline-offset-4 hover:decoration-white">See all prices</a></p>
            {/* Pressed before the page has finished loading, the browser sends the words to the setup finder by itself. */}
            <form onSubmit={submit} action="/calculator" className="mt-7 max-w-[620px] md:mt-9">
              <label htmlFor="home-idea" className="sr-only">What do you want to open?</label>
              <div className="flex items-center rounded-full bg-white p-1.5 shadow-[0_24px_60px_-24px_rgb(0_0_0/0.6)] focus-within:ring-4 focus-within:ring-white/35">
                <input id="home-idea" name="q" className="h-[52px] min-w-0 flex-1 rounded-full bg-transparent pl-5 pr-2 text-[17px] text-foreground outline-none placeholder:text-[#5A6277] md:text-[19px]" maxLength={500} autoComplete="off" enterKeyHint="go" placeholder="What do you want to open?" value={text} onChange={(e) => setText(e.target.value)} />
                <button type="submit" className="sb-btn shrink-0 max-sm:!w-[52px] max-sm:!p-0"><Search className="h-5 w-5 sm:hidden" aria-hidden /><span className="max-sm:sr-only">Find my licence</span></button>
              </div>
            </form>
            <div className="sb-scroll-x -mx-5 mt-3.5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label="Examples">
              {EXAMPLES.map((x) => <button key={x} type="button" aria-pressed={plan.text === x} className="min-h-[42px] shrink-0 rounded-full border border-white/35 px-4 text-[15px] text-white transition-colors hover:bg-white hover:text-foreground aria-pressed:bg-white aria-pressed:text-foreground bg-[rgb(18_25_58/0.62)]" onClick={() => { setText(x); go(x); }}>{x}</button>)}
            </div>
          </div>
          </div>
        </div>
      </section>

      <div ref={panel} className="scroll-mt-[84px]" aria-live="polite">
        {asked && (
          <section className="px-2 pt-2 md:px-4 md:pt-4" aria-label="Your answer">
            <div className="sb-panel">
              <div key={plan.text + JSON.stringify(plan.answers)} className="sb-answer sb-container grid gap-7 py-8 md:py-12 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
                <div>
                  <p className="text-[16px] leading-snug text-muted-foreground">{i.label && !unclear ? <>{i.label}{place}</> : <>“{plan.text.length > 90 ? `${plan.text.slice(0, 90)}…` : plan.text}”</>}</p>
                  <h2 className="mt-1.5 text-[30px] font-medium leading-[1.08] tracking-[-0.04em] md:text-[42px]">{title}</h2>
                  <p className="mt-3.5 max-w-[34em] text-[17px] leading-relaxed text-[#2F374E]">{why}</p>
                  {q && !(i.reserved && unclear) && <div className="mt-5"><FollowUp q={q} onAnswer={(a) => go(plan.text, { ...plan.answers, ...a })} /></div>}
                  <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                    {unclear && i.reserved
                      ? <><a data-own href={briefWhatsApp(brief)} onClick={keep} target="_blank" rel="noopener noreferrer" className="sb-btn">Ask on WhatsApp</a><a href="/book-consultation" onClick={keep} className="sb-btn-outline">Meet a consultant</a></>
                      : unclear ? <a href={`/calculator?${qs}`} onClick={keep} className="sb-btn">Answer a few questions</a>
                        : <><a href={`/pricing?${qs}#estimate`} onClick={keep} className="sb-btn">See my price</a><a href={`/calculator?${qs}`} onClick={keep} className="sb-btn-outline">Compare in detail</a></>}
                  </div>
                </div>
                <div>
                  {options.length > 0 && (
            <ul className="divide-y divide-foreground/10" aria-label="Where to license it">
              {options.map((o) => (
                <li key={o.key}>
                  <a href={o.href} className="group grid grid-cols-[72px_1fr_auto] items-start gap-4 py-4 md:gap-6">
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
            </div>
          </section>
        )}
      </div>
    </>
  );
}
