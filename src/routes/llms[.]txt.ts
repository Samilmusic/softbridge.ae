import { ACRA_FEE } from "@/data/singapore";
import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { ARTICLES, BLOG_CATEGORIES } from "@/lib/blog";
import { FREE_ZONES, MAINLAND } from "@/data";
import { SERVICE_CATEGORIES } from "@/data/services";
import { MAINLAND_FROM, PRICE_CONDITIONS, ZONE_PRICES, aed } from "@/data/packages";
import { PACKAGE, PATH, PRICE } from "@/data/global";
import { OFFICE, SITE } from "@/lib/site";

/** Plain-text summary for AI assistants, built from the same data as the pages so it cannot go out of date. */
function build(): string {
  const link = (label: string, path: string, note?: string) => `- [${label}](${SITE.website}${path})${note ? `: ${note}` : ""}`;
  const price = ZONE_PRICES.map((z) => link(z.name, `/free-zones/${z.slug}`, [
    z.licence && `licence only ${aed(z.licence)}`, z.licenceFromAbroad && `licence only, set up from abroad ${aed(z.licenceFromAbroad)}`,
    `one person with a residence visa ${aed(z.one)}`, z.oneAbroad && `${aed(z.oneAbroad)} if applying from abroad`,
    z.two && `two people with visas ${aed(z.two)}`, z.twoAbroad && `${aed(z.twoAbroad)} if applying from abroad`,
  ].filter(Boolean).join("; ")));
  return [
    `# ${SITE.shortName}`, "",
    `> ${SITE.name} is an independent consultancy in Business Bay, Dubai, that sets up mainland and free zone companies in the United Arab Emirates and handles licences, residence visas, tax registration and bank account applications.`, "",
    `Office: ${OFFICE.full}. Phone: ${SITE.phone}. Email: ${SITE.email}. Consultations in English, Filipino or Urdu.`,
    "Soft Bridge is not a government authority or a free zone. Authorities and banks make their own decisions.", "",
    "## Prices", "", ...price, link("Mainland", "/mainland", `from ${aed(MAINLAND_FROM)}, depending on the activity`), "", PRICE_CONDITIONS, "",
    "## Companies outside the UAE", "", "US and UK prices cover the first year only. Banks and payment companies make their own decisions.", "",
    ...(["usa", "uk"] as const).map((c) => link(PACKAGE[c].name, PATH[c], `${PRICE[c].text}${c === "usa" ? " in Wyoming or Delaware, other states quoted separately" : ""}. ${PACKAGE[c].items.map((i) => i.t).join(", ")}`)),
    link("Singapore private limited company (Pte. Ltd.)", PATH.singapore, `quoted in writing, no fixed price. ACRA's own registration fees are ${ACRA_FEE}`), "",
    "## Main pages", "",
    link("UAE company formation", "/uae-company-formation", "describe a business and see activity, jurisdiction, licence, visas and cost"), link("Pricing", "/pricing"), link("Free zone directory", "/free-zones", `${FREE_ZONES.length} free zones and registries`), link("Setup finder", "/calculator"),
    link("Official activity search", "/activities"), link("Industries", "/industries"), link("Remote company setup", "/remote-company-setup"),
    link("Services", "/services"), link("Questions", "/faq"), link("About", "/about"), link("Dubai office", "/dubai-office"), link("Contact", "/contact"), "",
    ...BLOG_CATEGORIES.flatMap((c) => [`## Guides: ${c}`, "", ...ARTICLES.filter((a) => a.category === c).map((a) => link(a.title, `/insights/${a.slug}`, a.excerpt)), ""]),
    "## Mainland by emirate", "", ...MAINLAND.map((m) => link(`${m.emirate} mainland`, `/mainland/${m.slug}`)), "",
    "## Free zones", "", ...FREE_ZONES.map((z) => link(z.shortName || z.name, `/free-zones/${z.slug}`, `${z.emirate}. ${z.sectors.slice(0, 3).join(", ")}`)), "",
    ...SERVICE_CATEGORIES.flatMap((c) => [`## Services: ${c.name}`, "", ...c.items.map((i) => link(i.name, `/services/${i.slug}`, i.summary)), ""]),
  ].join("\n");
}

export const Route = createFileRoute("/llms.txt")({
  server: { handlers: { GET: async () => new Response(build(), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } }) } },
});
