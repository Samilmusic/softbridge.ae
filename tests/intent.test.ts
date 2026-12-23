// Business descriptions and what the site must (and must not) make of them. Run with: bun test
import { describe, expect, test } from "bun:test";
import { readIntent, intentToInput, type Answers } from "../src/lib/intent";
import { recommend } from "../src/lib/calculator";
import matches from "../src/data/activity-matches.json";
import fs from "node:fs";

const run = (text: string, a: Answers = {}) => { const i = readIntent(text, a); return { i, r: recommend(intentToInput(i)), asks: i.questions.map((q) => q.id) }; };
const all = (r: ReturnType<typeof recommend>) => JSON.stringify(r);

describe("the two reported failures", () => {
  test("gents barbershop in Sharjah stays in Sharjah", () => {
    const { i, r } = run("I want to open a gents barbershop in Sharjah");
    expect([i.kind, i.emirate, i.confidence, r.route]).toEqual(["barber-shop", "Sharjah", "high", "mainland"]);
    expect(r.shortlist.map((s) => s.name)).toEqual(["Sharjah Mainland"]);
    expect(all(r)).not.toMatch(/Dubai/);
    expect(r.approvalBodies.join()).toMatch(/Sharjah Municipality.*Sharjah Civil Defence/);
  });
  test("reselling AI subscriptions is trading, not blockchain development", () => {
    const { i, r, asks } = run("I resell AI software subscriptions to businesses in Dubai");
    expect([i.kind, i.market, i.emirate, i.emirateIsMarket]).toEqual(["software-reselling", "uae_b2b", "Dubai", true]);
    expect(all(r)).not.toMatch(/blockchain|develop(ing|ment) (of|service)/i);
    expect(asks).toEqual(["emirate"]);
    expect(r.shortlist.some((s) => /Software Trading/.test(s.reasons.join()))).toBe(true);
    expect(r.shortlist.every((s) => s.emirate === "Dubai")).toBe(true);
  });
});

describe("the other required scenarios", () => {
  test("restaurant in Dubai Marina", () => {
    const { i, r } = run("Restaurant in Dubai Marina");
    expect([i.kind, i.emirate, i.area]).toEqual(["restaurant", "Dubai", "Dubai Marina"]);
    expect(r.shortlist.map((s) => s.name)).toEqual(["Dubai Mainland"]);
  });
  test("AI software development company", () => {
    const { i, r, asks } = run("AI software development company");
    expect([i.kind, i.confidence]).toEqual(["artificial-intelligence-company", "high"]);
    expect(asks).toEqual(["market"]);
    expect(all(r)).not.toMatch(/blockchain|Software Trading/i);
  });
  test("stand design without manufacturing never shows manufacturing", () => {
    const { i, r } = run("Exhibition stand design without manufacturing");
    expect([i.kind, i.confidence, i.questions.some((q) => q.id === "kind")]).toEqual(["exhibition-stand-design", "high", false]);
    expect(all(r)).not.toMatch(/Stands? Manufactur|Fitting|Installations|Industrial Production/);
  });
  test("stand manufacturing and installation needs a workshop and an emirate", () => {
    const { i, r, asks } = run("Exhibition stand manufacturing and installation");
    expect([i.kind, i.office, asks[0]]).toEqual(["exhibition-stand-manufacturing", "warehouse", "emirate"]);
    expect(r.shortlist.some((s) => /Exhibition Stands Manufacturing/.test(s.reasons.join()))).toBe(true);
    expect(r.shortlist.map((s) => s.key)).not.toContain("ifza");
  });
  test("online clothing store selling across the UAE", () => {
    const { i, r } = run("Online clothing store selling across the UAE");
    expect([i.kind, i.detail, i.market, i.emirate]).toEqual(["e-commerce", "clothing", "uae_online", null]);
    expect([r.route, r.shortlist[0].type]).toEqual(["either", "mainland"]);
    expect(all(r)).not.toMatch(/Vehicles|Equipment E-/);
  });
  test("international business consultancy with one visa", () => {
    const { i, r } = run("International business consultancy with one visa");
    expect([i.kind, i.market, i.visas, r.route]).toEqual(["consultancy", "international", 1, "free_zone"]);
    expect(all(r)).not.toMatch(/Engineering Consult|Legal Consult/);
  });
  test("physical retail shop in Ajman asks what it sells", () => {
    const { i, r, asks } = run("Physical retail shop in Ajman");
    expect([i.kind, i.emirate, asks[0]]).toEqual(["retail-shop", "Ajman", "detail"]);
    expect(r.shortlist.map((s) => s.name)).toEqual(["Ajman Mainland"]);
    expect(all(r)).not.toMatch(/Dubai|Coffee|Sandwich/);
    expect(all(run("Physical retail shop in Ajman", { detail: "clothing" }).r)).toMatch(/On its published activity list: [^"]*[Cc]lothes/);
  });
  test("remote software company with no visa", () => {
    const { i, r, asks } = run("Remote software company with no visa requirements");
    expect([i.kind, i.visas, i.office]).toEqual(["software-development", 0, "none"]);
    expect(asks).toContain("kind");
    expect(r.notes.join()).not.toMatch(/visa/i);
    expect(run("Remote software company with no visa requirements", { kind: "software-development", market: "international" }).r.route).toBe("free_zone");
  });
});

// text → [kind, emirate, first question]
const CASES: [string, string | null, string | null, string | null][] = [
  ["restaurant equipment supplier in Dubai", "general-trading", "Dubai", "market"],
  ["restaurant consultant", "consultancy", null, "market"],
  ["marketing agency for clinics", "marketing-agency", null, null],
  ["software for restaurants", "software-development", null, "kind"],
  ["we develop software for hospitals in Abu Dhabi", "software-development", "Abu Dhabi", "emirate"],
  ["coffee shop in Fujairah", "cafe", "Fujairah", null],
  ["I sell clothes", "retail-shop", null, "kind"],
  ["sell perfume online to customers in Saudi", "e-commerce", null, null],
  ["ladies salon in RAK", "beauty-salon", "Ras Al Khaimah", null],
  ["barber shop", "barber-shop", null, "emirate"],
  ["restaurant in JLT", "restaurant", "Dubai", null],
  ["import and wholesale of electronics in Jebel Ali free zone", "general-trading", "Dubai", "market"],
  ["car rental in Umm Al Quwain", "car-rental", "Umm Al Quwain", null],
  ["furniture factory in Sharjah", "manufacturing", "Sharjah", "market"],
  ["management consulting for companies in Europe", "consultancy", null, null],
  ["dental clinic in Sharjah", "medical-clinic", "Sharjah", null],
  ["mobile app development for startups", "software-development", null, null],
  ["holding company to hold shares in my businesses", "holding-company", null, "market"],
  ["freelance photographer", "media-production", null, "market"],
  ["selling flowers", "retail-shop", null, "kind"],
  ["event management company in Dubai", "event-management", "Dubai", "market"],
  ["exhibition stand company", "exhibition-stand-design", null, "kind"],
  ["we design and build exhibition stands in Dubai", "exhibition-stand-manufacturing", "Dubai", null],
  ["microsoft licences reseller", "software-reselling", null, "market"],
  ["real estate agency in Abu Dhabi", "real-estate-brokerage", "Abu Dhabi", null],
  ["building contractor", "construction-contracting", null, "emirate"],
  ["used car showroom in Ajman", "retail-shop", "Ajman", null],
  ["asdfgh", null, null, null],
  ["something with animals", null, null, null],
];
describe("wider reading checks", () => {
  for (const [t, kind, emirate, ask] of CASES) test(t, () => { const { i, asks } = run(t); expect([i.kind, i.emirate, asks[0] ?? null]).toEqual([kind, emirate, ask]); });
  for (const t of ["crypto exchange in Dubai", "forex brokerage", "insurance broker", "recruitment agency", "pharmacy in Sharjah", "law firm in Dubai", "online casino", "financial consultancy", "engineering consultancy in Dubai"]) {
    test(`${t} goes to a consultant`, () => { const { i } = run(t); expect(i.reserved).toBeTruthy(); expect(i.confidence).toBe("low"); });
  }
  test("the original words are kept whole", () => { const t = "Restaurant in Dubai Marina with my brother, 60 seats, we already have a chef and need 6 visas"; const { i } = run(t); expect([i.text, i.visas, i.shareholders]).toEqual([t, 6, 2]); expect(intentToInput(i).activityText).toBe(t); });
  test("visitor answers win over the text", () => { const { i, r } = run("barbershop in Sharjah", { emirate: "Ajman" }); expect(i.emirate).toBe("Ajman"); expect(r.shortlist[0].name).toBe("Ajman Mainland"); });
});

describe("rules that hold for every answer", () => {
  const texts = [...CASES.map((c) => c[0]), "bakery", "spa", "warehouse", "trading company", "nursery", "travel agency", "AI company", "training centre", "supermarket"];
  const places = ["Dubai", "Abu Dhabi", "Sharjah", "Ajman", "Ras Al Khaimah", "Umm Al Quwain", "Fujairah"] as const;
  test("a named emirate is never swapped for another", () => {
    for (const t of texts) for (const e of places) { const { i, r } = run(t, { emirate: e }); if (i.kind) expect(r.shortlist.length).toBeGreaterThan(0); else expect(r.shortlist).toEqual([]); for (const s of r.shortlist) expect(`${t}|${s.emirate}`).toBe(`${t}|${e}`); }
  });
  test("every option explains itself and names a limit; Dubai bodies stay in Dubai", () => {
    for (const t of texts) for (const e of places) { const { r } = run(t, { emirate: e }); for (const s of r.shortlist) { expect(s.reasons.length).toBeGreaterThan(0); expect(s.limits.length).toBeGreaterThan(0); } if (e !== "Dubai") expect(r.approvalBodies.join()).not.toMatch(/Dubai|\bDET\b|KHDA|RERA|\bRTA\b/); }
  });
  test("every code shown exists on an official list", () => {
    const src = JSON.parse(fs.readFileSync("src/data/activity-sources.json", "utf8"));
    const real: Record<string, Set<string>> = {};
    for (const s of src) for (const j of s.jurisdictions) { real[j] ??= new Set(); for (const x of JSON.parse(fs.readFileSync(`public/data/activities/${s.key}.json`, "utf8"))) real[j].add(`${x.c ?? ""}|${x.n}`); }
    for (const [j, m] of Object.entries(matches as Record<string, Record<string, { c?: string; n: string }[]>>)) for (const rows of Object.values(m)) for (const x of rows) expect(real[j].has(`${x.c ?? ""}|${x.n}`)).toBe(true);
  });
});
