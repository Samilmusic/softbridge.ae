// Typed access to the jurisdiction / industry reference data.
// Source: docs/research (December 2026). Facts here are general guidance; licensing
// rules change, so every page that renders this data carries a "confirm before you rely on it" notice.
import freezonesJson from "./freezones.json";
import mainlandJson from "./mainland.json";
import industriesJson from "./industries.json";

export const DATA_REVIEWED = "December 2026";

export interface FreeZone {
  slug: string;
  name: string;
  shortName: string;
  emirate: string;
  authority: string | null;
  officialUrl: string | null;
  location: string | null;
  established: string | null;
  sectors: string[];
  licenseTypes: string[];
  activitiesNote: string | null;
  officeOptions: string[];
  visaNotes: string | null;
  shareholderNotes: string | null;
  processingTime: string | null;
  renewalNote: string | null;
  advantages: string[];
  limitations: string[];
  dualLicenseOrMainlandNote: string | null;
  sources: string[];
  kind: "free_zone" | "offshore";
}

export interface MainlandEmirate {
  slug: string;
  emirate: string;
  licensingAuthority: string;
  authorityUrl: string | null;
  licenseTypes: { name: string; description: string }[];
  legalForms: string[];
  ownershipNote: string | null;
  premisesNote: string | null;
  approvalsNote: string | null;
  processSteps: string[];
  renewalNote: string | null;
  notes: string | null;
  sources: string[];
}

export interface Industry {
  slug: string;
  name: string;
  regulated: boolean;
  approvalBodies: string[];
  approvalsNote: string | null;
  licenseType: string;
  mainlandOrFreeZone: string | null;
  premisesNote: string | null;
  keyRequirements: string[];
  sources: string[];
}

export const FREE_ZONES = freezonesJson as FreeZone[];
export const MAINLAND = mainlandJson as MainlandEmirate[];
export const INDUSTRIES = industriesJson as Industry[];

export const EMIRATES = ["Dubai", "Abu Dhabi", "Sharjah", "Ajman", "Ras Al Khaimah", "Umm Al Quwain", "Fujairah"] as const;
export type Emirate = (typeof EMIRATES)[number];

export const freeZoneBySlug = (slug: string) => FREE_ZONES.find((z) => z.slug === slug);
export const mainlandBySlug = (slug: string) => MAINLAND.find((m) => m.slug === slug);
export const industryBySlug = (slug: string) => INDUSTRIES.find((i) => i.slug === slug);
export const zonesIn = (emirate: string) => FREE_ZONES.filter((z) => z.emirate === emirate);

/** Existing long-form emirate guides already on the site. */
export const EMIRATE_GUIDE: Record<string, string> = {
  Dubai: "/dubai-company-formation",
  "Abu Dhabi": "/abu-dhabi-company-formation",
  Sharjah: "/sharjah-company-formation",
  Ajman: "/ajman-company-formation",
  "Ras Al Khaimah": "/rak-company-formation",
  "Umm Al Quwain": "/uaq-company-formation",
  Fujairah: "/fujairah-company-formation",
};

// ---- Sector tags (derived from each zone's stated focus; used by search, filters and the calculator) ----
export type Tag = "services" | "trading" | "ecommerce" | "tech" | "media" | "logistics" | "industrial" | "finance" | "education" | "health" | "holding" | "freelance";

const TAG_RULES: [Tag, RegExp][] = [
  ["services", /consultan|consulting|professional services|^services|general services|light service|services and (consult|smes)|(trading|e-commerce) and services$|and services$/i],
  ["trading", /trading|commodit|distribution|import|export|luxury goods/i],
  ["ecommerce", /e-?commerce|digital commerce|fulfilment/i],
  ["tech", /tech|software|\bit\b|\bai\b|web3|blockchain|digital|saas|cloud|internet|gaming|r&d|research/i],
  ["media", /media|creative|film|broadcast|publish|advertis|design|fashion|content|marketing|events?/i],
  ["logistics", /logistic|aviation|air freight|air cargo|freight|maritime|port|mobility/i],
  ["industrial", /industr|manufactur|assembly|petrochem|metals|steel|processing|printing and packaging/i],
  ["finance", /bank|financ|fintech|wealth|asset management|insurance|capital markets|virtual assets/i],
  ["education", /education|training|universit|academ|e-learning/i],
  ["health", /health|medical|clinic|pharma|life sciences|biotech|wellness|hospital/i],
  ["holding", /holding|spv|family office|asset protection|succession/i],
  ["freelance", /freelanc/i],
];

// "Healthcare support services" or "financial-adjacent services" are not general professional services.
const NOT_GENERAL_SERVICES = /health|financ|student|education|shared|creative|hr /i;
/** Sectors of a zone that match a tag, with their position (earlier sectors are the zone's main focus). */
export function sectorMatches(z: FreeZone, tag: Tag): { sector: string; index: number }[] {
  const re = TAG_RULES.find(([t]) => t === tag)?.[1];
  if (!re) return [];
  return z.sectors.map((sector, index) => ({ sector, index })).filter(({ sector }) => re.test(sector) && !(tag === "services" && NOT_GENERAL_SERVICES.test(sector)));
}
export function zoneTags(z: FreeZone): Tag[] {
  return TAG_RULES.map(([t]) => t).filter((t) => sectorMatches(z, t).length > 0);
}

export const TAG_LABEL: Record<Tag, string> = {
  services: "Professional services", trading: "Trading", ecommerce: "E-commerce", tech: "Technology", media: "Media & creative",
  logistics: "Logistics & aviation", industrial: "Industrial", finance: "Financial services", education: "Education",
  health: "Healthcare & life sciences", holding: "Holding & offshore", freelance: "Freelance",
};

/** Industry → the zone tags that fit it. */
export const INDUSTRY_TAGS: Record<string, Tag[]> = {
  "general-trading": ["trading"], "import-export": ["trading", "logistics"], "logistics-freight": ["logistics"], warehouse: ["logistics", "industrial"],
  "interior-design": ["media", "services"], "exhibition-stand-design": ["media", "services"], "event-management": ["media", "services"],
  "software-development": ["tech"], "artificial-intelligence-company": ["tech"], "it-consulting": ["tech", "services"], "cloud-service-provider": ["tech"],
  "e-commerce": ["ecommerce", "trading"], "marketing-agency": ["media", "services"], "media-production": ["media"],
  "educational-institution": ["education"], "training-centre": ["education"], "music-art-academy": ["education", "media"],
  "medical-clinic": ["health"], manufacturing: ["industrial"], freelancer: ["freelance", "services"], consultancy: ["services"],
  "holding-company": ["holding", "finance"], "travel-agency": ["services"], bakery: ["industrial"],
};

/** Industries that normally need a mainland licence because they serve the public from premises onshore. */
export function isMainlandFirst(i: Industry): boolean {
  return /^mainland(?! or)/i.test(i.mainlandOrFreeZone ?? "");
}

export const INDUSTRY_GROUPS: { title: string; slugs: string[] }[] = [
  { title: "Retail & food", slugs: ["retail-shop", "grocery-store", "supermarket", "restaurant", "cafe", "bakery", "cloud-kitchen"] },
  { title: "Personal care & automotive", slugs: ["barber-shop", "beauty-salon", "spa", "car-wash", "auto-repair-workshop", "car-rental"] },
  { title: "Trade & logistics", slugs: ["general-trading", "import-export", "logistics-freight", "warehouse", "e-commerce", "manufacturing"] },
  { title: "Property, construction & design", slugs: ["construction-contracting", "interior-design", "exhibition-stand-design", "real-estate-brokerage"] },
  { title: "Tourism, events & hospitality", slugs: ["event-management", "tourism-company", "travel-agency", "hotel-hospitality"] },
  { title: "Technology & media", slugs: ["software-development", "artificial-intelligence-company", "it-consulting", "cloud-service-provider", "marketing-agency", "media-production"] },
  { title: "Education & health", slugs: ["educational-institution", "training-centre", "music-art-academy", "medical-clinic"] },
  { title: "Professional & corporate", slugs: ["consultancy", "freelancer", "holding-company"] },
];
