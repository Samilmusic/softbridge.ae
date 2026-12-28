// Reads a business description the way a consultant would: what the business does, how it works, where it is,
// who pays it and what it needs. Everything is rule based and explainable. When the words do not settle something
// that changes the answer, the reading carries a question instead of a guess.
import { EMIRATES, FREE_ZONES, freeZoneBySlug, type Emirate } from "@/data";
import type { CalcInput } from "@/lib/calculator";
import { GOODS, FIELDS, KINDS, MODEL_WORDS, fieldByKey, goodsByKey, kindBySlug, mainlandWork, needsPremises, needsWorkshop, type Kind, type Model } from "@/lib/kinds";

export type Market = CalcInput["market"];
export type Office = CalcInput["office"];
export type Confidence = "high" | "medium" | "low";

/** Answers the visitor gave to follow-up questions. They always win over what the text suggests. */
export interface Answers {
  kind?: string; emirate?: Emirate | "any"; market?: Market; detail?: string; office?: Office;
  visas?: number; shareholders?: number; remote?: boolean;
  /** A free zone the visitor named when asked for the place. */
  zone?: string;
  /** Emirates the visitor is choosing between. */
  between?: Emirate[];
  /** What the business does in general, asked when the description matches nothing. */
  nature?: string;
  /** A field with its own regulator that came up in a typed answer. */
  field?: string;
  /** A follow-up that only the consultant and the authority need, as its label. */
  extra?: string;
  /** Answers in the visitor's own words, by question, and remarks on the finished plan. Passed on as written. */
  own?: Partial<Record<string, string>>; notes?: string[];
}
export interface Question { id: "kind" | "emirate" | "market" | "detail"; ask: string; why: string; options: { label: string; set: Answers }[] }
export interface Intent {
  text: string;
  kind: string | null; label: string; confidence: Confidence;
  models: Model[];
  emirate: Emirate | null; area: string | null; zone: string | null;
  /** The emirate was named for the customers, not for the office. */
  emirateIsMarket: boolean; anyEmirate: boolean;
  market: Market | null; office: Office | null; visas: number | null; shareholders: number | null; remote: boolean | null;
  detail: string | null;
  also: string[];
  /** A field with its own regulator: a person has to look at it before we name a jurisdiction. */
  reserved: string | null;
  notes: string[];
  questions: Question[];
}

const clean = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’‘`]/g, "'").replace(/[“”"]/g, " ").replace(/\s+/g, " ").trim();

const EMIRATE_WORDS: [Emirate, RegExp][] = [
  ["Abu Dhabi", /\babu ?dhabi\b|\bal ain\b|mussafah|\byas island\b|saadiyat|khalifa city|al reem|al maryah/],
  ["Sharjah", /\bshar?jah?\b|al majaz|muwaileh|khor ?fakkan|\bkalba\b|al dhaid/],
  ["Ajman", /\bajman\b|al nuaimi?ya/],
  ["Ras Al Khaimah", /\bras al[- ]?khaima?h?\b|\brak\b|al hamra village/],
  ["Umm Al Quwain", /\bumm al[- ]?qu?wain\b|\buaq\b/],
  ["Fujairah", /\bfujairah?\b|\bdibba\b/],
  ["Dubai", /\bdubai\b|\bjbr\b|business bay|\bdeira\b|\bjumeirah?\b|al quoz|al barsha|\bkarama\b|\bsatwa\b|\bjvc\b|al qusais|\bmirdif\b|\bdowntown\b|\bjlt\b|\bpalm\b|discovery gardens|sheikh zayed road/],
];
/** Named places. `zone` marks districts that are themselves free zones, so the zone issues the licence there. */
const AREAS: [RegExp, string, string?][] = [
  [/dubai marina|\bmarina\b/, "Dubai Marina"], [/\bjbr\b/, "JBR"], [/business bay/, "Business Bay"], [/\bdeira\b/, "Deira"], [/al quoz/, "Al Quoz"], [/al barsha/, "Al Barsha"],
  [/downtown/, "Downtown Dubai"], [/\bjlt\b|jumeirah lakes? towers?/, "JLT", "dmcc"], [/\bjvc\b/, "JVC"], [/mussafah/, "Mussafah"], [/al ain\b/, "Al Ain"], [/yas island/, "Yas Island"], [/khor ?fakkan/, "Khorfakkan"], [/\bkalba\b/, "Kalba"],
];
const ZONE_WORDS: [string, RegExp][] = [
  ["ifza", /\bifza\b/], ["meydan-free-zone", /\bmeydan\b/], ["dwtc-free-zone", /\bdwtc\b/], ["dmcc", /\bdmcc\b/], ["dubai-south", /dubai south/], ["dafz", /\bdafza?\b/], ["dubai-silicon-oasis", /silicon oasis|\bdso\b|\bdtec\b/],
  ["dubai-commercity", /commercity/], ["jafza", /\bjafza\b|jebel ali free/], ["dubai-internet-city", /internet city/], ["dubai-media-city", /dubai media city/], ["dubai-knowledge-park", /knowledge park/], ["dubai-design-district", /design district|\bd3\b/],
  ["dubai-science-park", /science park/], ["dubai-production-city", /production city/], ["dubai-studio-city", /studio city/], ["difc", /\bdifc\b/], ["dubai-healthcare-city", /dubai healthcare city|\bdhcc\b/], ["expo-city-dubai", /expo city/],
  ["adgm", /\badgm\b/], ["kezad", /\bkezad\b/], ["masdar-city-free-zone", /\bmasdar\b/], ["twofour54", /twofour54/], ["spc-free-zone", /\bspc\b|publishing city/], ["shams-sharjah-media-city", /\bshams\b|sharjah media city/], ["saif-zone", /\bsaif\b/],
  ["hamriyah-free-zone", /hamriyah/], ["srtip", /\bsrtip?\b/], ["ajman-nuventures-centre-free-zone", /nuventures|\bancfz\b/], ["ajman-free-zone", /ajman free ?zone/], ["ajman-media-city-free-zone", /ajman media city/], ["rakez", /\brakez\b/], ["rak-icc", /rak ?icc/], ["innovation-city-rak", /innovation city/],
  ["uaq-free-trade-zone", /(uaq|quwain) free/], ["fujairah-free-zone", /fujairah free/], ["creative-city-fujairah", /creative city/],
].filter(([slug]) => FREE_ZONES.some((z) => z.slug === slug)) as [string, RegExp][];

/** Fields with a dedicated regulator where naming a jurisdiction from a sentence would be guessing. */
const RESERVED: [RegExp, string][] = [
  [/crypto\w*|virtual assets?|bitcoin|\bnfts?\b|token (sale|issu\w*)|\bstablecoins?\b/, "Virtual assets"],
  [/\bforex\b|\bfx\b|securities|stock ?brok\w*|fund management|investment fund|hedge fund|\blending\b|\bloans?\b|insurance|money exchange|exchange house|remittance|payment (gateway|processing|services?)|crowd ?funding|\bfintech\b|\bbank\b/, "Financial services"],
  [/\bcasinos?\b|gambl\w*|\bbetting\b|lotter(y|ies)/, "Commercial gaming"],
  [/recruit\w*|man ?power|employment agency|staffing|domestic workers?|maid service/, "Recruitment and labour supply"],
  [/security (guards?|company|services?|systems?)|\bcctv\b|bodyguards?|weapons?|\bguns?\b/, "Security"],
  [/pharmac(y|ies)\b|drug ?stores?/, "Pharmacy"],
  [/\bdrones?\b/, "Drones and aviation"],
  [/\balcohol\b|liquor|\bwine\b/, "Alcohol"],
  [/law firm|\blawyers?\b|\blegal (services|practice)/, "Legal practice"],
  [/\btelecom\w*|\bvoip\b|\bsim cards?\b/, "Telecommunications"],
  [/\bcharit(y|ies|able)\b|non-?profit|\bngo\b/, "Charity and non-profit"],
];

const START = "open|start|set|establish|run|launch|have|build|register|create|make|offer|provide|sell|resell|trade|import|export|do|get|begin|incorporate|become|design|develop|manufacture|buy|rent|operate|own|move|expand|work|live|be|teach|deliver|distribute|supply|produce|help";
const WORDS: Record<string, number> = { zero: 0, one: 1, single: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const num = (s: string) => (/^\d+$/.test(s) ? parseInt(s, 10) : WORDS[s]);
const NUM = `(\\d{1,2}|${Object.keys(WORDS).join("|")})`;

/** Take "without manufacturing", "no visa" and similar out of the text, keeping what was ruled out. */
function splitNegated(t: string) {
  const out: string[] = [];
  const kept = t.replace(/\b(?:without|with no|with zero|no need (?:for|of)|(?:do not|don'?t|dont|does not|doesn'?t|will not|won'?t|not|never) (?:need|want|require|requir\w+|do|include|includ\w+|hold)(?: any| an?)?|excluding|except|not|no)\s+((?:(?!\b(?:but|in|for|to|from|with|at|just|only|because|so|i|we|sure|yet)\b)[a-z'-]+\s*){1,4})/g, (_m, w: string) => { out.push(w.trim()); return " "; });
  return { kept: kept.replace(/\s+/g, " ").trim(), negated: out.join(" ; ") };
}
/** Set aside "for clinics", "to businesses": those words describe customers, not the business. */
function splitCustomers(t: string) {
  const out: string[] = [];
  const kept = t.replace(new RegExp(`\\b(?:to|for|serving|targeting|aimed at|supporting)\\s+(?!(?:${START})\\b|(?:my|our|me|an?|the)\\b(?:\\s+\\w+)?\\s*(?:licen[cs]e|visa|company)|uae\\b)((?:(?!\\b(?:in|across|from|with|and|within|using|through|via|based)\\b)[a-z0-9'-]+\\s*){1,6})`, "g"), (_m, w: string) => { out.push(w.trim()); return " "; });
  return { kept: kept.replace(/\s+/g, " ").trim(), customers: out.join(" ; ") };
}

interface Hit { kind: Kind; strong: boolean; start: number; end: number; score: number }
/** Best reading of one phrase. In English the last noun names the business: "clinic marketing agency" is an agency. */
function readPhrase(p: string, models: Model[]): { hit: Hit; rivals: Hit[] } | null {
  const hits: Hit[] = [];
  for (const kind of KINDS) {
    let best: RegExpExecArray | null = null, strong = true;
    for (const m of p.matchAll(new RegExp(kind.topic.source, "g"))) best = m as RegExpExecArray;
    if (!best && kind.weak) { strong = false; for (const m of p.matchAll(new RegExp(kind.weak.source, "g"))) best = m as RegExpExecArray; }
    if (!best || !best[0]) continue;
    const need = kind.needs ? kind.needs.some((x) => models.includes(x)) : null;
    if (need === false) continue;
    const blocked = kind.blocks?.some((x) => models.includes(x)) ?? false;
    if (blocked) continue;
    hits.push({ kind, strong, start: best.index, end: best.index + best[0].length, score: (strong ? 10 : 4) + (need ? 5 : 0) + (kind.slug === "artificial-intelligence-company" ? 1 : 0) });
  }
  if (!hits.length) return null;
  hits.sort((a, b) => b.score - a.score || b.end - a.end || (b.end - b.start) - (a.end - a.start));
  return { hit: hits[0], rivals: hits.slice(1) };
}
const SPLIT = /\s*(?:[,;.]|\bplus\b|\band also\b|\band\b|&|\bwith\b|\bthen\b)\s*/;

function readKind(head: string, models: Model[]) {
  const found = head.split(SPLIT).filter(Boolean).map((p) => readPhrase(p, models)).filter((x) => !!x) as { hit: Hit; rivals: Hit[] }[];
  if (!found.length) { const whole = readPhrase(head, models); return whole ? { ...whole, also: [] as Kind[] } : null; }
  const top = found.reduce((a, b) => (b.hit.score > a.hit.score ? b : a));
  const also = [...new Set(found.filter((x) => x !== top && x.hit.strong).map((x) => x.hit.kind))].filter((k) => k !== top.hit.kind);
  return { ...top, also };
}

const pickEmirate = (t: string): Emirate | null => {
  let best: [Emirate, number] | null = null;
  for (const [e, re] of EMIRATE_WORDS) { const m = re.exec(t); if (m && (!best || m.index < best[1])) best = [e, m.index]; }
  return best?.[0] ?? null;
};
const FOREIGN = /\babroad\b|overseas|worldwide|\bglobal(ly)?\b|international(ly)?|outside (the )?(uae|emirates)|\b(europe|european|africa|asia|india|pakistan|iran|iraq|saudi|ksa|qatar|kuwait|oman|bahrain|gcc|uk|usa|america|american|germany|france|turkey|russia|china|philippines|egypt|canada|australia)\b/;
const COMPANIES = /\bb2b\b|business(es)?\b|compan(y|ies)|corporat\w*|enterprises?|\bsmes?\b|start-?ups?|clinics|hospitals|restaurants|hotels|schools|contractors|retailers|developers|banks|agencies|government|exhibitors/;
const PEOPLE = /\bb2c\b|consumers?|\bpublic\b|residents?|famil(y|ies)|tourists?|walk-?ins?|shoppers?|\bpeople\b|individuals?|\bkids?\b|children|\bladies\b|\bwomen\b|\bmen\b/;

/** Every emirate the words name, in the order they were named. */
export function emiratesIn(words: string): Emirate[] {
  const t = clean(words);
  return EMIRATE_WORDS.map(([e, re]) => [e, re.exec(t)?.index ?? -1] as const).filter(([, at]) => at >= 0).sort((a, b) => a[1] - b[1]).map(([e]) => e);
}
export const abroadIn = (words: string) => FOREIGN.test(clean(words));
/** Who pays, from an answer such as "hotels and a few families". Companies decide when both are named. */
export function marketIn(words: string, slug: string | null): Market | null {
  const t = clean(words), uae = /\buae\b|emirates|\bdubai\b|abu dhabi|sharjah|\blocal(ly)?\b|\bboth\b|everyone|anyone/.test(t) || (/\b(and|also|some|plus)\b/.test(t) && COMPANIES.test(t));
  if (slug === "e-commerce") return FOREIGN.test(t) && !uae ? "online" : uae || PEOPLE.test(t) || COMPANIES.test(t) ? "uae_online" : null;
  if (FOREIGN.test(t) && !uae) return "international";
  return COMPANIES.test(t) || /\bboth\b|everyone|anyone/.test(t) ? "uae_b2b" : PEOPLE.test(t) || /customers|guests|patients|buyers/.test(t) ? "uae_public" : null;
}
/** The workspace an answer describes, or null. */
export function officeIn(words: string): Office | null {
  const t = clean(words);
  if (/warehouse|workshop|storage|factory|\bstore ?room/.test(t)) return "warehouse";
  if (/flexi|co-?working|shared|hot ?desk|\bdesk\b|cheapest|smallest/.test(t)) return "flexi";
  if (/\b(no|not|without|none)\b.*(office|space|desk|need)|^(no|none)\b|from home|\bhome\b|remote|online only|laptop/.test(t)) return "none";
  if (/office|\brooms?\b|floor|sq ?(m|ft)|meeting/.test(t)) return "office";
  return null;
}

export function readIntent(raw: string, answers: Answers = {}): Intent {
  const text = raw.trim();
  const t = clean(text);
  const { kept, negated } = splitNegated(t);
  const { kept: head, customers } = splitCustomers(kept);
  const notes: string[] = [];

  // How the business works
  let models = (Object.keys(MODEL_WORDS) as Model[]).filter((m) => MODEL_WORDS[m].test(head));
  if (MODEL_WORDS.make.test(negated) || /build|construct/.test(negated)) models = models.filter((m) => m !== "make");
  if (/install|fitting/.test(negated)) models = models.filter((m) => m !== "install");
  // "I sell AI subscriptions", "agent for software": selling software that someone else makes
  const software = /software|\bsaas\b|\bai\b|\bapps?\b|\bcrm\b|\berp\b/.test(head);
  if (software && !models.includes("develop") && /\bsell\w*\b|\bagents? (for|of)\b|licen[cs]es\b|on behalf of/.test(head) && !models.includes("resell")) models.push("resell");
  const standBuilder = /stands?|stalls?|booths?/.test(head) && /\bbuild(s|ing|ers?)?\b|\bconstruct/.test(head);
  if (standBuilder) models.push("make");
  // Doing both: making something of your own outranks selling it on
  if (models.includes("develop") && models.includes("resell") && !/re-?sell|resale|third|subscriptions? (of|from)|distribut/.test(head)) models = models.filter((m) => m !== "resell");

  // What the business is
  const goods = GOODS.find((g) => g.words.test(head)) ?? null;
  const read = readKind(head, models) ?? readKind(kept, models);
  const fallback = !readKind(head, models) && !!read;
  let kind = read?.hit.kind ?? null;
  let confidence: Confidence = !read ? "low" : read.hit.strong && !fallback ? "high" : "medium";
  let detail: string | null = null;
  const online = /\bonline\b|e-?commerce|\bwebsite\b|\binternet\b|amazon|\bnoon\b|instagram|tiktok|drop-?ship/.test(head);
  const sells = /\bsell(ing|s)?\b|\bsales?\b|\bshops?\b|\bstores?\b/.test(head);
  let channel = false;
  if (goods && (!kind || ["retail-shop", "general-trading", "import-export", "e-commerce", "manufacturing"].includes(kind.slug))) {
    detail = goods.key;
    if (!kind && (sells || models.includes("resell"))) {
      kind = kindBySlug(online ? "e-commerce" : models.includes("resell") ? "general-trading" : /\bshops?\b|\bstores?\b/.test(head) ? "retail-shop" : "retail-shop");
      channel = !online && !models.includes("resell") && !/\bshops?\b|\bstores?\b/.test(head);
      confidence = channel ? "medium" : "high";
    } else if (kind && kind.slug === "retail-shop") {
      if (online) kind = kindBySlug("e-commerce");
      else if (/wholesal|\btrading\b|import|export|distribut/.test(head)) kind = kindBySlug("general-trading");
      confidence = "high";
    } else if (kind?.slug === "general-trading" || kind?.slug === "import-export") { kind = kindBySlug("general-trading"); confidence = "high"; }
  } else if (kind?.slug === "general-trading") confidence = "high";
  else if (kind?.slug === "retail-shop" && !read!.hit.strong) confidence = "medium";
  if (kind?.slug === "retail-shop" && /\bshops?\b|\bstores?\b|\boutlets?\b/.test(head) && !channel) confidence = "high";

  // Fields a person has to look at first
  let reserved: string | null = null;
  for (const [re, label] of RESERVED) {
    const m = re.exec(head); if (!m) continue;
    const later = read && read.hit.start > m.index && ["software-development", "marketing-agency", "it-consulting", "training-centre", "artificial-intelligence-company"].includes(read.hit.kind.slug);
    if (!later) reserved = label;
    else notes.push(`${label} has its own regulator. Providing only the ${read!.hit.kind.label.toLowerCase()} work around it is a different activity, so tell your consultant exactly where your role stops.`);
    break;
  }
  if (kind?.slug === "consultancy") {
    const f = FIELDS.find((x) => x.words.test(head));
    if (f) { detail = f.key; if (f.reserved) reserved = f.label; }
  }

  // What the visitor told us directly
  if (answers.field) reserved = answers.field;
  if (answers.kind) { kind = kindBySlug(answers.kind); confidence = kind ? "high" : "low"; channel = false; reserved = answers.kind === "other" ? answers.field ?? null : reserved; }
  if (answers.detail) {
    detail = answers.detail === "other" ? null : answers.detail;
    const f = kind?.slug === "consultancy" ? fieldByKey(detail) : null; if (f?.reserved) reserved = f.label;
  }
  const asked = answers.detail && kind?.slug === "consultancy" && !!reserved; // the field came from the visitor's own answer
  const slug = kind?.slug ?? null;
  if (detail && slug && !(slug === "consultancy" ? fieldByKey(detail) : goodsByKey(detail) && ["retail-shop", "e-commerce", "general-trading", "manufacturing"].includes(slug))) detail = null;
  const premises = !!slug && (needsPremises(slug) || slug === "retail-shop");

  // Where: a place named after the customers is a market, not an office
  const placeSaid = answers.own?.emirate ? clean(answers.own.emirate) : "";
  let area = AREAS.find(([re]) => re.test(placeSaid)) ?? AREAS.find(([re]) => re.test(t));
  let zone = answers.zone ?? ZONE_WORDS.find(([, re]) => re.test(t))?.[0] ?? area?.[2] ?? null;
  let emirate = pickEmirate(t) ?? (area ? (/mussafah|al ain|yas/.test(t) ? "Abu Dhabi" : "Dubai") : null) ?? (zone ? (freeZoneBySlug(zone)!.emirate as Emirate) : null);
  if (zone) emirate = freeZoneBySlug(zone)!.emirate as Emirate;
  const placeWord = emirate ? EMIRATE_WORDS.find(([e]) => e === emirate)![1].source : "";
  const based = !!emirate && new RegExp(`(based|located|office|shop|store|company|licen[cs]e|open|start|set ?up|warehouse|workshop|factory|studio|clinic)( \\w+){0,4} (in|at) (\\w+ ){0,2}(${placeWord})`).test(t);
  let emirateIsMarket = !!emirate && !premises && !zone && !based && new RegExp(`(\\bto|\\bfor|serving|across|deliver\\w*|customers|clients)( [a-z'-]+){0,5}? ?(in|across|within|around|to)? ?(${placeWord})`).test(t);
  let anyEmirate = false;
  if (answers.emirate && answers.emirate !== emirate) { zone = null; if (!placeSaid) area = undefined; } // another place was chosen than the one first described
  if (answers.emirate) { emirateIsMarket = false; if (answers.emirate === "any") { emirate = null; anyEmirate = true; } else emirate = answers.emirate; }

  // Who pays
  let market: Market | null = null;
  const uaeWide = /(across|all over|throughout|around|within|anywhere in|in) (the )?(uae|u\.a\.e|emirates|country)/.test(t);
  const foreign = FOREIGN.test(customers) || (FOREIGN.test(head) && !uaeWide);
  if (premises) market = "uae_public";
  else if (foreign) market = "international";
  else if (slug === "e-commerce") market = uaeWide || emirate ? "uae_online" : null;
  else if (COMPANIES.test(customers)) market = "uae_b2b";
  else if (PEOPLE.test(customers)) market = online ? "uae_online" : "uae_public";
  else if (slug === "exhibition-stand-manufacturing" || slug === "exhibition-stand-design" || slug === "construction-contracting") market = "uae_b2b";
  else if (uaeWide) market = "uae_b2b";
  if (answers.market) market = answers.market;

  // Premises, visas, owners
  let office: Office | null = null;
  const remoteWork = /\bremote(ly)?\b|from home|work from anywhere|home[- ]based|laptop/.test(kept);
  if (premises) office = "retail";
  else if (slug && needsWorkshop(slug)) office = "warehouse";
  else if (/\boffice\b|premises|\bspace\b/.test(negated) || remoteWork) office = "none";
  else if (/flexi|co-?working|shared (desk|office)/.test(kept)) office = "flexi";
  else if (/warehouse|workshop/.test(kept)) office = "warehouse";
  else if (/\b(private |small |own |an )?office\b(?! (furniture|supplies|equipment|clean))/.test(kept)) office = "office";
  if (answers.office && !premises) office = answers.office;

  let visas: number | null = null;
  const vm = new RegExp(`${NUM}\\s+(?:\\w+\\s+)?visas?\\b`).exec(kept) ?? new RegExp(`visas?\\s+for\\s+${NUM}\\b`).exec(kept);
  if (vm) visas = num(vm[1]) ?? null;
  else if (/\bvisas?\b/.test(negated)) visas = 0;
  else if (/\b(my|a|own|investor|residence|residency) visa\b|visa for (me|myself)/.test(kept)) visas = 1;
  if (answers.visas !== undefined) visas = answers.visas;
  let shareholders: number | null = null;
  const sm = new RegExp(`${NUM}\\s+(?:\\w+\\s+)?(?:partners|shareholders?|owners?|founders)\\b`).exec(kept);
  if (sm) shareholders = num(sm[1]) ?? null;
  else if (/(me|i) and (my|a) (\w+ )?(partner|co-?founder|friend|wife|husband|brother|sister)|with (my|a) (business )?(partner|co-?founder|friend|wife|husband|brother|sister|father|son)/.test(kept)) shareholders = 2;
  if (answers.shareholders !== undefined) shareholders = answers.shareholders;
  const remote = answers.remote ?? (/without (travel|coming|flying|visiting)|from abroad|not in the uae|i('m| am)? live (in|outside)|remotely from/.test(t) ? true : null);

  // What still has to be asked, most decisive first
  const q: Question[] = [];
  if (!answers.kind && kind) {
    const bareSoftware = ["software-development", "artificial-intelligence-company"].includes(slug!) && !models.includes("develop");
    const bareStand = slug === "exhibition-stand-design" && !models.includes("design");
    const bareStandDesign = slug === "exhibition-stand-design" && models.includes("design") && !/manufactur|build|construct|install|produc/.test(negated) && !/only|\bstudio\b/.test(t);
    if (bareSoftware) {
      confidence = "medium";
      q.push({ id: "kind", ask: "Do you build the software or sell someone else's?", why: "Developing and reselling are different licensed activities.", options: [
        { label: "We build it", set: { kind: slug! } }, { label: "We resell it", set: { kind: "software-reselling" } }, { label: "We advise or set it up", set: { kind: slug === "software-development" ? "it-consulting" : "ai-consulting" } }] });
    } else if (bareStand || bareStandDesign) {
      if (bareStand) confidence = "medium";
      q.push({ id: "kind", ask: "Do you also build or install the stands?", why: "Building stands is an industrial or contracting activity and needs a workshop. Design alone does not.", options: [
        { label: "Design only", set: { kind: "exhibition-stand-design" } }, { label: "We build or install too", set: { kind: "exhibition-stand-manufacturing" } }] });
    } else if (channel) {
      q.push({ id: "kind", ask: `How will you sell ${goods!.label.toLowerCase()}?`, why: "A shop, an online store and wholesale are licensed differently.", options: [
        { label: "In a shop", set: { kind: "retail-shop" } }, { label: "Online", set: { kind: "e-commerce" } }, { label: "Wholesale", set: { kind: "general-trading" } }] });
    } else if (confidence === "medium") {
      const rivals = [kind, ...read!.rivals.map((r) => r.kind)].filter((k, i, a) => a.indexOf(k) === i).slice(0, 3);
      q.push({ id: "kind", ask: "Did we read that right?", why: "The activity decides which authority can license you.", options: [...rivals.map((k) => ({ label: k.label, set: { kind: k.slug } })), { label: "Something else", set: { kind: "other" } }] });
    }
  }
  const emirateQ = (ask: string, why: string, withAny = true): Question => ({ id: "emirate", ask, why, options: [...EMIRATES.map((e) => ({ label: e as string, set: { emirate: e } as Answers })), ...(withAny ? [{ label: "Not decided", set: { emirate: "any" } as Answers }] : [])] });
  const asksPlace = !emirate && !anyEmirate;
  if (kind && (premises || needsWorkshop(slug!) || mainlandWork(slug!)) && asksPlace) q.push(emirateQ("Which emirate will you open in?", "The licence comes from the emirate where your premises are."));
  if (slug === "retail-shop" && !detail && !answers.detail) q.push({ id: "detail", ask: "What will you sell?", why: "Authorities license each product group as its own activity.", options: [...GOODS.filter((g) => !["tobacco", "medical", "building"].includes(g.key)).map((g) => ({ label: g.label, set: { detail: g.key } as Answers })), { label: "Something else", set: { detail: "other" } }] });
  if (kind && !market && !mainlandWork(slug!)) q.push({ id: "market", ask: "Who will pay you?", why: "Selling inside the UAE and selling abroad can need different licences.", options: slug === "e-commerce"
    ? [{ label: "Shoppers in the UAE", set: { market: "uae_online" } }, { label: "Customers abroad", set: { market: "online" } }, { label: "Both", set: { market: "uae_online" } }]
    : [{ label: "Companies in the UAE", set: { market: "uae_b2b" } }, { label: "Clients abroad", set: { market: "international" } }, { label: "Both", set: { market: "uae_b2b" } }] });
  if (kind && emirateIsMarket) q.push({ id: "emirate", ask: `Your customers are in ${emirate}. Will you be based there too?`, why: "Your licence follows your office, not your customers.", options: [{ label: `Yes, in ${emirate}`, set: { emirate: emirate! } }, { label: "Another emirate is fine", set: { emirate: "any" } }] });

  if (area?.[2] && premises) notes.push(`${area[1]} is inside the ${freeZoneBySlug(area[2])!.shortName} free zone, so a business opening there is licensed by the zone and not by the emirate's economic department.`);
  if (reserved && answers.kind) notes.push(`${reserved} has its own regulator. A consultant confirms the exact activity with it before you apply.`);
  const g = goodsByKey(detail); if (g?.controlled) notes.push(g.controlled);
  const also = (read?.also ?? []).filter((k) => k.slug !== slug).map((k) => k.label);
  if (also.length && !answers.kind) notes.push(`You also mentioned ${also.join(" and ").toLowerCase()}. One licence can often hold several activities, but only when the authority allows them together.`);

  return {
    text, kind: slug, confidence: reserved && (!answers.kind || asked || answers.field) ? "low" : confidence, models,
    label: !kind ? "" : slug === "consultancy" && fieldByKey(detail) ? fieldByKey(detail)!.label : g && slug === "e-commerce" ? `Online ${g.label.toLowerCase()} store` : g && slug === "retail-shop" ? `${g.label} shop` : g && slug === "general-trading" ? `${g.label} trading company` : kind.label,
    emirate, area: area?.[1] ?? null, zone, emirateIsMarket, anyEmirate, market, office, visas, shareholders, remote, detail, also, reserved, notes, questions: q,
  };
}

/** The reading in the form the recommendation rules take. */
export function intentToInput(i: Intent): CalcInput {
  return {
    activity: i.kind ?? "other", activityText: i.text.slice(0, 600), emirate: i.emirate ?? "any", structure: "not_sure",
    shareholders: Math.min(20, Math.max(1, i.shareholders ?? 1)), visas: Math.min(50, i.visas ?? 0), office: i.office ?? "flexi", banking: false,
    market: i.market ?? "not_sure", detail: i.detail ?? undefined, zone: i.zone ?? undefined, operations: "",
  };
}
