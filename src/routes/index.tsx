import { createFileRoute } from "@tanstack/react-router";
import * as React from "react";
import { ArrowRight, Check } from "lucide-react";
import { PageShell, FaqList, faqJsonLd, seo } from "@/components/platform/ui";
import { ScrollFilm } from "@/components/home/ScrollFilm";
import { EXAMPLES } from "@/components/finder/Finder";
import { FREE_ZONES, INDUSTRIES } from "@/data";
import { FAQ_GROUPS } from "@/data/faqs";
import { TEAM } from "@/data/team";
import { ACTIVITY_SOURCES, TOTAL_ACTIVITIES } from "@/lib/activities";
import { OFFICE, SITE, WA_LINK } from "@/lib/site";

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
    description: `Open a company in Dubai or anywhere in the UAE: trade licence, residence visas, tax registration and bank file, on the mainland or in ${FREE_ZONES.length} free zones and registries. Speak to a consultant in Business Bay or online.`,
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

const SERVICES: [string, string, string][] = [
  ["Company formation", "Activity check, trade name, application and licence, for a mainland company, a free zone company, a branch or a holding.", "/services#company-formation"],
  ["Visas and residence", "Entry permit, medical test, Emirates ID and residence for owners, staff and family, plus Golden and Green Visa files.", "/services#visa-residency"],
  ["Bank account file", "Business profile, ownership chart and supporting documents in the form banks ask for, and an introduction to banks that suit you.", "/services#banking-finance"],
  ["Tax and accounting", "Corporate tax and VAT registration, bookkeeping and filing dates, arranged before the first deadline.", "/services"],
  ["Government paperwork", "Establishment card, labour file, attestation, permits and submissions to government offices.", "/services#pro-government"],
  ["Renewals and changes", "Licence and visa renewals, new activities, new partners, a new address, or an orderly closure.", "/services"],
];

const COMPARE: [string, string, string][] = [
  ["Who licenses you", "The economic department of the emirate", "The authority of that free zone"],
  ["Where you can sell", "Directly to customers anywhere in the UAE", "Inside the zone and abroad; UAE mainland sales usually need a distributor, a branch or a permit"],
  ["Premises", "A leased office, shop or warehouse for most activities", "Often a shared desk or office inside the zone"],
  ["Foreign ownership", "100% for most commercial and industrial activities", "100%"],
  ["Often chosen for", "Shops, restaurants, clinics, contracting, local services", "Consulting, online business, trading, media, holding companies"],
];

function Home() {
  const [idea, setIdea] = React.useState("");
  return (
    <PageShell film>
      <ScrollFilm>
        <div>
          <h1 className="sb-film-h !text-[clamp(2.3rem,5vw,4.3rem)]">Open your company in Dubai.</h1>
          <p className="sb-film-p max-w-[36em]">We find the right licence for your business, file it, and stay for the visas, the tax registration and the bank paperwork. Mainland or free zone, in all seven emirates.</p>
          <form className="mt-6" action="/calculator" method="get" onSubmit={(e) => { if (idea.trim().length < 2) { e.preventDefault(); document.getElementById("home-idea")?.focus(); } }}>
            <label htmlFor="home-idea" className="block text-[15px] font-medium">What business do you want to start?</label>
            <div className="mt-2.5 flex flex-col gap-2.5 sm:flex-row">
              <input id="home-idea" name="q" list="home-ideas" className="sb-input !min-h-[54px] flex-1 !bg-white !text-[17px] !text-[oklch(0.2_0.03_268)]" maxLength={200} autoComplete="off" enterKeyHint="go" placeholder="For example, a restaurant" value={idea} onChange={(e) => setIdea(e.target.value)} />
              <datalist id="home-ideas">{EXAMPLES.map((x) => <option key={x} value={x} />)}</datalist>
              <button type="submit" className="sb-btn-glow !min-h-[54px] shrink-0">See my options <ArrowRight className="h-4 w-4" aria-hidden /></button>
            </div>
          </form>
          <p className="mt-4 text-[15px] text-white/90">Free, no sign-up. Or <a className="sb-link !text-white" href="/book-consultation">speak to a consultant</a>.</p>
        </div>

        <div>
          <h2 className="sb-film-h">First decision: mainland or free zone.</h2>
          <p className="sb-film-p">A <strong>mainland</strong> company can sell to anyone in the UAE and open a shop, clinic or restaurant on the street. A <strong>free zone</strong> company has its own authority, often a ready desk, and suits consulting, online business and international trade.</p>
          <p className="sb-film-p">Choose wrong and you pay for a licence that does not cover your work. We check your exact activity before you pay for anything.</p>
          <a href="#choose" className="sb-btn-light mt-6">Compare the two</a>
        </div>

        <div>
          <h2 className="sb-film-h">Live here with your family.</h2>
          <p className="sb-film-p">Your company can sponsor your residence visa, then visas for your staff. Once you are resident and meet the income rules, you can sponsor your husband or wife and children.</p>
          <p className="sb-film-p">We book the medical test and Emirates ID appointments and follow the file until the visa is issued. The number of visas depends on your licence and office, so we settle that at the start.</p>
          <a href="/services#visa-residency" className="sb-btn-light mt-6">Visas and residence</a>
        </div>

        <div>
          <h2 className="sb-film-h">Walk into the bank prepared.</h2>
          <p className="sb-film-p">Many new companies get their licence and then wait on the bank account. Banks want to see what you do, who you trade with and where your money comes from.</p>
          <p className="sb-film-p">We build that file with you and introduce you to banks that fit your business. The decision is always the bank's, and nobody can honestly promise it.</p>
          <a href="/services/banking-preparation" className="sb-btn-light mt-6">What the bank will ask</a>
        </div>

        <div>
          <h2 className="sb-film-h">Four steps to a working company.</h2>
          <ol className="mt-5 space-y-3.5 text-[16px] leading-relaxed lg:text-[17px]">
            {[
              ["Plan", "Activity, emirate and structure, with a written quotation that separates government fees from ours."],
              ["Apply", "Trade name, documents and approvals. You sign; we file."],
              ["Licence", "Your licence is issued and you receive the company documents."],
              ["Run", "Visas, tax registration, bank file and renewals."],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-4"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/45 font-display text-[15px]">{i + 1}</span><span><strong className="font-semibold">{t}.</strong> <span className="text-white/90">{d}</span></span></li>
            ))}
          </ol>
        </div>

        <div>
          <h2 className="sb-film-h">Come and talk it through.</h2>
          <p className="sb-film-p">Bring the idea. Leave knowing which licence you need, where, what it involves and what happens next. In English, Arabic or Persian.</p>
          <p className="sb-film-p"><strong>{OFFICE.line1}</strong><br />{OFFICE.area}, {OFFICE.city}</p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <a href="/book-consultation" className="sb-btn-glow">Speak to a consultant</a>
            <a href={WA_LINK} target="_blank" rel="noopener noreferrer" className="sb-btn-light">WhatsApp</a>
            <a href={`tel:+${SITE.phoneRaw}`} className="sb-btn-light">{SITE.phone}</a>
          </div>
        </div>
      </ScrollFilm>

      <section className="py-16 lg:py-28">
        <div className="sb-container">
          <h2 className="sb-h2 max-w-2xl !text-[clamp(1.75rem,3.4vw,2.9rem)]">One team, from the first question to the yearly renewal</h2>
          <ul className="mt-9 grid gap-x-12 border-t border-foreground/12 md:grid-cols-2 lg:mt-14">
            {SERVICES.map(([t, d, h]) => (
              <li key={t} className="border-b border-foreground/12">
                <a href={h} className="group flex items-start justify-between gap-6 py-6">
                  <span><span className="block font-display text-[21px] font-semibold leading-tight group-hover:text-primary">{t}</span><span className="mt-2 block text-[16px] leading-relaxed text-muted-foreground">{d}</span></span>
                  <ArrowRight className="mt-1 h-5 w-5 shrink-0 text-foreground/30 transition-transform group-hover:translate-x-1 group-hover:text-primary" aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="choose" className="sb-tint scroll-mt-6 border-y border-foreground/10 py-16 lg:py-28">
        <div className="sb-container">
          <h2 className="sb-h2 max-w-2xl !text-[clamp(1.75rem,3.4vw,2.9rem)]">Mainland or free zone, side by side</h2>
          <p className="sb-lead mt-4">The general rule. Your activity can change it, which is why we check the authority's own list first.</p>
          <div className="sb-card mt-9 overflow-hidden">
            <div className="hidden grid-cols-[0.8fr_1.2fr_1.2fr] gap-8 border-b border-foreground/12 px-7 py-5 font-display text-[19px] font-semibold md:grid"><span /><span>Mainland</span><span>Free zone</span></div>
            <dl className="divide-y divide-foreground/10">
              {COMPARE.map(([k, m, f]) => (
                <div key={k} className="grid gap-2 px-5 py-5 md:grid-cols-[0.8fr_1.2fr_1.2fr] md:gap-8 md:px-7">
                  <dt className="font-semibold">{k}</dt>
                  <dd className="text-[16px] leading-relaxed text-foreground/85"><span className="block text-[14px] font-medium text-primary md:hidden">Mainland</span>{m}</dd>
                  <dd className="text-[16px] leading-relaxed text-foreground/85"><span className="block text-[14px] font-medium text-primary md:hidden">Free zone</span>{f}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a href="/calculator" className="sb-btn">Which one fits me? <ArrowRight className="h-4 w-4" aria-hidden /></a>
            <a href="/free-zones" className="sb-btn-outline">All {FREE_ZONES.length} free zones and registries</a>
            <a href="/mainland" className="sb-btn-outline">Mainland by emirate</a>
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-28">
        <div className="sb-container grid gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <h2 className="sb-h2 !text-[clamp(1.6rem,2.6vw,2.2rem)]">What we need from you to start</h2>
            <ul className="mt-6 space-y-3.5 text-[17px]">
              {["Passport copy of each owner and manager", "Three names you would like for the company", "A few lines about what the business will do", "Proof of address and a short professional profile"].map((x) => (
                <li key={x} className="flex gap-3"><Check className="mt-1 h-5 w-5 shrink-0 text-primary" aria-hidden />{x}</li>
              ))}
            </ul>
            <p className="mt-6 text-[16px] leading-relaxed text-muted-foreground">Some activities, such as health, food, education and finance, need extra approvals. We list them for you before you commit.</p>
          </div>
          <div>
            <h2 className="sb-h2 !text-[clamp(1.6rem,2.6vw,2.2rem)]">Your licence is a list of activities</h2>
            <p className="mt-6 text-[17px] leading-relaxed text-muted-foreground">A UAE licence only covers the activities written on it. We loaded {TOTAL_ACTIVITIES.toLocaleString("en")} of them from {ACTIVITY_SOURCES.length} lists the authorities publish, so you can look yours up by name. Dubai's mainland list is not among them yet; we confirm those with the authority.</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <a className="sb-btn-outline" href="/activities">Search activities</a>
              <a className="sb-btn-outline" href="/industries">{INDUSTRIES.length} industry guides</a>
            </div>
          </div>
        </div>
      </section>

      <section className="sb-dark py-16 lg:py-28">
        <div className="sb-container">
          <h2 className="sb-h2 max-w-2xl !text-[clamp(1.75rem,3.4vw,2.9rem)] text-white">The people who will handle your file</h2>
          <ul className="mt-10 grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-4 lg:gap-x-8">
            {TEAM.map((p) => (
              <li key={p.name}>
                <img src={p.photo} alt={`${p.name}, ${p.role}`} loading="lazy" className="aspect-[4/5] w-full rounded-[20px] object-cover" />
                <h3 className="mt-4 font-display text-[20px] font-semibold text-white">{p.name}</h3>
                <p className="text-[15px] text-[var(--gold-soft)]">{p.role}</p>
                <p className="mt-1.5 text-[15px] leading-relaxed text-white/75">{p.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="py-16 lg:py-28">
        <div className="sb-container grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <div>
            <h2 className="sb-h2 !text-[clamp(1.75rem,3.4vw,2.9rem)]">Before you ask</h2>
            <p className="sb-lead mt-4">Something else on your mind? Call <a className="sb-link" href={`tel:+${SITE.phoneRaw}`}>{SITE.phone}</a>, {SITE.hours.replace("Mon–Fri: ", "Monday to Friday, ")}.</p>
            <a href="/faq" className="sb-btn-outline mt-6">All questions</a>
          </div>
          <FaqList items={QUESTIONS} />
        </div>
      </section>

      <section className="sb-dark py-16 lg:py-24">
        <div className="sb-container flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <h2 className="sb-h2 !text-[clamp(1.75rem,3.4vw,2.9rem)] text-white">Tell us what you want to build</h2>
            <p className="sb-lead mt-4">Meet us at {OFFICE.line1}, {OFFICE.area}, or by video call.</p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <a href="/book-consultation" className="sb-btn-glow">Speak to a consultant</a>
            <a href="/atlas" className="sb-btn-light">Explore the UAE map</a>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
