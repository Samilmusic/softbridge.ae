// The four journeys of the homepage Business Simulator, and the promise that nothing on its panels is made up.
import { describe, expect, test } from "bun:test";
import { readIntent, type Answers } from "../src/lib/intent";
import { estimateFor } from "../src/lib/estimate";
import { officialMatches } from "../src/lib/calculator";
import { freeZoneBySlug } from "../src/data";
import { briefFrom, briefLines } from "../src/lib/brief";
import { initials } from "../src/components/simulator/artwork";
import { STAGES, factsFor, familyOf, stepsFor, verifiedActivity } from "../src/lib/simulator";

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
  test("what was already said is not asked", () => { expect(walk("restaurant in Sharjah with 3 visas").asked).toEqual([]); });
  test("a restaurant or salon is only offered on the mainland of its emirate", () => { for (const t of ["Restaurant", "Beauty salon"]) for (const e of ["Dubai", "Ajman", "Fujairah"]) expect(walk(t, { emirate: e }).places.map((p) => [p.type, p.emirate])).toEqual([["mainland", e]]); });
  test("words we cannot match lead to a question, never to a room", () => { const i = readIntent("blorf quix"); expect(familyOf(i)).toBeNull(); expect(stepsFor(i, {})[0].id).toBe("kind"); });
  test("a reserved field gets no place, room or question", () => { const i = readIntent("crypto exchange"); expect(i.reserved).toBeTruthy(); expect(stepsFor(i, {})).toEqual([]); });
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
