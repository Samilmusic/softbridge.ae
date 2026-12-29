import { createFileRoute } from "@tanstack/react-router";
import { GuideLinks } from "@/components/platform/GuideLinks";
import { PageShell, Section, seo, breadcrumbJsonLd } from "@/components/platform/ui";
import { Finder } from "@/components/finder/Finder";

export const Route = createFileRoute("/calculator")({
  head: () => seo({
    title: "Find the right UAE setup for your business | Soft Bridge",
    description: "Describe your business in your own words. Get the suitable mainland or free zone route, the matching official activity where the authority publishes one, the approvals involved and verified costs.",
    path: "/calculator",
    extraScripts: [breadcrumbJsonLd([{ name: "Find my setup", path: "/calculator" }])],
  }),
  component: () => <PageShell><Finder /><Next /></PageShell>,
});

function Next() {
  const links = [
    ["Business setup in Dubai", "/uae-company-formation#dubai", "Mainland and free zone prices, and what comes back every year."],
    ["All prices", "/pricing", "What each first-year price covers in the UAE, USA and UK."],
    ["US LLC formation", "/usa-company-formation", "If you want to sell to American customers from the UAE."],
    ["UK company formation", "/uk-company-formation", "If you want to sell to British customers from the UAE."],
    ["Singapore company formation", "/singapore-company-formation", "If you want to grow from the UAE into Asia."],
  ];
  return (
    <>
      <Section title="Prices and other countries">
        <ul className="grid gap-x-12 sm:grid-cols-2">{links.map(([t, h, d]) => <li key={h} className="border-t border-foreground/12 py-5"><a className="sb-link text-[19px]" href={h}>{t}</a><p className="mt-1.5 text-[16px] leading-relaxed text-muted-foreground">{d}</p></li>)}</ul>
      </Section>
      <GuideLinks />
    </>
  );
}
