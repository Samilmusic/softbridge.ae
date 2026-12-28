import { GuideLinks } from "@/components/platform/GuideLinks";
import { mainlandServiceJsonLd } from "@/lib/entity";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { PageShell, PageHero, Section, FactList, CheckList, Steps, FaqList, Monogram, CtaBand, GuidanceNotice, ArrowLink, seo, breadcrumbJsonLd, faqJsonLd } from "@/components/platform/ui";
import { EnquiryForm } from "@/components/platform/EnquiryForm";
import { LocatorMap, CompareButton, ActivitiesSection } from "@/components/platform/JurisdictionBlocks";
import { MAINLAND_FROM, aed } from "@/data/packages";
import { mainlandBySlug, zonesIn, type MainlandEmirate } from "@/data";

const short = (m: MainlandEmirate) => m.licensingAuthority.split(/,| acting| through/)[0].trim();
function faqs(m: MainlandEmirate) {
  const out = [
    { q: `Who issues mainland licences in ${m.emirate}?`, a: `${m.licensingAuthority}.` },
  ];
  if (m.ownershipNote) out.push({ q: `Can a foreigner fully own a mainland company in ${m.emirate}?`, a: m.ownershipNote });
  if (m.premisesNote) out.push({ q: `Is an office required for a ${m.emirate} mainland licence?`, a: m.premisesNote });
  if (m.renewalNote) out.push({ q: "How does licence renewal work?", a: m.renewalNote });
  out.push({ q: `What does a ${m.emirate} mainland licence cost?`, a: `Mainland setup with us starts from ${aed(MAINLAND_FROM)}. The activity sets the price; legal form, premises and external approvals can add to it. We confirm the exact total in a written quotation.` });
  return out;
}

export const Route = createFileRoute("/mainland/$slug")({
  loader: ({ params }) => {
    const m = mainlandBySlug(params.slug);
    if (!m) throw notFound();
    return { m };
  },
  head: ({ loaderData }) => {
    const m = loaderData?.m;
    if (!m) return {};
    return seo({
      title: `${m.emirate} Mainland Company Formation — Licences, Ownership & Process | Soft Bridge`,
      description: `Set up a mainland company in ${m.emirate}: commercial, professional and industrial licences, legal forms, foreign ownership, premises requirements, approvals, process and renewal.`,
      path: `/mainland/${m.slug}`,
      extraScripts: [breadcrumbJsonLd([{ name: "Mainland", path: "/mainland" }, { name: m.emirate, path: `/mainland/${m.slug}` }]), faqJsonLd(faqs(m)), mainlandServiceJsonLd(m, MAINLAND_FROM)],
    });
  },
  component: Page,
});

function Page() {
  const { m } = Route.useLoaderData();
  const zones = zonesIn(m.emirate);
  const types = m.licenseTypes.filter((l) => l.description);
  const key = `mainland-${m.slug}`;
  return (
    <PageShell about={`${m.emirate} mainland company formation`}>
      <PageHero eyebrow={`Mainland licensing in ${m.emirate}`} crumbs={[{ label: "Mainland", to: "/mainland" }, { label: m.emirate }]} title={`${m.emirate} Mainland`} lead={`Trade anywhere in the UAE, and open premises to the public, with a licence issued by ${short(m)}.`}
        aside={<LocatorMap placeKey={key} emirate={m.emirate} name={`${m.emirate} Mainland`} />}>
        <a href={`/calculator?emirate=${encodeURIComponent(m.emirate)}`} className="sb-btn">Check if it fits my business</a>
        <a href={`/book-consultation?topic=${encodeURIComponent(`${m.emirate} mainland company formation`)}`} className="sb-btn-outline">Speak to a consultant</a>
        <CompareButton placeKey={key} />
      </PageHero>

      <Section title="Licence types">
        <dl className="grid gap-x-16 border-t border-foreground/12 md:grid-cols-2">
          {types.map((l) => (
            <div key={l.name} className="border-b border-foreground/12 py-5">
              <dt className="font-display text-[24px] leading-tight">{l.name}</dt>
              <dd className="mt-2 text-[15.5px] leading-relaxed text-muted-foreground">{l.description}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <ActivitiesSection placeKey={key} name={`${m.emirate} Mainland`} authority={short(m)} />

      <Section title="Structure, ownership and premises">
        <div className="max-w-4xl">
          <FactList rows={[
            { label: "Licensing authority", value: m.licensingAuthority },
            { label: "Legal structures", value: m.legalForms.join(", ") },
            { label: "Ownership", value: m.ownershipNote },
            { label: "Commercial premises", value: m.premisesNote },
            { label: "Government and external approvals", value: m.approvalsNote },
            { label: "After the licence", value: "Establishment card, immigration file and labour (MOHRE) registration, followed by visas, Emirates ID and corporate tax registration." },
            { label: "Cost", value: <>From {aed(MAINLAND_FROM)}, depending on the activity. For your legal form, activities and premises, <a className="sb-link" href="#quote">ask for a confirmed quotation</a>: government fees, third-party costs and our charge on separate lines.</> },
            { label: "Renewal", value: m.renewalNote },
            { label: "Good to know", value: m.notes },
          ]} />
        </div>
      </Section>

      <Section className="border-t border-foreground/10" title="How setup runs">
        <Steps items={m.processSteps} />
      </Section>

      <Section className="border-t border-foreground/10" title="What you will need">
        <div className="grid gap-12 lg:grid-cols-[1.2fr_1fr] lg:gap-20">
          <CheckList items={["Passport copies of all partners and the manager", "UAE visa / Emirates ID, or entry stamp for non-residents", "Three proposed trade names and the list of activities", "Tenancy contract for the business premises (or a shortlist, if you want us to source one)", "No-objection letter from a current UAE sponsor where applicable", "For corporate partners: attested incorporation documents and board resolution"]} />
          <div id="quote" className="scroll-mt-28"><EnquiryForm interest={`${m.emirate} mainland company formation`} compact /></div>
        </div>
      </Section>

      <Section className="border-t border-foreground/10" title={`Questions about ${m.emirate} mainland`}>
        <FaqList items={faqs(m)} />
        <div className="mt-8 max-w-3xl"><GuidanceNotice authority={short(m)} authorityUrl={m.authorityUrl} /></div>
      </Section>

      {zones.length > 0 && (
        <Section className="border-t border-foreground/10" title={`Free zones in ${m.emirate}`}>
          <ul className="columns-2 gap-10 text-[16px] md:columns-3 lg:columns-4">
            {zones.map((z) => <li key={z.slug} className="mb-2 break-inside-avoid"><a className="hover:underline" href={`/free-zones/${z.slug}`}>{z.shortName || z.name}</a></li>)}
          </ul>
          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3">
            <ArrowLink to="/free-zones">Free zone directory</ArrowLink>
            <ArrowLink to="/industries">Requirements by industry</ArrowLink>
          </div>
        </Section>
      )}
      <GuideLinks fallback={["uae-mainland-vs-free-zone", "uae-company-setup-real-cost-2026", "uae-trade-licence-renewal"]} />
      <CtaBand context={`${m.emirate} mainland company formation`} />
    </PageShell>
  );
}
