import { describe, expect, test } from "bun:test";
import { deskAsks, deskLines, readGoal, readHints, setup, type Desk } from "@/lib/desk";
import { readChoice, type ChooseId } from "@/lib/choose";
import { LICENCE_FROM, MAINLAND_FROM, VISA_FROM, aed } from "@/data/packages";
import { PRICE } from "@/data/global";

function walk(d: Omit<Desk, "said">, said: Partial<Record<ChooseId, string>> = {}) {
  const desk: Desk = { ...d, said: {} }, seen: ChooseId[] = [];
  for (let q = deskAsks(desk)[0]; q; q = deskAsks(desk)[0]) {
    expect(seen).not.toContain(q.id); seen.push(q.id);
    const text = said[q.id] ?? "zzz qqq"; desk.said = { ...desk.said, [q.id]: { text, key: q.options.find((o) => o.label === text)?.key ?? readChoice(q.id, text) } };
  }
  const s = setup(desk); expect(JSON.stringify([s, deskLines(desk, s)])).not.toMatch(/undefined|guarantee|tax.free/i);
  return { seen, s };
}
const key = (t: string) => Object.fromEntries(Object.entries(readHints(t)).map(([k, v]) => [k, v!.key]));

describe("the World Desk", () => {
  test("the mockup's sentence in the UAE: one question, the confirmed prices", () => {
    const d = { idea: "I want to start a software company", goal: "start", place: "uae" } as const;
    const no = walk(d, { visa: "No" }), yes = walk(d, { visa: "Yes, I want the visa" });
    expect(no.seen).toEqual(["visa"]); expect([no.s.place, no.s.price]).toEqual(["uae", `From ${aed(LICENCE_FROM)}`]); expect(yes.s.price).toBe(`From ${aed(VISA_FROM)}`);
  });
  test("a UAE company that expands is never sent back to the UAE", () => {
    for (const [market, place] of [["USA", "usa"], ["UK", "uk"], ["Several, or other countries", "usa"]] as const) {
      const { s, seen } = walk({ idea: "We run an online store in Dubai", goal: "expand", place: null }, { market, home: "United Arab Emirates" });
      expect(seen).toEqual(["market", "home"]); expect(s.place).toBe(place); expect(s.price).toBe(PRICE[place].text);
    }
  });
  test("a chosen country only needs the owner's home", () => {
    const { s, seen } = walk({ idea: "Consulting for companies", goal: "expand", place: "uk" }, { home: "Oman" });
    expect(seen).toEqual(["home"]); expect(s.place).toBe("uk"); expect(s.price).toBe(PRICE.uk.text);
  });
  test("what the sentence says is not asked again", () => {
    const { s, seen } = walk({ idea: "I sell handmade bags online to American customers and I live in Kuwait", goal: "expand", place: null });
    expect(seen).toEqual([]); expect(s.place).toBe("usa"); expect(s.heard).toEqual(["Online store", "wants to sell in the USA", "owner lives in Kuwait"]);
  });
  test("premises decide, also against the goal", () => {
    const { s } = walk({ idea: "I want to open a restaurant in London", goal: "start", place: "uae" }, { visa: "No" });
    expect(s.place).toBe("uk"); expect(s.also?.place).toBe("uae");
    expect(walk({ idea: "Coffee shop", goal: "expand", place: "usa" }, { base: "Premises in the USA", home: "Qatar" }).s.price).toBe("On quotation");
    const shop = walk({ idea: "My Dubai store sells furniture", goal: "expand", place: null }, { base: "Online, no premises there", market: "USA", home: "Kuwait" }); expect(shop.seen).toEqual(["base", "market", "home"]); expect(shop.s.price).toBe(PRICE.usa.text);
    expect(walk({ idea: "My furniture shop", goal: "expand", place: "uk" }, { base: "Online, no premises there", home: "Oman" }).s.place).toBe("uk");
    expect(walk({ idea: "Open a restaurant in Dubai", goal: "start", place: "uae" }, { visa: "No" }).s.price).toBe(`From ${aed(MAINLAND_FROM)}`);
  });
  test("regulated work and sanctions go to a person", () => {
    const uae = walk({ idea: "crypto exchange", goal: "start", place: "uae" }, { visa: "No" }).s; expect(uae.price).toBe("Quoted in writing"); expect(uae.checks.join(" ")).toContain("regulator");
    expect(walk({ idea: "Software", goal: "expand", place: "usa" }, { home: "Iran" }).s.checks.join(" ")).toContain("Sanctions");
  });
  test("help me choose asks the full set", () => {
    const { s, seen } = walk({ idea: "Consulting", goal: "choose", place: null }, { base: "Nowhere, I work online", visa: "No", market: "USA", home: "India" });
    expect(seen).toEqual(["base", "visa", "market", "home"]); expect(s.place).toBe("usa");
  });
});
test("reading hints", () => {
  expect(key("software for British companies")).toEqual({ market: "uk" });
  expect(key("I want to move to Dubai and open a marketing agency")).toEqual({ visa: "yes" });
  expect(key("consulting, no visa needed")).toEqual({ visa: "no" });
  expect(key("I live in Dubai and sell software to clients in London and New York")).toEqual({ home: "United Arab Emirates", market: "many" });
  expect(key("my UAE company sells furniture")).toEqual({}); expect(key("we help people contact us")).toEqual({});
});
test("reading the goal", () => {
  expect(readGoal("we have a company in Dubai and want to expand to the US")).toEqual({ goal: "expand", place: "usa" });
  expect(readGoal("expand internationally")).toEqual({ goal: "expand", place: null }); expect(readGoal("not sure which country is best")).toEqual({ goal: "choose", place: null });
  expect(readGoal("open a café in Ajman")).toEqual({ goal: "start", place: "uae" }); expect(readGoal("I want to start a software company")).toBeNull();
  // A company that already runs: with a market abroad it expands, without one the visitor is asked.
  expect(readGoal("My Dubai company wants American customers")).toEqual({ goal: "expand", place: "usa" }); expect(readGoal("We run a bakery in Sharjah and want to sell in the UK")).toEqual({ goal: "expand", place: "uk" });
  expect(readGoal("My UAE company sells furniture")).toBeNull(); expect(readGoal("We run an online store in Dubai")).toBeNull();
});

/** A market somebody aims at and customers they already have are two facts. Neither may stand in for the other. */
describe("intended market and existing customers", () => {
  const both = (t: string) => { const h = key(t); return [h.customers, h.market]; };
  test("an aim is never read as a customer base", () => {
    for (const t of ["I want to sell to American companies", "software for American clients", "looking for customers in New York", "My company wants American clients", "we want to expand to the US", "I have an idea to sell apps to American shoppers"]) expect([t, ...both(t)]).toEqual([t, undefined, "usa"]);
  });
  test("a stated customer base is never read as an aim", () => {
    for (const t of ["our customers are in the UK", "we have clients in London", "Most of my clients are in London", "we already sell to British shops", "we run an agency with British clients", "my existing customers in the UK"]) expect([t, ...both(t)]).toEqual([t, "uk", undefined]);
  });
  test("both in one sentence stay apart, and the aim decides", () => {
    expect(both("We are a Dubai agency with clients in London and we want to expand to the US")).toEqual(["uk", "usa"]);
    const { s } = walk({ idea: "We have customers in the UK and want to expand to America", goal: "expand", place: "usa" }, { home: "Oman" });
    expect(s.place).toBe("usa"); expect(s.heard).toContain("existing customers in the UK"); expect(s.heard).toContain("wants to sell in the USA"); expect(s.also?.place).toBe("uk");
  });
  test("a market is still asked for when only customers are known", () => {
    const d: Desk = { idea: "We already sell to American clients and want to expand internationally", goal: "expand", place: null, said: {} };
    expect(deskAsks(d).map((q) => q.id)).toEqual(["market", "home"]);
  });
  test("the reasons never claim customers nobody mentioned", () => {
    for (const idea of ["I need a US LLC", "software for American companies", "consulting"]) for (const goal of ["start", "expand", "choose"] as const) for (const market of ["USA", "UK", "zzz"]) {
      const { s } = walk({ idea, goal, place: goal === "choose" ? null : "usa" }, { base: "Nowhere, I work online", visa: "No", market, home: "India" });
      expect(`${s.why} ${s.also?.why ?? ""} ${s.heard.join(" ")}`).not.toMatch(/your customers|existing customers|have customers|spread out|most of/i);
    }
  });
});
test("a home, a passport or a supplier is not a market", () => {
  expect(readGoal("I live in the UK and want to start a consultancy")).toBeNull(); expect(readGoal("I am British and want to open an online store")).toBeNull();
  expect(readGoal("I import phones from the UK to sell in Dubai")).toEqual({ goal: "start", place: "uae" }); expect(readGoal("I'm in Dubai and want a US LLC")).toEqual({ goal: "start", place: "usa" });
});
test("nobody is told they already have a company", () => {
  for (const t of ["I need a US LLC", "I have an idea to sell software in the US", "I want to open my online store in the USA"]) expect([t, readGoal(t)]).toEqual([t, { goal: "start", place: "usa" }]);
  const d: Desk = { idea: "I need a US LLC", goal: "start", place: "usa", said: { home: { text: "India", key: "India" } } };
  expect(deskLines(d, setup(d))[0]).toEqual(["Goal", "Start a company in the USA"]);
});

describe("the note a consultant receives", () => {
  const note = (d: Desk) => Object.fromEntries(deskLines(d, setup(d)));
  test("offices and staff are named only when the visitor answered", () => {
    const asked = note({ idea: "software consulting", goal: "start", place: "uae", said: { visa: { text: "No", key: "no" } } });
    expect(asked["Office, staff or stock"]).toBeUndefined();
    expect(asked["Will work in"]).toBeUndefined();
    const read = note({ idea: "bakery in Dubai", goal: "start", place: "uae", said: { visa: { text: "No", key: "no" } } });
    expect(read["Office, staff or stock"]).toBeUndefined();
    expect(read["Will work in"]).toBe("UAE");
  });
  test("a long description ends at a whole word", () => {
    const d: Desk = { idea: "I live in Dubai and make jewellery, I want to expand to America", goal: "expand", place: "usa", said: {} };
    expect(setup(d).heard[0]).toBe("I live in Dubai and make jewellery, I want to expand to…");
  });
});

describe("Singapore on the homepage", () => {
  test("a Gulf company that expands into Asia is sent to Singapore, without a price", () => {
    const { s } = walk({ idea: "We run a software company in Dubai", goal: "expand", place: null }, { market: "Singapore and Asia", home: "United Arab Emirates" });
    expect(s.place).toBe("singapore"); expect(s.price).not.toMatch(/\d/);
  });
  test("choosing Singapore only asks what is still open", () => {
    const { s } = walk({ idea: "AI tools for companies in Asia", goal: "expand", place: "singapore" }, { home: "Kuwait" });
    expect(s.place).toBe("singapore");
  });
  test("buying from Singapore is not selling there", () => {
    expect(key("I import electronics from Singapore and sell them in Dubai").market).not.toBe("singapore");
  });
});
