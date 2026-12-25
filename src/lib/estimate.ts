// Turns a visitor's configuration into an honest instant estimate: a confirmed price where we have one for that
// place and number of visas, and a clear list of what has to be quoted. No amount is ever calculated from an assumption.
import { MAINLAND_FROM, VAT_NOTE, ZONE_PRICES, aed, quoteForZone, zonePrice, type Quote } from "@/data/packages";
import { recommend, type Recommendation } from "@/lib/calculator";
import { intentToInput, type Intent } from "@/lib/intent";
import { mainlandWork, needsPremises, needsWorkshop, profileBySlug } from "@/lib/kinds";

export type LineState = "included" | "quoted" | "none" | "free";
export interface SheetLine { group: string; what: string; state: LineState; yearly: string }
export interface Estimate {
  /** The lowest confirmed price for this case. Null when it has to be quoted. */
  pack: Quote | null;
  /** The confirmed price in one jurisdiction from the shortlist, or null. */
  priceAt: (key: string) => Quote | null;
  why: string;
  lines: SheetLine[];
  rec: Recommendation;
}

export function estimateFor(i: Intent): Estimate {
  const visas = i.visas ?? 0, owners = i.shareholders ?? 1;
  const rec = recommend(intentToInput(i));
  const abroad = !!i.remote;
  const mainland: Quote = { name: "Mainland company", from: MAINLAND_FROM, scope: "mainland" };
  const slug = i.kind ?? "";
  const named = i.label.toLowerCase().replace(/\b(ai|it|hr)\b/g, (w) => w.toUpperCase());
  const article = /^[aeiou]/i.test(named) ? "An" : "A";
  const mainlandHint = `Mainland companies start from ${aed(MAINLAND_FROM)}, and the activity sets the price.`;
  let blocked = "";
  if (i.text && (!i.kind || i.confidence === "low")) blocked = i.reserved ? `${i.reserved} has its own regulator, so a consultant has to check the activity before any price is realistic.` : "We need to identify the activity before a price is realistic.";
  else if (needsPremises(slug)) blocked = `${article} ${named} needs its own premises and approvals, which our prices do not include, so this is quoted line by line. ${mainlandHint}`;
  else if (needsWorkshop(slug)) blocked = `${article} ${named} needs a workshop or warehouse, which our prices do not include. This is quoted line by line.`;
  else if (mainlandWork(slug)) blocked = `${article} ${named} normally needs a mainland licence with its own approvals and lease, so this is quoted line by line. ${mainlandHint}`;
  else if (profileBySlug(slug)?.regulated) blocked = `${article} ${named} usually needs an extra approval, which our prices do not include. This is quoted line by line.`;

  const priceAt = (key: string): Quote | null => {
    if (blocked) return null;
    if (key.startsWith("mainland-")) return mainland;
    const z = zonePrice(key);
    return z ? quoteForZone(z, visas, abroad) : null;
  };
  const here = i.emirate && !i.emirateIsMarket ? i.emirate : null;
  const zones = i.zone ? ZONE_PRICES.filter((z) => z.slug === i.zone) : ZONE_PRICES.filter((z) => !here || z.emirate === here);
  const pack = blocked ? null
    : rec.route === "mainland" ? mainland
      : zones.map((z) => priceAt(z.slug)).filter((q) => q !== null).sort((a, b) => a.from - b.from)[0] ?? null;
  const fits = !!pack;
  const why = blocked
    || (!pack ? `We have no fixed price for this combination${here ? ` in ${here}` : ""}, so we quote it for you in writing.`
      : !i.text ? "Tell us your business and we check whether this price fits it."
        : pack.scope === "mainland" ? "The activity sets the mainland price. We confirm the exact amount in writing."
          : `This is our lowest price for your answers${i.zone ? " in this free zone" : here ? ` in ${here}` : ""}. We confirm in writing that the free zone licenses your activity.`);

  const inc = (yes: boolean): LineState => (fits && yes ? "included" : "quoted");
  const covered = pack?.scope === "two" ? 2 : pack?.scope === "one" ? 1 : 0;
  const chosen = covered > 0 ? zones.find((z) => priceAt(z.slug)?.name === pack?.name) : undefined;
  const has = (item: RegExp) => !!chosen?.includes.some((x) => item.test(x));
  const office = i.office ?? "flexi";
  const lines: SheetLine[] = [
    { group: "Licence fees", what: `Trade licence and company registration${owners > 1 ? `, ${owners} shareholders` : ""}`, state: owners > Math.max(1, covered) ? "quoted" : inc(true), yearly: "Every year" },
    { group: "Government charges", what: visas > 0 ? "Establishment card" : "Establishment card, only when you add a visa", state: visas > 0 ? inc(has(/establishment/i)) : "none", yearly: visas > 0 ? "Every year" : "" },
    ...(rec.regulated && rec.approvalBodies.length ? [{ group: "Approvals", what: rec.approvalBodies.slice(0, 3).join(", "), state: "quoted" as LineState, yearly: "Depends on the body" }] : []),
    { group: "Visa costs", what: visas === 0 ? "No visa requested" : covered === 2 ? "Two residence visas and Emirates IDs" : "One residence visa and Emirates ID", state: visas === 0 ? "none" : inc(covered > 0), yearly: !visas ? "" : chosen?.slug === "ifza" ? "Free for one person" : "When the visa expires" },
    ...(visas > Math.max(1, covered) ? [{ group: "Visa costs", what: `${visas - 1} more visa${visas > 2 ? "s" : ""}, per person`, state: "quoted" as LineState, yearly: "When each visa expires" }] : []),
    { group: "Office costs", what: { none: "No office, where the authority allows it", flexi: "Shared desk", office: "Private office", retail: "Shop or outlet lease", warehouse: "Workshop or warehouse lease" }[office], state: office === "none" ? "none" : "quoted", yearly: office === "none" ? "" : "Every year" },
    { group: "Soft Bridge fees", what: "Advice, documents, applications and follow-up", state: inc(true), yearly: "Renewal service, if you want it" },
    { group: "Tax registration", what: "Registering the company with the tax authority", state: inc(has(/tax/i)), yearly: "" },
    { group: "Website", what: "Professional website for your company", state: "included", yearly: "" },
    abroad ? { group: "VAT", what: VAT_NOTE.replace(/\.$/, ""), state: "free", yearly: "" } : { group: "VAT", what: "5% on the lines where it applies, shown separately", state: "quoted", yearly: "" },
  ];
  return { pack, priceAt, why, lines, rec };
}
