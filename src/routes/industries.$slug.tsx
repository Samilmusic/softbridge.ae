import { GuideLinks } from "@/components/platform/GuideLinks";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";
import { PageShell, PageHero, Section, FactList, CheckList, FaqList, CtaBand, GuidanceNotice, ArrowLink, seo, breadcrumbJsonLd, faqJsonLd } from "@/components/platform/ui";
import { EnquiryForm } from "@/components/platform/EnquiryForm";
import { industryBySlug, isMainlandFirst, INDUSTRY_GROUPS, INDUSTRY_TAGS, FREE_ZONES, zoneTags, type Industry } from "@/data";

const lc = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const an = (s: string) => (/^[aeiou]/i.test(s) ? "an" : "a");

function related(i: Industry) {
  const base = ["Corporate bank account assistance|/services/corporate-bank-account", "Corporate tax registration|/services/corporate-tax-registration", "Bookkeeping|/services/bookkeeping"];
  if (isMainlandFirst(i)) base.unshift("Commercial property sourcing|/services/commercial-property-sourcing", "Municipality approvals|/services/municipality-approvals", "Employment visas|/services/employment-visa");
  else base.unshift("Investor visas|/services/investor-visa", "Professional website development|/digital-solutions/website-development");
  if (i.regulated) base.unshift("Government permits|/services/government-permits");
  return base.slice(0, 6).map((x) => { const [label, href] = x.split("|"); return { label, href }; });
}

function faqs(i: Industry) {
  const n = lc(i.name);
  const out = [
    { q: `What licence does ${an(n)} ${n} business need in the UAE?`, a: `${i.licenseType === "varies" ? "The licence type depends on the exact activities" : `Typically a ${i.licenseType.toLowerCase()} licence`} with the activity that matches what you will actually do. ${i.mainlandOrFreeZone ?? ""}`.trim() },
  ];
  if (i.approvalsNote) out.push({ q: "Which approvals are needed?", a: i.approvalsNote });
  if (i.premisesNote) out.push({ q: "What are the premises requirements?", a: i.premisesNote });
  out.push({ q: `How much does it cost to start ${an(n)} ${n} business?`, a: "The main cost drivers are the licence and approvals, the premises and fit-out, and staff visas. Because premises and approval costs vary widely, we prepare a written estimate for your location and size rather than quoting a generic figure." });
  out.push({ q: "Can I open a business bank account?", a: "We prepare the banking file and introduce you to banks that work with your sector. The bank alone decides whether to open the account; nobody can guarantee approval." });
  return out;
}

export const Route = createFileRoute("/industries/$slug")({
  loader: ({ params }) => {
    const i = industryBySlug(params.slug);
    if (!i) throw notFound();
    return { i };
  },
  head: ({ loaderData }) => {
    const i = loaderData?.i;
    if (!i) return {};
    return seo({
      title: `${i.name} Business Setup in Dubai & UAE — Licence & Approvals | Soft Bridge`,
      description: `How to open ${an(i.name)} ${lc(i.name)} business in the UAE: licence type, ${i.regulated ? "regulator approvals, " : ""}mainland or free zone, premises requirements and key steps.`,
      path: `/industries/${i.slug}`,
      extraScripts: [breadcrumbJsonLd([{ name: "Industries", path: "/industries" }, { name: i.name, path: `/industries/${i.slug}` }]), faqJsonLd(faqs(i))],
    });
  },
  component: Page,
});

function Page() {
  const { i } = Route.useLoaderData();
  const tags = INDUSTRY_TAGS[i.slug] ?? [];
  const zones = isMainlandFirst(i) ? [] : FREE_ZONES.filter((z) => z.kind === "free_zone" && tags.some((t) => zoneTags(z).includes(t))).slice(0, 8);
  const group = INDUSTRY_GROUPS.find((g) => g.slugs.includes(i.slug));
  const siblings = (group?.slugs ?? []).filter((s) => s !== i.slug).map((s) => industryBySlug(s)).filter(Boolean) as Industry[];

  return (
    <PageShell about={`${i.name} business setup`}>
      <PageHero eyebrow={group?.title ?? "Industry guide"} crumbs={[{ label: "Industries", to: "/industries" }, { label: i.name }]} title={`${i.name} business setup in the UAE`} lead={i.mainlandOrFreeZone ?? undefined}>
        <a href="#quote" className="sb-btn">Get a setup plan</a>
        <a href={`/book-consultation?topic=${encodeURIComponent(`${i.name} business setup`)}`} className="sb-btn-outline">Book a consultation</a>
      </PageHero>

      {i.regulated && (
        <div className="border-b border-border bg-muted/50">
          <div className="sb-container flex gap-3 py-4 text-sm leading-relaxed">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-brass" aria-hidden />
            <p><strong>Regulated activity.</strong> This business needs specialist approval in addition to the trade licence. Approval is decided by the regulator; we prepare the application and guide you through inspections, but cannot guarantee the outcome.</p>
          </div>
        </div>
      )}

      <Section eyebrow="Licensing" title="What this business needs">
        <FactList rows={[
          { label: "Licence type", value: i.licenseType === "varies" ? "Depends on the exact activities (commercial, professional or industrial)" : `${i.licenseType} licence` },
          { label: "Suitable jurisdictions", value: i.mainlandOrFreeZone },
          { label: "Approval bodies", value: i.approvalBodies.length ? <ul className="space-y-1">{i.approvalBodies.map((b) => <li key={b}>{b}</li>)}</ul> : "No sector-specific regulator beyond the licensing authority for the standard activity." },
          { label: "Approvals & permits", value: i.approvalsNote },
          { label: "Commercial space", value: i.premisesNote },
          { label: "Visa options", value: "Investor or partner visa for owners and employment visas for staff. The number of employment visas normally follows the size of the premises or the free zone package." },
          { label: "Banking", value: "Banks look at the activity, expected transactions, counterparties and the owners' background. A clear business profile and proof of premises make the application stronger. Approval rests with the bank." },
          { label: "Startup cost", value: <>Driven mainly by premises, fit-out, approvals and staff visas. <a className="sb-link" href="#quote">Ask for a written estimate</a> for your location and size.</> },
        ]} />
      </Section>

      <Section className="border-t border-border bg-muted/40" eyebrow="Operating requirements" title="Key requirements">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr]">
          <CheckList items={i.keyRequirements} />
          <div id="quote" className="scroll-mt-28"><EnquiryForm interest={`${i.name} business setup`} title="Get a setup plan" messageLabel="Location, size or timing (optional)" compact /></div>
        </div>
      </Section>

      {zones.length > 0 && (
        <Section eyebrow="Jurisdictions" title="Free zones whose focus fits this activity" lead="A starting shortlist based on each zone's stated sector focus. Activity lists should be confirmed with the zone before you apply.">
          <ul className="flex flex-wrap gap-2">
            {zones.map((z) => <li key={z.slug}><a href={`/free-zones/${z.slug}`} className="inline-flex rounded-full border border-border px-3.5 py-2 text-sm font-medium hover:border-primary hover:text-primary">{z.shortName || z.name} <span className="ml-2 text-muted-foreground">{z.emirate}</span></a></li>)}
          </ul>
        </Section>
      )}

      <Section className="border-t border-border" eyebrow="Recommended services" title="What clients in this sector usually add">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {related(i).map((r) => <li key={r.href}><a href={r.href} className="sb-card block p-4 text-sm font-medium hover:border-foreground/30">{r.label}</a></li>)}
        </ul>
      </Section>

      <Section className="border-t border-border" eyebrow="Questions" title={`${i.name}: frequently asked questions`}>
        <FaqList items={faqs(i)} />
        <div className="mt-8"><GuidanceNotice /></div>
        {siblings.length > 0 && (
          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3">
            {siblings.slice(0, 5).map((s) => <ArrowLink key={s.slug} to={`/industries/${s.slug}`}>{s.name}</ArrowLink>)}
            <ArrowLink to="/industries">All industries</ArrowLink>
          </div>
        )}
      </Section>
      <GuideLinks fallback={["uae-mainland-vs-free-zone", "uae-company-setup-real-cost-2026", "uae-corporate-bank-account-guide"]} />
      <CtaBand context={`${i.name} business setup`} />
    </PageShell>
  );
}
