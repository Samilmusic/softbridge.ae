// Turns a visitor's configuration into an honest instant estimate: a confirmed starting price where one of our
// packages fits, and a clear list of what has to be quoted. No amount is ever calculated from an assumption.
import { packBySlug, type Pack } from "@/data/packages";
import { recommend, type Recommendation } from "@/lib/calculator";
import { intentToInput, type Intent } from "@/lib/intent";
import { mainlandWork, needsPremises, needsWorkshop, profileBySlug } from "@/lib/kinds";

export type LineState = "included" | "quoted" | "none";
export interface SheetLine { group: string; what: string; state: LineState; yearly: string }
export interface Estimate {
  /** The package whose scope is closest. */
  pack: Pack;
  /** False when the starting price would mislead: premises, approvals or an unclear activity. */
  fits: boolean;
  why: string;
  lines: SheetLine[];
  rec: Recommendation;
}

export function estimateFor(i: Intent): Estimate {
  const visas = i.visas ?? 0, owners = i.shareholders ?? 1;
  const rec = recommend(intentToInput(i));
  const pack = packBySlug(visas > 0 ? "all-inclusive" : i.remote ? "remote" : "starter");
  const slug = i.kind ?? "";
  const named = i.label.toLowerCase().replace(/\b(ai|it|hr)\b/g, (w) => w.toUpperCase());
  const article = /^[aeiou]/i.test(named) ? "An" : "A";
  let fits = true, why = "Your answers fit the scope of this package. It applies in selected jurisdictions, and some authorities charge more, so we confirm the activity and the authority in writing.";
  if (!i.text) why = "Tell us your business and we check whether this package fits it.";
  else if (!i.kind || i.confidence === "low") { fits = false; why = i.reserved ? `${i.reserved} has its own regulator, so a consultant has to check the activity before any price is realistic.` : "We need to identify the activity before a price is realistic."; }
  else if (needsPremises(slug)) { fits = false; why = `${article} ${named} needs its own premises and approvals, which our starting prices do not include. A package price alone would be misleading, so this is quoted line by line.`; }
  else if (needsWorkshop(slug)) { fits = false; why = `${article} ${named} needs a workshop or warehouse, which our starting prices do not include. This is quoted line by line.`; }
  else if (mainlandWork(slug)) { fits = false; why = `${article} ${named} normally needs a mainland licence with its own approvals and lease, so this is quoted line by line.`; }
  else if (profileBySlug(slug)?.regulated) { fits = false; why = `${article} ${named} usually needs an extra approval, which our starting prices do not include. This is quoted line by line.`; }

  const inc = (yes: boolean): LineState => (fits && yes ? "included" : "quoted");
  const all = pack.slug === "all-inclusive";
  const office = i.office ?? "flexi";
  const lines: SheetLine[] = [
    { group: "Licence fees", what: `Trade licence and company registration${owners > 1 ? `, ${owners} shareholders` : ""}`, state: owners > 1 ? "quoted" : inc(true), yearly: "Every year" },
    { group: "Government charges", what: visas > 0 ? "Establishment card" : "Establishment card, only when you add a visa", state: visas > 0 ? inc(all) : "none", yearly: visas > 0 ? "Every year" : "" },
    ...(rec.regulated && rec.approvalBodies.length ? [{ group: "Approvals", what: rec.approvalBodies.slice(0, 3).join(", "), state: "quoted" as LineState, yearly: "Depends on the body" }] : []),
    { group: "Visa costs", what: visas === 0 ? "No visa requested" : "One residence visa and Emirates ID", state: visas === 0 ? "none" : inc(all), yearly: visas ? "When the visa expires" : "" },
    ...(visas > 1 ? [{ group: "Visa costs", what: `${visas - 1} more visa${visas > 2 ? "s" : ""}, per person`, state: "quoted" as LineState, yearly: "When each visa expires" }] : []),
    { group: "Office costs", what: { none: "No office, where the authority allows it", flexi: "Shared desk", office: "Private office", retail: "Shop or outlet lease", warehouse: "Workshop or warehouse lease" }[office], state: office === "none" ? "none" : "quoted", yearly: office === "none" ? "" : "Every year" },
    { group: "Soft Bridge fees", what: "Advice, documents, applications and follow-up", state: inc(true), yearly: "Renewal service, if you want it" },
    { group: "Website and tax registration support", what: "Professional website; support registering with the tax authority", state: fits ? "included" : "quoted", yearly: "" },
    { group: "VAT", what: "5% on the lines where it applies, shown separately", state: "quoted", yearly: "" },
  ];
  return { pack, fits, why, lines, rec };
}
