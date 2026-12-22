// Business setup calculator: deterministic recommendation rules + pricing from
// staff-verified fee items only. Pure (no I/O) so the same code runs on server and in tests.
import { z } from "zod";
import matchesJson from "@/data/activity-matches.json";
import { FREE_ZONES, MAINLAND, EMIRATES, industryBySlug, isMainlandFirst, zoneTags, sectorMatches, INDUSTRY_TAGS, type FreeZone, type Tag } from "@/data";

export const calcInputZ = z.object({
  activity: z.string().trim().min(1).max(80),            // industry slug or "other"
  activityText: z.string().trim().max(300).optional().or(z.literal("")),
  emirate: z.enum(["any", ...EMIRATES]),
  structure: z.enum(["not_sure", "mainland", "free_zone"]),
  shareholders: z.number().int().min(1).max(20),
  visas: z.number().int().min(0).max(50),
  office: z.enum(["none", "flexi", "office", "retail", "warehouse"]),
  budgetAed: z.number().int().min(0).max(100_000_000).optional(),
  banking: z.boolean(),
  market: z.enum(["uae_public", "uae_b2b", "international", "online"]),
  operations: z.string().trim().max(1000).optional().or(z.literal("")),
});
export type CalcInput = z.infer<typeof calcInputZ>;

export interface ShortlistItem {
  key: string;                 // pricing key: free zone slug or "mainland-<emirate slug>"
  type: "free_zone" | "mainland";
  name: string;
  emirate: string;
  href: string;
  reasons: string[];
}
export interface Recommendation {
  route: "mainland" | "free_zone" | "either";
  routeReason: string;
  shortlist: ShortlistItem[];
  notes: string[];
  regulated: boolean;
  approvalBodies: string[];
}

export interface PublicPricingItem {
  id: string;
  jurisdiction_slug: string;
  label: string;
  category: "government_fee" | "free_zone_fee" | "third_party_fee" | "service_charge";
  amount_aed: number;
  unit: "fixed" | "per_visa" | "per_shareholder";
  applies_when: string;
  vat_applicable: boolean;
  recurring_annually: boolean;
  source_url: string | null;
  verified_on: string;
  sort: number;
}
export interface PricedLine { label: string; category: PublicPricingItem["category"]; amount: number; qty: number; vat: number; recurring: boolean; sourceUrl: string | null; verifiedOn: string }
export interface PricedShortlistItem extends ShortlistItem {
  priced: boolean;
  lines: PricedLine[];
  subtotal: number;
  vat: number;
  total: number;
  withinBudget: boolean | null;
}

/** Official records per jurisdiction and kind of business, pre-computed from the authorities' published lists. */
const OFFICIAL = matchesJson as Record<string, Record<string, { c?: string; n: string }[]>>;
export const officialMatches = (jurisdictionKey: string, activity: string) => OFFICIAL[jurisdictionKey]?.[activity] ?? null;

const hasOffice = (z: FreeZone, re: RegExp) => z.officeOptions.some((o) => re.test(o));

function scoreZone(zone: FreeZone, input: CalcInput, tags: string[]): { score: number; reasons: string[] } {
  let score = 0;
  const reasons: string[] = [];
  const zt = zoneTags(zone);
  const matches = tags.flatMap((t) => sectorMatches(zone, t as Tag));
  const hit = matches;
  if (matches.length) {
    // A sector listed first is the zone's main focus; one listed fifth is incidental.
    const best = Math.min(...matches.map((m) => m.index));
    score += 3 + Math.max(0, 5 - best) + Math.min(2, new Set(matches.map((m) => m.sector)).size - 1);
    const named = [...new Set(matches.sort((a, b) => a.index - b.index).map((m) => m.sector))].slice(0, 2);
    reasons.push(`Licenses your type of activity (${named.join("; ")})`);
  }
  // Strongest evidence: the authority's own published list names this activity.
  const official = officialMatches(zone.slug, input.activity);
  if (official?.length) {
    score += 6;
    reasons.unshift(`On its official activity list: ${official[0].c ? official[0].c + " " : ""}${official[0].n}`);
  } else if (official && OFFICIAL[zone.slug] && input.activity !== "other") {
    score -= 5; // we hold this authority's list and the activity is not on it
  }
  if (input.emirate !== "any" && zone.emirate === input.emirate) {
    score += 4;
    reasons.push(`Located in ${zone.emirate}, your preferred emirate`);
  }
  if (input.office === "warehouse") {
    if (hasOffice(zone, /warehouse|industrial|fulfilment|logistics unit|land/i)) { score += 4; reasons.push("Offers warehouse or industrial units"); } else score -= 4;
  }
  if (input.office === "flexi" || input.office === "none") {
    if (hasOffice(zone, /flexi|co-?working|desk|no physical office/i)) { score += 2; reasons.push("Flexi-desk or co-working options available"); }
  }
  if (input.office === "office" && hasOffice(zone, /office/i)) { score += 1; reasons.push("Private office space available"); }
  if (input.office === "retail") score -= 3;
  // Specialist zones are only suggested when the activity fits them.
  const specialist = ["finance", "health", "education"].some((t) => sectorMatches(zone, t as Tag).some((m) => m.index === 0));
  if (specialist && !tags.some((t) => ["finance", "health", "education"].includes(t) && sectorMatches(zone, t as Tag).length)) score -= 8;
  if (["dubai-humanitarian", "dubai-international-academic-city", "dubai-outsource-city"].includes(zone.slug) && !hit.length) score -= 6;
  return { score, reasons };
}

export function recommend(input: CalcInput): Recommendation {
  const industry = industryBySlug(input.activity);
  const notes: string[] = [];
  const tags = INDUSTRY_TAGS[input.activity] ?? ["services"];

  const mainlandFirst = industry ? isMainlandFirst(industry) : false;
  const publicFacing = input.market === "uae_public" || input.office === "retail";

  let route: Recommendation["route"];
  let routeReason: string;
  if (mainlandFirst || publicFacing) {
    route = "mainland";
    routeReason = mainlandFirst && industry?.mainlandOrFreeZone
      ? industry.mainlandOrFreeZone.replace(/^Mainland is the practical choice: s/, "S").replace(/^Mainland is the practical choice: /, "")
      : "Selling directly to the public from premises in the UAE normally requires a mainland licence issued by the emirate's economic department.";
    if (input.structure === "free_zone") {
      notes.push("You selected Free Zone. A free zone licence generally allows business inside that zone and internationally; it does not by itself permit a shop or outlet serving the public on the mainland. We will confirm the options for your exact activity in consultation.");
    }
  } else if (input.structure === "mainland") {
    route = "mainland";
    routeReason = "You asked for a mainland licence, which lets you trade anywhere in the UAE and take on government and onshore contracts.";
  } else if (input.structure === "free_zone" || input.market === "international" || input.market === "online") {
    route = "free_zone";
    routeReason = input.structure === "free_zone"
      ? "You asked for a free zone company. Free zones offer 100% foreign ownership and packaged licences with workspace options."
      : "For international or online customers a free zone company is usually the simpler structure: packaged licence, workspace included, and no need for an onshore lease.";
  } else {
    route = "either";
    routeReason = "Serving UAE businesses can be done from the mainland or, depending on the activity and zone, from a free zone. The right choice depends on where your clients are and whether you need to invoice or work onshore.";
  }

  const shortlist: ShortlistItem[] = [];
  const mainlandPick = () => {
    const wanted = input.emirate === "any" ? ["Dubai"] : [input.emirate];
    for (const e of wanted) {
      const m = MAINLAND.find((x) => x.emirate === e);
      if (!m) continue;
      shortlist.push({
        key: `mainland-${m.slug}`, type: "mainland", name: `${m.emirate} Mainland`, emirate: m.emirate, href: `/mainland/${m.slug}`,
        reasons: [
          `Licensed by ${m.licensingAuthority.split(",")[0].split("(")[0].trim()}`,
          industry ? `Licence type: ${industry.licenseType}` : "Commercial, professional or industrial licence depending on activity",
          input.emirate === "any" ? "Dubai shown by default — tell us if another emirate suits your customers better" : `Your preferred emirate`,
        ],
      });
    }
  };
  const zonePick = (n: number) => {
    const all = FREE_ZONES.filter((z) => z.kind === "free_zone")
      .map((z) => ({ z, ...scoreZone(z, input, tags) }))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score || a.z.name.localeCompare(b.z.name));
    // Keep only options that are genuinely close to the best one, rather than always filling n places.
    const best = all[0]?.score ?? 0;
    const ranked = all.filter((r) => r.score >= best * 0.6).slice(0, n);
    for (const r of ranked) {
      shortlist.push({ key: r.z.slug, type: "free_zone", name: r.z.shortName || r.z.name, emirate: r.z.emirate, href: `/free-zones/${r.z.slug}`, reasons: r.reasons.length ? r.reasons : ["Accepts a broad range of service and trading activities"] });
    }
  };

  if (route === "mainland") mainlandPick();
  else if (route === "free_zone") zonePick(4);
  else { mainlandPick(); zonePick(3); }

  if (input.activity === "holding-company") {
    notes.push("For pure holding or asset-protection structures an offshore company (for example RAK ICC) can also be considered. Offshore companies cannot trade inside the UAE or sponsor visas.");
  }
  if (industry?.regulated) {
    notes.push(`This is a regulated activity. Approvals are typically needed from: ${industry.approvalBodies.slice(0, 4).join("; ")}. Approval is decided by the regulator and cannot be guaranteed.`);
  }
  if (input.visas > 0) {
    notes.push(input.office === "none" || input.office === "flexi"
      ? `You need ${input.visas} visa${input.visas > 1 ? "s" : ""}. Visa quota is linked to the package or office space in most jurisdictions, so a larger package or office may be required.`
      : `Visa quota for ${input.visas} visa${input.visas > 1 ? "s" : ""} depends on the leased area and the authority's rules.`);
  }
  if (input.banking) {
    notes.push("We prepare your banking file and introduce you to suitable banks. Account opening is decided solely by the bank's compliance team; no consultant can guarantee approval.");
  }
  if (input.shareholders > 1) notes.push("Each shareholder provides passport and KYC documents; corporate shareholders need attested company documents.");

  return { route, routeReason, shortlist, notes, regulated: !!industry?.regulated, approvalBodies: industry?.approvalBodies ?? [] };
}

function applies(item: PublicPricingItem, input: CalcInput) {
  switch (item.applies_when) {
    case "always": return true;
    case "visas_0": return input.visas === 0;
    case "visas_1_plus": return input.visas > 0;
    case "office_flexi": return input.office === "flexi";
    case "office_physical": return ["office", "retail", "warehouse"].includes(input.office);
    case "banking": return input.banking;
    default: return false; // optional add-ons (e.g. tax registration) are quoted separately
  }
}

export const VAT_RATE = 0.05;

export function priceShortlist(shortlist: ShortlistItem[], items: PublicPricingItem[], input: CalcInput): PricedShortlistItem[] {
  return shortlist.map((s) => {
    const mine = items.filter((i) => i.jurisdiction_slug === s.key && applies(i, input));
    const lines: PricedLine[] = mine.map((i) => {
      const qty = i.unit === "per_visa" ? input.visas : i.unit === "per_shareholder" ? input.shareholders : 1;
      const amount = Math.round(Number(i.amount_aed) * qty * 100) / 100;
      return { label: i.label, category: i.category, amount, qty, vat: i.vat_applicable ? Math.round(amount * VAT_RATE * 100) / 100 : 0, recurring: i.recurring_annually, sourceUrl: i.source_url, verifiedOn: i.verified_on };
    }).filter((l) => l.qty > 0);
    const subtotal = lines.reduce((a, l) => a + l.amount, 0);
    const vat = lines.reduce((a, l) => a + l.vat, 0);
    const total = Math.round((subtotal + vat) * 100) / 100;
    // A total is only meaningful when the authority's own fees are part of it.
    const priced = lines.some((l) => l.category === "government_fee" || l.category === "free_zone_fee");
    return { ...s, priced, lines, subtotal, vat, total, withinBudget: priced && input.budgetAed ? total <= input.budgetAed : null };
  });
}

export const CATEGORY_LABEL: Record<PublicPricingItem["category"], string> = {
  government_fee: "Government fees",
  free_zone_fee: "Free zone authority fees",
  third_party_fee: "Third-party fees",
  service_charge: "Soft Bridge service charge",
};

export function formatAed(n: number) {
  return `AED ${n.toLocaleString("en-AE", { maximumFractionDigits: 2 })}`;
}
