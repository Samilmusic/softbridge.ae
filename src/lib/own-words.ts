// "Other: describe it in your own words." Reads a typed answer to one question of the simulator.
// What is recognised becomes a normal answer. What is not is never guessed: the words go to the consultant as they were
// written, and the question counts as answered in the visitor's own words.
import type { Emirate } from "@/data";
import { abroadIn, emiratesIn, marketIn, officeIn, readIntent, type Answers } from "@/lib/intent";
import { FIELDS, GOODS } from "@/lib/kinds";
import { natureIn, type StepId } from "@/lib/simulator";

/** `heard` repeats in plain words what we made of it; null when the words are only passed on. */
export interface Reading { set: Answers; heard: string | null; /** Another division of ours that fits the words better. */ link?: { label: string; href: string } }
const ELSEWHERE: [RegExp, { label: string; href: string }][] = [[/\b(uk|united kingdom|england|scotland|wales|britain|london|manchester)\b/, { label: "See UK company formation", href: "/uk-company-formation" }], [/\b(usa|united states|america|delaware|wyoming|new york|florida|texas|california)\b/, { label: "See USA company formation", href: "/usa-company-formation" }], [/\bsingapore\b/, { label: "See Singapore company formation", href: "/singapore-company-formation" }]];

const NUMBER: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, couple: 2 };
const count = (w: string) => (/^\d+$/.test(w) ? parseInt(w, 10) : NUMBER[w]);
const N = `(\\d{1,3}|${Object.keys(NUMBER).join("|")})`, STAFF = "partners?|shareholders?|co-?founders?|staff|employees?|workers?|people|persons?|visas?|chefs?|cooks?|waiters?|waitress(?:es)?|drivers?|stylists?|barbers?|managers?|developers?|engineers?|accountants?|assistants?|cashiers?|cleaners?|technicians?|therapists?|teachers?|trainers?|designers?|sales ?(?:men|people|persons?)|team members?|colleagues?|others?|friends?|brothers?|sisters?";
const OPEN = /not sure|don'?t know|do not know|no idea|undecided|not decided|any(where| emirate)?\b|cheapest|whichever|up to you|you (choose|decide|tell me)|advise me|recommend/;
const tidy = (s: string) => s.toLowerCase().replace(/[’‘`]/g, "'").replace(/\s+/g, " ").trim();

/** People who need a visa through the company. A family follows later on the visa of the person, so it is not counted. */
export function peopleIn(words: string): number | null {
  const t = tidy(words);
  if (/\b(no|none|zero|without)\b(?! idea)/.test(t) && !/\d/.test(t)) return 0;
  const only = new RegExp(`^${N}( (?:people|persons?|visas?))?\\.?$`).exec(t); if (only) return count(only[1]) ?? null;
  let n = 0, found = false; const self = /\b(me|myself|i|my own)\b(?! (?:have|need|want|will|would|think|am|plan))/.test(t) || /\bjust me\b|\bonly me\b/.test(t);
  // "5 to 7 people": plan for the larger number
  const rest = t.replace(new RegExp(`${N}\\s*(?:-|to|or)\\s*${N}(?=\\s|$)`, "g"), "$2");
  for (const m of rest.matchAll(new RegExp(`\\b${N}\\s+(?:more\\s+|other\\s+|full[- ]time\\s+|kitchen\\s+|new\\s+)?(?:${STAFF})\\b`, "g"))) { n += count(m[1]) ?? 0; found = true; }
  for (const m of rest.matchAll(/\bmy (?:business )?(partner|co-?founder|friend|brother|sister|colleague|assistant|manager)\b/g)) if (m) { n += 1; found = true; }
  if (!found && !self) { const lone = new RegExp(`\\b(\\d{1,3})\\b`).exec(rest); return lone ? parseInt(lone[1], 10) : null; }
  return n + (self ? 1 : 0);
}
const FAMILY = /\b(wife|husband|spouse|kids?|child(ren)?|family|parents?|mother|father|sons?|daughters?)\b/;
const people = (n: number) => (n === 0 ? "no visa for now" : n === 1 ? "one residence visa" : `${n} residence visas`);
const cap = (n: number) => Math.min(50, n);

/** Facts that any answer may carry besides the one that was asked for: "a café in Ajman with 3 visas". */
function besides(words: string, a: Answers): Answers {
  const i = readIntent(`company, ${words}`, {}), out: Answers = {};
  if (a.visas === undefined && /visa/i.test(words) && i.visas !== null) out.visas = cap(i.visas);
  if (a.shareholders === undefined && i.shareholders !== null) out.shareholders = i.shareholders;
  if (a.emirate === undefined && emiratesIn(words).length === 1 && !i.emirateIsMarket) { out.emirate = emiratesIn(words)[0]; if (i.zone) out.zone = i.zone; }
  return out;
}

export function readOwn(id: StepId, words: string, text: string, answers: Answers): Reading {
  const said = words.trim().slice(0, 300), t = tidy(said), before = answers.own?.[id], keep: Answers = { own: { ...answers.own, [id]: before && before !== said ? `${before} / ${said}` : said } }, passed: Reading = { set: keep, heard: null };
  switch (id) {
    case "nature": case "kind": {
      const i = readIntent(said, {}); if (i.reserved && i.confidence === "low") return { set: { ...keep, kind: "other", field: i.reserved }, heard: i.reserved };
      if (!i.kind || i.confidence === "low") {
        // First narrow it down with one more question. After that a person looks at it.
        const nature = natureIn(said); if (id === "nature" && nature) return { set: { ...keep, nature }, heard: null };
        return { set: answers.nature || id === "kind" ? { ...keep, kind: "other" } : { ...keep, nature: "unsure" }, heard: null };
      }
      return { set: { ...besides(said, answers), ...keep, kind: i.kind, ...(i.detail ? { detail: i.detail } : {}) }, heard: i.label };
    }
    case "emirate": {
      const all = emiratesIn(said), i = readIntent(`company in ${said}`, {});
      if (all.length > 1) return { set: { ...keep, between: all.slice(0, 4) }, heard: all.slice(0, 4).join(" or ") };
      if (i.emirate) return { set: { ...besides(said, { ...answers, emirate: i.emirate }), ...keep, emirate: i.emirate, between: undefined, ...(i.zone ? { zone: i.zone } : {}) }, heard: i.area && i.area !== i.emirate ? `${i.area}, ${i.emirate}` : i.emirate };
      return { set: { ...keep, emirate: "any", between: undefined }, heard: OPEN.test(t) ? "not decided yet" : null, link: ELSEWHERE.find(([re]) => re.test(t))?.[1] };
    }
    case "detail": {
      const slug = readIntent(text, answers).kind;
      if (slug === "consultancy") { const f = FIELDS.find((x) => x.words.test(t)); return f ? { set: { ...keep, detail: f.key }, heard: f.label } : { set: { ...keep, detail: "other" }, heard: null }; }
      const g = GOODS.find((x) => x.words.test(t)); return g ? { set: { ...keep, detail: g.key }, heard: g.label } : { set: { ...keep, detail: "other" }, heard: null };
    }
    case "market": { const m = marketIn(t, readIntent(text, answers).kind); return m ? { set: { ...keep, market: m }, heard: m.startsWith("uae") && abroadIn(t) ? "customers in the UAE and abroad" : { uae_public: "the public in the UAE", uae_b2b: "companies in the UAE", uae_online: "shoppers in the UAE", international: "clients abroad", online: "customers abroad" }[m as string] ?? null } : passed; }
    case "office": { const o = officeIn(t); return o ? { set: { ...keep, office: o }, heard: { none: "no office", flexi: "a shared desk", office: "a private office", warehouse: "a warehouse", retail: "a shop" }[o] } : passed; }
    case "visas": {
      const n = peopleIn(t); if (n === null) return passed;
      return { set: { ...keep, visas: cap(n) }, heard: FAMILY.test(t) ? `${people(cap(n))} through the company. Family visas are quoted separately` : people(cap(n)) };
    }
    case "remote": { const away = /abroad|outside|not (in|yet)|another country|^no\b|overseas|back home/.test(t), here = /^yes|in (the )?uae|\bhere\b|dubai|resident|already/.test(t); return away !== here ? { set: { ...keep, remote: away }, heard: away ? "you are abroad" : "you are in the UAE" } : { set: { ...keep, remote: false }, heard: null }; }
    case "extra": return { set: { ...keep, extra: "own" }, heard: null };
  }
}

/** A remark on the finished plan: numbers and places in it change the plan, and the words always reach the consultant. */
export function readRemark(words: string, answers: Answers): Reading {
  const said = words.trim().slice(0, 400), t = tidy(said), i = readIntent(`company, ${said}`, {}), set: Answers = { notes: [...(answers.notes ?? []), said].slice(-6) }, heard: string[] = [];
  if (/visa/.test(t)) { const n = peopleIn(t); if (n !== null) { set.visas = cap(n); heard.push(people(cap(n))); } }
  const place = emiratesIn(said); if (place.length === 1 && !i.emirateIsMarket) { set.emirate = place[0] as Emirate; set.zone = i.zone ?? undefined; heard.push(i.area && i.area !== place[0] ? `${i.area}, ${place[0]}` : place[0]); }
  if (/office|desk|warehouse/.test(t)) { const o = officeIn(t); if (o) { set.office = o; heard.push({ none: "no office", flexi: "a shared desk", office: "a private office", warehouse: "a warehouse", retail: "a shop" }[o]); } }
  if (i.shareholders !== null) { set.shareholders = i.shareholders; heard.push(`${i.shareholders} shareholder${i.shareholders > 1 ? "s" : ""}`); }
  return { set, heard: heard.length ? heard.join(", ") : null };
}
