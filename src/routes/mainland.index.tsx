import { GuideLinks } from "@/components/platform/GuideLinks";
import { createFileRoute } from "@tanstack/react-router";
import { PageShell, PageHero, Section, CheckList, FaqList, CtaBand, GuidanceNotice, seo, breadcrumbJsonLd, faqJsonLd } from "@/components/platform/ui";
import { MAINLAND, zonesIn } from "@/data";

const FAQ = [
  { q: "What is a mainland company?", a: "A company licensed by the economic department of an emirate rather than by a free zone authority. It can trade anywhere in the UAE, open shops and branches, and take government and onshore contracts." },
  { q: "Can a foreigner own 100% of a mainland company?", a: "For most commercial and industrial activities, yes: the Commercial Companies Law allows full foreign ownership. A defined list of strategic-impact activities remains subject to conditions set by the sector regulator. We check your exact activity before you apply." },
  { q: "Do I need an office for a mainland licence?", a: "Normally yes. The licence is tied to a registered tenancy contract (Ejari in Dubai, Tawtheeq in Abu Dhabi, or the municipality's attested lease elsewhere), and the leased area usually determines how many employee visas you can apply for." },
  { q: "Mainland or free zone: how do I choose?", a: "Choose mainland when your customers are in the UAE market, when you need a shop, restaurant, clinic or workshop, or when you bid for onshore contracts. A free zone often suits international trade, online services and holding structures. The setup calculator walks through this decision." },
  { q: "How much does a mainland licence cost?", a: "It depends on the emirate, legal form, activities, premises and approvals. We quote in writing with government fees, third-party costs and our service charge on separate lines." },
];

export const Route = createFileRoute("/mainland/")({
  head: () => seo({
    title: "UAE Mainland Company Formation in All 7 Emirates | Soft Bridge",
    description: "Mainland company formation in Dubai, Abu Dhabi, Sharjah, Ajman, Ras Al Khaimah, Umm Al Quwain and Fujairah: licence types, legal forms, ownership, premises, approvals and process.",
    path: "/mainland",
    extraScripts: [breadcrumbJsonLd([{ name: "Mainland", path: "/mainland" }]), faqJsonLd(FAQ)],
  }),
  component: () => (
    <PageShell>
      <PageHero still="dubai-sunset" eyebrow="Mainland company formation" crumbs={[{ label: "Mainland" }]} title="Mainland companies in all seven emirates" lead="A mainland licence lets you trade anywhere in the UAE: open a shop, serve walk-in customers, hire at scale and work with government. Each emirate has its own licensing authority, premises rules and approvals.">
        <a href="/book-consultation?topic=Mainland%20company%20formation" className="sb-btn">Book a consultation</a>
        <a href="/calculator" className="sb-btn-outline">Mainland or free zone?</a>
      </PageHero>
      <Section eyebrow="By emirate" title="Choose an emirate">
        <ul className="grid gap-3 md:grid-cols-2">
          {MAINLAND.map((m) => (
            <li key={m.slug} className="sb-tile">
              <a href={`/mainland/${m.slug}`} className="group block h-full p-6 hover:bg-muted/50">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="sb-h3 group-hover:text-primary">{m.emirate} Mainland</h3>
                  <span className="shrink-0 text-[13px] text-muted-foreground">{zonesIn(m.emirate).length} free zones nearby</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Licensed by {m.licensingAuthority.split(/,| acting| through/)[0]}.</p>
                <p className="mt-3 text-[13px] text-foreground/70">{m.licenseTypes.slice(0, 4).map((l) => l.name).join(" · ")}</p>
              </a>
            </li>
          ))}
        </ul>
      </Section>
      <Section className="border-t border-border bg-muted/40" eyebrow="What is covered" title="From trade name to first employee">
        <div className="grid gap-10 md:grid-cols-2">
          <CheckList items={["Commercial, professional and industrial licences", "Activity selection and legal structure", "Ownership check for your activity", "Trade name reservation and initial approval", "Memorandum of association and notarisation"]} />
          <CheckList items={["Commercial premises and tenancy registration", "Municipality and external regulator approvals", "Establishment card", "Immigration and labour (MOHRE) registration", "Licence renewals and amendments"]} />
        </div>
      </Section>
      <Section eyebrow="Questions" title="Mainland company formation: FAQ">
        <FaqList items={FAQ} />
        <div className="mt-8"><GuidanceNotice /></div>
      </Section>
      <GuideLinks fallback={["uae-mainland-vs-free-zone", "uae-company-setup-real-cost-2026", "uae-trade-licence-renewal"]} />
      <CtaBand context="Mainland company formation" />
    </PageShell>
  ),
});
