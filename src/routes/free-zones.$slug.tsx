import { createFileRoute, notFound } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { PageShell, PageHero, Section, FactList, CheckList, Steps, FaqList, Monogram, CtaBand, GuidanceNotice, ArrowLink, seo, breadcrumbJsonLd, faqJsonLd } from "@/components/platform/ui";
import { EnquiryForm } from "@/components/platform/EnquiryForm";
import { freeZoneBySlug, zonesIn, EMIRATE_GUIDE, type FreeZone } from "@/data";

function faqs(z: FreeZone) {
  const n = z.shortName || z.name;
  const out: { q: string; a: string }[] = [];
  if (z.kind === "offshore") {
    out.push({ q: `Can a company registered with ${n} trade inside the UAE?`, a: "No. An offshore company is an international business company. It can hold assets and shares and do business outside the UAE, but it cannot trade onshore, lease an office or sponsor residence visas." });
  } else {
    out.push({ q: `Can foreigners own 100% of a company in ${n}?`, a: `Yes. UAE free zones allow full foreign ownership. ${z.shareholderNotes ?? ""}`.trim() });
    if (z.dualLicenseOrMainlandNote) out.push({ q: `Can a company in ${n} do business on the UAE mainland?`, a: z.dualLicenseOrMainlandNote });
    if (z.visaNotes) out.push({ q: `How many visas can a company in ${n} get?`, a: z.visaNotes });
    if (z.officeOptions.length) out.push({ q: `Do I need a physical office in ${n}?`, a: `Workspace options at this zone include: ${z.officeOptions.join("; ")}. The option you choose usually determines your visa quota.` });
  }
  out.push({ q: `How much does a licence in ${n} cost?`, a: "Authority fees depend on the activities, number of visas and workspace you choose, and they are revised by the authority from time to time. We send a written quotation that lists the authority's fees and our service charge as separate lines before you commit to anything." });
  if (z.renewalNote) out.push({ q: `What happens at renewal?`, a: z.renewalNote });
  if (z.processingTime) out.push({ q: `How long does setup take?`, a: `${z.processingTime} Timelines depend on the authority and on any external approvals your activity needs.` });
  return out;
}

const DOCS_FZ = ["Passport copy of each shareholder and the manager", "Passport-size photograph", "UAE entry stamp or visa page, or Emirates ID if resident", "Three proposed trade names", "Description of the business activity", "For corporate shareholders: attested incorporation documents and a board resolution"];
const STEPS_FZ = ["Confirm your activities are on the zone's list and choose a package or workspace", "Reserve the trade name and submit the application with shareholder documents", "Sign the incorporation documents (in person or remotely where the zone allows)", "Pay the authority's fees and receive the licence and company documents", "Apply for the establishment card, then visas, Emirates ID and medical tests", "Prepare the banking file and register for corporate tax"];

export const Route = createFileRoute("/free-zones/$slug")({
  loader: ({ params }) => {
    const zone = freeZoneBySlug(params.slug);
    if (!zone) throw notFound();
    return { zone };
  },
  head: ({ loaderData }) => {
    const z = loaderData?.zone;
    if (!z) return {};
    const n = z.shortName && z.shortName !== z.name ? `${z.shortName} (${z.name})` : z.name;
    return seo({
      title: `${z.shortName || z.name} Company Formation — Licence, Visas & Setup Process | Soft Bridge`,
      description: `${n} in ${z.emirate}: licence types, permitted activities, office options, visa rules, shareholder requirements, setup steps and limitations. Request an itemised quotation.`.slice(0, 300),
      path: `/free-zones/${z.slug}`,
      extraScripts: [breadcrumbJsonLd([{ name: "Free zones", path: "/free-zones" }, { name: z.shortName || z.name, path: `/free-zones/${z.slug}` }]), faqJsonLd(faqs(z))],
    });
  },
  component: Page,
});

function Page() {
  const { zone: z } = Route.useLoaderData();
  const n = z.shortName || z.name;
  const others = zonesIn(z.emirate).filter((x) => x.slug !== z.slug).slice(0, 6);
  const offshore = z.kind === "offshore";

  return (
    <PageShell>
      <PageHero
        eyebrow={`${offshore ? "Offshore registry" : "Free zone"} · ${z.emirate}`}
        crumbs={[{ label: "Free zones", to: "/free-zones" }, { label: n }]}
        title={<>{n} company formation</>}
        lead={z.activitiesNote ?? undefined}
        aside={
          <div className="sb-card flex items-start gap-4 p-5">
            <Monogram text={n} size={56} />
            <div className="min-w-0 text-sm">
              <div className="font-semibold">{z.name}</div>
              {z.location && <div className="mt-1 text-muted-foreground">{z.location}</div>}
              {z.officialUrl && (
                <a href={z.officialUrl} target="_blank" rel="noopener noreferrer nofollow" className="mt-2 inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
                  Official website <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                </a>
              )}
            </div>
          </div>
        }
      >
        <a href="#quote" className="sb-btn">Request a quotation</a>
        <a href={`/book-consultation?topic=${encodeURIComponent(`${n} company formation`)}`} className="sb-btn-outline">Book a consultation</a>
      </PageHero>

      <Section eyebrow="At a glance" title={`${n} in brief`}>
        <FactList rows={[
          { label: "Official name", value: z.name },
          { label: "Authority", value: z.authority },
          { label: "Location", value: z.location ? `${z.location}, ${z.emirate}` : z.emirate },
          { label: "Established", value: z.established },
          { label: "Sector focus", value: z.sectors.join(" · ") },
          { label: "Licence categories", value: z.licenseTypes.join(" · ") },
          { label: "Business activities", value: z.activitiesNote },
          { label: offshore ? "Registered office" : "Office requirements", value: z.officeOptions.join(" · ") },
          { label: "Visa eligibility", value: z.visaNotes },
          { label: "Shareholders & legal forms", value: z.shareholderNotes },
          { label: "Processing time", value: z.processingTime ?? "Depends on activity and approvals; confirmed with your quotation." },
          { label: "Setup cost", value: <>Quoted in writing for your exact activities, visas and workspace, with the authority's fees and our service charge on separate lines. <a className="sb-link" href="#quote">Request a quotation</a> or use the <a className="sb-link" href="/calculator">setup calculator</a>.</> },
          { label: "Renewal", value: z.renewalNote },
          { label: "Mainland business", value: z.dualLicenseOrMainlandNote },
        ]} />
      </Section>

      <Section className="border-t border-border bg-muted/40" eyebrow="Suitability" title="Advantages and limitations">
        <div className="grid gap-10 md:grid-cols-2">
          <div>
            <h3 className="sb-h3 mb-4">Where {n} is strong</h3>
            <CheckList items={z.advantages} />
          </div>
          <div>
            <h3 className="sb-h3 mb-4">What to weigh up</h3>
            <CheckList items={z.limitations.length ? z.limitations : ["Regulated activities need approval from the relevant external authority before the licence is issued."]} tone="dash" />
          </div>
        </div>
      </Section>

      {!offshore && (
        <Section eyebrow="Process" title="Setup process" lead="The sequence is similar across free zones. The steps that vary for your activity are confirmed in consultation.">
          <Steps items={STEPS_FZ} />
        </Section>
      )}

      <Section className="border-t border-border" eyebrow="Documents" title="What you will need">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <CheckList items={offshore ? ["Passport copy and proof of address for each shareholder and director", "Bank or professional reference letter", "Description of the intended use of the company", "Source of funds information for compliance checks"] : DOCS_FZ} />
            <p className="mt-5 text-sm text-muted-foreground">Authorities may ask for more depending on nationality, activity and shareholder structure.</p>
          </div>
          <div id="quote" className="scroll-mt-28">
            <EnquiryForm interest={`${n} company formation`} kind="quote" compact />
          </div>
        </div>
      </Section>

      <Section className="border-t border-border" eyebrow="Questions" title={`${n}: frequently asked questions`}>
        <FaqList items={faqs(z)} />
        <div className="mt-8"><GuidanceNotice authority={z.authority} authorityUrl={z.officialUrl} /></div>
      </Section>

      <Section className="border-t border-border" eyebrow="Compare" title={`Other options in ${z.emirate}`}>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {others.map((o) => (
            <li key={o.slug}><a href={`/free-zones/${o.slug}`} className="sb-card flex items-center gap-3 p-4 hover:border-foreground/30"><Monogram text={o.shortName || o.name} size={36} /><span className="text-sm font-medium">{o.shortName || o.name}</span></a></li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
          <ArrowLink to="/free-zones">All free zones</ArrowLink>
          <ArrowLink to={`/mainland/${z.emirate.toLowerCase().replace(/\s+/g, "-")}`}>{z.emirate} mainland</ArrowLink>
          {EMIRATE_GUIDE[z.emirate] && <ArrowLink to={EMIRATE_GUIDE[z.emirate]}>{z.emirate} setup guide</ArrowLink>}
        </div>
      </Section>
      <CtaBand context={`${n} company formation`} />
    </PageShell>
  );
}
