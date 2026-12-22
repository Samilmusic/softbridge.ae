import { createFileRoute } from "@tanstack/react-router";
import { PageShell, PageHero, Section, FaqList, CtaBand, GuidanceNotice, seo, breadcrumbJsonLd, faqJsonLd } from "@/components/platform/ui";
import { FAQS as GENERAL } from "@/components/site/FAQ";

const GROUPS: { title: string; id: string; items: { q: string; a: string }[] }[] = [
  { title: "Choosing a structure", id: "structure", items: [
    { q: "What is the difference between a mainland and a free zone company?", a: "A mainland company is licensed by the economic department of an emirate and can trade directly with customers anywhere in the UAE. A free zone company is licensed by a free zone authority and operates within that zone and internationally; selling to the UAE mainland usually needs a distributor, a branch or a specific permit, depending on the zone and activity." },
    { q: "Can a foreigner own 100% of a UAE company?", a: "Free zone companies can be fully foreign-owned. Since the 2021 amendments to the Commercial Companies Law, most mainland commercial and industrial activities can also be fully foreign-owned, with exceptions for activities classed as having strategic impact. Ownership rules for your exact activity are confirmed with the licensing authority." },
    { q: "What is an offshore company used for?", a: "A UAE offshore (international) company is typically used to hold shares or assets and to contract outside the UAE. It does not carry a trade licence for doing business inside the UAE and does not by itself provide residence visas." },
    { q: "Which free zone is best?", a: "There is no single best zone. The right one depends on your activity, whether you need visas or physical premises, where your clients are and your budget. Our calculator gives a reasoned shortlist and each zone has its own profile in the free zone directory." },
  ] },
  { title: "Process and timing", id: "process", items: [
    { q: "Can I set up a company without travelling to the UAE?", a: "Many free zones allow remote incorporation with digitally signed documents. Residence visas and most bank account openings require you to be in the UAE at some stage for biometrics, medical tests or identity verification." },
    { q: "What documents are needed?", a: "Typically a passport copy, a photo, proof of address, and for corporate shareholders, attested company documents. Regulated activities need additional approvals. You receive a document checklist for your case after the consultation." },
    { q: "How long does it take?", a: "Simple free zone licences are often issued within days once documents are complete; mainland and regulated activities take longer because of approvals and premises. Timelines are set by the authorities and are not guaranteed." },
  ] },
  { title: "Tax and compliance", id: "tax", items: [
    { q: "Is there corporate tax in the UAE?", a: "Yes. Federal corporate tax applies at 0% on taxable income up to AED 375,000 and 9% above that. Qualifying free zone persons can benefit from 0% on qualifying income if they meet the conditions. Every company must register for corporate tax and file a return, including companies with no tax to pay." },
    { q: "When do I need to register for VAT?", a: "VAT registration is mandatory when taxable supplies exceed AED 375,000 in a 12-month period and voluntary from AED 187,500. The standard rate is 5%." },
    { q: "What ongoing compliance does a company have?", a: "Common obligations include licence renewal, keeping accounting records, corporate tax registration and filing, VAT filing if registered, maintaining a register of beneficial owners, and anti-money-laundering obligations for businesses in scope. Some free zones also require audited accounts." },
  ] },
  { title: "Visas and banking", id: "visas-banking", items: [
    { q: "How many visas can my company sponsor?", a: "Visa quota depends on the jurisdiction and usually on your office space or package. Each zone and each emirate applies its own rules, and immigration approval is given per application." },
    { q: "Can you guarantee a bank account?", a: "No, and no consultant can. Banks make their own decision after their compliance review. We prepare your business profile and documents, advise which banks suit your activity and risk profile, and manage the application with you." },
    { q: "What is the Golden Visa?", a: "A long-term UAE residence visa for eligible investors, entrepreneurs, specialised professionals and other categories set by the federal authorities. Eligibility is assessed by the authorities against published criteria; we review your case and prepare the application." },
  ] },
  { title: "Working with Soft Bridge", id: "soft-bridge", items: [
    ...GENERAL,
    { q: "Is Soft Bridge a government entity or an official agent?", a: "No. Soft Bridge is an independent consultancy. We are not part of, and do not speak for, any government authority or free zone. Where we hold a formal registration with an authority, we say so specifically." },
    { q: "How do consultations work?", a: "Book a time online. You choose in person at our Business Bay office or a video call, and English, Arabic or Persian. You receive a confirmation with a link to reschedule or cancel." },
  ] },
];
const ALL = GROUPS.flatMap((g) => g.items);

export const Route = createFileRoute("/faq")({
  head: () => seo({
    title: "UAE Business Setup FAQ — Mainland, Free Zone, Tax, Visas | Soft Bridge",
    description: "Straight answers on UAE company formation: mainland vs free zone, foreign ownership, corporate tax and VAT, visas, bank accounts, timing and documents.",
    path: "/faq",
    extraScripts: [breadcrumbJsonLd([{ name: "FAQ", path: "/faq" }]), faqJsonLd(ALL)],
  }),
  component: Page,
});

function Page() {
  return (
    <PageShell>
      <PageHero eyebrow="FAQ" crumbs={[{ label: "FAQ" }]} title="Questions founders ask us" lead="Short, careful answers. Where the answer depends on your activity or an authority's decision, we say so." />
      <Section>
        <div className="grid gap-10 lg:grid-cols-[220px_1fr]">
          <nav aria-label="FAQ sections" className="lg:sticky lg:top-28 lg:self-start">
            <ul className="flex flex-wrap gap-2 lg:flex-col lg:gap-1">
              {GROUPS.map((g) => <li key={g.id}><a href={`#${g.id}`} className="inline-block rounded-md px-2.5 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">{g.title}</a></li>)}
            </ul>
          </nav>
          <div className="space-y-12">
            {GROUPS.map((g) => (
              <section key={g.id} id={g.id} className="scroll-mt-28">
                <h2 className="sb-h3 mb-4">{g.title}</h2>
                <FaqList items={g.items} />
              </section>
            ))}
            <GuidanceNotice />
          </div>
        </div>
      </Section>
      <CtaBand />
    </PageShell>
  );
}
