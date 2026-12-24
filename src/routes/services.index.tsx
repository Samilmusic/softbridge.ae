import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Plus, Search } from "lucide-react";
import { PageShell, Breadcrumbs, CtaBand, seo, breadcrumbJsonLd } from "@/components/platform/ui";
import { SERVICE_CATEGORIES, ALL_SERVICES, type ServiceItem } from "@/data/services";

export const Route = createFileRoute("/services/")({
  head: () => seo({
    title: `Corporate Services in the UAE — ${ALL_SERVICES.length} Services | Soft Bridge`,
    description: "Company formation, visas and residency, PRO and government services, banking assistance, accounting, tax and compliance, and business infrastructure in the UAE.",
    path: "/services",
    extraScripts: [breadcrumbJsonLd([{ name: "Services", path: "/services" }])],
  }),
  component: Page,
});

/** The services people ask for first. Everything else is one press away, or found with the search. */
const FIRST: Record<string, string[]> = {
  "company-formation": ["mainland-company-formation", "free-zone-company-formation", "offshore-company-formation", "remote-company-formation", "license-renewal"],
  "visa-residency": ["investor-visa", "employment-visa", "family-sponsorship", "golden-visa", "visa-renewal"],
  "pro-government": ["establishment-card", "mohre-services", "document-attestation", "legal-translation", "trademark-registration"],
  "banking-finance": ["corporate-bank-account", "personal-bank-account", "business-payment-solutions", "kyc-support"],
  "accounting-tax": ["bookkeeping", "vat-registration", "vat-filing", "corporate-tax-registration", "payroll-management"],
  "business-infrastructure": ["office-sourcing", "coworking-solutions", "warehouse-sourcing", "business-insurance", "business-plans"],
};
const LINE: Record<string, string> = {
  "company-formation": "Get your licence, or change the one you have.",
  "visa-residency": "Residence for you, your family and your staff.",
  "pro-government": "We deal with the counters, forms and stamps.",
  "banking-finance": "A file the bank can read. The bank decides.",
  "accounting-tax": "Books, VAT and corporate tax, on time.",
  "business-infrastructure": "An office, people and cover.",
};

function Row({ s }: { s: ServiceItem }) {
  return (
    <li><a href={`/services/${s.slug}`} className="group flex items-center justify-between gap-4 border-b border-foreground/10 py-3.5 text-[18px] font-medium leading-snug tracking-[-0.015em] hover:text-primary md:text-[20px]">
      {s.name}<ArrowRight className="h-4 w-4 shrink-0 text-foreground/35 transition-transform group-hover:translate-x-1" aria-hidden />
    </a></li>
  );
}

function Page() {
  const [q, setQ] = React.useState("");
  const words = q.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
  const found = words.length ? ALL_SERVICES.filter((s) => { const t = `${s.name} ${s.summary} ${s.category.name}`.toLowerCase(); return words.every((w) => t.includes(w)); }) : null;
  return (
    <PageShell>
      <section className="sb-container pb-4 pt-7 md:pt-10">
        <Breadcrumbs items={[{ label: "Services" }]} />
        <h1 className="sb-h1 mt-8 max-w-[14em] md:mt-12">What do you need done?</h1>
        <div className="mt-7 max-w-[620px]">
          <label htmlFor="service-search" className="sr-only">Search our services</label>
          <div className="flex items-center gap-3 rounded-full bg-white pl-6 pr-3 shadow-[var(--panel-shadow)] focus-within:ring-4 focus-within:ring-primary/20">
            <Search className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
            <input id="service-search" type="search" autoComplete="off" placeholder="Visa, VAT, bank account…" value={q} onChange={(e) => setQ(e.target.value)} className="h-[62px] min-w-0 flex-1 bg-transparent text-[18px] outline-none placeholder:text-[#5A6277]" />
          </div>
        </div>
        <p className="sr-only" role="status">{found ? `${found.length} services found` : ""}</p>
        {found ? (
          <div className="mt-8 min-h-[240px] max-w-[620px]">
            {found.length ? <ul>{found.slice(0, 12).map((s) => <Row key={s.slug} s={s} />)}</ul>
              : <p className="text-[18px]">Nothing matches “{q}”. <a className="sb-link" href="/contact">Ask us directly</a></p>}
          </div>
        ) : (
          <ul className="mt-6 flex flex-wrap gap-2" aria-label="Service groups">
            {SERVICE_CATEGORIES.map((c) => <li key={c.slug}><a href={`#${c.slug}`} className="inline-flex min-h-[44px] items-center rounded-full bg-white/70 px-4 text-[16px] font-medium hover:bg-white">{c.name}</a></li>)}
          </ul>
        )}
      </section>
      <div className="sb-container space-y-16 py-10 md:space-y-28 md:py-20">
        {SERVICE_CATEGORIES.map((c, idx) => {
          const first = FIRST[c.slug].map((x) => c.items.find((i) => i.slug === x)!);
          const rest = c.items.filter((i) => !FIRST[c.slug].includes(i.slug));
          return (
            <section key={c.slug} id={c.slug} className="grid scroll-mt-28 items-start gap-7 lg:grid-cols-2 lg:gap-16">
              <img src={`/media/service-${c.slug}.webp`} alt="" loading={idx ? "lazy" : "eager"} className={`aspect-[4/3] w-full rounded-[28px] object-cover lg:sticky lg:top-28 lg:rounded-[36px] ${idx % 2 ? "lg:order-2" : ""}`} />
              <div>
                <h2 className="sb-h2">{c.name}</h2>
                <p className="mt-3 text-[18px] text-muted-foreground md:text-[20px]">{LINE[c.slug]}</p>
                <ul className="mt-6">{first.map((s) => <Row key={s.slug} s={s} />)}</ul>
                <details className="group/more">
                  <summary className="mt-6 inline-flex cursor-pointer list-none items-center gap-2 text-[17px] font-medium text-primary group-open/more:hidden [&::-webkit-details-marker]:hidden"><Plus className="h-4 w-4" aria-hidden />{rest.length} more</summary>
                  <ul>{rest.map((s) => <Row key={s.slug} s={s} />)}</ul>
                </details>
              </div>
            </section>
          );
        })}
        <p className="max-w-[46em] text-[16px] text-muted-foreground">Some services are carried out by licensed partners, and authorities and banks make their own decisions. Each service page says which applies.</p>
      </div>
      <CtaBand />
    </PageShell>
  );
}
