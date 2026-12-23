// Business setup calculator: deterministic recommendation rules + pricing from
// staff-verified fee items only. Pure (no I/O) so the same code runs on server and in tests.
import { z } from "zod";
import matchesJson from "@/data/activity-matches.json";
import { FREE_ZONES, MAINLAND, EMIRATES, sectorMatches, type FreeZone, type Tag } from "@/data";
import { kindBySlug, mainlandWork, needsPremises, profileBySlug, tagsFor } from "@/lib/kinds";
import { approvalsFor } from "@/lib/approvals";

export const calcInputZ = z.object({
  activity: z.string().trim().min(1).max(80),            // industry slug or "other"
  activityText: z.string().trim().max(600).optional().or(z.literal("")),
  emirate: z.enum(["any", ...EMIRATES]),
  structure: z.enum(["not_sure", "mainland", "free_zone"]),
  shareholders: z.number().int().min(1).max(20),
  visas: z.number().int().min(0).max(50),
  office: z.enum(["none", "flexi", "office", "retail", "warehouse"]),
  budgetAed: z.number().int().min(0).max(100_000_000).optional(),
  banking: z.boolean(),
  market: z.enum(["uae_public", "uae_b2b", "uae_online", "international", "online", "not_sure"]),
  /** What is sold, or the consulting field: a key from kinds.ts. */
  detail: z.string().trim().max(40).optional(),
  /** A free zone the visitor named. */
  zone: z.string().trim().max(60).optional(),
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
  /** What this option does not do, or what still has to be confirmed. */
  limits: string[];
  /** How sure we are: the authority's own list names the activity, or only the zone's stated sectors fit. */
  evidence: "listed" | "nearest" | "sector" | "authority";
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
/** Lists that cover only part of the jurisdiction, so a missing activity proves nothing. */
const PARTIAL = new Set(["dubai-silicon-oasis"]);
export const officialMatches = (jurisdictionKey: string, activity: string, detail?: string | null) => {
  const m = OFFICIAL[jurisdictionKey];
  return m ? m[detail ? `${activity}:${detail}` : activity] ?? m[activity] ?? null : null;
};

const hasOffice = (z: FreeZone, re: RegExp) => z.officeOptions.some((o) => re.test(o));
const listedLine = (r: { c?: string; n: string }, nearest: boolean) => `${nearest ? "Closest activity on its published list" : "On its published activity list"}: ${r.c ? r.c + " " : ""}${r.n}`;

interface Scored { z: FreeZone; score: number; reasons: string[]; limits: string[]; evidence: ShortlistItem["evidence"]; excluded: boolean }

function scoreZone(z: FreeZone, input: CalcInput, tags: Tag[]): Scored {
  let score = 0, evidence: ShortlistItem["evidence"] = "sector", excluded = false;
  const reasons: string[] = [], limits: string[] = [];
  const nearest = !!kindBySlug(input.activity)?.nearest;
  const matches = tags.flatMap((t) => sectorMatches(z, t));
  if (matches.length) {
    // A sector listed first is the zone's main focus; one listed fifth is incidental.
    const best = Math.min(...matches.map((m) => m.index));
    score += 3 + Math.max(0, 5 - best) + Math.min(2, new Set(matches.map((m) => m.sector)).size - 1);
  }
  // Strongest evidence: the authority's own published list names this activity.
  const official = officialMatches(z.slug, input.activity, input.detail);
  if (official?.length) {
    score += nearest ? 3 : 6; evidence = nearest ? "nearest" : "listed";
    reasons.push(listedLine(official[0], nearest));
    if (nearest) limits.push("Ask the authority to confirm that this wording covers your work before you pay.");
  } else {
    if (matches.length) reasons.push(`Among its main sectors: ${[...new Set([...matches].sort((a, b) => a.index - b.index).map((m) => m.sector))].slice(0, 2).join("; ")}`);
    if (!official && OFFICIAL[z.slug]) limits.push("Its list licenses this by product or subject, so the exact activity depends on what you offer.");
    else if (official && !PARTIAL.has(z.slug)) { excluded = true; limits.push("Its published activity list has no activity that clearly matches this business."); }
    else limits.push("We do not hold this zone's activity list, so the exact activity has to be confirmed with the zone.");
  }
  if (input.emirate !== "any") { if (z.emirate === input.emirate) reasons.push(`Located in ${z.emirate}`); else excluded = true; }
  if (input.office === "warehouse") {
    if (hasOffice(z, /warehouse|industrial|fulfilment|logistics unit|land|production|workshop/i)) { score += 4; reasons.push("Has warehouse, workshop or industrial units"); } else excluded = true;
  } else if (input.office === "flexi" || input.office === "none") {
    if (input.office === "none" && hasOffice(z, /no physical office/i)) { score += 3; reasons.push("Has entry packages without a physical office"); }
    else if (hasOffice(z, /flexi|co-?working|desk/i)) { score += 2; reasons.push(input.office === "none" ? "Smallest workspace is a shared desk" : "Has shared desks"); }
  } else if (input.office === "office" && hasOffice(z, /office/i)) { score += 1; reasons.push("Has private offices"); }
  else if (input.office === "retail") { if (hasOffice(z, /retail/i)) reasons.push("Has retail units inside the zone"); else score -= 6; }
  // Specialist zones are only suggested when the activity is their subject.
  const specialist = (["finance", "health", "education"] as Tag[]).find((t) => sectorMatches(z, t).some((m) => m.index === 0));
  if (specialist && !tags.includes(specialist)) excluded = true;
  if (["dubai-humanitarian", "dubai-outsource-city"].includes(z.slug)) excluded = true;
  if (input.market === "uae_public" || input.market === "uae_b2b" || input.market === "uae_online") {
    limits.push(input.market === "uae_b2b" ? "Work at client sites or contracts on the mainland may need a branch or a mainland permit." : "Selling goods on the mainland usually goes through a distributor, a branch or a mainland permit.");
  }
  const known = z.limitations?.find((l) => !/price|fee (page|figure)|published|located|conflicting|naming/i.test(l));
  if (known) limits.push(known.replace(/\.$/, "") + ".");
  if (!limits.length) limits.push("The licence covers premises inside this zone only, not a shop or office elsewhere.");
  return { z, score, reasons, limits, evidence, excluded };
}

/** Goods or making need goods-shaped permissions; services travel more easily across zone borders. */
export function recommend(input: CalcInput): Recommendation {
  const industry = profileBySlug(input.activity);
  const kind = kindBySlug(input.activity);
  const notes: string[] = [];
  const tags = tagsFor(input.activity);
  const here = input.emirate !== "any" ? input.emirate : null;
  const premises = needsPremises(input.activity) || input.office === "retail" || input.market === "uae_public";
  const named = input.zone ? FREE_ZONES.find((z) => z.slug === input.zone && (!here || z.emirate === here)) : undefined;
  const sellsGoods = ["e-commerce", "general-trading", "import-export", "retail-shop"].includes(input.activity);
  const makes = input.activity === "manufacturing" || input.activity === "exhibition-stand-manufacturing";

  let route: Recommendation["route"], routeReason: string;
  if (named && premises) {
    route = "free_zone";
    routeReason = `You named ${named.shortName}, which is a free zone. A business that opens inside it is licensed by the zone itself. A shop outside the zone needs a mainland licence instead.`;
  } else if (premises) {
    route = "mainland";
    const m = here ? MAINLAND.find((x) => x.emirate === here) : null;
    routeReason = `Your customers come to you, so you need a mainland licence from the emirate where you open${m ? `. In ${here} that is the ${authorityName(m.licensingAuthority)}` : ""}. A free zone licence only covers premises inside that zone.`;
    if (input.structure === "free_zone") notes.push("You selected a free zone. A free zone licence does not by itself permit a shop or outlet serving the public on the mainland.");
  } else if (mainlandWork(input.activity) && !named) {
    route = "mainland"; routeReason = `This work is normally licensed on the mainland, because it serves customers, vehicles, sites or property across the emirate${here ? ` of ${here}` : ""}. A free zone licence only fits when the work stays inside the zone.`;
  } else if (input.structure === "mainland") {
    route = "mainland"; routeReason = "You asked for a mainland licence, which lets you trade anywhere in the UAE and take on government and onshore contracts.";
  } else if (input.structure === "free_zone") {
    route = "free_zone"; routeReason = "You asked for a free zone company. Free zones allow full foreign ownership and offer licences with workspace included.";
  } else if (makes) {
    route = "either";
    routeReason = input.activity === "exhibition-stand-manufacturing"
      ? "You build stands and install them at venues, so you need a workshop and the right to work on site. A mainland licence covers both most directly. A free zone unit can hold the workshop, with on-site work outside the zone arranged separately."
      : "Making goods needs an industrial licence and suitable premises. Both mainland industrial areas and industrial free zones offer them; the choice depends on where you sell and what space you need.";
  } else if (input.market === "uae_online") {
    route = "either"; routeReason = "You sell online to people in the UAE. A mainland licence lets you sell and deliver across the country directly. A free zone can cost less to run, but delivering goods to mainland customers then usually needs a distributor, a branch or a permit.";
  } else if (input.market === "international" || input.market === "online") {
    route = "free_zone"; routeReason = "Your customers are outside the UAE mainland, so a free zone company is usually the simpler choice: full foreign ownership, workspace options and no need for a mainland lease.";
  } else if (input.market === "not_sure") {
    route = "either"; routeReason = "Both can work, and who pays you decides it. A mainland licence lets you contract with anyone in the UAE. A free zone suits clients abroad and many service businesses that do not need premises on the mainland.";
  } else {
    route = "either"; routeReason = sellsGoods
      ? "You sell goods to companies in the UAE. A mainland licence lets you supply them directly. From a free zone, goods for mainland customers normally pass through a distributor, a branch or a permit."
      : "You work with companies in the UAE. A mainland licence lets you contract with them anywhere. Many service businesses also work from a free zone, depending on the activity and where the work is done.";
  }

  const shortlist: ShortlistItem[] = [];
  if (!kind) {
    // Not classified: explain the route, but never name places for an activity nobody has identified.
    return { route: "either", routeReason: "We could not match this to a licensed activity with enough confidence to name a jurisdiction. A consultant will classify it with the authority first.", shortlist, notes, regulated: false, approvalBodies: [] };
  }
  const mainlandPick = () => {
    const m = MAINLAND.find((x) => x.emirate === (here ?? "Dubai"));
    if (!m) return;
    const key = `mainland-${m.slug}`, official = officialMatches(key, input.activity, input.detail);
    const nearest = !!kind?.nearest;
    const reasons = [`Licensed by the ${authorityName(m.licensingAuthority)}`, premises ? `Lets you serve the public from premises in ${m.emirate}` : "Lets you work with customers anywhere in the UAE"];
    if (official?.length) reasons.splice(1, 0, listedLine(official[0], nearest));
    if (industry?.licenseType && industry.licenseType !== "varies") reasons.push(`Licence type: ${industry.licenseType}`);
    const limits: string[] = [];
    if (!here) limits.push("You have not chosen an emirate, so Dubai is shown. Each emirate licenses its own mainland.");
    limits.push(`Normally needs a registered lease for premises in ${m.emirate}, at issue and at every renewal.`);
    if (!official && OFFICIAL[key]) limits.push("Its list licenses this by product or subject, so the exact activity depends on what you offer.");
    else if (!official) limits.push(`We do not hold ${m.emirate}'s activity list, so the exact activity and code are confirmed with the authority.`);
    else if (!official.length) limits.push("Its published list has no activity that clearly matches this wording, so it has to be confirmed.");
    shortlist.push({ key, type: "mainland", name: `${m.emirate} Mainland`, emirate: m.emirate, href: `/mainland/${m.slug}`, reasons, limits, evidence: official?.length ? (nearest ? "nearest" : "listed") : "authority" });
  };
  const zoneItem = (r: Scored): ShortlistItem => ({ key: r.z.slug, type: "free_zone", name: zoneName(r.z), emirate: r.z.emirate, href: `/free-zones/${r.z.slug}`, reasons: r.reasons, limits: r.limits.slice(0, 3), evidence: r.evidence });
  const zonePick = (n: number) => {
    const all = FREE_ZONES.filter((z) => z.kind === "free_zone").map((z) => scoreZone(z, input, tags));
    const pinned = named ? all.find((r) => r.z.slug === named.slug) : undefined;
    if (pinned) shortlist.push(zoneItem({ ...pinned, reasons: ["You named this free zone", ...pinned.reasons] }));
    if (named && premises) return;
    const ok = all.filter((r) => r !== pinned && !r.excluded && r.score > 2 && r.reasons.length).sort((a, b) => b.score - a.score || a.z.name.localeCompare(b.z.name));
    // Keep only options that are genuinely close to the best one, rather than always filling n places.
    const best = ok[0]?.score ?? 0;
    for (const r of ok.filter((r) => r.score >= best * 0.6).slice(0, n - (pinned ? 1 : 0))) shortlist.push(zoneItem(r));
  };

  if (route === "mainland") mainlandPick();
  else if (route === "free_zone") {
    zonePick(4);
    if (!shortlist.length) {
      route = "mainland"; mainlandPick();
      routeReason = `${here ? `We found no free zone in ${here} whose published list or main sectors fit this activity, so the mainland is the route to check first.` : "We found no free zone that clearly fits this activity, so the mainland is the route to check first."}`;
    }
  } else {
    mainlandPick(); zonePick(3);
    if (shortlist.length === 1) routeReason += here ? ` We found no free zone in ${here} that clearly fits, so only the mainland is shown.` : "";
  }

  if (input.activity === "holding-company") notes.push("For pure holding or asset-protection structures an offshore company (for example RAK ICC) can also be considered. Offshore companies cannot trade inside the UAE or sponsor visas.");
  const approvalBodies = industry ? approvalsFor(industry.approvalBodies, here) : [];
  if (industry?.regulated && approvalBodies.length) notes.push(`Approvals are typically needed from: ${approvalBodies.slice(0, 4).join("; ")}. Each body decides for itself and approval cannot be guaranteed.`);
  if (input.activity === "medical-clinic" && (!here || here === "Dubai" || here === "Sharjah")) notes.push(`${here === "Sharjah" ? "Sharjah Healthcare City licenses" : here ? "Dubai Healthcare City licenses" : "Dubai Healthcare City and Sharjah Healthcare City license"} clinics inside the zone, so premises there follow a different route.`);
  if (input.activity === "software-reselling") notes.push("Reselling is a trading activity. If you also build or adapt the software, that is a second activity and should be on the licence too.");
  if (input.visas > 0) {
    notes.push(input.office === "none" || input.office === "flexi"
      ? `You need ${input.visas} visa${input.visas > 1 ? "s" : ""}. In most places the number allowed depends on the package or office, so a larger one may be required.`
      : `The allowance for ${input.visas} visa${input.visas > 1 ? "s" : ""} depends on the leased area and the authority's rules.`);
  }
  if (input.banking) notes.push("We prepare your banking file and introduce you to suitable banks. The bank alone decides whether to open an account.");
  if (input.shareholders > 1) notes.push("Each shareholder provides passport and KYC documents; corporate shareholders need attested company documents.");

  return { route, routeReason, shortlist, notes, regulated: !!industry?.regulated, approvalBodies };
}
/** Well-known short names stay short; "HFZA" or "DCC" would mean nothing to a newcomer. */
const zoneName = (z: FreeZone) => (/^(IFZA|DMCC|RAKEZ|Jafza|DAFZ|ADGM|DIFC|KEZAD|DUQE|twofour54)$/i.test(z.shortName) || (z.shortName?.length ?? 0) > 6 ? z.shortName : z.name.replace(/ \(.*$/, ""));
/** "Sharjah Economic Development Department (SEDD)" from the longer official description. */
const authorityName = (s: string) => s.split(/,| \(named/)[0].trim();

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
