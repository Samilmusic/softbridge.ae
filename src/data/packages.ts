// Soft Bridge prices as confirmed by the owner on 25 December 2026. One source for every page.
// Never add a price here that the owner has not confirmed.
export type Scope = "licence" | "one" | "two" | "mainland";
export interface ZonePrice {
  /** Free zone slug from freezones.json. */
  slug: string; name: string; emirate: string;
  /** Licence only, no visa. */
  licence?: number;
  /** Licence only, set up from abroad, with the establishment card. See /remote-company-setup. */
  licenceFromAbroad?: number;
  /** One person with a residence visa. `abroad` is lower because no change of status is needed. */
  one: number; oneAbroad?: number;
  /** Two people, each with a residence visa. */
  two?: number; twoAbroad?: number;
  includes: string[];
  note?: string;
}
const DUBAI_INCLUDES = ["Trade licence and company registration", "Establishment card", "Residence visa and Emirates ID", "Tax registration", "Change of status, if you are in the UAE", "Bank account application, if you are in the UAE", "Professional website"];
export const ZONE_PRICES: ZonePrice[] = [
  { slug: "ajman-nuventures-centre-free-zone", name: "Ajman NuVentures", emirate: "Ajman", licence: 5555, one: 13000, includes: ["Trade licence and company registration", "Residence visa for one person", "Professional website"] },
  { slug: "spc-free-zone", name: "SPC Free Zone", emirate: "Sharjah", licence: 5800, one: 15300, includes: ["Trade licence and company registration", "Establishment card", "Residence visa and Emirates ID", "Professional website"] },
  { slug: "ifza", name: "IFZA", emirate: "Dubai", licenceFromAbroad: 13900, one: 18999, oneAbroad: 18099, two: 26750, twoAbroad: 25250, includes: DUBAI_INCLUDES, note: "Visa renewal for one person is free for life." },
  { slug: "meydan-free-zone", name: "Meydan Free Zone", emirate: "Dubai", licenceFromAbroad: 15900, one: 20999, oneAbroad: 20099, two: 28750, twoAbroad: 27250, includes: DUBAI_INCLUDES },
];
/** Mainland starts here; the activity decides the rest. */
export const MAINLAND_FROM = 16500;
export const zonePrice = (slug: string) => ZONE_PRICES.find((z) => z.slug === slug);

export const aed = (n: number) => `AED ${n.toLocaleString("en-US")}`;
const lowest = (pick: (z: ZonePrice) => number | undefined) => Math.min(...ZONE_PRICES.map(pick).filter((n): n is number => n !== undefined));
export const LICENCE_FROM = lowest((z) => z.licence);
export const VISA_FROM = lowest((z) => z.one);

/** The three starting points shown on the home and start pages. */
export interface StartingPoint { scope: Scope; name: string; from: number; forWhom: string; rows: [string, string][] }
export const STARTING_POINTS: StartingPoint[] = [
  { scope: "licence", name: "Licence only", from: LICENCE_FROM, forWhom: "You need the company and the licence, and no visa yet.",
    rows: ZONE_PRICES.flatMap((z): [string, string][] => (z.licence ? [[z.name, aed(z.licence)]] : [])) },
  { scope: "one", name: "Company and your visa", from: VISA_FROM, forWhom: "You want the company and your own residence visa together.",
    rows: ZONE_PRICES.map((z): [string, string] => [z.name, aed(z.one)]) },
  { scope: "mainland", name: "Mainland company", from: MAINLAND_FROM, forWhom: "You want to trade anywhere in the UAE or open premises to the public.",
    rows: [["Your activity", "sets the price"]] },
];
export const VAT_NOTE = "We do not charge VAT to customers outside the UAE.";
export const PRICE_CONDITIONS = "Prices are for an eligible activity. Your written quotation confirms the exact total before you pay.";

export interface Quote { name: string; from: number; scope: Scope }
/** The confirmed price for one free zone, or null when we have none for that number of visas. */
export function quoteForZone(z: ZonePrice, visas: number, abroad: boolean): Quote | null {
  const q = (from: number | undefined, scope: Scope, what: string): Quote | null => (from === undefined ? null : { name: `${z.name}, ${what}`, from, scope });
  if (visas === 0) return q(z.licence ?? (abroad ? z.licenceFromAbroad : undefined), "licence", "licence only");
  if (visas === 1) return q((abroad ? z.oneAbroad : undefined) ?? z.one, "one", "one person with a visa");
  if (visas === 2) return q((abroad ? z.twoAbroad : undefined) ?? z.two, "two", "two people with visas");
  return null;
}
