// The questions, rooms and facts of the homepage Business Simulator.
// Nothing is decided here: the reading comes from intent.ts, places and reasons from calculator.ts, prices from
// data/packages.ts through estimate.ts, activity names and codes from the authorities' published lists.
import { EMIRATES, MAINLAND, freeZoneBySlug, type Emirate } from "@/data";
import { VAT_NOTE, aed, zonePrice, type Quote } from "@/data/packages";
import { officialMatches, type ShortlistItem } from "@/lib/calculator";
import { estimateFor, type Estimate } from "@/lib/estimate";
import type { Answers, Intent, Office } from "@/lib/intent";
import { kindBySlug, needsPremises, profileBySlug } from "@/lib/kinds";

/** The interiors that exist as 3D models. */
export type Family = "restaurant" | "salon" | "office" | "logistics" | "shop";
const FAMILY: Record<string, Family> = {
  restaurant: "restaurant", cafe: "restaurant", bakery: "restaurant", "cloud-kitchen": "restaurant",
  "beauty-salon": "salon", "barber-shop": "salon", spa: "salon",
  "general-trading": "logistics", "import-export": "logistics", "logistics-freight": "logistics", warehouse: "logistics", manufacturing: "logistics", "e-commerce": "logistics", "exhibition-stand-manufacturing": "logistics", "construction-contracting": "logistics", "auto-repair-workshop": "logistics", "car-wash": "logistics",
  "retail-shop": "shop", "grocery-store": "shop", supermarket: "shop",
};
/** Everything that is run from desks is shown as an office. Null while the business is not understood. */
export const familyOf = (i: Intent): Family | null => (!i.kind || (i.confidence === "low" && !i.reserved) ? null : FAMILY[i.kind] ?? "office");
export const FAMILY_NAME: Record<Family, string> = { restaurant: "restaurant", salon: "salon", office: "office", logistics: "logistics workspace", shop: "shop" };

export type StepId = "kind" | "emirate" | "market" | "detail" | "office" | "visas" | "remote";
export interface Step { id: StepId; ask: string; why: string; options: { label: string; set: Answers }[] }

const OFFICES: [Office, string][] = [["none", "No office"], ["flexi", "Shared desk"], ["office", "Private office"], ["warehouse", "Warehouse"]];
const VISAS: [number, string][] = [[0, "No visa yet"], [1, "Just me"], [2, "2 people"], [3, "3 people"], [5, "5 people"], [10, "10 people"]];
const POPULAR = ["restaurant", "beauty-salon", "software-development", "general-trading", "consultancy", "e-commerce", "marketing-agency", "retail-shop"];

/** Every question this business needs, in order. The intent's own questions come first; what was already said is not asked. */
export function stepsFor(i: Intent, answers: Answers): Step[] {
  const slug = i.kind ?? "", own = (id: Step["id"]) => i.questions.find((q) => q.id === id) as Step | undefined, steps: Step[] = [];
  if (i.reserved && i.confidence === "low") return [];
  if (i.confidence === "low" || !i.kind) return [{ id: "kind", ask: "Which of these is closest?", why: "We could not match your words to a licensed activity with confidence, so we will not guess.", options: POPULAR.map((k) => ({ label: kindBySlug(k)!.label, set: { kind: k } })) }];
  const kind = own("kind"); if (kind) steps.push(kind);
  const place = own("emirate");
  if (place && i.emirateIsMarket) steps.push(place);
  else if (place || (!i.emirate && !i.anyEmirate)) steps.push({ id: "emirate", ask: needsPremises(slug) ? "Which emirate will you open in?" : "Where would you like to be based?", why: place?.why ?? "Each emirate has its own mainland authority and its own free zones.", options: [...EMIRATES.map((e) => ({ label: e as string, set: { emirate: e as Emirate } as Answers })), { label: "Not decided", set: { emirate: "any" } }] });
  for (const id of ["detail", "market"] as const) { const q = own(id); if (q) steps.push(q); }
  if (!i.office) steps.push({ id: "office", ask: "What workspace do you need?", why: "The workspace decides which free zones fit and how many visas you can have.", options: OFFICES.filter(([k]) => k !== "warehouse" || FAMILY[slug] === "logistics").map(([k, label]) => ({ label, set: { office: k } })) });
  if (i.visas === null) steps.push({ id: "visas", ask: "How many people need a residence visa?", why: "You, your partners and your team.", options: VISAS.map(([n, label]) => ({ label, set: { visas: n } })) });
  if (answers.remote === undefined && i.remote === null && i.visas !== null && remoteMatters(i)) steps.push({ id: "remote", ask: "Are you in the UAE now?", why: "Two free zones cost less from abroad, because no change of status is needed.", options: [{ label: "Yes, I am here", set: { remote: false } }, { label: "No, I am abroad", set: { remote: true } }] });
  return steps;
}

/** Only asked when being abroad changes a price that will be shown. */
function remoteMatters(i: Intent) {
  const here = estimateFor({ ...i, remote: false }), away = estimateFor({ ...i, remote: true });
  return away.rec.shortlist.slice(0, 3).some((p) => { const a = away.priceAt(p.key), b = here.priceAt(p.key); return !!a && a.from !== b?.from; });
}

export interface Fact { value: string; note: string; more?: string[] }
export interface PlanFacts { place: ShortlistItem; where: Fact; activity: Fact; licence: Fact; visas: Fact; cost: Fact & { quote: Quote | null; includes: string[] } }

/** What the panels say about one recommended place. Every line is traceable to the data of that same place. */
export function factsFor(i: Intent, est: Estimate, place: ShortlistItem): PlanFacts {
  const mainland = place.type === "mainland", zone = mainland ? undefined : freeZoneBySlug(place.key), ml = mainland ? MAINLAND.find((m) => m.emirate === place.emirate) : undefined;
  const kind = kindBySlug(i.kind ?? ""), profile = profileBySlug(i.kind ?? ""), official = officialMatches(place.key, i.kind ?? "", i.detail)?.[0], quote = est.priceAt(place.key), n = i.visas;
  const authority = (mainland ? ml?.licensingAuthority : zone?.authority ?? zone?.name)?.split(/,| \(named/)[0].trim() ?? place.name;
  const pending = place.limits.find((l) => /activit|list/i.test(l) && !/lease/i.test(l));
  const type = profile?.licenseType && profile.licenseType !== "varies" ? profile.licenseType : "Set by the activity";
  const lease = place.limits.find((l) => /lease/i.test(l));
  const bodies = est.rec.regulated ? est.rec.approvalBodies.slice(0, 3) : [];
  const covered = quote?.scope === "two" ? 2 : quote?.scope === "one" ? 1 : 0, price = zone ? zonePrice(zone.slug) : undefined;
  const people = n === null ? "" : n === 0 ? "No visa for now" : `${n} residence visa${n > 1 ? "s" : ""}`;
  return {
    place,
    where: { value: place.emirate, note: mainland ? "Mainland" : `${place.name}, free zone`, more: [authority, est.rec.routeReason] },
    activity: official
      ? { value: official.n, note: kind?.nearest ? "Closest activity on the published list" : `${official.c ? `Code ${official.c}. ` : ""}On the published list`, more: pending ? [pending] : [] }
      : { value: i.label || kind?.label || "To be classified", note: "Exact activity confirmed with the authority", more: pending ? [pending] : [] },
    licence: { value: /licen[cs]e/i.test(type) || type.length > 24 ? type : `${type} licence`, note: bodies.length ? `Approvals usually needed: ${bodies.length}` : "No extra approval in our records", more: [...bodies, ...(mainland ? (lease ? [lease] : []) : zone?.officeOptions.slice(0, 2) ?? [])] },
    visas: { value: people || "To be decided", note: !n ? "You can add visas later" : covered >= n ? "Inside the price shown" : mainland ? "Allowance follows your leased space" : "Allowance follows your package or office", more: zone?.visaNotes && n ? [zone.visaNotes] : est.rec.notes.filter((x) => /visa/i.test(x)).slice(0, 1) },
    cost: quote
      ? { value: `From ${aed(quote.from)}`, note: { licence: "Licence only", one: "With one residence visa", two: "With two residence visas", mainland: "The activity sets the exact price" }[quote.scope], quote, includes: price && covered ? price.includes.filter((x) => !(i.remote && /if you are in the UAE/i.test(x))) : [], more: [...(price?.note && covered ? [price.note] : []), ...(i.remote ? [VAT_NOTE] : [])] }
      : { value: "Quoted in writing", note: est.pack ? "No fixed price for this place yet" : "Every line shown before you pay", quote: null, includes: [], more: est.pack ? [] : [est.why] },
  };
}

/** Parts of the model that only appear for some answers. */
export function tagsOf(i: Intent): string[] {
  const n = i.visas ?? 1, tags: string[] = [];
  if (n >= 2) tags.push("v2"); if (n >= 3) tags.push("v3"); if (n >= 5) tags.push("v5");
  if (i.market === "international" || i.market === "online") tags.push("abroad"); else if (i.market) tags.push("uae");
  return tags;
}
