import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, MapPin, CalendarDays, Calculator } from "lucide-react";
import { PageShell, Section, Monogram, ArrowLink, CheckList, FaqList, CtaBand, Notice, seo, faqJsonLd } from "@/components/platform/ui";
import { EnquiryForm } from "@/components/platform/EnquiryForm";
import { FAQS } from "@/components/site/FAQ";
import { PACKAGES } from "@/components/site/Packages";
import { EMIRATES, FREE_ZONES, MAINLAND, INDUSTRIES, INDUSTRY_GROUPS, industryBySlug, zonesIn } from "@/data";
import { SERVICE_CATEGORIES, DIGITAL_SOLUTIONS, ALL_SERVICES } from "@/data/services";
import { ARTICLES, formatDate } from "@/lib/blog";
import { OFFICE, SITE, officeIsOpen } from "@/lib/site";
import ifzaPhoto from "@/assets/ifza-recognition.jpg";

const organization = {
  type: "application/ld+json",
  children: JSON.stringify({
    "@context": "https://schema.org",
    "@type": ["Organization", "ProfessionalService"],
    "@id": `${SITE.website}/#organization`,
    name: SITE.name, alternateName: SITE.shortName, url: SITE.website, email: SITE.email, telephone: `+${SITE.phoneRaw}`,
    logo: `${SITE.website}/logo-sb.png`,
    description: "Independent UAE business setup consultancy: mainland and free zone company formation, visas, banking preparation, compliance and digital solutions.",
    areaServed: { "@type": "Country", name: "United Arab Emirates" },
    knowsLanguage: ["en", "ar", "fa"],
    address: { "@type": "PostalAddress", streetAddress: OFFICE.line1, addressLocality: `${OFFICE.area}, ${OFFICE.city}`, addressRegion: "Dubai", addressCountry: "AE" },
    contactPoint: { "@type": "ContactPoint", telephone: `+${SITE.phoneRaw}`, contactType: "customer service", availableLanguage: ["English", "Arabic", "Persian"] },
  }),
};
const website = { type: "application/ld+json", children: JSON.stringify({ "@context": "https://schema.org", "@type": "WebSite", "@id": `${SITE.website}/#website`, url: SITE.website, name: SITE.shortName, publisher: { "@id": `${SITE.website}/#organization` } }) };

export const Route = createFileRoute("/")({
  head: () => seo({
    title: "Soft Bridge — UAE Company Formation & Business Solutions, Dubai",
    description: "Set up and run a business in the UAE with one team: mainland and free zone company formation, visas, banking preparation, tax and compliance, and digital solutions. Business Bay, Dubai.",
    path: "/",
    extraScripts: [organization, website, faqJsonLd(FAQS)],
  }),
  component: Index,
});

const ROUTES = [
  { title: "Mainland", href: "/mainland", body: "Licensed by an emirate's economic department. Trade with anyone in the UAE, open shops and outlets, bid for government work.", meta: `${MAINLAND.length} emirates` },
  { title: "Free zone", href: "/free-zones", body: "Licensed by a zone authority. Full foreign ownership, packaged licences and sector communities for international and online business.", meta: `${FREE_ZONES.filter((z) => z.kind !== "offshore").length} zones profiled` },
  { title: "Offshore", href: "/free-zones/rak-icc", body: "An international company for holding assets and shares or contracting outside the UAE. No trade licence, no visas.", meta: "RAK ICC" },
];

const HOW = [
  "Tell us about the business in a consultation or through the calculator.",
  "Receive a recommended structure and a written quotation with every fee itemised.",
  "We prepare and submit the application; you sign, in person or remotely where allowed.",
  "Licence issued. We continue with visas, bank application, tax registration and renewals.",
];

function Index() {
  const open = officeIsOpen();
  const posts = [...ARTICLES].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 3);
  return (
    <PageShell>
      {/* Hero */}
      <section className="border-b border-border">
        <div className="sb-container grid gap-12 py-14 md:py-20 lg:grid-cols-[1.25fr_1fr] lg:items-center">
          <div>
            <div className="sb-eyebrow">UAE business setup · Dubai</div>
            <h1 className="mt-5 font-display text-[2.4rem] font-semibold leading-[1.04] tracking-tight md:text-[3.6rem]" style={{ textWrap: "balance" }}>Set up your UAE company, and everything it needs to run.</h1>
            <p className="sb-lead mt-6 max-w-xl">Licence, visas, bank application, tax registration and the systems behind the business, handled by one accountable team. You see every fee before you pay it.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="/book-consultation" className="sb-btn"><CalendarDays className="h-4 w-4" aria-hidden />Book a consultation</a>
              <a href="/calculator" className="sb-btn-outline"><Calculator className="h-4 w-4" aria-hidden />Calculate setup cost</a>
            </div>
            <p className="mt-6 flex items-start gap-2 text-sm text-muted-foreground"><MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /><span>{OFFICE.short}{!open && <> · <a className="sb-link" href="/dubai-office">opening 25 December 2026</a></>}</span></p>
          </div>
          <div className="lg:pl-6"><EnquiryForm kind="quote" title="Get an itemised quotation" submitLabel="Request quotation" messageLabel="What are you planning? (optional)" compact /></div>
        </div>
        <div className="border-t border-border">
          <dl className="sb-container grid grid-cols-2 divide-border py-5 text-sm md:grid-cols-4 md:divide-x">
            {[[String(FREE_ZONES.length), "free zone and offshore jurisdictions profiled"], [String(MAINLAND.length), "emirates covered for mainland licences"], [String(INDUSTRIES.length), "industry licensing guides"], [String(ALL_SERVICES.length), "corporate services, each labelled by who delivers it"]].map(([n, l]) => (
              <div key={l} className="flex items-baseline gap-3 py-2 md:px-6 md:first:pl-0"><dt className="order-2 leading-snug text-muted-foreground">{l}</dt><dd className="order-1 font-display text-2xl font-semibold tabular-nums">{n}</dd></div>
            ))}
          </dl>
        </div>
      </section>

      {/* Routes */}
      <Section eyebrow="Start here" title="Three ways to incorporate" lead="The right structure follows from who you sell to and what premises you need. Not sure? The calculator gives a reasoned answer in ten questions.">
        <div className="grid gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-3">
          {ROUTES.map((r) => (
            <a key={r.title} href={r.href} className="group flex flex-col bg-card p-6 transition-colors hover:bg-muted/50">
              <span className="text-[12px] font-semibold uppercase tracking-wider text-brass">{r.meta}</span>
              <h3 className="mt-2 font-display text-2xl font-semibold">{r.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{r.body}</p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">Explore <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden /></span>
            </a>
          ))}
        </div>
      </Section>

      {/* Jurisdictions */}
      <Section className="border-t border-border bg-muted/40" eyebrow="Jurisdiction directory" title="Every emirate, mainland and free zone">
        <div className="divide-y divide-border border-y border-border">
          {EMIRATES.map((e) => {
            const m = MAINLAND.find((x) => x.emirate === e);
            const zs = zonesIn(e);
            return (
              <div key={e} className="grid gap-3 py-5 md:grid-cols-[200px_1fr] md:gap-8">
                <div>
                  <h3 className="font-display text-lg font-semibold">{e}</h3>
                  {m && <a href={`/mainland/${m.slug}`} className="sb-link text-sm">{e} mainland</a>}
                </div>
                <ul className="flex flex-wrap gap-2">
                  {zs.slice(0, 9).map((z) => (
                    <li key={z.slug}><a href={`/free-zones/${z.slug}`} className="inline-flex items-center gap-2 rounded-lg border border-border bg-card py-1.5 pl-1.5 pr-3 text-sm transition-colors hover:border-foreground/40"><Monogram text={z.shortName || z.name} size={28} />{z.shortName || z.name}</a></li>
                  ))}
                  {zs.length > 9 && <li><a href={`/free-zones#${e.toLowerCase().replace(/\s+/g, "-")}`} className="inline-flex h-full items-center rounded-lg px-3 text-sm font-semibold text-primary">+{zs.length - 9} more</a></li>}
                </ul>
              </div>
            );
          })}
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <ArrowLink to="/free-zones">Compare all {FREE_ZONES.length} jurisdictions</ArrowLink>
          <p className="max-w-xl text-[12.5px] leading-relaxed text-muted-foreground">Soft Bridge is an independent consultancy. Jurisdiction names identify the authorities we can prepare applications for and do not imply endorsement.</p>
        </div>
      </Section>

      {/* Industries */}
      <Section eyebrow="By industry" title="What does your activity need?" lead="Licence type, premises and external approvals differ by activity. Each guide says which authority regulates it and what to prepare.">
        <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {INDUSTRY_GROUPS.map((g) => (
            <div key={g.title}>
              <h3 className="border-b border-border pb-2 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">{g.title}</h3>
              <ul className="mt-3 space-y-1.5">
                {g.slugs.map((s) => { const i = industryBySlug(s); return i ? <li key={s}><a href={`/industries/${s}`} className="text-[15px] hover:text-primary">{i.name}{i.regulated && <span className="ml-1.5 align-middle text-[10px] font-semibold uppercase tracking-wide text-brass" title="Needs approval from a sector regulator">regulated</span>}</a></li> : null; })}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      {/* Services */}
      <Section className="border-t border-border" eyebrow="After the licence" title="One team for the whole company lifecycle" lead="Each service is labelled: handled by our team, coordinated with a licensed partner, or subject to a regulator's approval.">
        <div className="grid gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-2 lg:grid-cols-3">
          {SERVICE_CATEGORIES.map((c) => (
            <a key={c.slug} href={`/services#${c.slug}`} className="group flex flex-col bg-card p-6 transition-colors hover:bg-muted/50">
              <h3 className="sb-h3">{c.name}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{c.short}</p>
              <p className="mt-4 text-[13px] text-muted-foreground">{c.items.slice(0, 4).map((i) => i.name).join(" · ")}</p>
              <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold text-primary">{c.items.length} services <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden /></span>
            </a>
          ))}
        </div>
      </Section>

      {/* How it works + packages */}
      <Section className="border-t border-border bg-muted/40" eyebrow="How it works" title="From first call to operating company">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr]">
          <ol className="space-y-6">
            {HOW.map((t, i) => (
              <li key={i} className="flex gap-5"><span className="font-display text-3xl font-semibold tabular-nums text-foreground/25">{i + 1}</span><p className="pt-1.5 text-[15px] leading-relaxed">{t}</p></li>
            ))}
          </ol>
          <div className="sb-card divide-y divide-border">
            {PACKAGES.map((p) => (
              <a key={p.name} href="/pricing" className="flex items-baseline justify-between gap-6 p-5 transition-colors hover:bg-muted/50">
                <span><span className="block text-[15px] font-semibold">{p.name}</span><span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{p.desc}</span></span>
                <span className="shrink-0 font-display text-lg font-semibold tabular-nums">{p.price.replace("From ", "")}<span className="block text-right text-[11px] font-normal uppercase tracking-wide text-muted-foreground">starting from</span></span>
              </a>
            ))}
            <div className="flex items-center justify-between gap-4 p-5"><p className="text-[13px] leading-relaxed text-muted-foreground">Final cost depends on jurisdiction, activity and visas.</p><ArrowLink to="/pricing">How pricing works</ArrowLink></div>
          </div>
        </div>
      </Section>

      {/* Digital */}
      <section className="sb-dark">
        <div className="sb-container grid gap-10 py-14 md:py-20 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <div className="sb-eyebrow">Digital solutions</div>
            <h2 className="sb-h2 mt-3">The systems behind the licence</h2>
            <p className="sb-lead mt-4">Website, CRM, booking, client portal and automation, built by the same team that set up the company. This site's own booking system, calculator and client portal are examples you can try.</p>
            <a href="/digital-solutions" className="sb-btn-light mt-7">See digital solutions <ArrowRight className="h-4 w-4" aria-hidden /></a>
          </div>
          <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {DIGITAL_SOLUTIONS.slice(0, 12).map((d) => (
              <li key={d.slug}><a href={`/digital-solutions/${d.slug}`} className="flex items-baseline justify-between gap-3 border-b border-white/15 pb-3 text-[15px] text-white/90 hover:text-white">{d.name}<span className="shrink-0 text-[11px] uppercase tracking-wide text-white/50">{d.status === "live" ? "in production" : d.status === "service" ? "service" : "built to order"}</span></a></li>
            ))}
          </ul>
        </div>
      </section>

      {/* Office + recognition */}
      <Section eyebrow="Meet us" title="Business Bay, Dubai">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <p className="text-[15px] leading-relaxed text-muted-foreground">{open ? "Our Dubai office is open for consultations, onboarding and document signing." : "Our new Dubai office opens on 25 December 2026. Book an in-person consultation for any date from opening day, or meet us online today."}</p>
            <address className="mt-6 border-l-2 border-brass pl-5 not-italic"><strong className="block font-display text-xl">{OFFICE.line1}</strong><span className="text-[15px] text-muted-foreground">{OFFICE.area}, {OFFICE.city}, {OFFICE.country}</span></address>
            <div className="mt-6"><CheckList items={["Consultations in English, Arabic and Persian", "In person or by video call", "Monday to Friday, 9:00am – 7:00pm Dubai time"]} /></div>
            <div className="mt-7 flex flex-wrap gap-3"><a href="/book-consultation" className="sb-btn">Book a visit</a><a href="/dubai-office" className="sb-btn-outline">Office and directions</a></div>
          </div>
          <figure>
            <img src={ifzaPhoto} alt="Soft Bridge team receiving a recognition from IFZA" loading="lazy" className="aspect-[16/10] w-full rounded-xl border border-border object-cover" />
            <figcaption className="mt-3 text-sm leading-relaxed text-muted-foreground">Soft Bridge recognised by IFZA as a Top Performing Partner of the Month.</figcaption>
          </figure>
        </div>
      </Section>

      {/* Insights */}
      <Section className="border-t border-border" eyebrow="Knowledge centre" title="Recent guides">
        <div className="grid gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-3">
          {posts.map((a) => (
            <a key={a.slug} href={`/insights/${a.slug}`} className="flex flex-col bg-card p-6 transition-colors hover:bg-muted/50">
              <span className="text-[12px] uppercase tracking-wider text-muted-foreground">{a.category} · {formatDate(a.publishedAt)}</span>
              <h3 className="mt-3 text-[17px] font-semibold leading-snug">{a.title}</h3>
              <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{a.excerpt}</p>
            </a>
          ))}
        </div>
        <div className="mt-6"><ArrowLink to="/insights">All guides</ArrowLink></div>
      </Section>

      {/* FAQ */}
      <Section className="border-t border-border bg-muted/40" eyebrow="Questions" title="Before you start">
        <FaqList items={FAQS} />
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4"><ArrowLink to="/faq">More questions answered</ArrowLink></div>
        <div className="mt-8"><Notice>Licences, visas and bank accounts are granted by the relevant authority or bank. We prepare and manage applications; we do not guarantee their outcome.</Notice></div>
      </Section>
      <CtaBand />
    </PageShell>
  );
}
