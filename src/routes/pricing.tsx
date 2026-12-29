import { GuideLinks } from "@/components/platform/GuideLinks";
import { createFileRoute } from "@tanstack/react-router";
import { PageShell, PageHero, Section, CheckList, FaqList, CtaBand, seo, breadcrumbJsonLd, faqJsonLd } from "@/components/platform/ui";
import { EnquiryForm } from "@/components/platform/EnquiryForm";
import { getPublicPricing } from "@/lib/enquiry.functions";
import { CATEGORY_LABEL, formatAed } from "@/lib/calculator";
import { PriceBuilder } from "@/components/plan/PriceBuilder";
import { PriceList, SampleQuotation } from "@/components/plan/Packages";
import { LICENCE_FROM, MAINLAND_FROM, ZONE_PRICES, aed } from "@/data/packages";
import { SITE } from "@/lib/site";
import { PACKAGE, PATH, PRICE, US_COVERED, type CountryId } from "@/data/global";
import { freeZoneBySlug, mainlandBySlug } from "@/data";

const FAQS = [
  { q: "Why is there no single price for a UAE company?", a: "The cost depends on the jurisdiction, the licensed activity, the number of shareholders and visas, and the premises you need. Authority fees differ between free zones and between emirates, so we quote in writing for your exact case instead of publishing one number that would be wrong for most people." },
  { q: "What is included in a starting price?", a: "Each free zone on this page lists what its price covers. A price marked “licence only” has no visa in it. IFZA and Meydan cost less if you are outside the UAE, because you need no change of status. Your quotation states exactly which authority fees and which services are included, and lists anything that is not." },
  { q: "Do you charge VAT?", a: "UAE VAT at 5% applies to our service charge and to some authority and third-party fees. Each quotation shows VAT as its own line. We do not charge VAT to customers outside the UAE." },
  { q: "What will I pay again every year?", a: "Licence renewal, any lease or flexi-desk renewal, and establishment card renewal recur annually. Visa renewals recur at the end of each visa's validity. Your quotation marks recurring items so the second-year cost is visible before you start." },
  { q: "Can I pay in instalments?", a: "Payment terms are agreed in your quotation. We only advertise an instalment plan on this page once it is approved and operational; if none is listed below, ask your consultant what can be arranged for your case." },
  { q: "Are authority fees refundable?", a: "Fees paid to authorities, free zones and other third parties are governed by their own rules and are generally not refundable once submitted. Our quotation sets out which amounts are pass-through fees and which are our own charge." },
];

export const Route = createFileRoute("/pricing")({
  // The packages and the estimate do not depend on the database, so the page still works if it is slow or down.
  loader: () => getPublicPricing().catch((): Awaited<ReturnType<typeof getPublicPricing>> => ({ items: [], packages: [], plans: [] })),
  head: () => seo({
    title: `UAE company setup cost, from ${aed(LICENCE_FROM)} | Soft Bridge`,
    description: `See what your UAE company setup costs: licences from ${aed(LICENCE_FROM)}, prices with a visa in IFZA, Meydan, SPC and Ajman, and mainland from ${aed(MAINLAND_FROM)}.`,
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
  { name: "VAT", body: "5% where applicable, shown separately. Not charged to customers outside the UAE." },
  { name: "Optional services", body: "Anything you did not ask for is listed as optional and excluded from the total until you add it." },
  { name: "Annual renewal", body: "What you should expect to pay again in year two, marked on the quotation." },
];

function jurisdictionName(slug: string) {
  if (slug === "*" || slug === "all") return "All jurisdictions";
  return freeZoneBySlug(slug)?.name ?? (slug.startsWith("mainland-") ? `${mainlandBySlug(slug.replace("mainland-", ""))?.emirate ?? slug} mainland` : slug);
}

function Page() {
  const { items, plans } = Route.useLoaderData();
  const grouped = new Map<string, typeof items>();
  for (const it of items) grouped.set(it.jurisdiction_slug, [...(grouped.get(it.jurisdiction_slug) ?? []), it]);

  return (
    <PageShell>
      <PageHero crumbs={[{ label: "Pricing" }]} title="See your price before you give us your number" lead={`A licence starts from ${aed(LICENCE_FROM)}. Describe your business, choose visas and workspace, and see what the price covers and what has to be quoted.`} />

      <section id="estimate" className="scroll-mt-20 pb-14 md:pb-20"><div className="sb-container"><h2 className="sr-only">Your estimate</h2><PriceBuilder items={items} /></div></section>

      <section id="quote" className="scroll-mt-20 px-2 md:px-4">
        <div className="sb-dark rounded-[36px] py-10 lg:py-16">
          <div className="sb-container grid gap-9 lg:grid-cols-[1fr_minmax(0,560px)] lg:gap-14">
            <div>
              <h2 className="sb-h2">Get the exact price in writing</h2>
              <p className="mt-4 max-w-[30em] text-[18px] leading-relaxed lg:text-[20px]">The estimate shows where our prices start. The quotation is the formal document: every line in dirhams, the total for this year and the renewal for next year. It is free, and a consultant replies within one working day.</p>
              <p className="mt-5 max-w-[30em] text-[17px] leading-relaxed">Your answers above go with the request, so you do not have to repeat them.</p>
            </div>
            <EnquiryForm title="Your written quotation" submitLabel="Send me the quotation" interest="Itemised quotation" messageLabel="Anything to add? (optional)" />
          </div>
        </div>
      </section>

      <Section id="packages" title="Prices by free zone and mainland" lead="Choose the place, then whether you need a visa.">
        <PriceList />
        <p className="mt-4 text-[16px] leading-relaxed text-muted-foreground">Setting up from abroad without a visa? <a className="sb-link" href="/remote-company-setup">See remote setup with IFZA and Meydan</a>. Not sure which one fits? <a className="sb-link" href="/calculator">Use the business setup calculator</a> or read about <a className="sb-link" href="/uae-company-formation#dubai">business setup in Dubai</a>.</p>
      </Section>

      <Section id="usa-uk" className="!pt-0" title="US LLC and UK company prices" lead="One price each for the first year, in the currency of the country.">
        <div className="grid gap-4 lg:grid-cols-2">
          {(["usa", "uk"] as CountryId[]).map((c) => (
            <article key={c} className="sb-card flex flex-col p-6 sm:p-8">
              <h3 className="text-[22px] font-medium tracking-[-0.03em]"><a className="hover:text-primary hover:underline hover:underline-offset-4" href={PATH[c]}>{c === "usa" ? "US LLC" : "UK limited company"}</a></h3>
              <p className="mt-3 text-[42px] font-medium leading-none tracking-[-0.05em]">{PRICE[c].text}</p>
              <p className="mt-2 text-[16px] text-muted-foreground">First year, all inclusive{c === "usa" ? `, in ${US_COVERED.join(" or ")}. Other states are quoted` : ""}.</p>
              <div className="mt-5"><CheckList items={PACKAGE[c].items.map((i) => i.t)} /></div>
              <p className="mb-6 mt-5 text-[16px] leading-relaxed text-muted-foreground">From the second year you pay: {PACKAGE[c].later.map((x) => x.charAt(0).toLowerCase() + x.slice(1)).join(", ").replace("the state's", "your state's")}. We send you those costs in writing. Tax returns and bookkeeping are quoted separately.</p>
              <a href={PATH[c]} className="sb-btn-outline mt-auto self-start">{c === "usa" ? "US LLC formation" : "UK company formation"}</a>
            </article>
          ))}
        </div>
        <p className="mt-5 text-[16px] leading-relaxed text-muted-foreground">Expanding into Asia? A <a className="sb-link" href={PATH.singapore}>Singapore company</a> has no fixed price. We quote it in writing for your case.</p>
      </Section>

      <Section className="!pt-0" title="What your quotation looks like" lead="Authority fees and our own charge never share a line, and every yearly cost is marked.">
        <SampleQuotation />
        <dl className="mt-5 grid gap-x-10 gap-y-5 rounded-[28px] bg-white p-6 sm:grid-cols-2 sm:p-8 lg:grid-cols-3">
          {CATEGORIES.map((c) => <div key={c.name}><dt className="text-[17px] font-medium">{c.name}</dt><dd className="mt-1 text-[15.5px] leading-relaxed text-muted-foreground">{c.body}</dd></div>)}
        </dl>
      </Section>

      {grouped.size > 0 ? (
        <Section title="Authority fees we have checked" lead="Each fee was compared with the authority's own source on the date shown.">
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
        </Section>
      ) : (
        <Section className="!pt-0" title="Which prices are fixed, and which are quoted">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="sb-card p-6 sm:p-8"><h3 className="text-[22px] font-medium tracking-[-0.03em]">Known today</h3><div className="mt-4"><CheckList items={[...ZONE_PRICES.map((z) => `${z.name}: ${z.licence ? `licence ${aed(z.licence)}, ` : ""}with one visa ${aed(z.one)}`), `Mainland: from ${aed(MAINLAND_FROM)}`, "Professional website: free with every price", "The first consultation and the written quotation: free"]} /></div></div>
            <div className="sb-card p-6 sm:p-8"><h3 className="text-[22px] font-medium tracking-[-0.03em]">Quoted for your case</h3><p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">Authorities change their fees, so we confirm the current amount with them instead of printing an old one. To do that we need:</p><div className="mt-4"><CheckList items={["What the business does and where it will be", "How many shareholders and visas", "The workspace or premises you want"]} /></div><a href="#estimate" className="sb-btn-outline mt-6">Enter these above</a></div>
          </div>
        </Section>
      )}

      <Section id="payment" className="!pt-0" title="How you pay">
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
            <p className="mt-5 text-[13px] leading-relaxed text-muted-foreground">You pay against an invoice issued by Soft Bridge, by card through a secure Stripe payment link or by transfer to the company bank account on that invoice. This website never asks for a card number. Nothing on this page is an offer of credit.</p>
          </div>
          <div className="sb-card self-start p-6"><h3 className="text-[19px] font-medium">Check before you pay</h3><p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">Your invoice names {SITE.name}, registration number <span className="tabular-nums">{SITE.registrationNumber}</span>. If it does not, or payment details reach you from another number, call {SITE.phone} first.</p><a className="sb-link mt-4 inline-block" href="/about#company">All company details</a></div>
        </div>
      </Section>

      <Section className="!pt-0" title="Pricing questions"><FaqList items={FAQS} /></Section>
      <GuideLinks />
      <CtaBand context="Pricing" />
    </PageShell>
  );
}
