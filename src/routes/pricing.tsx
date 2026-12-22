import { createFileRoute } from "@tanstack/react-router";
import { PageShell, PageHero, Section, Notice, CheckList, FaqList, CtaBand, seo, breadcrumbJsonLd, faqJsonLd } from "@/components/platform/ui";
import { EnquiryForm } from "@/components/platform/EnquiryForm";
import { getPublicPricing } from "@/lib/enquiry.functions";
import { CATEGORY_LABEL, formatAed } from "@/lib/calculator";
import { PACKAGES } from "@/components/site/Packages";
import { freeZoneBySlug, mainlandBySlug } from "@/data";

const FAQS = [
  { q: "Why is there no single price for a UAE company?", a: "The cost depends on the jurisdiction, the licensed activity, the number of shareholders and visas, and the premises you need. Authority fees differ between free zones and between emirates, so we quote in writing for your exact case instead of publishing one number that would be wrong for most people." },
  { q: "What is included in a starting price?", a: "A starting price is the lowest cost at which that package can be delivered, normally for one shareholder, one activity group and no visa. Your quotation states exactly which authority fees and which services are included, and lists anything that is not." },
  { q: "Do you charge VAT?", a: "UAE VAT at 5% applies to our service charge and to some authority and third-party fees. Each quotation shows VAT as its own line." },
  { q: "What will I pay again every year?", a: "Licence renewal, any lease or flexi-desk renewal, and establishment card renewal recur annually. Visa renewals recur at the end of each visa's validity. Your quotation marks recurring items so the second-year cost is visible before you start." },
  { q: "Can I pay in instalments?", a: "Payment terms are agreed in your quotation. We only advertise an instalment plan on this page once it is approved and operational; if none is listed below, ask your consultant what can be arranged for your case." },
  { q: "Are authority fees refundable?", a: "Fees paid to authorities, free zones and other third parties are governed by their own rules and are generally not refundable once submitted. Our quotation sets out which amounts are pass-through fees and which are our own charge." },
];

export const Route = createFileRoute("/pricing")({
  loader: () => getPublicPricing(),
  head: () => seo({
    title: "Pricing — UAE Company Setup Packages & Fees | Soft Bridge",
    description: "How Soft Bridge prices UAE company setup: package starting prices, the fee categories on every quotation, what recurs annually, and payment terms.",
    path: "/pricing",
    extraScripts: [breadcrumbJsonLd([{ name: "Pricing", path: "/pricing" }]), faqJsonLd(FAQS)],
  }),
  component: Page,
});

const CATEGORIES: { name: string; body: string }[] = [
  { name: "Government fees", body: "Paid to federal or emirate authorities: trade name, initial approval, establishment card, immigration, Emirates ID, medical test." },
  { name: "Licence and registration fees", body: "The licence itself and company registration, charged by the economic department or the free zone authority." },
  { name: "Visa and immigration costs", body: "Per person: entry permit, status change, medical, Emirates ID and residence visa stamping." },
  { name: "Office or facility costs", body: "Flexi desk, office lease or warehouse. Required by most licences and often the largest recurring item." },
  { name: "Third-party fees", body: "Translation, attestation, notary, courier, bank or approval-body charges, where they apply." },
  { name: "Soft Bridge service charge", body: "Our own fee for advice, document preparation, submissions and follow-up. Always shown as its own line." },
  { name: "VAT", body: "5% where applicable, shown separately." },
  { name: "Optional services", body: "Anything you did not ask for is listed as optional and excluded from the total until you add it." },
  { name: "Annual renewal", body: "What you should expect to pay again in year two, marked on the quotation." },
];

function jurisdictionName(slug: string) {
  if (slug === "*" || slug === "all") return "All jurisdictions";
  return freeZoneBySlug(slug)?.name ?? (slug.startsWith("mainland-") ? `${mainlandBySlug(slug.replace("mainland-", ""))?.emirate ?? slug} mainland` : slug);
}

function Page() {
  const { items, packages, plans } = Route.useLoaderData();
  const grouped = new Map<string, typeof items>();
  for (const it of items) grouped.set(it.jurisdiction_slug, [...(grouped.get(it.jurisdiction_slug) ?? []), it]);

  return (
    <PageShell>
      <PageHero eyebrow="Pricing" crumbs={[{ label: "Pricing" }]} title="Clear prices, itemised before you pay" lead="Every Soft Bridge quotation separates what goes to the authorities from what you pay us, shows VAT on its own line and marks what recurs next year.">
        <a href="/calculator" className="sb-btn">Estimate my setup</a>
        <a href="/book-consultation?topic=Pricing" className="sb-btn-outline">Book a consultation</a>
      </PageHero>

      <Section eyebrow="Packages" title="Standard packages" lead="Starting prices for our most requested scopes. The final figure depends on jurisdiction, activity, shareholders and visas, and is confirmed in a written quotation.">
        <div className="grid gap-4 lg:grid-cols-3">
          {packages.length > 0
            ? packages.map((p: any) => (
              <article key={p.slug} className="sb-card flex flex-col p-6">
                <h3 className="text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">{p.name}</h3>
                <p className="mt-3 font-display text-3xl font-semibold tabular-nums">{p.price_aed != null ? <>{p.price_prefix ? <span className="mr-1.5 text-base font-medium text-muted-foreground">{p.price_prefix}</span> : null}{formatAed(Number(p.price_aed))}</> : "Quoted per case"}</p>
                {p.billing && p.billing !== "one_time" && <p className="text-[13px] text-muted-foreground">{p.billing === "monthly" ? "per month" : p.billing === "annual" ? "per year" : p.billing}</p>}
                {p.summary && <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{p.summary}</p>}
                {Array.isArray(p.inclusions) && p.inclusions.length > 0 && <div className="mt-5"><CheckList items={p.inclusions} /></div>}
                {Array.isArray(p.exclusions) && p.exclusions.length > 0 && <div className="mt-5 border-t border-border pt-4"><p className="mb-2 text-[13px] font-semibold">Not included</p><CheckList tone="dash" items={p.exclusions} /></div>}
                <div className="h-6" />
                <a href={`/book-consultation?topic=${encodeURIComponent(p.name)}`} className="sb-btn-outline w-full" style={{ marginTop: "auto" }}>Discuss this package</a>
              </article>
            ))
            : PACKAGES.map((p) => (
              <article key={p.name} className="sb-card flex flex-col p-6">
                <h3 className="text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">{p.name}</h3>
                <p className="mt-3 font-display text-3xl font-semibold tabular-nums">{p.price}</p>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{p.desc}</p>
                <div className="mt-5 mb-6"><CheckList items={p.features} /></div>
                <a href={`/book-consultation?topic=${encodeURIComponent(p.name)}`} className="sb-btn-outline w-full" style={{ marginTop: "auto" }}>Discuss this package</a>
              </article>
            ))}
        </div>
        <div className="mt-6"><Notice title="About starting prices">“From” means the lowest price at which the package can be delivered. Jurisdiction, activity, visas and premises change the total. Bank account assistance means preparing and submitting your application; the bank alone decides whether to open an account.</Notice></div>
      </Section>

      <Section className="border-t border-border bg-muted/40" eyebrow="What a quotation shows" title="Nine lines, never one lump sum">
        <dl className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((c, i) => (
            <div key={c.name} className="bg-card p-5">
              <dt className="flex items-baseline gap-3 text-[15px] font-semibold"><span className="font-display text-sm tabular-nums text-brass">{String(i + 1).padStart(2, "0")}</span>{c.name}</dt>
              <dd className="mt-2 text-sm leading-relaxed text-muted-foreground">{c.body}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section eyebrow="Verified fees" title="Published fee schedule" lead="We publish a fee only after checking it against the authority's own source and dating the check.">
        {grouped.size === 0 ? (
          <Notice title="No verified fees published yet">Our team is verifying authority fees against official sources. Until a fee carries a source and a verification date we do not show it here. Use the calculator for a recommendation, or request a quotation and we will itemise the current fees for your case.</Notice>
        ) : (
          <div className="space-y-8">
            {[...grouped.entries()].map(([slug, rows]) => (
              <div key={slug} className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-sm">
                  <caption className="mb-3 text-left font-display text-lg font-semibold">{jurisdictionName(slug)}</caption>
                  <thead><tr className="border-y border-border text-left text-[12px] uppercase tracking-wide text-muted-foreground"><th scope="col" className="py-2 pr-4 font-semibold">Item</th><th scope="col" className="py-2 pr-4 font-semibold">Category</th><th scope="col" className="py-2 pr-4 font-semibold">Verified</th><th scope="col" className="py-2 text-right font-semibold">Amount</th></tr></thead>
                  <tbody className="divide-y divide-border">
                    {rows.map((r) => (
                      <tr key={r.id}>
                        <th scope="row" className="py-2.5 pr-4 text-left font-medium">{r.label}{r.recurring_annually && <span className="ml-2 sb-chip">annual</span>}</th>
                        <td className="py-2.5 pr-4 text-muted-foreground">{CATEGORY_LABEL[r.category]}</td>
                        <td className="py-2.5 pr-4 text-muted-foreground">{r.verified_on}{r.source_url && <> · <a className="underline" href={r.source_url} target="_blank" rel="noopener noreferrer nofollow">source</a></>}</td>
                        <td className="py-2.5 text-right tabular-nums">{formatAed(Number(r.amount_aed))}{r.unit === "per_visa" ? " / visa" : r.unit === "per_shareholder" ? " / shareholder" : ""}{r.vat_applicable ? " + VAT" : ""}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section id="payment" className="border-t border-border" eyebrow="Payment" title="Payment terms">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
          <div>
            {plans.length > 0 ? (
              <div className="space-y-4">
                {plans.map((p: any) => (
                  <article key={p.name} className="sb-card p-5">
                    <h3 className="sb-h3">{p.name}</h3>
                    {p.description && <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{p.description}</p>}
                    <p className="mt-3 text-sm">{p.deposit_percent != null && <>Deposit {Number(p.deposit_percent)}%</>}{p.installments ? <> · {p.installments} instalment{p.installments > 1 ? "s" : ""}{p.interval_days ? ` every ${p.interval_days} days` : ""}</> : null}{p.min_order_aed ? <> · orders from {formatAed(Number(p.min_order_aed))}</> : null}</p>
                    {p.eligibility && <p className="mt-2 text-[13px] text-muted-foreground">Eligibility: {p.eligibility}</p>}
                  </article>
                ))}
              </div>
            ) : (
              <p className="text-[15px] leading-relaxed text-muted-foreground">Payment terms are set out in your quotation and agreed before work starts. Authority and third-party fees are normally payable before the related submission, because the authority must be paid for the application to proceed. We do not currently advertise an instalment or financing plan on this page; if staged payments matter to you, raise it in your consultation and your consultant will confirm in writing what can be arranged.</p>
            )}
            <p className="mt-5 text-[13px] leading-relaxed text-muted-foreground">Accepted methods and any plan terms are confirmed on the invoice. Nothing on this page is an offer of credit.</p>
          </div>
          <EnquiryForm interest="Itemised quotation" title="Request an itemised quotation" compact />
        </div>
      </Section>

      <Section className="border-t border-border" eyebrow="Questions" title="Pricing questions"><FaqList items={FAQS} /></Section>
      <CtaBand context="Pricing" />
    </PageShell>
  );
}
