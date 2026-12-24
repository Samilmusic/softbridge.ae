import { createFileRoute } from "@tanstack/react-router";
import { PageShell, PageHero, Section, CtaBand, GuidanceNotice, seo, breadcrumbJsonLd } from "@/components/platform/ui";
import { INDUSTRIES, INDUSTRY_GROUPS, industryBySlug } from "@/data";

export const Route = createFileRoute("/industries/")({
  head: () => seo({
    title: `Business Setup by Industry in the UAE — ${INDUSTRIES.length} Sectors | Soft Bridge`,
    description: "Licences, approvals, premises and jurisdiction choices for restaurants, shops, salons, trading, logistics, technology, clinics, schools and more UAE business types.",
    path: "/industries",
    extraScripts: [breadcrumbJsonLd([{ name: "Industries", path: "/industries" }])],
  }),
  component: () => (
    <PageShell>
      <PageHero still="dubai-interchange" eyebrow="Industry directory" crumbs={[{ label: "Industries" }]} title="Whatever you plan to open, start with the right licence" lead="A café, a trading company and a software studio follow three different paths. Each guide below sets out the licence type, the approvals involved, where the business can be based and what the premises must provide.">
        <a href="/book-consultation" className="sb-btn">Discuss my business</a>
        <a href="/calculator" className="sb-btn-outline">Calculate setup cost</a>
      </PageHero>
      <Section>
        <div className="grid gap-x-12 gap-y-12 md:grid-cols-2">
          {INDUSTRY_GROUPS.map((g) => (
            <div key={g.title}>
              <h2 className="sb-h3 border-b border-border pb-3">{g.title}</h2>
              <ul>
                {g.slugs.map((s) => {
                  const i = industryBySlug(s);
                  if (!i) return null;
                  return (
                    <li key={s} className="border-b border-border">
                      <a href={`/industries/${s}`} className="group flex items-center justify-between gap-4 py-3.5">
                        <span className="font-medium group-hover:text-primary">{i.name}</span>
                        <span className="flex shrink-0 items-center gap-2 text-[12px] text-muted-foreground">
                          {i.regulated && <span className="sb-chip !py-0.5">Approvals required</span>}
                          <span className="hidden sm:inline">{i.licenseType === "varies" ? "Licence varies" : `${i.licenseType} licence`}</span>
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-10 max-w-3xl text-[15px] leading-relaxed text-muted-foreground">
          Your business not listed? The UAE licenses thousands of activities. If it is lawful here, we can identify the activity code, the authority and the approvals it needs. <a className="sb-link" href="/contact">Tell us what you want to open</a>.
        </p>
        <div className="mt-8"><GuidanceNotice /></div>
      </Section>
      <CtaBand />
    </PageShell>
  ),
});
