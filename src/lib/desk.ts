// The World Desk on the homepage: a sentence, a goal and perhaps a country become a recommendation.
// Nothing is decided here that is not decided elsewhere: the country comes from choose.ts, UAE prices and places from
// estimate.ts, US and UK prices from data/global.ts; Singapore has none yet. This file only reads the sentence, so nobody is asked twice.
import { aed } from "@/data/packages";
import { PLACE_NAME, advise, chooseAsks, chooseLines, marketName, readPlaces, type Advice, type ChooseAsk, type ChooseId, type Choices, type Place } from "@/lib/choose";
import { estimateFor } from "@/lib/estimate";
import { isLocalWork, label, readCountry, readKind } from "@/lib/global";
import { readIntent } from "@/lib/intent";

export type Goal = "start" | "expand" | "choose";
export const GOALS: { id: Goal; label: string }[] = [
  { id: "start", label: "Start a business in the UAE" },
  { id: "expand", label: "Expand my business internationally" },
  { id: "choose", label: "Help me choose the right country" },
];
/** The goal in words. Starting abroad says nothing about a company at home. */
export const goalLabel = (d: Desk) => (startsAbroad(d) ? `Start a company in ${PLACE_NAME[d.place!]}` : GOALS.find((g) => g.id === d.goal)!.label);
export interface Desk { idea: string; goal: Goal; /** The country the visitor asked for. */ place: Place | null; said: Choices }
const ABROAD: Place[] = ["usa", "uk", "singapore"];
const startsAbroad = (d: Desk) => d.goal === "start" && !!d.place && d.place !== "uae";
const tidy = (s: string) => s.toLowerCase().replace(/[’‘`]/g, "'").replace(/\s+/g, " ").trim();
const only = (p: Place[]) => (p.length === 1 ? p[0] : null);
const NAME: Record<Place, string> = { uae: "UAE", usa: "USA", uk: "UK", singapore: "Singapore" };

/** What the sentence itself already answers. Only plain statements count; everything else is asked. */
export function readHints(idea: string): Choices {
  const t = tidy(idea), out: Choices = {}, put = (id: ChooseId, text: string, key: string) => { out[id] = { text, key }; };
  if (/\b(no|without( an?| any)?|(don'?t|do not) (need|want)( an?| any)?) (residence |residency |uae )?visas?\b/.test(t)) put("visa", "No", "no");
  else if (/\b(with|need|want|get|and|plus) (an? |my |the |uae |dubai |residence |residency |investor )*visas?\b|\b(move|moving|relocate|relocating|want to live|like to live) (to|in) (the )?(uae|emirates|dubai|abu dhabi|sharjah|ajman)\b/.test(t)) put("visa", /\bvisas?\b/.test(t) ? "Yes, I want the visa" : "Moving to the UAE", "yes");
  const home = /\b(?:i|we)(?:'m|'re| am| are)? (?:currently )?(?:live|living|based|resident|located) in ([a-z .]{2,30})/.exec(t)?.[1] ?? /\bi(?:'m| am) (?:currently |now )?in ([a-z .]{2,30})/.exec(t)?.[1], country = home ? readCountry(home) : null;
  if (country) put("home", country, country);
  // Two different facts: people who already buy ("our clients in London") and a market the visitor aims at ("sell to
  // American companies"). Only words that plainly say so make a customer an existing one; everything else is an aim.
  const { have, rest } = splitExisting(t), buyers = new Set<Place>(), read = (words: string) => readPlaces(words).forEach((p) => buyers.add(p));
  for (const m of rest.replace(/\b(move|moving|relocate|relocating) to [a-z ]{2,20}/g, " ").matchAll(/\b(?:(?:to|into|for)(?! (?:start|open|sell|buy|expand|set|create|launch|build|register|import|export|get|have|grow|run|make|find|reach|offer|work|help|own|form|do|be|bring|ship)\b)|serv(?:e|ing)|reach(?:ing)?|target(?:ing)?|(?:customers?|clients?|buyers?|shoppers?|sales) (?:in|from|are))\s+((?:(?!\b(?:from|with|but|while|i|we|my|our|live|based)\b)[^,.;])+)/g)) if (!/^(?:an? |the )?(?:us|uk|u\.s\.|american|british|uae|dubai|singapore) (?:llc|ltd|limited|company|corporation|pte|licen[cs]e)\b/.test(m[1])) read(m[1]);
  for (const m of rest.matchAll(/\b(american|us|u\.s\.|british|uk|gulf|gcc|uae|asian|asean|singaporean|singapore)\s+(?:and \w+ )?(?:customers?|clients?|buyers?|shoppers?|companies|businesses|market)\b/g)) read(m[1] === "us" ? "usa" : m[1]);
  // Work that stands somewhere, or an office, shop or stock with an address.
  const kind = readKind(idea), online = /\bonline\b|e-?commerce|\bwebsite\b|\bremote(ly)?\b/.test(t), stands = isLocalWork(kind) && !online;
  const seat = /\b(?:office|warehouse|branch|staff|team|factory|clinic|shop|restaurant|salon|caf[eé]|studio)\b[^,.;]{0,24}?\b(?:in|at)\s+((?:(?!\b(?:for|to|and sell|with)\b)[^,.;]){2,40})/.exec(t)?.[1];
  const base = (seat && !online ? only(readPlaces(seat, true)) : null) ?? (stands ? only(readPlaces(idea, true)) : null);
  if (base) put("base", seat && readPlaces(seat, true).length ? seat.trim() : idea, base);
  const say = (id: ChooseId, all: Place[], words: string) => {
    const b = all.filter((p) => p !== base), gulf = /\b(gulf|gcc)\b/.test(words) && !/\b(uae|emirates|dubai|abu dhabi|sharjah|ajman)\b/.test(words), name = (p: Place) => (p === "uae" && gulf ? "Gulf" : p === "singapore" ? marketName(p, words) : NAME[p]);
    if (b.length === 1) put(id, name(b[0]), b[0]); else if (b.length > 1) put(id, b.map(name).join(" and "), "many");
  };
  say("customers", readPlaces(have.join(" ; ")), have.join(" ")); say("market", [...buyers], rest);
  return out;
}

const BUYERS = "(?:customers?|clients?|buyers?|shoppers?)", LAND = "(?:american|us|u\\.s\\.|british|uk|gulf|gcc|uae|asian|singaporean)";
/** Takes the customers the visitor says they already have out of the sentence. */
export function splitExisting(t: string): { have: string[]; rest: string } {
  const have: string[] = [], own = `(?:my|our|existing|current|${runsNow(t) ? "with|" : ""}(?:have|has|got)(?: (?:some|many|a few|several|already))?|most of (?:my|our))`, word = "(?:(?!company|business|store|shop|agency|brand|firm|wants?|needs?|idea|plan)[\\w-]+ )";
  const where = "(?: (?:who |that )?(?:are |come |live )?(?:mostly |mainly |all )?(?:in|from|across|are) (?:(?!\\b(?:and (?:i|we|want|now|would|plan|need|sell|expand|open|start)|but|who|i|we|to|want|now|with|while)\\b)[^,.;])+)";
  const rest = [
    new RegExp(`\\b${own} ${word}{0,2}?${LAND} (?:and ${LAND} )?${BUYERS}\\b`, "g"),
    new RegExp(`\\b${own} ${word}{0,2}?${BUYERS}${where}`, "g"),
    new RegExp(`\\balready (?:sell|serve|ship|export|supply|work|deliver)\\w* [^,.;]*?(?:to|in|for|with)? ?${LAND}(?: ${BUYERS}| compan(?:y|ies)| businesses| market)?\\b`, "g"),
  ].reduce((x, re) => x.replace(re, (m) => (readPlaces(m).length ? (have.push(m), " ; ") : m)), t);
  return { have, rest };
}
/** A company that already runs. "My online store" after "open" is still a plan, and so is "I have an idea". */
const FIRM = "(?:company|business|store|shop|agency|brand|firm|restaurant|clinic|factory|bakery|caf[eé])";
const RUNS = new RegExp(`\\b(?:my|our) (?:[\\w-]+ ){0,3}${FIRM}\\b|\\b(?:we|i) (?:already )?(?:run|own|operate)\\b|\\b(?:we|i) (?:already )?have (?:an? |my |our |the )?(?:[\\w-]+ ){0,3}${FIRM}\\b|\\b(?:we are|we're) an? (?:[\\w-]+ ){0,3}${FIRM}\\b|\\bexisting ${FIRM}\\b|\\balready (?:sell|trade|operate)`);
const PLANS = /\b(?:start|open|launch|set ?up|create|register|establish|build|form|begin)(?:ing)?(?: up)? (?:my|our)\b/g;
const runsNow = (t: string) => RUNS.test(t.replace(PLANS, " "));
/** Where somebody lives, comes from or buys their goods is not where they want a company. */
const aside = (t: string) => splitExisting(t).rest
  .replace(/\b(?:i|we)(?:'m|'re| am| are)? (?:currently |now )?(?:live |living |based |resident |located |staying )?in (?:the )?[a-z]+(?: [a-z]+)?/g, (m) => (readPlaces(m).length || readCountry(m) ? " " : m))
  .replace(/\b(?:i am|i'm|we are|we're|as) (?:an? )?(?:american|british|singaporean)\b(?! (?:company|business|agency|brand))/g, " ")
  .replace(/\b(?:from|made in|imported from|suppliers? in) (?:the )?(?:uk|usa|us|uae|united kingdom|united states|america|britain|england|london|dubai|new york|emirates|singapore|asia)\b/g, " ");
/** The goal a sentence points to. Null means the sentence does not say, and the visitor is asked. */
export function readGoal(idea: string): { goal: Goal; place: Place | null } | null {
  const t = tidy(idea);
  if (/not sure (where|which)|which country|where (should|to|can) |best country|help me (choose|decide)/.test(t)) return { goal: "choose", place: null };
  const runs = runsNow(t), wish = aside(t), p = readPlaces(wish), west = p.filter((x) => x !== "uae");
  // "I need a US LLC" or "a Singapore Pte Ltd", unless it is one they already have.
  const form = /(?<!\b(?:my|our|have|has|own|run) (?:an? )?)\b(?:(us|usa|u\.s\.|american|wyoming|delaware) (?:llc|company|corporation)|(uk|british|english) (?:ltd|limited|company)|(llc)|((?:singapore |singaporean )(?:pte|private|company|ltd|limited)|pte\.? (?:ltd|limited))|(ltd))\b/.exec(wish), asked: Place | null = form ? (form[4] ? "singapore" : form[1] || form[3] ? "usa" : "uk") : null;
  const grows = runs || /\bexpand|\bbranch\b|\bgrow (?:into|our|my)\b/.test(t);
  if (asked) return { goal: grows ? "expand" : "start", place: asked };
  if (west.length && grows) return { goal: "expand", place: only(west) };
  if (west.length && !p.includes("uae")) return only(west) ? { goal: "start", place: only(west) } : { goal: "choose", place: null };
  if (/\bexpand (abroad|internationally|globally|overseas)|\bgo (global|international)|international expansion/.test(t)) return { goal: "expand", place: null };
  return p.includes("uae") && !runs ? { goal: "start", place: "uae" } : null;
}

/** Everything known so far. What the visitor answered wins over what the sentence suggests. */
export function known(d: Desk): Choices {
  const c: Choices = { idea: { text: d.idea, key: readKind(d.idea) ?? undefined }, ...readHints(d.idea), ...d.said };
  if (d.goal === "start" && !startsAbroad(d) && !c.base) c.base = { text: "UAE", key: "uae" };
  if (d.goal === "expand") {
    if (c.base?.key === "uae") delete c.base; // the company they already have
    if (c.market?.key === "uae" && !d.said.market) delete c.market;
  }
  return c;
}

const HOME_GULF = ["United Arab Emirates", "Saudi Arabia", "Qatar", "Kuwait", "Oman", "Bahrain"].map((k) => ({ label: k, key: k }));
/** The questions still open for this goal, in order. */
export function deskAsks(d: Desk): ChooseAsk[] {
  const c = known(d);
  if (d.goal === "choose") return chooseAsks(c);
  if (d.goal === "start" && !startsAbroad(d)) return chooseAsks(c).filter((q) => q.id === "visa").map((q) => ({ ...q, why: "A UAE company can sponsor a residence visa. It changes the price." }));
  const all = chooseAsks({ ...c, visa: { text: "No", key: "no" } }), out: ChooseAsk[] = [], base = all.find((q) => q.id === "base"), home = all.find((q) => q.id === "home");
  // A shop at home can go abroad with premises, or by selling online.
  if (base && isLocalWork(readKind(d.idea))) out.push({ ...base, ask: "How will you work abroad?", options: [...base.options.filter((x) => (d.place ? x.key === d.place : x.key !== "uae")).map((x) => ({ ...x, label: `Premises in ${PLACE_NAME[x.key as Place]}` })), { label: "Online, no premises there", key: "online" }], field: "Or name the city" });
  else if (!c.market && !d.place && (!c.base || c.base.key === "online")) out.push({ id: "market", ask: "Which market comes first?", why: "Buyers and payment companies often prefer a company in their own country.", options: [{ label: "USA", key: "usa" }, { label: "UK", key: "uk" }, { label: "Singapore and Asia", key: "singapore" }, { label: "Several, or other countries", key: "many" }], field: "Or describe the market" });
  if (home) out.push(d.goal === "expand" ? { ...home, options: HOME_GULF } : home);
  return out;
}

export interface Setup extends Advice { /** What we understood from the sentence and the answers. */ heard: string[]; choices: Choices }
/** The recommendation. Call it once `deskAsks` has nothing left to ask. */
export function setup(d: Desk): Setup {
  const c = known(d), a = d.goal === "expand" || startsAbroad(d) ? advise(c, ABROAD, d.place) : advise(c), aim = c.market?.key;
  let { why, also } = a;
  if (d.goal === "start" && a.place === "uae" && c.base?.text === "UAE") why = c.visa?.key === "yes" ? "A UAE licence lets you work from here, and the company can sponsor your residence visa." : "A UAE licence lets you contract and invoice from here. You can add a visa later.";
  if (d.goal === "start" && !startsAbroad(d) && a.place !== "uae") also = { place: "uae", why: "You asked about the UAE. A business normally needs its company where it works, but a UAE company can follow." };
  if (d.goal === "expand" && aim === "many" && !also) { const other: Place = a.place === "usa" ? "uk" : "usa"; also = { place: other, why: `You can add ${other === "uk" ? "a UK limited company" : "a US LLC"} when sales there grow.` }; }
  let { price, priceNote } = a; const checks = [...a.checks];
  if (a.place === "uae") {
    // The same engine as the UAE journey and the price page.
    const answers = c.visa?.key === "yes" ? { visas: 1 } : c.visa?.key === "no" ? { visas: 0 } : {}, i = readIntent(d.idea, answers), est = estimateFor(i);
    if (est.pack && est.pack.scope !== "mainland") { price = `From ${aed(est.pack.from)}`; priceNote = est.pack.name; checks.push("We confirm in writing that the free zone licenses your activity."); }
    else if (est.pack) { price = `From ${aed(est.pack.from)}`; priceNote = `${est.pack.name}. Your activity sets the price.`; }
    else if (!isLocalWork(readKind(d.idea)) && (i.kind || i.reserved)) { price = "Quoted in writing"; priceNote = est.why; }
  }
  const business = label({ idea: c.idea }), says = (k: ChooseId, f: (t: string) => string) => (c[k]?.key ? [f(c[k]!.key!)] : []), place = (k: string) => NAME[k as Place], the = (text: string, k: string) => (text === "Gulf" ? "the Gulf" : marketName(k as Place, text));
  const heard = [business.charAt(0).toUpperCase() + business.slice(1), ...says("base", (k) => (place(k) && c.base!.text !== "UAE" ? `works in ${PLACE_NAME[k as Place]}` : "")), ...says("customers", (k) => `existing customers in ${place(k) ? the(c.customers!.text, k) : "several countries"}`), ...says("market", (k) => `wants to sell in ${place(k) ? the(c.market!.text, k) : "several countries"}`), ...says("visa", (k) => (k === "yes" ? "UAE residence visa" : "")), ...says("home", (k) => `owner lives in ${k.replace(/^(United (Arab|States|Kingdom))/, "the $1")}`)].filter(Boolean);
  return { ...a, why, also, price, priceNote, checks: [...new Set(checks)], heard, choices: c };
}
/** The note a consultant receives. A place read from the sentence is not an answer about offices or staff. */
export function deskLines(d: Desk, s: Setup): [string, string][] {
  const { base, ...rest } = s.choices, own = d.said.base, read = !own && base?.key && base.text !== "UAE" ? NAME[base.key as Place] : undefined;
  return [["Goal", goalLabel(d)], ...chooseLines(own ? s.choices : rest, s).flatMap((l, i): [string, string][] => (i === 0 && read ? [l, ["Will work in", read]] : [l]))];
}
