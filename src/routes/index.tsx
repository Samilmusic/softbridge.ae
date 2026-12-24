import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Building2, Check } from "lucide-react";
import { PageShell, FaqList, faqJsonLd, seo } from "@/components/platform/ui";
import { EnquiryForm } from "@/components/platform/EnquiryForm";
import { HomeOpening } from "@/components/home/AnswerCard";
import { AuthorityBand } from "@/components/home/AuthorityBand";
import { ZoneLogo, ZONES_WITH_LOGO } from "@/components/platform/ZoneLogo";
import { WorkGrid } from "@/components/home/WorkGrid";
import { FREE_ZONES } from "@/data";
import { FAQ_GROUPS } from "@/data/faqs";
import { TEAM } from "@/data/team";
import { PACKS, type Pack } from "@/data/packages";
import { OFFICE, SITE, WA_LINK, TRACK_RECORD } from "@/lib/site";

const ASKED = [
  "Can a foreigner own 100% of a UAE company?",
  "Can I set up a company without travelling to the UAE?",
  "How long does it take?",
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

/** The few things people ask about first. The full list per package is on /pricing. */
const HIGHLIGHTS: Record<Pack["slug"], string[]> = {
  starter: ["Trade licence", "Professional website", "Tax registration support"],
  remote: ["Everything in the first", "Sign from abroad", "Bank file prepared"],
  "all-inclusive": ["Trade licence and website", "One residence visa, Emirates ID", "Bank application support"],
};
const STEPS: [string, string][] = [
  ["Tell us the business", "You get the licence, the authority and the price in writing."],
  ["Send your passport copy", "We prepare the papers. You sign."],
  ["Get your licence", "We file, follow every approval and collect it."],
  ["Start working", "Visas, tax, bank file and renewals stay with us."],
];

function Home() {
  return (
    <PageShell home>
      <HomeOpening />

      <AuthorityBand />

      <section className="px-2 md:px-4" id="why">
        <div className="relative isolate overflow-hidden rounded-[32px] bg-[var(--night)] text-white md:rounded-[36px]">
          <picture>
            <source media="(max-width: 760px)" srcSet="/media/dubai-night-tall.webp" />
            <img src="/media/dubai-night.webp" srcSet="/media/dubai-night-1400.webp 1400w, /media/dubai-night.webp 2800w" sizes="100vw" alt="Sheikh Zayed Road in Dubai at night, with the Burj Khalifa behind" loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover" />
          </picture>
          <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(16_22_43/0)_0%,rgb(16_22_43/0.3)_45%,rgb(16_22_43/0.88)_100%)]" />
          <div className="sb-container pb-8 pt-[230px] md:pb-14 md:pt-[330px]">
            <h2 className="max-w-[9em] text-[46px] font-medium leading-[0.98] tracking-[-0.05em] !text-white md:text-[84px]">{TRACK_RECORD.headline}</h2>
            <ul className="mt-8 grid grid-cols-2 gap-2.5 md:mt-12 lg:grid-cols-4 lg:gap-4" aria-label="Where we register most often">
              {TRACK_RECORD.most.map((m) => { const slug = m.to.split("/").pop()!; return (
                <li key={m.name}><a href={m.to} className="group flex h-full flex-col rounded-[24px] bg-white p-3 text-foreground md:p-4">
                  <span className="grid h-[76px] place-items-center px-1.5 md:h-[96px] [&_img]:h-auto [&_img]:max-w-full">{ZONES_WITH_LOGO.includes(slug) ? <ZoneLogo slug={slug} name={m.name} size="md" decorative flush /> : <Building2 className="h-10 w-10 text-primary" strokeWidth={1.4} aria-hidden />}</span>
                  <span className="mt-1 flex items-center justify-between gap-2 text-[16px] font-medium leading-tight md:text-[18px]">{m.name}<ArrowRight className="h-4 w-4 shrink-0 text-foreground/35 transition-transform group-hover:translate-x-1" aria-hidden /></span>
                </a></li>); })}
            </ul>
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-28" id="prices">
        <div className="sb-container">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <h2 className="sb-h2">Three starting prices</h2>
            <a href="/pricing#estimate" className="sb-btn">Work out my price</a>
          </div>
          <ul className="mt-9 grid gap-4 lg:mt-12 lg:grid-cols-3 lg:gap-5">
            {PACKS.map((p, i) => { const on = i === 2; return (
              <li key={p.slug} className={`flex flex-col rounded-[28px] p-7 lg:p-9 ${on ? "sb-dark" : "bg-white shadow-[var(--panel-shadow)]"}`}>
                <h3 className="text-[20px] font-medium tracking-[-0.02em]">{["Company only", "From abroad", "Company and your visa"][i]}</h3>
                <p className="mt-6 text-[16px]">from AED</p>
                <p className="text-[64px] font-medium leading-[0.95] tracking-[-0.06em] tabular-nums lg:text-[72px]">{p.from.toLocaleString("en-US")}</p>
                <ul className="mt-7 space-y-2.5 text-[17px]">{HIGHLIGHTS[p.slug].map((x) => <li key={x} className="flex items-center gap-2.5"><Check className={`h-[18px] w-[18px] shrink-0 ${on ? "" : "text-primary"}`} aria-hidden />{x}</li>)}</ul>
              </li>); })}
          </ul>
          <p className="mt-5 text-[16px] text-muted-foreground">For eligible activities and jurisdictions. <a href="/pricing#packages" className="sb-link">What each one covers</a></p>
        </div>
      </section>

      <section className="px-2 md:px-4" id="team">
        <div className="sb-panel py-14 lg:py-24">
          <div className="sb-container">
            <div className="flex flex-wrap items-end justify-between gap-5">
              <h2 className="sb-h2">The people on your file</h2>
              <a href="/book-consultation" className="sb-btn">Book a meeting</a>
            </div>
            <ul className="mt-10 grid grid-cols-2 gap-x-5 gap-y-9 text-center lg:mt-14 lg:grid-cols-4 lg:gap-x-10">
              {TEAM.map((p) => (
                <li key={p.name}>
                  <img src={p.photo} alt={`${p.name}, ${p.role}`} loading="lazy" width={800} height={800} className="aspect-square h-auto w-full rounded-full object-cover" />
                  <p className="mt-5 text-[22px] font-medium leading-tight tracking-[-0.03em] lg:text-[26px]">{p.name}</p>
                  <p className="text-[16px] text-muted-foreground">{p.role}</p>
                </li>
              ))}
            </ul>
            <p className="mt-8 text-[18px]">{OFFICE.line1}, {OFFICE.area}, or by video. In English, Filipino and Urdu.</p>
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-28" id="work">
        <div className="sb-container">
          <h2 className="sb-h2 max-w-[17em]">What we take care of</h2>
          <WorkGrid />
        </div>
      </section>

      <section className="px-2 md:px-4" id="choose">
        <a href="/atlas" className="group relative isolate block overflow-hidden rounded-[32px] text-white md:rounded-[36px]">
          <img src="/media/dubai-satellite.webp" alt="Satellite picture of the Dubai coast" loading="lazy" width={1500} height={890} className="absolute inset-0 -z-10 h-full w-full object-cover" />
          <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(8_30_60/0.78)_0%,rgb(8_30_60/0.35)_55%,rgb(8_30_60/0)_100%)]" />
          <div className="sb-container flex min-h-[440px] flex-col justify-between py-10 md:min-h-[600px] md:py-16">
            <h2 className="sb-h2 max-w-[10em] !text-white md:!text-[64px] md:!leading-none">{FREE_ZONES.length} free zones and registries on one real map</h2>
            <span className="sb-btn-light self-start !bg-white">Open the map<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden /></span>
          </div>
        </a>
      </section>

      <section className="py-16 lg:py-28" id="steps">
        <div className="sb-container">
          <h2 className="sb-h2">Four steps. Your part is small.</h2>
          <ol className="mt-9 grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:mt-14 lg:grid-cols-4">
            {STEPS.map(([t, d], i) => (
              <li key={t}>
                <span aria-hidden className="block text-[68px] font-medium leading-none tracking-[-0.06em] text-primary lg:text-[88px]">{i + 1}</span>
                <h3 className="mt-4 text-[22px] font-medium leading-tight tracking-[-0.03em]">{t}</h3>
                <p className="mt-2 text-[17px] leading-relaxed text-muted-foreground">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="quote" className="scroll-mt-20 px-2 md:px-4">
        <div className="relative isolate overflow-hidden rounded-[32px] bg-[var(--night)] py-10 text-white md:rounded-[36px] lg:py-20">
          <img src="/media/dubai-interchange.webp" alt="" loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover" />
          <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(120deg,rgb(16_22_43/0.88)_0%,rgb(50_70_165/0.72)_60%,rgb(16_22_43/0.5)_100%)]" />
          <div className="sb-container grid gap-9 lg:grid-cols-[1fr_minmax(0,540px)] lg:gap-14">
            <div>
              <h2 className="sb-h2 !text-white md:!text-[60px] md:!leading-none">Get your price in writing</h2>
              <p className="mt-5 max-w-[24em] text-[19px] leading-relaxed lg:text-[21px]">Free, itemised, within one working day.</p>
              <div className="mt-7 flex flex-wrap gap-2.5">
                <a href={WA_LINK} target="_blank" rel="noopener noreferrer" className="sb-btn-light !bg-white">WhatsApp</a>
                <a href={`tel:+${SITE.phoneRaw}`} className="sb-btn-light !bg-white">{SITE.phone}</a>
              </div>
            </div>
            <div className="text-foreground"><EnquiryForm title="Your quotation" submitLabel="Send me the price" messageLabel="Anything we should know? (optional)" /></div>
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
