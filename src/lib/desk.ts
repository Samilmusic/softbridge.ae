// The World Desk on the homepage: a sentence, a goal and perhaps a country become a recommendation.
// Nothing is decided here that is not decided elsewhere: the country comes from choose.ts, UAE prices and places from
// estimate.ts, US and UK prices from data/global.ts. This file only reads the sentence, so nobody is asked twice.
import { aed } from "@/data/packages";
import { PLACE_NAME, advise, chooseAsks, chooseLines, readPlaces, type Advice, type ChooseAsk, type ChooseId, type Choices, type Place } from "@/lib/choose";
import { estimateFor } from "@/lib/estimate";
import { isLocalWork, label, readCountry, readKind } from "@/lib/global";
import { readIntent } from "@/lib/intent";

export type Goal = "start" | "expand" | "choose";
export const GOALS: { id: Goal; label: string }[] = [
  { id: "start", label: "Start a business in the UAE" },
  { id: "expand", label: "Expand my business internationally" },
  { id: "choose", label: "Help me choose the right country" },
];
export interface Desk { idea: string; goal: Goal; /** A country the visitor picked by hand. */ place: Place | null; said: Choices }
const ABROAD: Place[] = ["usa", "uk"];
const tidy = (s: string) => s.toLowerCase().replace(/[’‘`]/g, "'").replace(/\s+/g, " ").trim();
const only = (p: Place[]) => (p.length === 1 ? p[0] : null);
const NAME: Record<Place, string> = { uae: "UAE", usa: "USA", uk: "UK" };

/** What the sentence itself already answers. Only plain statements count; everything else is asked. */
export function readHints(idea: string): Choices {
  const t = tidy(idea), out: Choices = {}, put = (id: ChooseId, text: string, key: string) => { out[id] = { text, key }; };
  if (/\b(no|without( an?| any)?|(don'?t|do not) (need|want)( an?| any)?) (residence |residency |uae )?visas?\b/.test(t)) put("visa", "No", "no");
  else if (/\b(with|need|want|get|and|plus) (an? |my |the |uae |dubai |residence |residency |investor )*visas?\b|\b(move|moving|relocate|relocating|want to live|like to live) (to|in) (the )?(uae|emirates|dubai|abu dhabi|sharjah|ajman)\b/.test(t)) put("visa", "Yes, I want the visa", "yes");
  const home = /\b(?:i|we)(?:'m|'re| am| are)? (?:currently )?(?:live|living|based|resident|located) in ([a-z .]{2,30})/.exec(t)?.[1], country = home ? readCountry(home) : null;
  if (country) put("home", country, country);
  // Buyers: "to American companies", "customers in London", "British clients", "expand into the US".
  const buyers = new Set<Place>();
  for (const m of t.replace(/\b(move|moving|relocate|relocating) to [a-z ]{2,20}/g, " ").matchAll(/\b(?:to|into|for|serv(?:e|ing)|reach(?:ing)?|target(?:ing)?|(?:customers?|clients?|buyers?|shoppers?|sales) (?:in|from|are))\s+((?:(?!\b(?:from|with|but|while|i|we|my|our|live|based)\b)[^,.;])+)/g)) readPlaces(m[1]).forEach((p) => buyers.add(p));
  for (const m of t.matchAll(/\b(american|us|u\.s\.|british|uk|gulf|gcc|uae)\s+(?:and \w+ )?(?:customers?|clients?|buyers?|shoppers?|compan(?:y|ies)|businesses|market)\b/g)) if (!/\b(my|our|an?|have|own) (uae|us|uk|gcc)\s+(company|business)\b/.test(t.slice(Math.max(0, m.index - 8)))) readPlaces(m[1] === "us" ? "usa" : m[1]).forEach((p) => buyers.add(p));
  // Work that stands somewhere, or an office, shop or stock with an address.
  const kind = readKind(idea), online = /\bonline\b|e-?commerce|\bwebsite\b|\bremote(ly)?\b/.test(t), stands = isLocalWork(kind) && !online;
  const seat = /\b(?:office|warehouse|branch|staff|team|factory|clinic|shop|restaurant|salon|caf[eé]|studio)\b[^,.;]{0,24}?\b(?:in|at)\s+((?:(?!\b(?:for|to|and sell|with)\b)[^,.;]){2,40})/.exec(t)?.[1];
  const base = (seat && !online ? only(readPlaces(seat)) : null) ?? (stands ? only(readPlaces(idea)) : null);
  if (base) put("base", seat && readPlaces(seat).length ? seat.trim() : idea, base);
  const b = [...buyers].filter((p) => p !== base);
  if (b.length === 1) put("customers", NAME[b[0]], b[0]); else if (b.length > 1) put("customers", b.map((p) => NAME[p]).join(" and "), "many");
  return out;
}

/** A business that already runs: it may stay at home or go abroad, so a Gulf address alone does not settle the goal. */
const RUNS = /\b(?:my|our) (?:[\w-]+ ){0,3}(?:company|business|store|shop|agency|brand|firm|restaurant|clinic|factory)\b|\b(?:we|i) (?:already )?(?:run|have|own|operate)\b/;
/** The goal a sentence points to. Null means the sentence does not say, and the visitor is asked. */
export function readGoal(idea: string): { goal: Goal; place: Place | null } | null {
  const t = tidy(idea), p = readPlaces(idea), west = p.filter((x) => x !== "uae");
  if (/not sure (where|which)|which country|where (should|to|can) |best country|help me (choose|decide)/.test(t)) return { goal: "choose", place: null };
  const runs = RUNS.test(t);
  if (west.length && (runs || /\bexpand|\balready\b|\bexisting\b|\bgrow|\bbranch\b/.test(t) || !p.includes("uae"))) return { goal: "expand", place: only(west) };
  if (/\bexpand (abroad|internationally|globally|overseas)|\bgo (global|international)|international expansion/.test(t)) return { goal: "expand", place: null };
  return p.includes("uae") && !runs ? { goal: "start", place: "uae" } : null;
}

/** Everything known so far. What the visitor answered wins over what the sentence suggests. */
export function known(d: Desk): Choices {
  const c: Choices = { idea: { text: d.idea, key: readKind(d.idea) ?? undefined }, ...readHints(d.idea), ...d.said }, stands = isLocalWork(readKind(d.idea));
  if (d.goal === "start" && !c.base) c.base = { text: "UAE", key: "uae" };
  if (d.goal === "expand") {
    if (c.base?.key === "uae") delete c.base; // the company they already have
    if (c.customers?.key === "uae") delete c.customers;
    if (d.place && d.place !== "uae") { if (!d.said.customers && (!stands || c.base?.key === "online")) c.customers = { text: NAME[d.place], key: d.place }; }
  }
  return c;
}

const HOME_GULF = ["United Arab Emirates", "Saudi Arabia", "Qatar", "Kuwait", "Oman", "Bahrain"].map((k) => ({ label: k, key: k }));
/** The questions still open for this goal, in order. */
export function deskAsks(d: Desk): ChooseAsk[] {
  const c = known(d);
  if (d.goal === "choose") return chooseAsks(c);
  if (d.goal === "start") return chooseAsks(c).filter((q) => q.id === "visa").map((q) => ({ ...q, why: "A UAE company can sponsor a residence visa. It changes the price." }));
  const all = chooseAsks({ ...c, visa: { text: "No", key: "no" } }), out: ChooseAsk[] = [], base = all.find((q) => q.id === "base"), home = all.find((q) => q.id === "home");
  // A shop at home can go abroad with premises, or by selling online.
  if (base && isLocalWork(readKind(d.idea))) out.push({ ...base, ask: "How will you work abroad?", options: [...base.options.filter((x) => (d.place ? x.key === d.place : x.key !== "uae")).map((x) => ({ ...x, label: `Premises in ${PLACE_NAME[x.key as Place]}` })), { label: "Online, no premises there", key: "online" }], field: "Or name the city" });
  else if (!c.customers && (!c.base || c.base.key === "online")) out.push({ id: "customers", ask: "Which market comes first?", why: "Buyers and payment companies often prefer a company in their own country.", options: [{ label: "USA", key: "usa" }, { label: "UK", key: "uk" }, { label: "Both, or other countries", key: "many" }], field: "Or describe your customers" });
  if (home) out.push({ ...home, options: HOME_GULF });
  return out;
}

export interface Setup extends Advice { /** What we understood from the sentence and the answers. */ heard: string[]; choices: Choices }
/** The recommendation. Call it once `deskAsks` has nothing left to ask. */
export function setup(d: Desk): Setup {
  const c = known(d), a = d.goal === "expand" ? advise(c, ABROAD) : advise(c), buyers = c.customers?.key;
  let { why, also } = a;
  if (d.goal === "start" && a.place === "uae" && c.base?.text === "UAE") why = c.visa?.key === "yes" ? "A UAE licence lets you work from here, and the company can sponsor your residence visa." : "A UAE licence lets you contract and invoice from here. You can add a visa later.";
  if (d.goal === "start" && a.place !== "uae") also = { place: "uae", why: "You asked about the UAE. A business normally needs its company where it works, but a UAE company can follow." };
  if (d.goal === "expand" && buyers === "many" && !also) { const other: Place = a.place === "usa" ? "uk" : "usa"; also = { place: other, why: `You can add ${other === "uk" ? "a UK limited company" : "a US LLC"} when sales there grow.` }; }
  let { price, priceNote } = a; const checks = [...a.checks];
  if (a.place === "uae") {
    // The same engine as the UAE journey and the price page.
    const answers = c.visa?.key === "yes" ? { visas: 1 } : c.visa?.key === "no" ? { visas: 0 } : {}, i = readIntent(d.idea, answers), est = estimateFor(i);
    if (est.pack && est.pack.scope !== "mainland") { price = `From ${aed(est.pack.from)}`; priceNote = est.pack.name; checks.push("We confirm in writing that the free zone licenses your activity."); }
    else if (est.pack) { price = `From ${aed(est.pack.from)}`; priceNote = `${est.pack.name}. Your activity sets the price.`; }
    else if (!isLocalWork(readKind(d.idea)) && (i.kind || i.reserved)) { price = "Quoted in writing"; priceNote = est.why; }
  }
  const business = label({ idea: c.idea }), says = (k: ChooseId, f: (t: string) => string) => (c[k]?.key ? [f(c[k]!.key!)] : []), place = (k: string) => NAME[k as Place];
  const heard = [business.charAt(0).toUpperCase() + business.slice(1), ...says("base", (k) => (place(k) && c.base!.text !== "UAE" ? `works in ${PLACE_NAME[k as Place]}` : "")), ...says("customers", (k) => (place(k) ? `customers in ${PLACE_NAME[k as Place]}` : "customers in several countries")), ...says("visa", (k) => (k === "yes" ? "UAE residence visa" : "")), ...says("home", (k) => `owner lives in ${k.replace(/^(United (Arab|States|Kingdom))/, "the $1")}`)].filter(Boolean);
  return { ...a, why, also, price, priceNote, checks: [...new Set(checks)], heard, choices: c };
}
export const deskLines = (d: Desk, s: Setup): [string, string][] => [["Goal", GOALS.find((g) => g.id === d.goal)!.label], ...chooseLines(s.choices, s)];
