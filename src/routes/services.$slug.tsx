import { GuideLinks } from "@/components/platform/GuideLinks";
import { ORG_REF } from "@/lib/entity";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { PageShell, PageHero, Section, CheckList, Steps, CtaBand, Notice, ArrowLink, seo, breadcrumbJsonLd } from "@/components/platform/ui";
import { EnquiryForm } from "@/components/platform/EnquiryForm";
import { serviceBySlug, DELIVERY_LABEL } from "@/data/services";

export const Route = createFileRoute("/services/$slug")({
  loader: ({ params }) => {
    const svc = serviceBySlug(params.slug);
    if (!svc) throw notFound();
    return { slug: svc.slug };
  },
  head: ({ loaderData }) => {
    const svc = loaderData ? serviceBySlug(loaderData.slug) : undefined;
    if (!svc) return {};
    return seo({
      title: `${svc.name} in Dubai & UAE | Soft Bridge`,
      description: `${svc.summary} ${DELIVERY_LABEL[svc.delivery].label}. Clear process, required documents and an itemised quotation.`,
      path: `/services/${svc.slug}`,
      extraScripts: [
        breadcrumbJsonLd([{ name: "Services", path: "/services" }, { name: svc.name, path: `/services/${svc.slug}` }]),
        { type: "application/ld+json", children: JSON.stringify({ "@context": "https://schema.org", "@type": "Service", name: svc.name, description: svc.summary, serviceType: svc.category.name, areaServed: { "@type": "Country", name: "United Arab Emirates" }, provider: ORG_REF }) },
      ],
    });
  },
  component: Page,
});

/** Shown when a service has fewer than three guides of its own. */
const CATEGORY_GUIDES: Record<string, string[]> = {
  "company-formation": ["uae-mainland-vs-free-zone", "uae-company-setup-real-cost-2026"],
  "visa-residency": ["uae-visa-process-explained", "uae-golden-visa-business-owners"],
  "pro-government": ["uae-trade-licence-renewal", "uae-visa-process-explained"],
  "banking-finance": ["uae-corporate-bank-account-guide", "uae-banking-compliance-guide"],
  "accounting-tax": ["uae-corporate-tax-free-zone-companies", "uae-e-invoicing-2027"],
  "business-infrastructure": ["uae-mainland-vs-free-zone", "uae-trade-licence-renewal"],
};

function Page() {
  const { slug } = Route.useLoaderData();
  const svc = serviceBySlug(slug)!;
  const c = svc.category;
  const d = DELIVERY_LABEL[svc.delivery];
  const others = c.items.filter((i) => i.slug !== svc.slug);
  return (
    <PageShell about={svc.name}>
      <PageHero still={`service-${c.slug}`} crumbs={[{ label: "Services", to: "/services" }, { label: c.name, to: `/services#${c.slug}` }, { label: svc.name }]} title={svc.name} lead={svc.summary}>
        <a href="#quote" className="sb-btn">Request a quotation</a>
        <a href={`/book-consultation?topic=${encodeURIComponent(svc.name)}`} className="sb-btn-outline">Book a consultation</a>
      </PageHero>
      <Section>
        <div className="grid gap-12 lg:grid-cols-[1.3fr_1fr]">
          <div className="space-y-10">
            <div>
              <div className="sb-eyebrow">How it is delivered</div>
              <h2 className="sb-h3 mt-3">{d.label}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{d.note}</p>
            </div>
            <div>
              <div className="sb-eyebrow">Process</div>
              <h2 className="sb-h3 mb-4 mt-3">How it works</h2>
              <Steps items={c.steps} />
            </div>
            <div>
              <div className="sb-eyebrow">Documents</div>
              <h2 className="sb-h3 mb-4 mt-3">What we ask you for</h2>
              <CheckList items={c.youProvide} />
            </div>
            <Notice title="Fees">
              Government, authority and third-party fees are passed on at cost and listed separately from our service charge, with 5% VAT shown where it applies. You approve the quotation before any work starts.
              {svc.category.slug === "banking-finance" && " Banks decide independently whether to open an account; we do not and cannot guarantee approval."}
            </Notice>
            {svc.guide && <ArrowLink to={svc.guide}>Read our detailed guide</ArrowLink>}
          </div>
          <div id="quote" className="scroll-mt-28 lg:sticky lg:top-28 lg:self-start"><EnquiryForm interest={svc.name} compact /></div>
        </div>
      </Section>
      <Section className="border-t border-border bg-muted/40" eyebrow={c.name} title="Related services">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {others.map((o) => <li key={o.slug}><a href={`/services/${o.slug}`} className="sb-card block h-full p-4 text-sm font-medium hover:border-foreground/30">{o.name}</a></li>)}
        </ul>
      </Section>
      <GuideLinks fallback={CATEGORY_GUIDES[c.slug]} />
      <CtaBand context={svc.name} />
    </PageShell>
  );
}
