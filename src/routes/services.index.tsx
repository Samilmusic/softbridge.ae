import { createFileRoute } from "@tanstack/react-router";
import { PageShell, PageHero, Section, CtaBand, Notice, seo, breadcrumbJsonLd } from "@/components/platform/ui";
import { SERVICE_CATEGORIES, ALL_SERVICES, DELIVERY_LABEL } from "@/data/services";

export const Route = createFileRoute("/services/")({
  head: () => seo({
    title: `Corporate Services in the UAE — ${ALL_SERVICES.length} Services | Soft Bridge`,
    description: "Company formation, visas and residency, PRO and government services, banking assistance, accounting, tax and compliance, and business infrastructure in the UAE.",
    path: "/services",
    extraScripts: [breadcrumbJsonLd([{ name: "Services", path: "/services" }])],
  }),
  component: () => (
    <PageShell>
      <PageHero eyebrow="Corporate services" crumbs={[{ label: "Services" }]} title="One team for the whole life of your company" lead={`${ALL_SERVICES.length} services across formation, residency, government work, banking, tax and operations. Each one states plainly whether our team does the work, a licensed partner does, or an authority decides.`}>
        <a href="/book-consultation" className="sb-btn">Book a consultation</a>
        <a href="/pricing" className="sb-btn-outline">Pricing & payment terms</a>
      </PageHero>
      <div className="sticky top-[72px] z-30 border-b border-border bg-background/95 backdrop-blur lg:top-[84px]">
        <nav aria-label="Service categories" className="sb-container flex gap-6 overflow-x-auto py-3 text-[13px] font-medium">
          {SERVICE_CATEGORIES.map((c) => <a key={c.slug} href={`#${c.slug}`} className="shrink-0 text-foreground/70 hover:text-primary">{c.name}</a>)}
        </nav>
      </div>
      {SERVICE_CATEGORIES.map((c, idx) => (
        <Section key={c.slug} id={c.slug} className={`scroll-mt-32 ${idx % 2 ? "bg-muted/40" : ""} ${idx ? "border-t border-border" : ""}`} eyebrow={c.short} title={c.name} lead={c.intro}>
          <ul className="grid gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-2">
            {c.items.map((i) => (
              <li key={i.slug} className="bg-card">
                <a href={`/services/${i.slug}`} className="group block h-full p-5 hover:bg-muted/50">
                  <span className="flex items-start justify-between gap-4">
                    <span className="font-semibold group-hover:text-primary">{i.name}</span>
                    {i.delivery !== "direct" && <span className="sb-chip shrink-0 !py-0.5">{i.delivery === "partner" ? "With partners" : "Authority approval"}</span>}
                  </span>
                  <span className="mt-1.5 block text-sm leading-relaxed text-muted-foreground">{i.summary}</span>
                </a>
              </li>
            ))}
          </ul>
        </Section>
      ))}
      <Section className="border-t border-border">
        <Notice title="How to read the labels">
          <strong>With partners:</strong> {DELIVERY_LABEL.partner.note} <strong>Authority approval:</strong> {DELIVERY_LABEL.regulated.note}
        </Notice>
      </Section>
      <CtaBand />
    </PageShell>
  ),
});
