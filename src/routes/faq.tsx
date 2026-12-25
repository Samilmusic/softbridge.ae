import { GuideLinks } from "@/components/platform/GuideLinks";
import { createFileRoute } from "@tanstack/react-router";
import { PageShell, PageHero, Section, FaqList, CtaBand, GuidanceNotice, seo, breadcrumbJsonLd, faqJsonLd } from "@/components/platform/ui";
import { FAQ_GROUPS as GROUPS } from "@/data/faqs";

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
      <GuideLinks title="Longer answers" fallback={["uae-mainland-vs-free-zone", "uae-corporate-tax-free-zone-companies", "uae-visa-process-explained"]} />
      <CtaBand />
    </PageShell>
  );
}
