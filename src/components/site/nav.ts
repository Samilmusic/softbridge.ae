import { EMIRATES, FREE_ZONES, MAINLAND, INDUSTRY_GROUPS, industryBySlug } from "@/data";
import { SERVICE_CATEGORIES } from "@/data/services";

export interface NavLink { label: string; href: string; hint?: string }
export interface NavColumn { title: string; href?: string; links: NavLink[] }
export interface NavGroup { label: string; href: string; columns: NavColumn[]; footer?: NavLink[] }

/** Free zones shown first in the menu for each emirate (the rest are one click away in the directory). */
const FEATURED: Record<string, string[]> = {
  Dubai: ["ifza", "meydan-free-zone", "dmcc", "jafza", "dafz", "dubai-south", "dubai-silicon-oasis", "dwtc-free-zone"],
  "Abu Dhabi": ["adgm", "kezad", "masdar-city-free-zone"],
  Sharjah: ["spc-free-zone", "shams-sharjah-media-city", "saif-zone", "hamriyah-free-zone", "srtip"],
  Ajman: ["ajman-free-zone", "ajman-media-city-free-zone"],
  "Ras Al Khaimah": ["rakez", "rak-icc"],
  "Umm Al Quwain": ["uaq-free-trade-zone"],
  Fujairah: ["fujairah-free-zone", "creative-city-fujairah"],
};
const zl = (slug: string): NavLink | null => {
  const z = FREE_ZONES.find((x) => x.slug === slug);
  return z ? { label: z.shortName || z.name, href: `/free-zones/${z.slug}` } : null;
};
const zones = (e: string) => (FEATURED[e] ?? []).map(zl).filter(Boolean) as NavLink[];

export const NAV: NavGroup[] = [
  {
    label: "Company Formation",
    href: "/free-zones",
    columns: [
      { title: "Mainland", href: "/mainland", links: MAINLAND.map((m) => ({ label: `${m.emirate} Mainland`, href: `/mainland/${m.slug}` })) },
      { title: "Dubai free zones", href: "/free-zones#dubai", links: zones("Dubai") },
      { title: "Sharjah & Abu Dhabi", href: "/free-zones", links: [...zones("Sharjah"), ...zones("Abu Dhabi")] },
      {
        title: "Northern Emirates & offshore",
        href: "/free-zones",
        links: [...zones("Ajman"), ...zones("Ras Al Khaimah"), ...zones("Umm Al Quwain"), ...zones("Fujairah")],
      },
    ],
    footer: [
      { label: `All ${FREE_ZONES.length} free zones`, href: "/free-zones" },
      { label: "Remote company setup", href: "/remote-company-setup" },
      { label: "Setup cost calculator", href: "/calculator" },
    ],
  },
  {
    label: "Industries",
    href: "/industries",
    columns: INDUSTRY_GROUPS.slice(0, 8).reduce<NavColumn[]>((cols, g, i) => {
      const links = g.slugs.map((s) => ({ label: industryBySlug(s)?.name ?? s, href: `/industries/${s}` }));
      // Pair groups two per column to keep the panel compact.
      if (i % 2 === 0) cols.push({ title: g.title, links });
      else cols[cols.length - 1].links.push({ label: `— ${g.title}`, href: "/industries" }, ...links);
      return cols;
    }, []),
    footer: [{ label: "All industries", href: "/industries" }],
  },
  {
    label: "Services",
    href: "/services",
    columns: SERVICE_CATEGORIES.map((c) => ({
      title: c.name,
      href: `/services#${c.slug}`,
      links: c.items.slice(0, 6).map((i) => ({ label: i.name, href: `/services/${i.slug}` })),
    })).slice(0, 6),
    footer: [{ label: "All corporate services", href: "/services" }],
  },
];

/** Global Company Formation: one entry for each country. */
export const NAV_GLOBAL: NavLink[] = [
  { label: "United Arab Emirates", href: "/uae-company-formation", hint: "Free zone and mainland" },
  { label: "United States", href: "/usa-company-formation", hint: "US LLC, $699" },
  { label: "United Kingdom", href: "/uk-company-formation", hint: "UK limited company, £799" },
];
/** Public navigation: company formation only. */
export const NAV_MAIN: NavLink[] = [
  { label: "Services", href: "/services" },
  { label: "Free zones", href: "/free-zones" },
  { label: "Mainland", href: "/mainland" },
  { label: "Pricing", href: "/pricing" },
];
export const NAV_MORE: NavLink[] = [
  { label: "About Soft Bridge", href: "/about" },
  { label: "Dubai office", href: "/dubai-office" },
  { label: "Industries", href: "/industries" },
  { label: "Official activities", href: "/activities" },
  { label: "Map of the UAE", href: "/atlas" },
  { label: "Guides", href: "/insights" },
  { label: "Questions", href: "/faq" },
  { label: "Contact", href: "/contact" },
];
/** The homepage header: the three countries stand on their own, everything else lies in one panel. */
export const NAV_DESK: NavLink[] = [
  { label: "UAE", href: "/uae-company-formation" },
  { label: "USA", href: "/usa-company-formation" },
  { label: "UK", href: "/uk-company-formation" },
  { label: "Support", href: "/contact" },
];
export const NAV_SIMPLE: NavLink[] = [{ label: "Pricing", href: "/pricing" }];
export const NAV_COMPANY: NavLink[] = NAV_MORE;

export { EMIRATES };
