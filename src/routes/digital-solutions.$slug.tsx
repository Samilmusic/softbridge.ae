import { createFileRoute, notFound } from "@tanstack/react-router";
import { PageShell, PageHero, Section, CheckList, CtaBand, Notice, ArrowLink, FactList, seo, breadcrumbJsonLd } from "@/components/platform/ui";
import { EnquiryForm } from "@/components/platform/EnquiryForm";
import { digitalBySlug, DIGITAL_SOLUTIONS, DIGITAL_STATUS_LABEL } from "@/data/services";

export const Route = createFileRoute("/digital-solutions/$slug")({
  loader: ({ params }) => {
    const d = digitalBySlug(params.slug);
    if (!d) throw notFound();
    return { d };
  },
  head: ({ loaderData }) => {
    const d = loaderData?.d;
    if (!d) return {};
    return seo({
      title: `${d.name} for UAE Businesses | Soft Bridge Digital`,
      description: `${d.summary} ${DIGITAL_STATUS_LABEL[d.status].label}. Request a demo or a scoped quotation.`,
      path: `/digital-solutions/${d.slug}`,
      extraScripts: [breadcrumbJsonLd([{ name: "Digital solutions", path: "/digital-solutions" }, { name: d.name, path: `/digital-solutions/${d.slug}` }])],
    });
  },
  component: Page,
});

function Page() {
  const { d } = Route.useLoaderData();
  const st = DIGITAL_STATUS_LABEL[d.status];
  const others = DIGITAL_SOLUTIONS.filter((x) => x.group === d.group && x.slug !== d.slug).slice(0, 6);
  return (
    <PageShell>
      <PageHero eyebrow={d.group} crumbs={[{ label: "Digital solutions", to: "/digital-solutions" }, { label: d.name }]} title={d.name} lead={d.summary}>
        <a href="#demo" className="sb-btn">{d.status === "custom" ? "Request a scoped quotation" : "Request a demo"}</a>
        {d.demoPath && <a href={d.demoPath} className="sb-btn-outline">See it live on this site</a>}
      </PageHero>
      <Section>
        <div className="grid gap-12 lg:grid-cols-[1.3fr_1fr]">
          <div className="space-y-10">
            <div>
              <div className="sb-eyebrow">Features</div>
              <h2 className="sb-h3 mb-4 mt-3">{d.status === "custom" ? "Typical scope" : "What it does"}</h2>
              <CheckList items={d.features} />
            </div>
            <FactList rows={[
              { label: "Status", value: <><strong>{st.label}.</strong> {st.note}</> },
              { label: "Pricing", value: d.status === "custom" ? "Quoted after a discovery call, as a fixed project price with defined deliverables." : "Quoted for your size and requirements after a short demonstration." },
              { label: "Ongoing", value: d.recurring ? "Hosting, maintenance and support are available on a monthly or annual plan once the system is live." : "Delivered as a one-off project; maintenance is optional." },
              { label: "Support", value: "Email and WhatsApp support during UAE business hours, with in-person sessions at our Business Bay office." },
            ]} />
            {d.status !== "live" && <Notice>Screenshots and an interactive demo will be published here once a client-approved reference build is available. We do not show mock-ups as finished products.</Notice>}
          </div>
          <div id="demo" className="scroll-mt-28 lg:sticky lg:top-28 lg:self-start">
            <EnquiryForm interest={d.name} kind="demo_request" title={d.status === "custom" ? "Request a scoped quotation" : "Request a demo"} submitLabel="Send request" messageLabel="Tell us about your business (optional)" compact />
          </div>
        </div>
      </Section>
      {others.length > 0 && (
        <Section className="border-t border-border bg-muted/40" title={`More in ${d.group.toLowerCase()}`}>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((o) => <li key={o.slug}><a href={`/digital-solutions/${o.slug}`} className="sb-card block h-full p-4 text-sm font-medium hover:border-foreground/30">{o.name}</a></li>)}
          </ul>
          <div className="mt-6"><ArrowLink to="/digital-solutions">All digital solutions</ArrowLink></div>
        </Section>
      )}
      <CtaBand context={d.name} />
    </PageShell>
  );
}
