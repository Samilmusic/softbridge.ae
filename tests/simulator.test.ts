// The four journeys of the homepage Business Simulator, and the promise that nothing on its panels is made up.
import { existsSync } from "node:fs";
import { describe, expect, test } from "bun:test";
import { readIntent, type Answers } from "../src/lib/intent";
import { estimateFor } from "../src/lib/estimate";
import { officialMatches } from "../src/lib/calculator";
import { freeZoneBySlug } from "../src/data";
import { briefFrom, briefLines } from "../src/lib/brief";
import { initials } from "../src/components/simulator/artwork";
import { peopleIn, readOwn, readRemark } from "../src/lib/own-words";
import { STAGES, settled, factsFor, familyOf, stepsFor, verifiedActivity } from "../src/lib/simulator";

/** Answers every question with the chosen option (first one by default) until none is left. */
function walk(text: string, pick: Record<string, string> = {}) {
  let a: Answers = {}; const asked: string[] = [];
  for (let n = 0; n < 9; n++) { const s = stepsFor(readIntent(text, a), a)[0]; if (!s) break; asked.push(s.id); a = { ...a, ...(s.options.find((o) => o.label === pick[s.id]) ?? s.options[0]).set }; }
  const i = readIntent(text, a), est = estimateFor(i); return { i, est, asked, places: est.rec.shortlist.slice(0, 3), family: familyOf(i) };
}
const JOURNEYS: [string, string][] = [["Restaurant", "restaurant"], ["Beauty salon", "salon"], ["Software development company", "office"], ["Trading company", "logistics"]];

describe("journeys", () => {
  for (const [text, family] of JOURNEYS) test(`${text}: right room, no question twice, ends with a place`, () => {
    const w = walk(text, { emirate: "Dubai", visas: "2 people" });
    expect(w.family).toBe(family as never); expect(new Set(w.asked).size).toBe(w.asked.length); expect(w.asked.length).toBeLessThanOrEqual(6);
    expect(w.places.length).toBeGreaterThan(0); for (const p of w.places) expect(p.emirate).toBe("Dubai");
  });
  test("what was already said is not asked", () => { expect(walk("restaurant in Sharjah with 3 visas").asked).toEqual(["extra"]); expect(walk("restaurant in Sharjah with outdoor seating and 3 visas").asked).toEqual([]); expect(walk("Software for clinics in Dubai with 2 visas").asked).not.toContain("extra"); expect(walk("ladies beauty salon in Sharjah with 3 visas").asked).toEqual([]); });
  test("a restaurant or salon is only offered on the mainland of its emirate", () => { for (const t of ["Restaurant", "Beauty salon"]) for (const e of ["Dubai", "Ajman", "Fujairah"]) expect(walk(t, { emirate: e }).places.map((p) => [p.type, p.emirate])).toEqual([["mainland", e]]); });
  test("words we cannot match lead to a question, never to a room", () => { const i = readIntent("blorf quix"); expect(familyOf(i)).toBeNull(); expect(stepsFor(i, {})[0].id).toBe("nature"); });
  test("a reserved field gets no place, room or question", () => { const i = readIntent("crypto exchange"); expect(i.reserved).toBeTruthy(); expect(stepsFor(i, {})).toEqual([]); });
});

describe("own words", () => {
  /** Types the given words where there are some, and takes the first option elsewhere. */
  const tell = (text: string, said: Partial<Record<string, string[]>>) => {
    let a: Answers = {}; const asked: string[] = [], heard: (string | null)[] = [], left = structuredClone(said);
    for (let n = 0; n < 12; n++) { const s = stepsFor(readIntent(text, a), a)[0]; if (!s) break; expect(s.hint).toBeTruthy(); asked.push(s.id); const w = left[s.id]?.shift(); if (w) { const r = readOwn(s.id, w, text, a); heard.push(r.heard); a = { ...a, ...r.set }; } else a = { ...a, ...s.options[0].set }; }
    const i = readIntent(text, a); expect(stepsFor(i, a)).toEqual([]); return { i, a, asked, heard, brief: briefLines(briefFrom(i, a)) };
  };
  test("every question accepts words that say nothing, moves on, and passes them to the consultant", () => {
    for (const text of ["Restaurant", "Beauty salon", "Software development company", "Trading company", "Consultancy", "Online shop", "Manufacturing", "blorf quix"]) {
      const w = tell(text, Object.fromEntries(["nature", "kind", "emirate", "detail", "market", "office", "visas", "remote", "extra"].map((id) => [id, [`zzq ${id.slice(0, 3)}x`, `zzq ${id.slice(0, 3)}y`]])));
      expect(w.asked.length).toBeLessThanOrEqual(8); expect(w.heard.every((h) => h === null)).toBe(true);
      for (const id of new Set(w.asked)) expect(w.brief.map(([, v]) => v).join("\n")).toContain(`zzq ${id.slice(0, 3)}`);
    }
  });
  test("a business we cannot match never gets a kind, a room or a place", () => { const w = tell("blorf quix", { nature: ["zorp", "zorp zorp"] }); expect(w.i.kind).toBeNull(); expect(familyOf(w.i)).toBeNull(); expect(w.a.kind).toBe("other"); });
  test("typed answers are understood", () => {
    const w = tell("Restaurant", { emirate: ["Sharjah or Ajman", "Al Majaz, near the water"], extra: ["catering for schools"], visas: ["me, two chefs and three waiters"] });
    expect(w.asked).toEqual(["emirate", "emirate", "extra", "visas"]); expect(w.i.emirate).toBe("Sharjah"); expect(w.i.visas).toBe(6); expect(w.brief).toContainEqual(["Also mentioned", "catering for schools"]);
    expect(tell("Consultancy", { emirate: ["JLT"] }).i.zone).toBe("dmcc"); expect(tell("Consultancy", { detail: ["tax"] }).i.reserved).toBeTruthy();
    expect(tell("Trading company", { detail: ["dates and coffee"], office: ["storage for pallets"], market: ["Germany"] }).i).toMatchObject({ detail: "food", office: "warehouse", market: "international" });
  });
  test("a place outside the UAE leads to the division that covers it", () => { expect(readOwn("emirate", "London", "Restaurant", {}).link?.href).toBe("/uk-company-formation"); expect(readOwn("emirate", "Delaware", "Restaurant", {}).link?.href).toBe("/usa-company-formation"); expect(readOwn("emirate", "somewhere by the sea", "Restaurant", {}).link).toBeUndefined(); });
  test("people are counted, a family is not", () => { for (const [t, n] of [["me and my wife and two kids", 1], ["me, my partner and 4 staff", 6], ["5 to 7 people", 7], ["just me", 1], ["no visas", 0], ["not sure", null]] as [string, number | null][]) expect(peopleIn(t)).toBe(n); });
  test("a remark changes the plan and is kept", () => { const r = readRemark("4 visas and we open in Fujairah in May", {}); expect(r.set).toMatchObject({ visas: 4, emirate: "Fujairah", notes: ["4 visas and we open in Fujairah in May"] }); expect(readRemark("we like blue", {}).heard).toBeNull(); });
});

describe("panels", () => {
  const texts = ["Restaurant", "Beauty salon", "Software development company", "Trading company", "Consultancy", "Clothing shop"], emirates = ["Dubai", "Abu Dhabi", "Sharjah", "Ajman", "Ras Al Khaimah", "Umm Al Quwain", "Fujairah", "Not decided"];
  test("price, code and place always belong to the same jurisdiction", () => {
    for (const t of texts) for (const emirate of emirates) for (const visas of ["No visa yet", "Just me", "2 people"]) {
      const w = walk(t, { emirate, visas });
      for (const p of w.places) {
        const f = factsFor(w.i, w.est, p), q = w.est.priceAt(p.key), code = /^Activity code (\S+)$/.exec(f.activity.note)?.[1];
        expect(f.cost.quote).toEqual(q); if (!q) expect(f.cost.value).toBe("Quoted in writing");
        if (code) expect(officialMatches(p.key, w.i.kind!, w.i.detail)!.map((x) => x.c)).toContain(code);
        expect(f.where.value).toBe(p.emirate); if (p.type !== "mainland") expect(freeZoneBySlug(p.key)?.emirate).toBe(p.emirate);
        // Shown as identified only with a code and a link to the authority's own document.
        expect(!!code).toBe(!!f.activity.source); expect(!!code).toBe(!!verifiedActivity(p.key, w.i.kind!, w.i.detail));
        if (code) expect(f.activity.source!.href).toMatch(/^https:\/\//); else expect(f.activity.note).toBe("Exact activity and code to be agreed with the authority");
        expect(f.approvals.bodies.every((b) => w.est.rec.approvalBodies.includes(b))).toBe(true);
        // Settled only with a code, a fixed price or the visitor's own choice.
        expect(settled(f.activity.basis)).toBe(!!code); expect(settled(f.cost.basis)).toBe(!!q && q.scope !== "mainland"); expect(settled(f.licence.basis) || settled(f.approvals.basis)).toBe(false);
        if (f.cost.includes.length) expect(q && /one|two/.test(q.scope)).toBe(true);
      }
    }
  });
});

describe("formation", () => {
  test("has its seven stages in order", () => expect(STAGES.map(([id]) => id)).toEqual(["activity", "jurisdiction", "licence", "approvals", "visas", "cost", "launch"]));
  test("only a verified activity reaches the consultant as one", () => {
    const i = readIntent("Beauty salon in Dubai", {}), row = (activity: string) => briefLines(briefFrom(i, {}, { options: [], activity, price: "" })).map(([k]) => k);
    expect(row("9602.00 Ladies salon")).toContain("Activity on the authority's list"); expect(row("")).not.toContain("Activity on the authority's list");
  });
  test("something is verified, and something is not", () => { const seen = new Set<boolean>(); for (const [t] of JOURNEYS) for (const emirate of ["Dubai", "Sharjah", "Ajman", "Umm Al Quwain"]) for (const p of walk(t, { emirate }).places) seen.add(!!verifiedActivity(p.key, readIntent(t).kind!, null)); expect([...seen].sort()).toEqual([false, true]); });
});

describe("company name", () => {
  const i = readIntent("Beauty salon in Dubai", {}), base = { options: [], activity: "", price: "" };
  const line = (b: ReturnType<typeof briefFrom>) => briefLines(b).find(([k]) => k === "Company name (proposed)")?.[1];
  test("goes with the request as a proposal, and is left out when there is none", () => {
    expect(line(briefFrom(i, {}, { ...base, brand: { name: "Noor", style: 1, color: 2 } }))).toBe("Noor");
    expect(line(briefFrom(i, {}, { ...base, brand: { name: "", style: 0, color: 0 } }))).toBeUndefined(); expect(line(briefFrom(i, {}, base))).toBeUndefined();
  });
  test("initials", () => { expect(["Saffron & Sea", "thread", "Northwind Trading & Logistics", "النور", "بيت النور"].map(initials)).toEqual(["SS", "T", "NL", "ن", "ب"]); });
});

describe("pictures", () => {
  test("every emirate and every business has all of its pictures", () => {
    const dir = new URL("../public/media/district/", import.meta.url).pathname, need: string[] = [];
    for (const s of ["dubai", "abu-dhabi", "sharjah", "ajman", "ras-al-khaimah", "fujairah", "umm-al-quwain"]) {
      for (const t of ["", "-tall"]) need.push(`arrival-${s}${t}`, `still-arrival-${s}${t}`);
      for (const l of ["day", "night"]) for (const t of ["", "-s"]) need.push(`view-${s}-${l}${t}`);
    }
    for (const t of ["", "-tall"]) { need.push(`still-open${t}`); for (const f of ["restaurant", "shop", "salon", "office", "logistics"]) need.push(`still-${f}${t}`, `still-${f}-evening${t}`); }
    expect(need.filter((n) => !existsSync(`${dir}${n}.webp`))).toEqual([]);
  });
});
