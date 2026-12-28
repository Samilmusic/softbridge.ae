// "Help me choose": which of the four countries suits a business. Rule based, from the same facts as the country pages.
// A rule that settles the matter (premises, a residence visa) comes before a preference (customers). Where no rule decides,
// the answer says so and a consultant confirms it.
import { COUNTRIES, PACKAGE, PRICE, SOURCES, US_COVERED, type SourceId } from "@/data/global";
import { ACRA_FEE, SG_QUOTE } from "@/data/singapore";
import { LICENCE_FROM, MAINLAND_FROM, VISA_FROM, aed } from "@/data/packages";
import { SANCTIONS, isLocalWork, readCountry, readKind, readState, understand, type Replies } from "@/lib/global";

export type Place = "uae" | "usa" | "uk" | "singapore";
/** `customers`: people who already buy, only when the visitor said so. `market`: where they want to sell. Never read one as the other. */
export type ChooseId = "idea" | "base" | "visa" | "customers" | "market" | "home";
export interface Said { text: string; key?: string }
export type Choices = Partial<Record<ChooseId, Said>>;
export interface ChooseAsk { id: ChooseId; ask: string; why: string; options: { label: string; key: string }[]; field: string; list?: string[] }

export const PLACE_NAME: Record<Place, string> = { uae: "the UAE", usa: "the USA", uk: "the UK", singapore: "Singapore" };
const PLACES: Place[] = ["uae", "usa", "uk", "singapore"];
const WIDER_ASIA = / (asia|asian|asians|asean) /;
const low = (s: string) => ` ${s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim()} `;

/** Every one of the four countries a sentence names. Asia as a market points to Singapore; an office "in Asia" does not, so `address` leaves it out. */
export function readPlaces(text: string, address = false): Place[] {
  const t = low(text), hit: Record<Place, boolean> = {
    uae: / (uae|emirates?|dubai|abu dhabi|sharjah|ajman|fujairah|ras al khaimah|umm al quwain|gulf|gcc) /.test(t),
    usa: / (usa|us|u s a?|america|american|americans|united states) /.test(t.replace(/ (sell|reach|find|pay|contact|join|visit|meet|with|to|for|let|of) us /g, " ")) || readState(text) !== null,
    uk: / (uk|u k|britain|british|england|scotland|wales|london|united kingdom|manchester) /.test(t),
    singapore: / (singapore|singaporeans?) /.test(t) || (!address && WIDER_ASIA.test(t)),
  };
  return PLACES.filter((p) => hit[p]);
}
/** The market as the visitor named it: "Asia" is not the same as Singapore, nor the Gulf the same as the UAE. */
export const marketName = (p: Place, text = "") => (p === "singapore" && WIDER_ASIA.test(low(text)) ? (/ singapore/.test(low(text)) ? "Singapore and Asia" : "Asia") : PLACE_NAME[p]);
const isPlace = (k?: string): k is Place => PLACES.includes(k as Place);

export function readChoice(id: ChooseId, text: string): string | undefined {
  const t = low(text), places = readPlaces(text, id === "base");
  if (id === "idea") return readKind(text) ?? undefined;
  if (id === "home") return readCountry(text) ?? undefined;
  if (id === "visa") return / (not sure|maybe|later|unsure|do not know|dont know|don t know) /.test(t) ? "maybe" : / (no|not|none|without|never) /.test(t) ? "no" : / (yes|yeah|need|want|visas?|residence|live|move|moving|relocate) /.test(t) ? "yes" : undefined;
  if (places.length === 1) return places[0];
  if (places.length > 1) return id === "customers" || id === "market" ? "many" : undefined;
  if (id === "base") return / (online|remote|remotely|nowhere|none|no|home|anywhere) /.test(t) ? "online" : undefined;
  return / (worldwide|world|global|globally|international|everywhere|anywhere|several|many|online) /.test(t) ? "many" : undefined;
}

export const FIRST: ChooseAsk = { id: "idea", ask: "What will your business do?", why: "Write it the way you would tell a friend.", field: "For example: I sell handmade bags online", options: [{ label: "Online store", key: "ecommerce" }, { label: "Software", key: "software" }, { label: "Consulting", key: "consulting" }, { label: "Trading", key: "trade" }, { label: "Restaurant", key: "restaurant" }] };
const WHERE = [{ label: "UAE", key: "uae" }, { label: "USA", key: "usa" }, { label: "UK", key: "uk" }, { label: "Singapore", key: "singapore" }];

/** The questions still open, in order. One that can no longer change the answer is not asked. */
export function chooseAsks(c: Choices): ChooseAsk[] {
  if (!c.idea) return [FIRST];
  const local = isLocalWork(readKind(c.idea.text)), out: ChooseAsk[] = [], add = (a: ChooseAsk) => { if (!c[a.id]) out.push(a); };
  add({ id: "base", ask: local ? "Where will it operate?" : "Where will you have an office, staff or stock?", why: "A business normally needs a company or a licence in the place where it works.", options: local ? WHERE : [...WHERE, { label: "Nowhere, I work online", key: "online" }], field: "Or name the city" });
  add({ id: "visa", ask: "Do you want to live in the UAE?", why: "Of these countries, only the UAE links a residence visa to the company itself.", options: [{ label: "Yes, I want the visa", key: "yes" }, { label: "No", key: "no" }, { label: "Not sure yet", key: "maybe" }], field: "Or describe your plan" });
  if (!isPlace(c.base?.key) && c.visa?.key !== "yes" && !c.customers) add({ id: "market", ask: "Where do you want to sell?", why: "Buyers and payment companies often prefer a company in their own country.", options: [{ label: "UAE and the Gulf", key: "uae" }, { label: "USA", key: "usa" }, { label: "UK", key: "uk" }, { label: "Singapore and Asia", key: "singapore" }, { label: "Several countries", key: "many" }], field: "Or describe the market" });
  add({ id: "home", ask: "Which country do you live in?", why: "It affects the identity checks, the bank and the papers you need.", options: ["United Arab Emirates", "Saudi Arabia", "India", "Pakistan", "United Kingdom"].map((k) => ({ label: k, key: k })), field: "Or type your country", list: COUNTRIES });
  return out;
}
/** How many questions there will be in total, for the progress text. */
export const chooseTotal = (c: Choices) => (c.idea ? Object.keys(c).length + chooseAsks(c).length : 5);

export interface Need { t: string; d: string; source?: SourceId; href?: string; label?: string }
export interface Advice { place: Place; why: string; /** Something a consultant has to settle first. */ checks: string[]; also: { place: Place; why: string } | null; price: string; priceNote: string; needs: Need[]; read: string }

/** The country that fits so far, to light its window while the questions go on. */
export function leaning(c: Choices): Place | null {
  if (isPlace(c.base?.key)) return c.base!.key as Place;
  if (c.visa?.key === "yes") return "uae";
  const k = c.market?.key ?? c.customers?.key;
  return isPlace(k) ? k : null;
}
const LIVES: Record<string, Place> = { "United Arab Emirates": "uae", "United States": "usa", "United Kingdom": "uk", Singapore: "singapore" };

/** What a company there does for sales, without saying anything about the visitor. */
const SELLS: Record<Place, string> = {
  uae: "A UAE licence lets you contract and invoice from here.",
  usa: "A US LLC gives American buyers an American supplier and lets you invoice in dollars.",
  uk: "A UK limited company is on the public register, where British buyers can look it up.",
  singapore: "A Singapore company gives buyers in Asia a supplier in their own region and lets you contract and invoice from there.",
};
/** `within`: the countries that come into question, for a visitor who already ruled the others out. `want`: the country they asked for. */
export function advise(c: Choices, within: Place[] = PLACES, want: Place | null = null): Advice {
  const among = (k?: string) => (isPlace(k) && within.includes(k) ? k : null);
  const kind = readKind(c.idea?.text ?? ""), home = c.home?.key, base = among(c.base?.key), visa = c.visa?.key === "yes" && within.includes("uae"), market = among(c.market?.key), has = among(c.customers?.key), buyers = market ?? has, many = c.market?.key === "many" || (!c.market && c.customers?.key === "many"), lives = among(home ? LIVES[home] : undefined);
  const checks: string[] = []; let place: Place, why: string, also: Advice["also"] = null;
  if (base) {
    place = base; why = `Your business will work in ${PLACE_NAME[base]}, so that is where it needs its company.`;
    if (visa && base !== "uae") also = { place: "uae", why: `A company in ${PLACE_NAME[base]} gives no right to live in the UAE. For the residence visa you would need a UAE company as well.` };
  } else if (visa) {
    place = "uae"; why = "You want to live in the UAE. A company in the US, the UK or Singapore cannot give you that. A UAE company can sponsor your residence visa.";
  } else if (want && within.includes(want)) {
    place = want; why = `${market === want ? `You want to sell in ${marketName(want, c.market?.text)}.` : `You asked about ${PLACE_NAME[want]}.`} ${SELLS[want]}`;
  } else if (buyers) {
    place = buyers; why = `${market ? `You want to sell in ${marketName(buyers, c.market?.text)}.` : `You told us you have customers in ${marketName(buyers, c.customers?.text)}.`} ${SELLS[buyers]}`;
  } else if (lives) {
    place = lives; why = `${many ? `You named several markets and live in ${PLACE_NAME[lives]}` : `You live in ${PLACE_NAME[lives]}`}, so a company there is a natural place to start.`;
  } else {
    place = "usa"; why = `${many ? "You named several markets, so no rule forces one choice." : "Nothing you told us points to one country yet."} A US LLC is one way to start: it can be owned from abroad and invoices in dollars.`;
    also = { place: "uk", why: "A UK limited company also works without living there. Its accounts are filed on a public register." };
    checks.push("This one is a matter of preference. A consultant can compare the US and the UK with you.");
  }
  if (!also && base && buyers && buyers !== base) also = { place: buyers, why: `If sales in ${marketName(buyers, (market ? c.market : c.customers)?.text)} grow, a second company ${buyers === "singapore" ? "in Singapore" : "there"} can follow.` };
  if (!also && has && has !== place) also = { place: has, why: `You also told us you have customers in ${marketName(has, c.customers?.text)}. A company ${has === "singapore" ? "in Singapore" : "there"} can follow if they ask for one.` };
  if (kind === "finance" || kind === "health") checks.push("This field has its own regulator. We check which licence it needs before anything is filed.");
  if (home && place !== "uae" && SANCTIONS[place].includes(home)) checks.push(`Sanctions rules and bank policies can limit owners who live in ${home}. We check this before you pay.`);
  if (place === "singapore") checks.push("We confirm the registered provider in Singapore and the full price in writing before you pay anything.");
  if (!kind) checks.push("A consultant agrees the exact activity with you.");
  if ((["base", "customers", "market", "home"] as const).some((k) => c[k] && !c[k]!.key)) checks.push("We pass on your own words, and a consultant confirms what they change.");

  const state = place === "usa" ? readState(c.base?.text ?? "") : null, uncovered = place === "usa" && !!base && !US_COVERED.includes(state ?? "");
  const [price, priceNote] = place === "uae"
    ? base === "uae" && isLocalWork(kind) ? [`From ${aed(MAINLAND_FROM)}`, `Mainland company, open to the public. Your activity sets the price.${visa ? " Your visa is quoted with it." : ""}`] : visa ? [`From ${aed(VISA_FROM)}`, "Company, licence and one residence visa"] : [`From ${aed(LICENCE_FROM)}`, "Licence only, no visa"]
    : place === "singapore" ? [SG_QUOTE, `Private limited company (Pte. Ltd.). ACRA's own fees to register are ${ACRA_FEE}.`]
    : place === "uk" ? [PRICE.uk.text, `${PACKAGE.uk.name}, first year`]
    : uncovered ? ["On quotation", `${PRICE.usa.text} covers ${US_COVERED.join(" and ")}. ${state ? `We quote ${state} in writing.` : "You get a written quotation for your state."}`] : [PRICE.usa.text, `LLC, EIN and banking assistance, first year, in ${US_COVERED.join(" or ")}`];

  const needs: Record<Place, Need[]> = {
    uae: [
      { t: "A licence for your exact activity", d: "Issued by a free zone or by the emirate.", href: "/activities", label: "Official activity lists" },
      visa ? { t: "Time in the UAE for the visa", d: "The medical test, from the age of 18, and the Emirates ID biometrics are done in person.", source: "uaevisa" } : { t: "No local partner in most cases", d: "Free zones and most mainland activities allow full foreign ownership.", source: "uaeown" },
      { t: "Corporate tax registration", d: "Companies register and file returns. Taxable income up to AED 375,000 is taxed at 0%.", source: "uaetax" },
    ],
    usa: [
      { t: "A registered agent in the state", d: uncovered ? "Every LLC needs one, in the state where it is formed." : "Every LLC needs one. The first year is in the price.", source: "sba" },
      { t: "An EIN from the IRS", d: "The federal tax number. We prepare the form and apply.", source: "ein" },
      { t: "Yearly forms, even with no tax", d: "One foreign owner alone normally files Form 5472 with a pro forma Form 1120 when there are reportable transactions.", source: "f5472" },
    ],
    uk: [
      { t: "Identity verification", d: "Every director and every main owner verifies with Companies House.", source: "idv" },
      { t: "A registered office in the UK", d: "The first year is in the price. You do not have to live there.", source: "form" },
      { t: "Yearly accounts and a confirmation statement", d: "Both go to Companies House every year.", source: "accounts" },
    ],
    singapore: [
      { t: "A director who lives in Singapore", d: "Every company needs at least one, from the first day. You can own the shares from abroad.", source: "acradir" },
      { t: "A registered service provider", d: "Founders abroad must use one to reserve the name and register the company.", source: "acrareq" },
      { t: "Yearly accounts and returns", d: "The annual return goes to ACRA and the tax returns go to IRAS, also in a year without profit.", source: "acraar" },
    ],
  };
  const dates = needs[place].map((n) => n.source && (SOURCES[n.source] as { checked?: string }).checked);
  return { place, why, checks, also, price, priceNote, needs: needs[place], read: `Official pages last checked ${dates.find(Boolean)}` };
}

const QUESTION: Record<ChooseId, string> = { idea: "Business", base: "Office, staff or stock", visa: "Wants to live in the UAE", customers: "Existing customers", market: "Target market", home: "Lives in" };
export function chooseLines(c: Choices, a: Advice): [string, string][] {
  return [...(Object.keys(QUESTION) as ChooseId[]).flatMap((k): [string, string][] => (c[k]?.text ? [[QUESTION[k], c[k]!.text]] : [])), ["Country suggested", `${PLACE_NAME[a.place].replace("the ", "")}${a.checks.length ? " (to be confirmed)" : ""}`], ["Price shown", `${a.price}. ${a.priceNote}`]];
}
/** The answers the other journeys can use, so nobody is asked twice. Only Singapore's asks about the market. */
export function tripReplies(c: Choices, to?: Place): Replies {
  const market = to === "singapore" && c.market?.key ? understand("markets", c.market.text) : undefined;
  return { idea: { text: c.idea!.text, key: readKind(c.idea!.text) ?? undefined }, ...(c.home ? { home: c.home } : {}), ...(market ? { markets: { text: c.market!.text, key: market } } : {}) };
}
