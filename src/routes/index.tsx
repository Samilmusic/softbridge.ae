import { createFileRoute } from "@tanstack/react-router";
import * as React from "react";
import { ArrowRight, Check } from "lucide-react";
import { PageShell, FaqList, faqJsonLd, seo } from "@/components/platform/ui";
import { EnquiryForm } from "@/components/platform/EnquiryForm";
import { AnswerCard, type Answer } from "@/components/home/AnswerCard";
import { EMIRATES, FREE_ZONES } from "@/data";
import { FAQ_GROUPS } from "@/data/faqs";
import { TEAM } from "@/data/team";
import { ACTIVITY_SOURCES, TOTAL_ACTIVITIES } from "@/lib/activities";
import { OFFICE, SITE, WA_LINK, TRACK_RECORD } from "@/lib/site";

const ASKED = [
  "Can a foreigner own 100% of a UAE company?",
  "Can I set up a company without travelling to the UAE?",
  "What documents are needed?",
  "How long does it take?",
  "Is there corporate tax in the UAE?",
  "Can you guarantee a bank account?",
];
const QUESTIONS = ASKED.map((q) => FAQ_GROUPS.flatMap((g) => g.items).find((x) => x.q === q)).filter((x) => !!x);

export const Route = createFileRoute("/")({
  head: () => seo({
    title: "Soft Bridge | Company formation in Dubai and the UAE",
    description: `We open your company in the UAE: trade licence, residence visas, tax registration and bank file. Mainland or ${FREE_ZONES.length} free zones and registries, with a written, itemised price before you pay.`,
    path: "/",
    extraScripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org", "@type": "ProfessionalService", name: SITE.name, url: SITE.website, telephone: SITE.phone, email: SITE.email,
        address: { "@type": "PostalAddress", streetAddress: OFFICE.line1, addressLocality: `${OFFICE.area}, ${OFFICE.city}`, addressCountry: "AE" },
        areaServed: "AE",
      }),
    }, faqJsonLd(QUESTIONS)],
  }),
  component: Home,
});

const WORK: [string, string, string][] = [
  ["Trade licence", "Name, activity, application and approvals, on the mainland or in a free zone.", "/services#company-formation"],
  ["Residence visas", "Yours, your family's and your staff's: medical test, Emirates ID, stamping.", "/services#visa-residency"],
  ["Bank account file", "The profile and documents banks ask for, and an introduction to suitable banks.", "/services/banking-preparation"],
  ["Tax registration", "Corporate tax and VAT, then bookkeeping and filing dates.", "/services"],
  ["Office or desk", "A flexi desk, office, shop or warehouse that satisfies your licence.", "/services"],
  ["Yearly renewals", "Licence, visas and establishment card, before they expire.", "/services"],
];

/** The lines every quotation carries. No amounts here: they depend on the case. */
const LINES: [string, string, boolean][] = [
  ["Licence and registration", "Paid to the authority", true],
  ["Government fees", "Paid to the authority", false],
  ["Visas, per person", "Paid to the authority", false],
  ["Office or desk", "Paid to the landlord or zone", true],
  ["Our service charge", "Paid to Soft Bridge", false],
  ["VAT", "Where it applies", false],
];
/** Real records, copied from the authorities' published lists (see /activities). */
const RECORDS: [string, string, string][] = [
  ["7220010", "Artificial Intelligence Developing Service", "Dubai Silicon Oasis"],
  ["5219-04", "General Trading", "DMCC"],
  ["743004", "Advertising Agency", "Jafza"],
];
const STEPS: [string, string, string][] = [
  ["Plan", "Tell us the business, who owns it and how many visas you need.", "We name the licence, the authority and the full price in writing."],
  ["Apply", "Send passport copies and three company names. Sign what we prepare.", "We file the application and follow every approval."],
  ["Licence", "Pay the authority's fees shown in your quotation.", "We collect the licence and company documents for you."],
  ["Run", "Attend the medical test, Emirates ID and bank appointments.", "We handle visas, tax registration, the bank file and renewals."],
];
const COMPARE: [string, string, string][] = [
  ["Sell to", "Anyone in the UAE", "The zone and abroad; the mainland usually through a distributor, branch or permit"],
  ["Premises", "Your own office, shop or warehouse for most activities", "Often a shared desk or office in the zone"],
  ["Foreign ownership", "100% for most activities", "100%"],
  ["Good for", "Shops, restaurants, clinics, contracting", "Consulting, online business, trading, holding"],
];

function Home() {
  const [ask, setAsk] = React.useState<Answer | null>(null);
  return (
    <PageShell home>
      <section className="sb-container grid gap-9 pb-16 pt-8 lg:grid-cols-[1fr_minmax(0,540px)] lg:items-start lg:gap-14 lg:pb-24 lg:pt-14">
        <div className="lg:pt-10">
          <h1 className="sb-display !text-[clamp(2.55rem,4.7vw,4.35rem)]">We open your <span className="whitespace-nowrap">company in the UAE</span></h1>
          <p className="mt-5 max-w-[31em] text-[18px] leading-relaxed text-[#2F374E] lg:mt-7 lg:text-[21px] lg:leading-[1.5]">Licence, visas, tax registration and bank file, all handled by one team in Dubai. You see the full price in writing before you pay.</p>
          <div className="mt-7 flex flex-wrap gap-2.5 lg:mt-9">
            <a href="#quote" className="sb-btn">Get my price</a>
            <a href={WA_LINK} target="_blank" rel="noopener noreferrer" className="sb-btn-light">WhatsApp us</a>
          </div>
          <p className="mt-5 flex gap-2.5 text-[16px] text-[#2F374E] lg:hidden"><Check className="mt-1 h-4 w-4 shrink-0" aria-hidden />{TRACK_RECORD.headline}</p>
          <ul className="mt-9 hidden space-y-3 text-[17px] text-[#2F374E] lg:block">
            {[TRACK_RECORD.headline, "100% foreign ownership for most businesses", `Mainland in all ${EMIRATES.length} emirates, plus ${FREE_ZONES.length} free zones and registries`, "English, Arabic and Persian"].map((x) => <li key={x} className="flex gap-3"><Check className="mt-1 h-[18px] w-[18px] shrink-0" aria-hidden />{x}</li>)}
          </ul>
        </div>
        <AnswerCard onQuote={setAsk} />
      </section>

      <section className="px-2 md:px-4" id="work">
        <div className="sb-panel py-14 lg:py-24">
          <div className="sb-container">
            <h2 className="sb-h2 max-w-[17em]">What we do, from first form to yearly renewal</h2>
            <ul className="mt-10 grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:mt-14 lg:grid-cols-3 lg:gap-y-12">
              {WORK.map(([t, d, h]) => (
                <li key={t}><a href={h} className="group block"><span className="flex items-center gap-2 text-[22px] font-medium tracking-[-0.03em]">{t}<ArrowRight className="h-[18px] w-[18px] text-foreground/35 transition-transform group-hover:translate-x-1 group-hover:text-foreground" aria-hidden /></span><span className="mt-2 block max-w-[24em] text-[17px] leading-relaxed text-muted-foreground">{d}</span></a></li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-28" id="why">
        <div className="sb-container">
          <h2 className="sb-h2">Why Soft Bridge</h2>
          <div className="mt-9 grid gap-4 lg:mt-12 lg:grid-cols-12 lg:gap-5">
            <article className="sb-card grid gap-7 p-6 sm:p-8 lg:col-span-12 lg:grid-cols-[1fr_1.5fr] lg:items-center lg:gap-14 lg:p-10">
              <div>
                <h3 className="max-w-[12em] text-[32px] font-medium leading-[1.08] tracking-[-0.04em] lg:text-[42px]">{TRACK_RECORD.headline}</h3>
                <p className="mt-3 max-w-[28em] text-[17px] leading-relaxed text-muted-foreground">These are the four places we register most often. Your activity decides whether one of them suits you.</p>
              </div>
              <ol className="grid gap-2 sm:grid-cols-2">
                {TRACK_RECORD.most.map((m, i) => (
                  <li key={m.name}><a href={m.to} className="sb-soft group flex items-center gap-4 !rounded-[20px] px-5 py-4 transition-colors hover:bg-[#E9EDF6]">
                    <span className="w-4 text-[20px] font-medium text-primary">{i + 1}</span>
                    <span className="flex-1"><span className="block text-[18px] font-medium leading-snug">{m.name}</span><span className="block text-[15px] text-muted-foreground">{m.place}</span></span>
                    <ArrowRight className="h-4 w-4 text-foreground/35 transition-transform group-hover:translate-x-1" aria-hidden />
                  </a></li>
                ))}
              </ol>
            </article>
            <article className="sb-card p-6 sm:p-8 lg:col-span-7">
              <h3 className="text-[25px] font-medium leading-tight tracking-[-0.035em]">You see where every dirham goes</h3>
              <p className="mt-2.5 max-w-[34em] text-[17px] leading-relaxed text-muted-foreground">Our quotation separates the authority's fees from our own charge and marks what you pay again next year.</p>
              <ul className="sb-soft mt-6 px-4 sm:px-5" aria-label="How a quotation is laid out">
                {LINES.map(([a, b, again], i) => (
                  <li key={a} className={`grid grid-cols-[1fr_auto] items-center gap-x-4 py-3 text-[16px] sm:grid-cols-[1.1fr_1.2fr_auto] ${i ? "border-t border-foreground/8" : ""}`}>
                    <span className="font-medium">{a}</span>
                    <span className={`col-start-1 text-[15px] sm:col-start-auto ${b === "Paid to Soft Bridge" ? "font-medium text-primary" : "text-muted-foreground"}`}>{b}</span>
                    <span className="col-start-2 row-span-2 row-start-1 w-[88px] text-right text-[14px] text-muted-foreground sm:col-start-3 sm:row-span-1">{again ? "Every year" : ""}</span>
                  </li>
                ))}
              </ul>
            </article>

            <article className="sb-card flex flex-col p-6 sm:p-8 lg:col-span-5">
              <h3 className="text-[25px] font-medium leading-tight tracking-[-0.035em]">We check your activity first</h3>
              <p className="mt-2.5 text-[17px] leading-relaxed text-muted-foreground">A licence only covers the activities written on it. We look yours up in the authority's own list before you pay: {TOTAL_ACTIVITIES.toLocaleString("en")} activities from {ACTIVITY_SOURCES.length} published lists.</p>
              <ul className="mt-6 space-y-2">
                {RECORDS.map(([c, n, z]) => <li key={c} className="sb-soft !rounded-[18px] px-4 py-3"><span className="block text-[16px] font-medium leading-snug">{n}</span><span className="mt-0.5 block text-[14px] text-muted-foreground"><span className="tabular-nums">{c}</span>, {z}</span></li>)}
              </ul>
              <a href="/activities" className="sb-btn-outline mt-6 self-start">Search the lists</a>
            </article>

            <article className="sb-dark rounded-[28px] p-6 sm:p-8 lg:col-span-5">
              <h3 className="text-[25px] font-medium leading-tight tracking-[-0.035em]">We say no when it is no</h3>
              <p className="mt-4 text-[19px] leading-relaxed">If a cheaper free zone will not let you do the work, we tell you. If anyone promises you a bank account, be careful: only the bank decides. We make sure your file is ready for it.</p>
            </article>

            <article className="sb-card p-6 sm:p-8 lg:col-span-7">
              <h3 className="text-[25px] font-medium leading-tight tracking-[-0.035em]">You know who has your file</h3>
              <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
                {TEAM.map((p) => <li key={p.name}><img src={p.photo} alt="" loading="lazy" className="aspect-square w-full rounded-[22px] object-cover object-top" /><span className="mt-3 block text-[17px] font-medium leading-tight">{p.name}</span><span className="block text-[15px] text-muted-foreground">{p.role}</span></li>)}
              </ul>
            </article>
          </div>
        </div>
      </section>

      <section className="px-2 md:px-4" id="steps">
        <div className="sb-panel py-14 lg:py-24">
          <div className="sb-container">
            <h2 className="sb-h2">Four steps. Your part is small.</h2>
            <div className="mt-9 lg:mt-12">
              <div className="hidden grid-cols-[180px_1fr_1fr] gap-10 pb-3 text-[16px] text-muted-foreground md:grid"><span /><span>You</span><span>Soft Bridge</span></div>
              <ol>
                {STEPS.map(([t, you, we], i) => (
                  <li key={t} className="grid gap-3 border-t border-foreground/10 py-6 md:grid-cols-[180px_1fr_1fr] md:gap-10 md:py-7">
                    <span className="text-[25px] font-medium leading-tight tracking-[-0.035em]">{i + 1}. {t}</span>
                    <span className="text-[17px] leading-relaxed text-muted-foreground"><span className="mr-1.5 font-medium text-foreground md:hidden">You:</span>{you}</span>
                    <span className="text-[17px] leading-relaxed"><span className="mr-1.5 font-medium md:hidden">Us:</span>{we}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      <section id="choose" className="scroll-mt-20 py-16 lg:py-28">
        <div className="sb-container">
          <h2 className="sb-h2">Mainland or free zone?</h2>
          <div className="mt-9 grid gap-4 md:grid-cols-2 lg:mt-12 lg:gap-5">
            {([["Mainland", 1, "/mainland", "Mainland by emirate"], ["Free zone", 2, "/free-zones", `See all ${FREE_ZONES.length}`]] as const).map(([t, col, href, cta]) => (
              <article key={t} className="sb-card flex flex-col p-6 sm:p-8">
                <h3 className="text-[28px] font-medium tracking-[-0.035em]">{t}</h3>
                <dl className="mt-5 flex-1 space-y-4">
                  {COMPARE.map((r) => <div key={r[0]}><dt className="text-[15px] text-muted-foreground">{r[0]}</dt><dd className="mt-0.5 text-[17px] leading-snug">{r[col]}</dd></div>)}
                </dl>
                <a href={href} className="sb-btn-outline mt-7 self-start">{cta}</a>
              </article>
            ))}
          </div>
          <p className="mt-5 max-w-[44em] text-[16px] leading-relaxed text-muted-foreground">This is the general rule. Your exact activity can change it, so we confirm it with the authority.</p>
        </div>
      </section>

      <section id="quote" className="scroll-mt-20 px-2 md:px-4">
        <div className="sb-dark rounded-[36px] py-10 lg:py-20">
          <div className="sb-container grid gap-9 lg:grid-cols-[1fr_minmax(0,540px)] lg:gap-14">
            <div>
              <h2 className="sb-h2">Get your price in writing</h2>
              <p className="mt-4 max-w-[30em] text-[18px] leading-relaxed lg:text-[20px]">Leave a phone number or an email. A consultant replies within one working day with the right licence and an itemised quotation. It costs nothing.</p>
              <div className="mt-7 flex flex-wrap gap-2.5">
                <a href={WA_LINK} target="_blank" rel="noopener noreferrer" className="sb-btn-light">WhatsApp</a>
                <a href={`tel:+${SITE.phoneRaw}`} className="sb-btn-light">{SITE.phone}</a>
                <a href="/book-consultation" className="sb-btn-light">Meet a consultant</a>
              </div>
              <p className="mt-7 text-[17px] leading-relaxed">{OFFICE.line1}, {OFFICE.area}, {OFFICE.city}<br />{SITE.hours.replace("Mon–Fri: ", "Monday to Friday, ")}</p>
            </div>
            <EnquiryForm title="Your quotation" submitLabel="Send me the price" interest={ask?.label} context={ask?.summary} messageLabel="Anything we should know? (optional)" />
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-28">
        <div className="sb-container grid gap-8 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
          <div>
            <h2 className="sb-h2">Questions we hear most</h2>
            <a href="/faq" className="sb-btn-outline mt-6">All questions</a>
          </div>
          <FaqList items={QUESTIONS} />
        </div>
      </section>
    </PageShell>
  );
}
