// The US, UK and Singapore setup journeys: what to ask next, how to read answers given in the visitor's own words, and what follows
// from them. Rule based. Anything the rules cannot read is passed on as written and marked for a consultant to confirm.
import { COUNTRIES, PACKAGE, PRICE, SIC, US_COVERED, US_STATES, type CountryId, type KindId, type SourceId, type TripId } from "@/data/global";
import { ACRA_FEE, SG_QUOTE, SG_SERVICES, type SgService } from "@/data/singapore";

export type AskId = "idea" | "more" | "owners" | "home" | "place" | "state" | "pay" | "clients" | "name" | "shares" | "nation" | "markets" | "turnover" | "bank" | "move";
/** `text` is always what the visitor chose or typed; `key` is set when we understood it. */
export interface Reply { text: string; key?: string }
export type Replies = Partial<Record<AskId, Reply>>;
export interface Ask { id: AskId; ask: string; why: string; options: { label: string; key: string }[]; field: string; list?: string[]; skip?: string }
/** `ready`: settled by the answers. `confirm`: a person still has to check it. `next`: work that starts after the visitor orders. */
export type Status = "ready" | "confirm" | "next";
export interface Stage { id: string; name: string; value: string; status: Status; text: string; source?: SourceId }
export interface Trip { country: TripId; replies: Replies }

const low = (s: string) => ` ${s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9$£%]+/g, " ").trim()} `;

const KIND_NAME: Record<KindId, string> = {
  software: "Software and apps", agency: "Marketing agency", consulting: "Consulting and professional services", ecommerce: "Online store", trade: "Trading and wholesale", design: "Design studio", content: "Content and media", education: "Education and training", travel: "Travel", restaurant: "Restaurant or café", shop: "Shop", beauty: "Beauty and wellness", property: "Property", construction: "Construction", health: "Health", transport: "Transport and delivery", finance: "Financial services",
};
/** First match wins, so the regulated and the more specific kinds come first. */
const KIND_WORDS: [KindId, RegExp][] = [
  ["finance", /crypto|bitcoin|forex|\bloans?\b|lending|insurance|\bbank\b|payment (gateway|processing|service)|money transfer|remittance|investment|securities|fintech|gambl|casino|betting/],
  ["health", /clinic|medical|doctor|dentist|dental|pharmac|\bhealth|therap|supplements?|nursing/],
  ["agency", /market(ing)? agency|digital marketing|\bagency\b|advertis|\bseo\b|social media (management|marketing)|branding/],
  ["education", /course|teach|tutor|training|school|academy|coaching|e learning|education/],
  ["software", /software|\bsaas\b|\bapps?\b|web develop|website develop|programm|develop(er|ment) (company|studio|services)|\bai\b|artificial intelligence|\bit (services|support|company)|platform|\bgames?\b/],
  ["restaurant", /restaurant|cafe|coffee shop|bakery|food truck|catering|takeaway|\bbar\b/],
  ["beauty", /salon|beauty|barber|\bspa\b|nails?|hairdress/],
  ["ecommerce", /e ?commerce|online (store|shop|retail|sales|selling)|(sell|selling|sales?|store|shop) (.* )?(online|internet|website)|amazon|shopify|etsy|ebay|dropship|\bfba\b/],
  ["design", /\bdesign|architect|interior/],
  ["content", /content|video|film|photograph|podcast|music|youtube|influencer|media/],
  ["travel", /travel|tour(s|ism)?\b|holiday/],
  ["transport", /transport|deliver(y|ies)|logistic|freight|truck|courier|taxi|shipping/],
  ["construction", /construct|builder|contracting|renovat|plumb|electrician|roofing/],
  ["property", /real estate|propert(y|ies)|rental|airbnb|landlord/],
  ["trade", /\btrad(e|ing)\b|wholesale|import|export|distribut|supply|supplier/],
  ["shop", /\bshop\b|\bstore\b|retail|boutique|supermarket|grocery/],
  ["consulting", /consult|advis|freelanc|account(ing|ant)|bookkeep|recruit|translation|legal|engineer|services? (company|business)|virtual assistant/],
];
export function readKind(text: string): KindId | null { const t = low(text); return KIND_WORDS.find(([, re]) => re.test(t))?.[0] ?? null; }
/** Work that needs people or premises where the customer is. */
const LOCAL: KindId[] = ["restaurant", "shop", "beauty", "property", "construction", "health", "transport"];
export const isLocalWork = (k: KindId | null) => !!k && LOCAL.includes(k);
const GOODS: KindId[] = ["ecommerce", "trade"];

export function readOwners(text: string): "one" | "many" | "company" | null {
  const t = low(text);
  if (/ compan(y|ies) | holding | ltd | llc | fze | corporation | trust /.test(t)) return "company";
  if (/ (partners?|wife|husband|brothers?|sisters?|friends?|co founders?|family|two|three|four|five|both|we|us|[2-9]|1\d) /.test(t)) return "many";
  if (/ (just me|only me|me|myself|solo|alone|one|1|single|sole|i) /.test(t)) return "one";
  return null;
}
export function readState(text: string): string | null {
  const t = low(text), hit = US_STATES.filter((s) => t.includes(` ${s.toLowerCase()} `)).sort((a, b) => b.length - a.length)[0];
  if (hit) return hit;
  const city: [RegExp, string][] = [[/ nyc | manhattan | brooklyn /, "New York"], [/ los angeles | san francisco | san diego | silicon valley /, "California"], [/ miami | orlando | tampa /, "Florida"], [/ houston | dallas | austin | san antonio /, "Texas"], [/ chicago /, "Illinois"], [/ las vegas /, "Nevada"], [/ seattle /, "Washington"], [/ boston /, "Massachusetts"], [/ atlanta /, "Georgia"]];
  return city.find(([re]) => re.test(t))?.[1] ?? null;
}
const ALIAS: Record<string, string> = { uae: "United Arab Emirates", emirates: "United Arab Emirates", dubai: "United Arab Emirates", "abu dhabi": "United Arab Emirates", sharjah: "United Arab Emirates", ajman: "United Arab Emirates", uk: "United Kingdom", england: "United Kingdom", scotland: "United Kingdom", wales: "United Kingdom", britain: "United Kingdom", london: "United Kingdom", usa: "United States", us: "United States", america: "United States", ksa: "Saudi Arabia", saudi: "Saudi Arabia", holland: "Netherlands", turkiye: "Turkey", korea: "South Korea" };
export function readCountry(text: string): string | null {
  const t = low(text), hit = COUNTRIES.filter((c) => t.includes(` ${c.toLowerCase()} `)).sort((a, b) => b.length - a.length)[0];
  return hit ?? Object.entries(ALIAS).find(([k]) => t.includes(` ${k} `))?.[1] ?? null;
}
const CITIZEN: Record<string, string> = { emirati: "United Arab Emirates", saudi: "Saudi Arabia", kuwaiti: "Kuwait", qatari: "Qatar", omani: "Oman", bahraini: "Bahrain", indian: "India", pakistani: "Pakistan", bangladeshi: "Bangladesh", iranian: "Iran", iraqi: "Iraq", egyptian: "Egypt", jordanian: "Jordan", lebanese: "Lebanon", syrian: "Syria", turkish: "Turkey", british: "United Kingdom", american: "United States", canadian: "Canada", australian: "Australia", french: "France", german: "Germany", italian: "Italy", russian: "Russia", chinese: "China", filipino: "Philippines", filipina: "Philippines", indonesian: "Indonesia", malaysian: "Malaysia", singaporean: "Singapore", nigerian: "Nigeria" };
/** A passport: "Indian" and "India" are the same answer. Two different ones are left to a person. */
export function readNation(text: string): string | null {
  const t = low(text), named = new Set([...COUNTRIES.filter((c) => t.includes(` ${c.toLowerCase()} `)), ...Object.entries({ ...ALIAS, ...CITIZEN }).filter(([k]) => t.includes(` ${k} `)).map(([, c]) => c)]);
  return named.size === 1 ? [...named][0] : null;
}
/** Places where US, UK or Singapore sanctions, or bank rules built on them, need a person to look first. */
export const SANCTIONS: Record<TripId, string[]> = { usa: ["Iran", "Cuba", "North Korea", "Syria", "Russia", "Belarus"], uk: ["Iran", "North Korea", "Syria", "Russia", "Belarus", "Myanmar"], singapore: ["Iran", "North Korea", "Syria", "Russia", "Belarus", "Myanmar"] };

function readPlace(text: string): "abroad" | "local" | "stock" | null {
  const t = low(text);
  if (readState(text)) return "local";
  if (/ (warehouse|fba|amazon|fulfil\w*|3pl) /.test(t)) return "stock";
  if (/ (office|staff|employees?|shop|store|premises|in the us|in the usa|in america) /.test(t) && !/ (no|without|not) /.test(t)) return "local";
  if (/ (online|remote(ly)?|abroad|outside|dropship\w*|home|from (dubai|the uae|my country)) /.test(t)) return "abroad";
  return null;
}
function readClients(text: string): "public" | "business" | "abroad" | null {
  const t = low(text);
  if (/ (outside|abroad|overseas|worldwide|international|uae|dubai|gulf|europe|usa) /.test(t)) return "abroad";
  if (/ (compan\w*|business\w*|b2b|corporate|agencies|shops) /.test(t)) return "business";
  if (/ (public|people|consumers?|families|shoppers|b2c|everyone|individuals|students|customers) /.test(t)) return "public";
  return null;
}
function readPay(text: string): string | null {
  const t = low(text);
  if (/ (amazon|etsy|ebay|market ?places?|walmart|upwork|app store) /.test(t)) return "market";
  if (/ (cards?|online|stripe|paypal|checkout|website) /.test(t)) return "cards";
  if (/ (bank|wire|transfers?|invoices?|ach) /.test(t)) return "transfer";
  return null;
}
function readMarkets(text: string): "sg" | "sea" | "asia" | "world" | null {
  const t = low(text);
  if (/ (worldwide|world|global|globally|international|everywhere|europe|usa|america|gulf|gcc|uae|dubai) /.test(t)) return "world";
  if (/ (southeast asia|south east asia|asean|malaysia|indonesia|thailand|vietnam|philippines|cambodia) /.test(t)) return "sea";
  if (/ (asia|asian|china|hong kong|japan|korea|south korea|india|taiwan) /.test(t)) return "asia";
  return / (singapore|singaporean|singaporeans) /.test(t) ? "sg" : null;
}
const GST_LINE = 1_000_000;
/** Only an amount in Singapore dollars can be held against the GST threshold. Currencies are never converted. */
function readTurnover(text: string): "under" | "over" | null {
  const t = text.toLowerCase().replace(/,/g, ""), sums = [...t.matchAll(/(\d+(?:\.\d+)?)\s*(k|thousand|m|mn|million)?\b/g)].map((m) => parseFloat(m[1]) * (/^k|^t/.test(m[2] ?? "") ? 1e3 : m[2] ? 1e6 : 1));
  if (!/sgd|s\$|singapore dollar/.test(t) || !sums.length) return null;
  const top = Math.max(...sums);
  return top > GST_LINE ? "over" : top < GST_LINE ? "under" : null;
}
function readBank(text: string): "account" | "cards" | "both" | "none" | null {
  const t = low(text), cards = / (cards?|online|stripe|paypal|checkout|gateway) /.test(t), account = / (accounts?|bank|transfers?|currency|currencies|multi|trade|letters?) /.test(t);
  if (/ (no|not|none|already|without) /.test(t)) return / already /.test(t) ? "none" : null;
  return cards && account ? "both" : cards ? "cards" : account ? "account" : null;
}
function readMove(text: string): "yes" | "no" | "maybe" | null {
  const t = low(text);
  if (/ (maybe|later|not sure|unsure|perhaps|not decided|do not know|don t know) /.test(t)) return "maybe";
  if (/ (no|not|stay|remain|nobody) /.test(t)) return "no";
  return / (yes|move|moving|relocate|relocating|live|me|family|wife|husband|partner|manager) /.test(t) ? "yes" : null;
}
const readShares = (t: string) => (/ (equal|equally|same|50 50) /.test(low(t)) ? "equal" : null);
/** Read a typed answer. Undefined means a consultant has to confirm it. */
export function understand(id: AskId, text: string): string | undefined {
  const read: Partial<Record<AskId, (t: string) => string | null>> = { idea: readKind, more: readKind, owners: readOwners, home: readCountry, place: readPlace, state: readState, clients: readClients, pay: readPay, name: (t) => t.trim() || null, shares: readShares, nation: readNation, markets: readMarkets, turnover: readTurnover, bank: readBank, move: readMove };
  return read[id]?.(text) ?? undefined;
}

const kindOf = (r: Replies): KindId | null => (r.more?.key as KindId | undefined) ?? (r.idea?.key as KindId | undefined) ?? null;
export function label(r: Replies): string { const k = kindOf(r); return k ? KIND_NAME[k] : shorten(r.idea?.text ?? ""); }
/** Long sentences end at a whole word. */
const shorten = (s: string) => (s.length <= 60 ? s : `${s.slice(0, 59).replace(/[\s,.;:]+\S*$/, "")}…`);

const MORE: Omit<Ask, "ask"> = { id: "more", why: "One more sentence helps us place your business correctly.", options: [], field: "What do you sell, and who pays you?", skip: "Let a consultant work it out" };
const OWNERS = [{ label: "Just me", key: "one" }, { label: "Two or more people", key: "many" }, { label: "A company will own it", key: "company" }];
const HOME = ["United Arab Emirates", "Saudi Arabia", "India", "Pakistan", "United Kingdom"].map((c) => ({ label: c, key: c }));

const LATER = "Not decided yet";
function singaporeAsks(r: Replies, add: (a: Ask) => void) {
  const own = r.owners?.key;
  add({ id: "owners", ask: "Who will own the company?", why: "Shareholders can be people or companies, in Singapore or abroad.", options: OWNERS, field: "Or describe it: my UAE company and I" });
  if (r.owners && own !== "one") add(own === "company"
    ? { id: "shares", ask: "Tell us about the company that will own it", why: "The checks follow the ownership up to the real people behind it.", options: [{ label: "A UAE company", key: "corporate" }, { label: "A company in another Gulf country", key: "corporate" }], field: "Its name, country and main owners" }
    : { id: "shares", ask: "How will the shares be divided?", why: "Everyone who really owns or controls the company has to be named.", options: [{ label: "Equal shares", key: "equal" }, { label: LATER, key: "" }], field: "For example: me 60%, my brother 40%" });
  add({ id: "nation", ask: own === "one" ? "What is your nationality?" : "What is the main owner's nationality?", why: "The registered provider and the bank both check it. A work pass depends on it as well.", options: ["United Arab Emirates", "Saudi Arabia", "India", "Pakistan", "United Kingdom"].map((c) => ({ label: c, key: c })), field: "Or type the country of the passport", list: COUNTRIES });
  add({ id: "home", ask: own === "one" ? "Which country do you live in?" : "Which country does the main owner live in?", why: "Owners can live abroad. The company still needs one director who lives in Singapore.", options: HOME, field: "Or type the country", list: COUNTRIES });
  add({ id: "markets", ask: "Where will you sell?", why: "It decides which tax rules to check, and banks ask it first.", options: [{ label: "In Singapore", key: "sg" }, { label: "Across Southeast Asia", key: "sea" }, { label: "Across Asia", key: "asia" }, { label: "Worldwide", key: "world" }], field: "Or name the countries" });
  add({ id: "turnover", ask: "What sales do you expect in the first year?", why: "Above SGD 1 million of taxable sales, GST registration is normally compulsory.", options: [{ label: "Under SGD 200,000", key: "under" }, { label: "SGD 200,000 to 1 million", key: "under" }, { label: "Over SGD 1 million", key: "over" }, { label: "Hard to say yet", key: "" }], field: "Or an amount, with the currency" });
  add({ id: "bank", ask: "What do you need from a bank?", why: "We prepare your file around this. The bank makes its own decision.", options: [{ label: "An account in several currencies", key: "account" }, { label: "Card payments online", key: "cards" }, { label: "An account and card payments", key: "both" }], field: "Or describe it: trade finance, payroll" });
  add({ id: "move", ask: "Will anyone move to Singapore?", why: "Owning a company gives no right to live there. A work pass is a separate application.", options: [{ label: "Yes, I plan to move", key: "yes" }, { label: "No, we run it from abroad", key: "no" }, { label: "Maybe later", key: "maybe" }], field: "Or say who, and when" });
}
/** The service that fits the answers. A company run from abroad needs a resident director, a secretary and an address all year. */
export function sgService(r: Replies): SgService { return SG_SERVICES.find((s) => s.id === (r.move?.key === "yes" ? "relocation" : "year"))!; }

/** Every question that still applies, in order. Later questions depend on earlier answers. */
export function asks(country: TripId, r: Replies): Ask[] {
  const k = kindOf(r), out: Ask[] = [], add = (a: Ask) => { if (!r[a.id]) out.push(a); };
  if (!r.idea) return [{ id: "idea", ask: "What will your company do?", why: "Write it the way you would tell a friend.", options: [], field: "For example: I sell handmade bags online" }];
  if (!r.idea.key) add({ ...MORE, ask: "Tell us a little more about the work" });
  if (country === "singapore") { singaporeAsks(r, add); return out; }
  add({ id: "owners", ask: country === "usa" ? "Who will own the LLC?" : "Who will run and own the company?", why: country === "usa" ? "The number and type of owners decide which federal forms apply." : "Every director and every main owner has to verify their identity.", options: OWNERS, field: "Or describe it: me and my brother, 60/40" });
  add({ id: "home", ask: "Which country do you live in?", why: country === "usa" ? "You do not need to live in the US. Your country affects the EIN application and the bank." : "Directors do not have to live in the UK. Your country affects the identity check and the bank.", options: HOME.filter((o) => country === "usa" || o.key !== "United Kingdom"), field: "Or type your country", list: COUNTRIES });
  if (country === "usa") {
    if (k && LOCAL.includes(k)) add({ id: "state", ask: "Which state will you work in?", why: "A business with premises or staff in a state normally registers in that state.", options: [{ label: "Not decided yet", key: "undecided" }], field: "State or city", list: US_STATES });
    else {
      add(k && GOODS.includes(k)
        ? { id: "place", ask: "Where will your stock be?", why: "Stock kept in a US state can create tax and registration duties there.", options: [{ label: "It ships from outside the US", key: "abroad" }, { label: "In a US warehouse or Amazon", key: "stock" }, { label: "I hold no stock", key: "abroad" }], field: "Or describe how orders are delivered" }
        : { id: "place", ask: "Where will the work be done?", why: "An office or staff in a state usually means registering in that state.", options: [{ label: "Online, from outside the US", key: "abroad" }, { label: "From an office or by staff in the US", key: "local" }], field: "Or describe how you will work" });
      const p = r.place?.key;
      if (r.place && !readState(r.place.text)) add(p === "local" || p === "stock"
        ? { id: "state", ask: p === "stock" ? "Which state is the warehouse in?" : "Which state will that be in?", why: "We check that state's rules first.", options: [{ label: "Not decided yet", key: "undecided" }], field: "State or city", list: US_STATES }
        : { id: "state", ask: "Do you have a state in mind?", why: "With no office or stock in the US, you can choose.", options: [{ label: "Recommend one", key: "recommend" }, { label: "I plan to raise investment", key: "invest" }, { label: "Wyoming", key: "Wyoming" }, { label: "Delaware", key: "Delaware" }], field: "Or name another state", list: US_STATES });
    }
    add({ id: "pay", ask: "How will customers pay you?", why: "Banks and payment companies ask this first.", options: [{ label: "By card on my website", key: "cards" }, { label: "By bank transfer", key: "transfer" }, { label: "Through a marketplace", key: "market" }], field: "Or describe it" });
  } else {
    add({ id: "clients", ask: "Who will your customers be?", why: "This decides which VAT rules to check.", options: [{ label: "The public in the UK", key: "public" }, { label: "Businesses in the UK", key: "business" }, { label: "Customers outside the UK", key: "abroad" }], field: "Or describe them" });
    add({ id: "name", ask: "What would you like to call it?", why: "We check the name with Companies House before filing.", options: [], field: "Company name", skip: "I have not decided" });
  }
  return out;
}
/** Roughly how many questions a visitor will see, for the progress text. */
export function countAsks(country: TripId, r: Replies) { const left = asks(country, r); return Object.keys(r).length + left.length + (left.some((a) => a.id === "place") ? 1 : 0); }

/** The state we would start from, and why. Null when somebody has to look at it. */
export function adviseState(r: Replies): { state: string | null; why: string; status: Status } {
  const named = r.state?.key && !["undecided", "recommend", "invest"].includes(r.state.key) ? r.state.key : readState(r.place?.text ?? ""), tied = r.place?.key === "local" || r.place?.key === "stock" || LOCAL.includes(kindOf(r) as KindId);
  if (tied) return named ? { state: named, why: `You will have work, stock or premises in ${named}, so start there. An LLC formed in another state would normally have to register in ${named} as well.`, status: "ready" } : { state: null, why: "Your office, staff or stock decides the state. Tell a consultant where it will be and we check that state's rules.", status: "confirm" };
  if (!r.place?.key) return { state: named, why: "How and where you work decides the state. A consultant confirms it with you.", status: "confirm" };
  if (r.state?.key === "invest") return { state: "Delaware", why: "Many US investors know Delaware's company law. Some will ask for a corporation instead of an LLC, so talk to us before filing.", status: "confirm" };
  if (named) return { state: named, why: `You asked for ${named}. With no office, staff or stock in the US, you are free to choose it.`, status: "ready" };
  if (r.state?.key === "recommend") return { state: "Wyoming", why: "You have no office, staff or stock in the US, so you can choose. Wyoming keeps yearly upkeep simple: one annual report, with a tax based on assets located in Wyoming.", status: "ready" };
  return { state: null, why: "A consultant confirms the state with you.", status: "confirm" };
}
/** The price for this plan. A US state outside the package gets a quotation instead of the package price. */
export function planPrice(country: TripId, r: Replies): { text: string; note: string } {
  if (country === "singapore") return { text: SG_QUOTE, note: `We suggest: ${sgService(r).name}. ACRA's own fees to register are ${ACRA_FEE}.` };
  const p = PRICE[country].text, name = PACKAGE[country].name, state = country === "usa" ? adviseState(r).state : null;
  if (country === "uk" || (state && US_COVERED.includes(state))) return { text: p, note: `${name}, first year all inclusive` };
  const covers = `The ${p} package covers ${US_COVERED.join(" and ")}.`;
  return state ? { text: "On quotation", note: `${covers} We send you a written price for ${state}.` } : { text: p, note: `${name}, first year all inclusive, for ${US_COVERED.join(" or ")}. Other states are quoted separately.` };
}
const PEOPLE: Record<string, string> = { one: "One owner", many: "Two or more owners", company: "Owned by a company" };

export function stages(country: TripId, r: Replies): Stage[] {
  const k = kindOf(r), regulated = k === "finance" || k === "health", home = r.home?.key ?? null, limited = [home, r.nation?.key].find((c) => !!c && SANCTIONS[country].includes(c)), check = !!limited, own = r.owners?.key;
  const who = [own ? PEOPLE[own] : r.owners?.text, home ?? r.home?.text].filter(Boolean).join(", ");
  const idea: Stage = { id: "idea", name: country === "usa" ? "Your business" : "Business idea", value: label(r), status: k && !regulated ? "ready" : "confirm", text: regulated ? "This field has its own regulator. A consultant checks which licence it needs before we file anything." : k ? "This is how we read your description. Correct us if it is not right." : "We pass on your own words. A consultant agrees the exact activity with you." };
  const eligible = check ? `Sanctions rules and bank policies can limit owners who live in ${home}. We check this before anything is filed.` : null;
  if (country === "singapore") {
    const nation = r.nation?.key, m = r.markets?.key, over = r.turnover?.key === "over", under = r.turnover?.key === "under", move = r.move?.key;
    return [
      idea,
      { id: "owners", name: "Ownership", value: who, status: own && home && nation && !check && (own !== "company" || !!r.shares) ? "ready" : "confirm", source: "acradir", text: check ? `Sanctions rules and the policies of banks and registered providers can limit owners connected to ${limited}. We check this before you pay anything.` : own === "company" ? "A company can hold the shares. The checks go up to the real people who own and control it." : "Owners can live abroad and be of any nationality, subject to the provider's checks. The company also needs one director who lives in Singapore." },
      { id: "markets", name: "Markets and GST", value: r.markets?.text ?? "", status: m && under ? "ready" : "confirm", source: "irasgst", text: over ? "GST registration is compulsory above SGD 1 million of taxable turnover. We check which of your sales count." : under ? "Below SGD 1 million of taxable turnover, GST registration is normally voluntary. Exports of goods and international services can be zero-rated." : "We estimate your taxable turnover with you to see whether GST registration applies." },
      { id: "bank", name: "Bank account", value: r.bank?.text ?? "", status: "confirm", text: "We prepare the file and help you apply. The bank or payment company checks the owners, the business and the countries, and decides." },
      { id: "move", name: "Relocation", value: move === "no" ? "Run from abroad" : r.move?.text ?? "", status: move === "no" ? "ready" : "confirm", source: move === "no" ? "irasres" : "mom", text: move === "no" ? "A Singapore company managed from abroad may not count as tax resident there. That can rule out the start-up tax exemption, so we look at where decisions are made." : "An Employment Pass is a separate application with its own salary level and points test. The Ministry of Manpower decides. The company needs another resident director until then." },
      { id: "register", name: "Registration", value: "Pte. Ltd. with ACRA", status: "next", source: "acrabiz", text: `A registered corporate service provider files for founders abroad. ACRA's fees are ${ACRA_FEE}, including the name.` },
    ];
  }
  if (country === "usa") {
    const st = adviseState(r), us = home === "United States", foreign = !!home && !us;
    return [
      idea,
      { id: "owners", name: "Ownership", value: who, status: own && home && !check ? "ready" : "confirm", source: "llc", text: eligible ?? (us ? "US residents can own an LLC. Your own tax return is affected, so speak to a tax adviser." : own === "one" ? "One owner living abroad is allowed. The IRS normally ignores a single-owner LLC as a separate taxpayer, but it still has forms to file." : own === "many" ? "The IRS normally treats an LLC with two or more owners as a partnership, which files its own yearly return." : own === "company" ? "A company can own an LLC. We need its registration papers and the people behind it." : "We confirm the owners and their shares with you.") },
      { id: "state", name: "State", value: st.state ?? "To be confirmed", status: st.status, text: st.why, source: st.state === "Wyoming" ? "wyo" : st.state === "Delaware" ? "de" : "sba" },
      { id: "formation", name: "Formation", value: "US LLC", status: "next", source: "sba", text: "We check the name, provide the registered agent and file with the state. The state approves it." },
      { id: "ein", name: "EIN", value: "Form SS-4", status: "next", source: "ss4", text: foreign ? "The EIN is your company's federal tax number. From abroad it cannot be requested online, so we apply to the IRS by fax or post." : "The EIN is your company's federal tax number. The IRS issues it once the LLC exists." },
      { id: "bank", name: "Bank", value: "Application", status: "confirm", text: `${r.pay?.key === "cards" ? "You will need a business account and a card payment provider. Each one checks you separately." : r.pay?.key === "market" ? "Marketplaces check the company and its bank account themselves." : r.pay?.key === "transfer" ? "You will need a business account that receives US and international transfers." : "We match your payment needs to providers that accept your country."} We prepare the file. Approval is the provider's decision.` },
    ];
  }
  const sic = k ? SIC[k] : undefined, name = r.name?.key ? ukName(r.name.key) : null;
  return [
    idea,
    { id: "owners", name: "People", value: who, status: own && home && !check ? "ready" : "confirm", source: "idv", text: eligible ?? (own === "company" ? "A company may hold the shares, but at least one director must be a real person. Every director verifies their identity." : own === "many" ? "Every director, and everyone with more than 25% of the shares or votes, is recorded and verifies their identity." : own === "one" ? "You can be the only director and the only shareholder. You verify your identity before we file." : "We confirm directors, shareholders and shares with you.") },
    { id: "sic", name: "Activity code", value: sic ? sic[0] : "To be confirmed", status: "confirm", source: "sic", text: sic ? `Closest code: ${sic[1]}. A company can list up to four codes. We agree the final ones with you.` : "We choose the SIC code from the Companies House list with you. A company can list up to four." },
    { id: "name", name: "Name and address", value: name ?? "Name to be chosen", status: "confirm", source: "form", text: name ? `We check that ${name} is available and allowed. The registered office address in the UK is part of the package.` : "The name must be available and allowed. The registered office address in the UK is part of the package." },
    { id: "incorporation", name: "Incorporation", value: "Companies House", status: "next", source: "form", text: "Companies House issues your company number and certificate of incorporation. Online applications are usually registered within 24 hours of filing." },
    { id: "after", name: "After registration", value: "HMRC and bank", status: "next", source: "ctreg", text: `HMRC posts your tax reference (UTR) to the registered office. ${r.clients?.key === "abroad" ? "Sales to customers outside the UK can follow different VAT rules, so we check yours." : r.clients?.key ? "With UK customers, watch the VAT threshold from your first sale." : "We check whether VAT applies to you."} The bank account is the provider's decision.` },
  ];
}
/** Why somebody cannot pay straight away, or null. The server applies the same check before it opens a payment page. */
export function orderCheck(o: { country: CountryId; home: string; state: string; business: string }): string | null {
  const kind = readKind(o.business);
  if (o.country === "usa" && !US_COVERED.includes(o.state)) return `Please choose ${US_COVERED.join(" or ")}. We quote other states separately.`;
  if (!COUNTRIES.includes(o.home) || SANCTIONS[o.country].includes(o.home)) return "Please send us a question first. We have to check your country of residence before you pay.";
  if (kind === "finance" || kind === "health") return "Please send us a question first. This field needs its own licence, so we check it before you pay.";
  return null;
}
/** Adds the "Ltd" a private limited company needs. The rest stays exactly as typed. */
export function ukName(s: string) { const n = s.trim().replace(/\s+/g, " ").slice(0, 80); return /\b(ltd|limited)\.?$/i.test(n) ? n : `${n} Ltd`; }

const QUESTION: Record<AskId, string> = { idea: "Business", more: "More about it", owners: "Owners", home: "Lives in", place: "Work or stock", state: "State preference", pay: "Customers pay", clients: "Customers", name: "Company name", shares: "Shareholders", nation: "Nationality", markets: "Target markets", turnover: "First-year sales", bank: "Banking needs", move: "Relocation" };
export const countryName: Record<TripId, string> = { usa: "USA", uk: "UK", singapore: "Singapore" };
/** What the consultant receives: the visitor's words first, then our reading of them. */
export function tripLines(t: Trip): [string, string][] {
  const order: AskId[] = ["idea", "more", "owners", "shares", "nation", "home", "place", "state", "pay", "clients", "name", "markets", "turnover", "bank", "move"], done = asks(t.country, t.replies).length === 0;
  const said = order.flatMap((id): [string, string][] => (t.replies[id]?.text ? [[QUESTION[id], t.replies[id]!.text]] : []));
  if (t.country === "singapore") return [["Destination", "Singapore"], ["Company", "Private limited company (Pte. Ltd.)"], ...said, ...(done ? [["Service suggested", sgService(t.replies).name] as [string, string]] : []), ["Price", "Quoted in writing"]];
  const state = t.country === "usa" && done ? adviseState(t.replies) : null, sic = t.country === "uk" && done ? stages("uk", t.replies)[2] : null;
  return [["Destination", countryName[t.country]], ["Company", t.country === "usa" ? "US LLC" : "UK private limited company"], ...said,
    ...(state ? [["State suggested", state.state ? `${state.state}${state.status === "confirm" ? " (to be confirmed)" : ""}` : "To be confirmed"] as [string, string]] : []),
    ...(sic && /^\d/.test(sic.value) ? [["SIC code suggested", `${sic.value} (to be confirmed)`] as [string, string]] : []),
    ["Package", done ? `${planPrice(t.country, t.replies).text}. ${planPrice(t.country, t.replies).note}` : `${PACKAGE[t.country].name}, ${PRICE[t.country].text}, first year`]];
}
export const tripTopic = (t: Trip) => `${countryName[t.country]} company formation${t.replies.idea ? `: ${label(t.replies)}` : ""}`.slice(0, 120);
