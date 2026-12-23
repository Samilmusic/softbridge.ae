// Soft Bridge packages: names, starting prices and contents as confirmed by the owner. One source for every page.
// A starting price is the lowest price for that scope, not a total for every business.
export interface Pack { slug: "starter" | "remote" | "all-inclusive"; name: string; from: number; forWhom: string; includes: string[]; excludes: string[] }
export const PACKS: Pack[] = [
  { slug: "starter", name: "Starter setup", from: 4999, forWhom: "You need the company and the licence, and no visa yet.",
    includes: ["Company formation", "Trade licence", "Tax registration support", "Professional website", "Email support"],
    excludes: ["Residence visa and Emirates ID", "Establishment card", "Remote signing", "Bank file preparation"] },
  { slug: "remote", name: "Remote business setup", from: 13900, forWhom: "You want to set up without travelling to the UAE.",
    includes: ["Everything in Starter", "Remote signing and document handling", "Bank file preparation", "Priority support and a relationship manager"],
    excludes: ["Residence visa and Emirates ID, which need you in the UAE"] },
  { slug: "all-inclusive", name: "All-inclusive business structure", from: 18900, forWhom: "You want the company and your own residence visa together.",
    includes: ["Company formation and trade licence", "Establishment card", "Residence visa", "Emirates ID", "Tax registration support", "Professional website", "Bank application support", "Relationship manager and ongoing support"],
    excludes: ["Visas for more people", "Office rent beyond the package"] },
];
export const packBySlug = (s: string) => PACKS.find((p) => p.slug === s)!;
/** What each package covers, row by row. */
export const PACK_ROWS: [string, boolean, boolean, boolean][] = [
  ["Company formation and trade licence", true, true, true],
  ["Tax registration support", true, true, true],
  ["Professional website", true, true, true],
  ["Remote signing and document handling", false, true, false],
  ["Bank file preparation", false, true, true],
  ["Relationship manager", false, true, true],
  ["Establishment card", false, false, true],
  ["Residence visa and Emirates ID", false, false, true],
];
export const PACK_CONDITIONS = "Starting prices are the lowest for each package. They assume an eligible activity and jurisdiction, normally one shareholder and one activity group. Your written quotation confirms the exact total before you pay.";
export const aed = (n: number) => `AED ${n.toLocaleString("en-US")}`;
