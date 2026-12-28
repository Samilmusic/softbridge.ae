import { GuideLinks } from "@/components/platform/GuideLinks";
import { zoneServiceJsonLd } from "@/lib/entity";
import { ZoneLogo } from "@/components/platform/ZoneLogo";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { PageShell, PageHero, Section, FactList, CheckList, Steps, FaqList, CtaBand, GuidanceNotice, ArrowLink, seo, breadcrumbJsonLd, faqJsonLd } from "@/components/platform/ui";
import { EnquiryForm } from "@/components/platform/EnquiryForm";
import { LocatorMap, CompareButton, ActivitiesSection } from "@/components/platform/JurisdictionBlocks";
import { aed, zonePrice } from "@/data/packages";
import { freeZoneBySlug, zonesIn, type FreeZone } from "@/data";

/** Our confirmed prices for this zone, in one or two sentences. */
function priceText(slug: string) {
  const p = zonePrice(slug);
  if (!p) return null;
  const at = (n: number, abroad?: number) => `${aed(n)}${abroad ? ` if you are in the UAE, ${aed(abroad)} if you are abroad` : ""}`;
  return [p.licence && `Licence only: ${aed(p.licence)}.`, `One person with a visa: ${at(p.one, p.oneAbroad)}.`, p.two && `Two people with visas: ${at(p.two, p.twoAbroad)}.`, p.note].filter(Boolean).join(" ");
}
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
  out.push({ q: `How much does a licence in ${n} cost?`, a: priceText(z.slug) ? `${priceText(z.slug)} Your activity, extra visas and workspace can change the total, so we confirm it in a written quotation before you pay.` : "Authority fees depend on the activities, number of visas and workspace you choose, and they are revised by the authority from time to time. We send a written quotation that lists the authority's fees and our service charge as separate lines before you commit to anything." });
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
      extraScripts: [breadcrumbJsonLd([{ name: "Free zones", path: "/free-zones" }, { name: z.shortName || z.name, path: `/free-zones/${z.slug}` }]), faqJsonLd(faqs(z)), zoneServiceJsonLd(z)],
    });
  },
  component: Page,
});

function Page() {
  const { zone: z } = Route.useLoaderData();
  const n = z.shortName || z.name;
  const others = zonesIn(z.emirate).filter((x) => x.slug !== z.slug);
  const offshore = z.kind === "offshore";
  const topic = encodeURIComponent(`${n} company formation`);

  return (
    <PageShell about={`${z.name} company formation`}>
      <PageHero
        eyebrow={`${offshore ? "Offshore registry" : "Free zone"} in ${z.emirate}`}
        crumbs={[{ label: "Free zones", to: "/free-zones" }, { label: n }]}
        title={n}
        lead={z.activitiesNote ?? undefined}
        aside={<LocatorMap placeKey={z.slug} emirate={z.emirate} name={n} />}
      >
        <a href={`/calculator?emirate=${encodeURIComponent(z.emirate)}`} className="sb-btn">Check if it fits my business</a>
        <a href={`/book-consultation?topic=${topic}`} className="sb-btn-outline">Speak to a consultant</a>
        <CompareButton placeKey={z.slug} />
      </PageHero>

      <section className="py-14 md:py-20">
        <div className="sb-container grid gap-12 lg:grid-cols-[1fr_1.6fr] lg:gap-20">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <ZoneLogo slug={z.slug} name={n} size="lg" /><p className="mt-5 font-display text-[24px] leading-tight">{z.name}</p>
            <dl className="mt-6 space-y-4 text-[15.5px]">
              {z.authority && <div><dt className="text-[14px] text-muted-foreground">Authority</dt><dd className="mt-0.5">{z.authority}</dd></div>}
              <div><dt className="text-[14px] text-muted-foreground">Location</dt><dd className="mt-0.5">{z.location ? `${z.location}, ${z.emirate}` : z.emirate}</dd></div>
              {z.established && <div><dt className="text-[14px] text-muted-foreground">Established</dt><dd className="mt-0.5">{z.established}</dd></div>}
              {z.officialUrl && <div><dt className="text-[14px] text-muted-foreground">Official website</dt><dd className="mt-0.5"><a href={z.officialUrl} target="_blank" rel="noopener noreferrer nofollow" className="sb-link inline-flex items-center gap-1">{new URL(z.officialUrl).hostname.replace(/^www\./, "")}<ExternalLink className="h-3.5 w-3.5" aria-hidden /></a></dd></div>}
            </dl>
            <p className="mt-6 text-[13px] leading-relaxed text-muted-foreground">Name and logo belong to the authority and are shown only to identify it. Soft Bridge is an independent consultancy.</p>
          </div>
          <div>
            <h2 className="sb-h2">{n} in brief</h2>
            <div className="mt-7">
              <FactList rows={[
                { label: "Best suited to", value: z.sectors.join(", ") },
                { label: "Licence categories", value: z.licenseTypes.join(", ") },
                { label: offshore ? "Registered office" : "Workspace", value: z.officeOptions.join(", ") },
                { label: "Visas", value: z.visaNotes },
                { label: "Shareholders and legal forms", value: z.shareholderNotes },
                { label: "Processing time", value: z.processingTime ?? "Depends on activity and approvals; confirmed with your quotation." },
                { label: "Setup cost", value: priceText(z.slug) ? <>{priceText(z.slug)} <a className="sb-link" href="#quote">Get it confirmed in writing</a>.</> : <>We publish only fees we have verified against the authority's schedule. For your exact activities, visas and workspace, <a className="sb-link" href="#quote">ask for a confirmed quotation</a>: authority fees and our charge on separate lines.</> },
                { label: "Renewal", value: z.renewalNote },
                { label: "Mainland business", value: z.dualLicenseOrMainlandNote },
              ]} />
            </div>
          </div>
        </div>
      </section>

      <ActivitiesSection placeKey={z.slug} name={n} authority={z.authority} />

      <Section title="Strengths and trade-offs">
        <div className="grid gap-12 md:grid-cols-2 md:gap-20">
          <div>
            <h3 className="sb-eyebrow mb-4">Where {n} is strong</h3>
            <CheckList items={z.advantages} />
          </div>
          <div>
            <h3 className="sb-eyebrow mb-4">What to weigh up</h3>
            <CheckList items={z.limitations.length ? z.limitations : ["Regulated activities need approval from the relevant external authority before the licence is issued."]} tone="dash" />
          </div>
        </div>
      </Section>

      {!offshore && (
        <Section className="border-t border-foreground/10" title="How setup runs" lead="The sequence is similar across free zones. The steps that vary for your activity are confirmed in consultation.">
          <Steps items={STEPS_FZ} />
        </Section>
      )}

      <Section className="border-t border-foreground/10" title="What you will need">
        <div className="grid gap-12 lg:grid-cols-[1.2fr_1fr] lg:gap-20">
          <div>
            <CheckList items={offshore ? ["Passport copy and proof of address for each shareholder and director", "Bank or professional reference letter", "Description of the intended use of the company", "Source of funds information for compliance checks"] : DOCS_FZ} />
            <p className="mt-5 text-[14.5px] text-muted-foreground">Authorities may ask for more depending on nationality, activity and shareholder structure.</p>
          </div>
          <div id="quote" className="scroll-mt-28">
            <EnquiryForm interest={`${n} company formation`} kind="quote" compact />
          </div>
        </div>
      </Section>

      <Section className="border-t border-foreground/10" title={`Questions about ${n}`}>
        <FaqList items={faqs(z)} />
        <div className="mt-8 max-w-3xl"><GuidanceNotice authority={z.authority} authorityUrl={z.officialUrl} /></div>
      </Section>

      <Section className="border-t border-foreground/10" title={`Also in ${z.emirate}`}>
        <ul className="columns-2 gap-10 text-[16px] md:columns-3 lg:columns-4">
          <li className="mb-2 break-inside-avoid"><a className="hover:underline" href={`/mainland/${z.emirate.toLowerCase().replace(/\s+/g, "-")}`}>{z.emirate} Mainland</a></li>
          {others.map((o) => <li key={o.slug} className="mb-2 break-inside-avoid"><a className="hover:underline" href={`/free-zones/${o.slug}`}>{o.shortName || o.name}</a></li>)}
        </ul>
        <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3">
          <ArrowLink to="/free-zones">All free zones</ArrowLink>
          <ArrowLink to={`/atlas?emirate=${encodeURIComponent(z.emirate)}`}>See {z.emirate} on the Atlas</ArrowLink>
        </div>
      </Section>
      <GuideLinks fallback={["uae-mainland-vs-free-zone", "uae-corporate-tax-free-zone-companies", "uae-company-setup-real-cost-2026"]} />
      <CtaBand context={`${n} company formation`} />
    </PageShell>
  );
}
