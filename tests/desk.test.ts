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
    for (const [market, place] of [["USA", "usa"], ["UK", "uk"], ["Both, or other countries", "usa"]] as const) {
      const { s, seen } = walk({ idea: "We run an online store in Dubai", goal: "expand", place: null }, { customers: market, home: "United Arab Emirates" });
      expect(seen).toEqual(["customers", "home"]); expect(s.place).toBe(place); expect(s.price).toBe(PRICE[place].text);
    }
  });
  test("a chosen country only needs the owner's home", () => {
    const { s, seen } = walk({ idea: "Consulting for companies", goal: "expand", place: "uk" }, { home: "Oman" });
    expect(seen).toEqual(["home"]); expect(s.place).toBe("uk"); expect(s.price).toBe(PRICE.uk.text);
  });
  test("what the sentence says is not asked again", () => {
    const { s, seen } = walk({ idea: "I sell handmade bags online to American customers and I live in Kuwait", goal: "expand", place: null });
    expect(seen).toEqual([]); expect(s.place).toBe("usa"); expect(s.heard).toEqual(["Online store", "customers in the USA", "owner lives in Kuwait"]);
  });
  test("premises decide, also against the goal", () => {
    const { s } = walk({ idea: "I want to open a restaurant in London", goal: "start", place: "uae" }, { visa: "No" });
    expect(s.place).toBe("uk"); expect(s.also?.place).toBe("uae");
    expect(walk({ idea: "Coffee shop", goal: "expand", place: "usa" }, { base: "Premises in the USA", home: "Qatar" }).s.price).toBe("On quotation");
    const shop = walk({ idea: "My Dubai store sells furniture", goal: "expand", place: null }, { base: "Online, no premises there", customers: "USA", home: "Kuwait" }); expect(shop.seen).toEqual(["base", "customers", "home"]); expect(shop.s.price).toBe(PRICE.usa.text);
    expect(walk({ idea: "My furniture shop", goal: "expand", place: "uk" }, { base: "Online, no premises there", home: "Oman" }).s.place).toBe("uk");
    expect(walk({ idea: "Open a restaurant in Dubai", goal: "start", place: "uae" }, { visa: "No" }).s.price).toBe(`From ${aed(MAINLAND_FROM)}`);
  });
  test("regulated work and sanctions go to a person", () => {
    const uae = walk({ idea: "crypto exchange", goal: "start", place: "uae" }, { visa: "No" }).s; expect(uae.price).toBe("Quoted in writing"); expect(uae.checks.join(" ")).toContain("regulator");
    expect(walk({ idea: "Software", goal: "expand", place: "usa" }, { home: "Iran" }).s.checks.join(" ")).toContain("Sanctions");
  });
  test("help me choose asks the full set", () => {
    const { s, seen } = walk({ idea: "Consulting", goal: "choose", place: null }, { base: "Nowhere, I work online", visa: "No", customers: "USA", home: "India" });
    expect(seen).toEqual(["base", "visa", "customers", "home"]); expect(s.place).toBe("usa");
  });
});
test("reading hints", () => {
  expect(key("software for British companies")).toEqual({ customers: "uk" });
  expect(key("I want to move to Dubai and open a marketing agency")).toEqual({ visa: "yes" });
  expect(key("consulting, no visa needed")).toEqual({ visa: "no" });
  expect(key("I live in Dubai and sell software to clients in London and New York")).toEqual({ home: "United Arab Emirates", customers: "many" });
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
