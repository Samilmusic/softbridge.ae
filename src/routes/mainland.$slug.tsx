import { createFileRoute, notFound } from "@tanstack/react-router";
import { PageShell, PageHero, Section, FactList, CheckList, Steps, FaqList, Monogram, CtaBand, GuidanceNotice, ArrowLink, seo, breadcrumbJsonLd, faqJsonLd } from "@/components/platform/ui";
import { EnquiryForm } from "@/components/platform/EnquiryForm";
import { mainlandBySlug, zonesIn, EMIRATE_GUIDE, type MainlandEmirate } from "@/data";

const short = (m: MainlandEmirate) => m.licensingAuthority.split(/,| acting| through/)[0].trim();
function faqs(m: MainlandEmirate) {
  const out = [
    { q: `Who issues mainland licences in ${m.emirate}?`, a: `${m.licensingAuthority}.` },
  ];
  if (m.ownershipNote) out.push({ q: `Can a foreigner fully own a mainland company in ${m.emirate}?`, a: m.ownershipNote });
  if (m.premisesNote) out.push({ q: `Is an office required for a ${m.emirate} mainland licence?`, a: m.premisesNote });
  if (m.renewalNote) out.push({ q: "How does licence renewal work?", a: m.renewalNote });
  out.push({ q: `What does a ${m.emirate} mainland licence cost?`, a: "The total depends on legal form, activities, premises and any external approvals. We provide a written quotation with government fees, third-party costs and our service charge shown separately, so you can see exactly what is paid to whom." });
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
      extraScripts: [breadcrumbJsonLd([{ name: "Mainland", path: "/mainland" }, { name: m.emirate, path: `/mainland/${m.slug}` }]), faqJsonLd(faqs(m))],
    });
  },
  component: Page,
});

function Page() {
  const { m } = Route.useLoaderData();
  const zones = zonesIn(m.emirate);
  const types = m.licenseTypes.filter((l) => l.description);
  return (
    <PageShell>
      <PageHero eyebrow={`Mainland · ${m.emirate}`} crumbs={[{ label: "Mainland", to: "/mainland" }, { label: m.emirate }]} title={`${m.emirate} mainland company formation`} lead={`Trade anywhere in the UAE with a licence issued by ${short(m)}.`}>
        <a href="#quote" className="sb-btn">Request a quotation</a>
        <a href={`/book-consultation?topic=${encodeURIComponent(`${m.emirate} mainland company formation`)}`} className="sb-btn-outline">Book a consultation</a>
      </PageHero>

      <Section eyebrow="Licences" title="Licence types">
        <dl className="grid gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-2">
          {types.map((l) => (
            <div key={l.name} className="bg-card p-5">
              <dt className="font-semibold">{l.name}</dt>
              <dd className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{l.description}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section className="border-t border-border bg-muted/40" eyebrow="Requirements" title="Structure, ownership and premises">
        <FactList rows={[
          { label: "Licensing authority", value: m.licensingAuthority },
          { label: "Legal structures", value: m.legalForms.join(" · ") },
          { label: "Ownership", value: m.ownershipNote },
          { label: "Commercial premises", value: m.premisesNote },
          { label: "Government & external approvals", value: m.approvalsNote },
          { label: "After the licence", value: "Establishment card, immigration file and labour (MOHRE) registration, followed by visas, Emirates ID and corporate tax registration." },
          { label: "Estimated cost", value: <>Quoted in writing for your legal form, activities and premises. Government fees, third-party costs and our service charge are listed separately. <a className="sb-link" href="#quote">Request a quotation</a>.</> },
          { label: "Renewal", value: m.renewalNote },
          { label: "Good to know", value: m.notes },
        ]} />
      </Section>

      <Section eyebrow="Process" title="Setup process">
        <Steps items={m.processSteps} />
      </Section>

      <Section className="border-t border-border" eyebrow="Documents" title="What you will need">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr]">
          <CheckList items={["Passport copies of all partners and the manager", "UAE visa / Emirates ID, or entry stamp for non-residents", "Three proposed trade names and the list of activities", "Tenancy contract for the business premises (or a shortlist, if you want us to source one)", "No-objection letter from a current UAE sponsor where applicable", "For corporate partners: attested incorporation documents and board resolution"]} />
          <div id="quote" className="scroll-mt-28"><EnquiryForm interest={`${m.emirate} mainland company formation`} compact /></div>
        </div>
      </Section>

      <Section className="border-t border-border" eyebrow="Questions" title={`${m.emirate} mainland: FAQ`}>
        <FaqList items={faqs(m)} />
        <div className="mt-8"><GuidanceNotice authority={short(m)} authorityUrl={m.authorityUrl} /></div>
      </Section>

      {zones.length > 0 && (
        <Section className="border-t border-border" eyebrow="Alternatives" title={`Free zones in ${m.emirate}`}>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {zones.slice(0, 8).map((z) => <li key={z.slug}><a href={`/free-zones/${z.slug}`} className="sb-card flex items-center gap-3 p-4 hover:border-foreground/30"><Monogram text={z.shortName || z.name} size={36} /><span className="text-sm font-medium">{z.shortName || z.name}</span></a></li>)}
          </ul>
          <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
            <ArrowLink to="/free-zones">Free zone directory</ArrowLink>
            {EMIRATE_GUIDE[m.emirate] && <ArrowLink to={EMIRATE_GUIDE[m.emirate]}>{m.emirate} setup guide</ArrowLink>}
            <ArrowLink to="/industries">Requirements by industry</ArrowLink>
          </div>
        </Section>
      )}
      <CtaBand context={`${m.emirate} mainland company formation`} />
    </PageShell>
  );
}
