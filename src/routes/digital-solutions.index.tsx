import { createFileRoute } from "@tanstack/react-router";
import { PageShell, PageHero, Section, CtaBand, Notice, seo, breadcrumbJsonLd } from "@/components/platform/ui";
import { DIGITAL_SOLUTIONS, DIGITAL_STATUS_LABEL } from "@/data/services";

const GROUPS = ["Websites & commerce", "Business software", "AI & automation", "Infrastructure & growth"] as const;

export const Route = createFileRoute("/digital-solutions/")({
  head: () => seo({
    title: "Business Software & Digital Solutions in the UAE | Soft Bridge",
    description: "Websites, booking systems, CRM, client portals, management software, AI automation, hosting and digital marketing for UAE businesses. See what is live today and what is built to order.",
    path: "/digital-solutions",
    extraScripts: [breadcrumbJsonLd([{ name: "Digital solutions", path: "/digital-solutions" }])],
  }),
  component: () => (
    <PageShell>
      <PageHero eyebrow="Digital solutions" crumbs={[{ label: "Digital solutions" }]} title="The software your new company runs on" lead="We build the systems we use ourselves: this website's booking calendar, CRM, client portal and setup calculator are our own work. The same engineering is available to your business, either as a product you can see running today or built around your process.">
        <a href="/contact?topic=Software%20demo" className="sb-btn">Request a demo</a>
        <a href="/book-consultation?topic=Digital%20solutions" className="sb-btn-outline">Book a consultation</a>
      </PageHero>
      {GROUPS.map((g, idx) => (
        <Section key={g} className={idx ? "border-t border-border" : ""} title={g}>
          <ul className="grid gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-2 lg:grid-cols-3">
            {DIGITAL_SOLUTIONS.filter((d) => d.group === g).map((d) => (
              <li key={d.slug} className="bg-card">
                <a href={`/digital-solutions/${d.slug}`} className="group flex h-full flex-col p-5 hover:bg-muted/50">
                  <span className={`self-start rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${d.status === "live" ? "bg-primary/10 text-primary" : "border border-border text-muted-foreground"}`}>{DIGITAL_STATUS_LABEL[d.status].label}</span>
                  <span className="mt-3 font-semibold group-hover:text-primary">{d.name}</span>
                  <span className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{d.summary}</span>
                </a>
              </li>
            ))}
          </ul>
        </Section>
      ))}
      <Section className="border-t border-border">
        <Notice title="What the labels mean">
          <strong>In production:</strong> {DIGITAL_STATUS_LABEL.live.note} <strong>Built to order:</strong> {DIGITAL_STATUS_LABEL.custom.note}
        </Notice>
      </Section>
      <CtaBand title="See it running before you decide" lead="Book a session at our Business Bay office or online and we will walk you through the live systems and scope what yours would need." context="Digital solutions demo" />
    </PageShell>
  ),
});
