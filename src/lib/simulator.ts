// The questions, rooms and facts of the homepage Business Simulator.
// Nothing is decided here: the reading comes from intent.ts, places and reasons from calculator.ts, prices from
// data/packages.ts through estimate.ts, activity names and codes from the authorities' published lists.
import { EMIRATES, MAINLAND, freeZoneBySlug, type Emirate } from "@/data";
import { VAT_NOTE, aed, zonePrice, type Quote } from "@/data/packages";
import { officialMatches, type ShortlistItem } from "@/lib/calculator";
import { estimateFor, type Estimate } from "@/lib/estimate";
import type { Answers, Intent, Office } from "@/lib/intent";
import { FIELDS, GOODS, kindBySlug, needsPremises, profileBySlug } from "@/lib/kinds";
import { sourcesFor } from "@/lib/activities";

/** The businesses that stand in the 3D district. */
export type Family = "restaurant" | "salon" | "office" | "logistics" | "shop";
const FAMILY: Record<string, Family> = {
  restaurant: "restaurant", cafe: "restaurant", bakery: "restaurant", "cloud-kitchen": "restaurant",
  "beauty-salon": "salon", "barber-shop": "salon", spa: "salon",
  "general-trading": "logistics", "import-export": "logistics", "logistics-freight": "logistics", warehouse: "logistics", manufacturing: "logistics", "e-commerce": "logistics", "exhibition-stand-manufacturing": "logistics", "construction-contracting": "logistics", "auto-repair-workshop": "logistics", "car-wash": "logistics",
  "retail-shop": "shop", "grocery-store": "shop", supermarket: "shop",
};
/** Everything that is run from desks is shown as an office. Null while the business is not understood. */
export const familyOf = (i: Intent): Family | null => (!i.kind || (i.confidence === "low" && !i.reserved) ? null : FAMILY[i.kind] ?? "office");
export const FAMILY_NAME: Record<Family, string> = { restaurant: "restaurant", salon: "salon", office: "company office", logistics: "logistics facility", shop: "shop" };

/** The formation of a company, in the order it happens. */
export const STAGES = [["activity", "Activity"], ["jurisdiction", "Jurisdiction"], ["licence", "Licence"], ["approvals", "Approvals"], ["visas", "Visas"], ["cost", "Cost"], ["launch", "Launch"]] as const;
export type StageId = (typeof STAGES)[number][0];

export type StepId = "nature" | "kind" | "emirate" | "market" | "detail" | "office" | "visas" | "remote" | "extra";
/** `hint` is the example inside the field for an answer in the visitor's own words, which every question has. */
export interface Step { id: StepId; ask: string; why: string; options: { label: string; set: Answers }[]; hint?: string }

const OFFICES: [Office, string][] = [["none", "No office"], ["flexi", "Shared desk"], ["office", "Private office"], ["warehouse", "Warehouse"]];
const VISAS: [number, string][] = [[0, "No visa yet"], [1, "Just me"], [2, "2 people"], [3, "3 people"], [5, "5 people"], [10, "10 people"]];

/** The emirates in the order in which their names fill the lines of a phone. */
const PLACES = [...EMIRATES].sort((a, b) => +(a === "Umm Al Quwain") - +(b === "Umm Al Quwain")) as Emirate[];
type Option = Step["options"][number];
const kinds = (...list: [string, string][]): Option[] => list.map(([label, kind]) => ({ label, set: { kind } }));
/** When a description matches nothing we ask what the business does, from the general to the particular. */
const NATURE: Option[] = [["We sell products", "sell"], ["We provide a service", "service"], ["We make something", "make"], ["Software or online", "digital"], ["Food and drinks", "food"]].map(([label, nature]) => ({ label, set: { nature } }));
const NARROW: Record<string, [ask: string, options: Option[]]> = {
  sell: ["How will you sell?", kinds(["In a shop", "retail-shop"], ["Online", "e-commerce"], ["Wholesale or import", "general-trading"])],
  service: ["Which service is closest?", kinds(["Advice", "consultancy"], ["Beauty and care", "beauty-salon"], ["Marketing", "marketing-agency"], ["Events", "event-management"], ["Building and fit-out", "construction-contracting"], ["Training", "training-centre"], ["Travel", "travel-agency"], ["Transport", "logistics-freight"])],
  make: ["Will you make goods, or build on site?", kinds(["We make goods", "manufacturing"], ["We build on site", "construction-contracting"], ["Film, photo or audio", "media-production"])],
  digital: ["What will customers pay you for?", kinds(["Software we build", "software-development"], ["Software of others", "software-reselling"], ["IT support", "it-consulting"], ["Goods sold online", "e-commerce"])],
  food: ["How will people eat it?", kinds(["At our tables", "restaurant"], ["Coffee and snacks", "cafe"], ["Delivery only", "cloud-kitchen"], ["Baked goods", "bakery"], ["Groceries to take home", "grocery-store"])],
};
/** The general direction of words that match no licensed activity, or null. */
export function natureIn(words: string): string | null {
  const t = words.toLowerCase();
  if (/\b(app|apps|software|website|platform|online|digital|coding)\b/.test(t)) return "digital";
  if (/\b(make|making|bottle|produce|producing|factory|manufactur\w*|weav\w*|assembl\w*)\b/.test(t)) return "make";
  if (/\b(food|drinks?|juice|kitchen|meals?|snacks?|desserts?)\b/.test(t)) return "food";
  if (/\b(repair\w*|fix\w*|clean\w*|rent\w*|hir(e|ing)|teach\w*|coach\w*|install\w*|maintain|maintenance|services?|help\w*|advis\w*|design\w*|organi[sz]\w*|manag\w*|care)\b/.test(t)) return "service";
  return /\b(sell\w*|sales?|shop|store|import\w*|export\w*|products?|goods)\b/.test(t) ? "sell" : null;
}
/** One more question where the answer changes what the authority or a second body looks at. The answer goes to the consultant.
 *  Not asked when the visitor's description already says it (the second pattern): that description goes to the consultant word for word. */
const EXTRA: [slug: RegExp, told: RegExp, step: Omit<Step, "id">][] = [
  [/^beauty-salon$/, /\b(lad(y|ies)|wom[ae]n|gents?|men)\b/i, { ask: "Who is the salon for?", why: "Ladies' and gents' salons are separate activities on the official lists.", hint: "For example: ladies, with a room for children", options: [{ label: "Ladies", set: { extra: "Salon for ladies" } }, { label: "Gents", set: { extra: "Salon for gents", kind: "barber-shop" } }, { label: "Both", set: { extra: "Salon for ladies and gents" } }] }],
  [/^(restaurant|cafe)$/, /\b(deliver(y|ies|ing)?|outdoors?|terrace|shisha|hookah|catering|live music|(eating|dine|dining) in only)\b/i, { ask: "Will you offer anything besides eating in?", why: "Extras can need their own approval, so your consultant checks them from the start.", hint: "For example: catering for offices and live music", options: ["Eating in only", "Delivery", "Outdoor seating", "Shisha"].map((x) => ({ label: x, set: { extra: x === "Eating in only" ? x : `${x}, besides eating in` } })) }],
  [/^(software-development|artificial-intelligence-company)$/, /\b(payments?|wallet|fintech|health|medical|patients?|doctors?|clinics?|personal data)\b/i, { ask: "Will your software handle any of these?", why: "Payments and health records have their own regulators, so your consultant checks them from the start.", hint: "For example: it books doctors and takes payments", options: ["None of these", "Payments", "Health records", "Personal data of customers"].map((x) => ({ label: x, set: { extra: x === "None of these" ? "Software without payments, health records or personal data" : `Software handles ${x.toLowerCase()}` } })) }],
];
const GOODS_FIRST = ["clothing", "food", "electronics", "cosmetics", "furniture", "jewellery", "vehicles", "building"];
const HINT: Record<StepId, string> = {
  nature: "For example: we repair boats at the marina", kind: "For example: we rent out camping gear", emirate: "For example: Al Quoz, or Sharjah or Ajman", market: "For example: hotels, and some clients in Oman", detail: "For example: organic baby food",
  office: "For example: a small office with a meeting room", visas: "For example: me, my partner and 4 staff", remote: "For example: I move to Dubai in March", extra: "Tell us in your own words",
};

/** Every question this business needs, in order. The intent's own questions come first; what was already said is not asked.
 *  A question answered in the visitor's own words is not asked again, also when the words settled nothing. */
export function stepsFor(i: Intent, answers: Answers): Step[] {
  const slug = i.kind ?? "", own = (id: StepId) => i.questions.find((q) => q.id === id), steps: Step[] = [], said = answers.own ?? {};
  const put = (s: Omit<Step, "options"> & { options: Option[] }) => { if (!steps.some((x) => x.id === s.id)) steps.push({ hint: HINT[s.id], ...s, options: s.options.filter((o) => o.label !== "Something else") }); };
  if (i.reserved && i.confidence === "low") return [];
  const unknown = i.confidence === "low" || !i.kind;
  if (unknown && answers.kind !== "other") {
    const nature = answers.nature && answers.nature !== "unsure" ? answers.nature : natureIn(i.text);
    if (!nature) return [{ id: "nature", ask: answers.nature ? "What will customers pay you for?" : "What does your business do?", why: answers.nature ? "We still cannot match this to a licensed activity, so we will not guess. Choose the closest, or describe it another way." : "We could not match your words to a licensed activity with confidence, so we will not guess.", options: NATURE, hint: HINT.nature }];
    const [ask, options] = NARROW[nature] ?? NARROW.service; return [{ id: "kind", ask, why: "We could not match your words to one licensed activity yet, and the activity decides who can license you.", options, hint: HINT.kind }];
  }
  const kind = own("kind"); if (kind && !unknown) put(kind);
  const place = own("emirate"), any: Option = { label: "Not decided", set: { emirate: "any", between: undefined } };
  if (answers.between?.length && !answers.emirate) put({ id: "emirate", ask: `${answers.between.join(" or ")}: where first?`, why: "The licence comes from one emirate. You can add a branch in another one later.", options: [...answers.between.map((e) => ({ label: e as string, set: { emirate: e, between: undefined } as Answers })), any] });
  else if (place && i.emirateIsMarket) put(place);
  else if (place || (!i.emirate && !i.anyEmirate)) put({ id: "emirate", ask: needsPremises(slug) ? "Which emirate will you open in?" : "Where would you like to be based?", why: place?.why ?? "Each emirate has its own mainland authority and its own free zones.", options: [...PLACES.map((e) => ({ label: e as string, set: { emirate: e } as Answers })), any] });
  const detail = own("detail"); if (detail) put(detail);
  else if (!unknown && !answers.detail && !i.detail && !kind) {
    const goods = GOODS_FIRST.map((k) => GOODS.find((g) => g.key === k)!).map((g) => ({ label: g.label, set: { detail: g.key } as Answers }));
    if (slug === "general-trading" || slug === "e-commerce") put({ id: "detail", ask: slug === "e-commerce" ? "What will you sell online?" : "What will you trade?", why: "Many product groups are licensed as their own activity, and some need an approval.", options: [{ label: "Many different products", set: { detail: "other" } }, ...goods] });
    else if (slug === "manufacturing") put({ id: "detail", ask: "What will you make?", why: "Each product group is licensed as its own industrial activity.", options: goods });
    else if (slug === "consultancy") put({ id: "detail", ask: "What will you advise on?", why: "Some fields of advice have their own licence or regulator.", hint: "For example: restaurant openings", options: [{ label: "Business in general", set: { detail: "other" } }, ...FIELDS.map((f) => ({ label: f.label.replace(/ consultancy$/, ""), set: { detail: f.key } as Answers }))] });
  }
  const extra = !unknown && !kind && answers.extra === undefined && EXTRA.find(([re]) => re.test(slug));
  if (extra && !extra[1].test(i.text)) put({ id: "extra", ...extra[2] });
  const market = own("market"); if (market && !said.market) put(market);
  if (!i.office && !said.office) put({ id: "office", ask: "What workspace do you need?", why: "The workspace decides which free zones fit and how many visas you can have.", options: OFFICES.filter(([k]) => k !== "warehouse" || FAMILY[slug] === "logistics").map(([k, label]) => ({ label, set: { office: k } })) });
  if (i.visas === null && !said.visas) put({ id: "visas", ask: "How many people need a residence visa?", why: "You, your partners and your team.", options: VISAS.map(([n, label]) => ({ label, set: { visas: n } })) });
  if (answers.remote === undefined && i.remote === null && i.visas !== null && remoteMatters(i)) put({ id: "remote", ask: "Are you in the UAE now?", why: "Two free zones cost less from abroad, because no change of status is needed.", options: [{ label: "Yes, I am here", set: { remote: false } }, { label: "No, I am abroad", set: { remote: true } }] });
  return steps;
}

/** Only asked when being abroad changes a price that will be shown. */
function remoteMatters(i: Intent) {
  const here = estimateFor({ ...i, remote: false }), away = estimateFor({ ...i, remote: true });
  return away.rec.shortlist.slice(0, 3).some((p) => { const a = away.priceAt(p.key), b = here.priceAt(p.key); return !!a && a.from !== b?.from; });
}

/** What a line rests on: an authority's published list, our own published price, what the visitor told us, or a
 *  recommendation that somebody still has to confirm. Only the first three may be shown as settled. */
export type Basis = "verified" | "price" | "yours" | "confirm" | "quote";
export const BASIS: Record<Basis, string> = { verified: "Verified on the official list", price: "Our published price", yours: "Your choice", confirm: "Recommended, to be confirmed", quote: "To be quoted" };
export const settled = (b: Basis) => b === "verified" || b === "price" || b === "yours";
export interface Fact { value: string; note: string; basis: Basis; /** The authority that confirms it, with its own website. */ ask?: { label: string; href: string }; more?: string[]; /** The published document a code was read from. */ source?: { label: string; href: string; read: string } }
export interface PlanFacts { place: ShortlistItem; where: Fact; activity: Fact; licence: Fact; approvals: Fact & { bodies: string[] }; visas: Fact; cost: Fact & { quote: Quote | null; includes: string[] } }

/** An activity counts as identified only with a code, read from a document of the authority that we can link to, and an
 *  exact match. A similar wording, or a list without codes, is never shown as the activity itself. */
export function verifiedActivity(placeKey: string, kind: string, detail?: string | null) {
  const hit = officialMatches(placeKey, kind, detail)?.[0], source = sourcesFor(placeKey).find((x) => x.hasCodes && x.sourceUrl);
  return hit?.c && source && !kindBySlug(kind)?.nearest ? { code: hit.c, name: hit.n, source: { label: `${source.authority}, ${source.document}`, href: source.sourceUrl, read: source.retrieved } } : null;
}

/** What the panels say about one recommended place. Every line is traceable to the data of that same place. */
export function factsFor(i: Intent, est: Estimate, place: ShortlistItem): PlanFacts {
  const mainland = place.type === "mainland", zone = mainland ? undefined : freeZoneBySlug(place.key), ml = mainland ? MAINLAND.find((m) => m.emirate === place.emirate) : undefined;
  const kind = kindBySlug(i.kind ?? ""), profile = profileBySlug(i.kind ?? ""), official = officialMatches(place.key, i.kind ?? "", i.detail)?.[0], verified = verifiedActivity(place.key, i.kind ?? "", i.detail), quote = est.priceAt(place.key), n = i.visas;
  const authority = (mainland ? ml?.licensingAuthority : zone?.authority ?? zone?.name)?.split(/,| \(named/)[0].trim() ?? place.name;
  const pending = place.limits.find((l) => /activit|list/i.test(l) && !/lease/i.test(l));
  const type = profile?.licenseType && profile.licenseType !== "varies" ? profile.licenseType : "Set by the activity";
  const lease = place.limits.find((l) => /lease/i.test(l));
  const bodies = est.rec.regulated ? est.rec.approvalBodies.slice(0, 3) : [];
  const covered = quote?.scope === "two" ? 2 : quote?.scope === "one" ? 1 : 0, price = zone ? zonePrice(zone.slug) : undefined;
  const site = mainland ? ml?.authorityUrl : zone?.officialUrl, ask = site ? { label: authority, href: site } : undefined, picked = !!i.emirate && !i.emirateIsMarket && (mainland || i.zone === place.key);
  const people = n === null ? "" : n === 0 ? "No visa for now" : `${n} residence visa${n > 1 ? "s" : ""}`;
  return {
    place,
    where: { basis: picked ? "yours" : "confirm", ask, value: place.emirate, note: mainland ? "Mainland" : `${place.name}, free zone`, more: [authority, est.rec.routeReason] },
    activity: verified
      ? { basis: "verified", value: verified.name, note: `Activity code ${verified.code}`, more: pending ? [pending] : [], source: verified.source }
      : { basis: "confirm", ask, value: i.label || kind?.label || "To be classified", note: "Exact activity and code to be agreed with the authority", more: [...(official ? [`Similar wording on a published list: ${official.n}`] : []), ...(pending ? [pending] : [])] },
    licence: { basis: "confirm", ask, value: /licen[cs]e/i.test(type) || type.length > 24 ? type : `${type} licence`, note: `Issued by ${authority}`, more: mainland ? (lease ? [lease] : []) : zone?.officeOptions.slice(0, 2) ?? [] },
    approvals: { basis: "confirm", ask, value: bodies.length ? `${bodies.length} usually needed` : "None in our records", note: bodies.length ? "Besides the licence itself" : "The authority confirms whether any are needed", more: bodies, bodies },
    visas: { basis: n === null ? "confirm" : "yours", value: people || "To be decided", note: !n ? "You can add visas later" : covered >= n ? "Inside the price shown" : mainland ? "Allowance follows your leased space" : "Allowance follows your package or office", more: zone?.visaNotes && n ? [zone.visaNotes] : est.rec.notes.filter((x) => /visa/i.test(x)).slice(0, 1) },
    cost: quote
      ? { basis: quote.scope === "mainland" ? "quote" : "price", value: `From ${aed(quote.from)}`, note: { licence: "Licence only", one: "With one residence visa", two: "With two residence visas", mainland: "The activity sets the exact price" }[quote.scope], quote, includes: price && covered ? price.includes.filter((x) => !(i.remote && /if you are in the UAE/i.test(x))) : [], more: [...(price?.note && covered ? [price.note] : []), ...(i.remote ? [VAT_NOTE] : [])] }
      : { basis: "quote", value: "Quoted in writing", note: est.pack ? "No fixed price for this place yet" : "Every line shown before you pay", quote: null, includes: [], more: est.pack ? [] : [est.why] },
  };
}
