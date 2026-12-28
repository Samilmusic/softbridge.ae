import { describe, expect, test } from "bun:test";
import { PACKAGE, PRICE, SOURCES } from "@/data/global";
import { adviseState, asks, planPrice, readCountry, readKind, readOwners, readState, stages, tripLines, ukName, understand, type AskId, type Replies } from "@/lib/global";

/** Answer every question as given; anything not listed is left in the visitor's own unreadable words. */
function walk(country: "usa" | "uk", said: Partial<Record<AskId, string>>) {
  const r: Replies = {}, seen: AskId[] = [];
  for (let q = asks(country, r)[0]; q; q = asks(country, r)[0]) {
    expect(seen).not.toContain(q.id); seen.push(q.id);
    const text = said[q.id] ?? "zzz qqq", known = q.options.find((o) => o.label === text)?.key;
    r[q.id] = { text, key: known ?? understand(q.id, text) };
  }
  return { r, seen, plan: stages(country, r), lines: Object.fromEntries(tripLines({ country, replies: r })) };
}

describe("reading free text", () => {
  test("business", () => { for (const [t, k] of [["I sell handmade bags online", "ecommerce"], ["I make and sell leather bags on the internet", "ecommerce"], ["amazon fba seller", "ecommerce"], ["SaaS for clinics", "health"], ["mobile app development", "software"], ["digital marketing agency", "agency"], ["italian restaurant", "restaurant"], ["crypto exchange", "finance"], ["import and export of spices", "trade"], ["beekeeping", null]] as const) expect([t, readKind(t)]).toEqual([t, k]); });
  test("owners", () => { expect([readOwners("me and my brother, 60/40"), readOwners("only me"), readOwners("my holding in Dubai"), readOwners("not sure")]).toEqual(["many", "one", "company", null]); });
  test("places", () => { expect([readState("Austin, Texas"), readState("west virginia"), readState("Miami"), readState("somewhere warm")]).toEqual(["Texas", "West Virginia", "Florida", null]); expect([readCountry("I live in Dubai"), readCountry("KSA"), readCountry("Oman"), readCountry("the moon")]).toEqual(["United Arab Emirates", "Saudi Arabia", "Oman", null]); });
  test("company name", () => { expect([ukName("acorn studio"), ukName("Acorn Limited"), ukName("Acorn LTD")]).toEqual(["acorn studio Ltd", "Acorn Limited", "Acorn LTD"]); });
});

describe("USA journey", () => {
  test("online business from abroad", () => {
    const { r, seen, plan, lines } = walk("usa", { idea: "Software company", owners: "Just me", home: "United Arab Emirates", place: "Online, from outside the US", state: "Recommend one", pay: "By card on my website" });
    expect(seen).toEqual(["idea", "owners", "home", "place", "state", "pay"]); expect(adviseState(r).state).toBe("Wyoming");
    expect(plan.map((s) => s.id)).toEqual(["idea", "owners", "state", "formation", "ein", "bank"]); expect(lines.Package).toContain("$699"); expect(plan.find((s) => s.id === "bank")!.status).toBe("confirm");
  });
  test("premises decide the state", () => { const w = walk("usa", { idea: "Restaurant", owners: "me and my wife", home: "India", state: "Houston", pay: "cards" }); expect(w.seen).not.toContain("place"); expect(adviseState(w.r).state).toBe("Texas"); });
  test("the package price is only shown for the states it covers", () => {
    const at = (state: string) => planPrice("usa", walk("usa", { idea: "Software company", owners: "Just me", home: "Oman", place: "Online, from outside the US", state }).r);
    expect([at("Recommend one").text, at("Delaware").text, at("Texas").text]).toEqual(["$699", "$699", "On quotation"]); expect(at("Texas").note).toContain("written price for Texas");
    const w = walk("usa", { idea: "Restaurant", owners: "Just me", home: "India", state: "Houston" }); expect(w.lines.Package).toContain("On quotation");
    expect(planPrice("usa", walk("usa", {}).r).note).toContain("Other states are quoted separately");
  });
  test("a warehouse in an unknown state is not guessed", () => { const w = walk("usa", { idea: "online store", owners: "Just me", home: "Oman", place: "In a US warehouse or Amazon", state: "Not decided yet", pay: "Through a marketplace" }); expect(adviseState(w.r)).toMatchObject({ state: null, status: "confirm" }); });
  test("unreadable answers finish the journey and stay open", () => { const w = walk("usa", {}); expect(w.seen).toContain("more"); expect(w.plan.slice(0, 3).every((s) => s.status === "confirm")).toBe(true); expect(w.lines.Business).toBe("zzz qqq"); });
  test("sanctions check comes first", () => { const w = walk("usa", { idea: "Software", owners: "Just me", home: "Iran" }); expect(w.plan[1].status).toBe("confirm"); expect(w.plan[1].text).toContain("Sanctions"); });
});
describe("UK journey", () => {
  test("from idea to registration", () => {
    const w = walk("uk", { idea: "Consulting for companies", owners: "Two or more people", home: "Saudi Arabia", clients: "Businesses in the UK", name: "Northwind" });
    expect(w.seen).toEqual(["idea", "owners", "home", "clients", "name"]); expect(w.plan.map((s) => s.value)).toContain("Northwind Ltd"); expect(w.plan[2]).toMatchObject({ value: "70229", status: "confirm" }); expect(w.lines.Package).toContain("£799");
  });
  test("unknown activity gets no code", () => { const w = walk("uk", { idea: "beekeeping" }); expect(w.plan[2].value).toBe("To be confirmed"); expect(w.lines["SIC code suggested"]).toBeUndefined(); });
});
test("currencies stay apart and promises stay out", () => {
  expect([PRICE.usa.currency, PRICE.uk.currency]).toEqual(["USD", "GBP"]);
  for (const c of ["usa", "uk"] as const) { const t = JSON.stringify(PACKAGE[c]); expect(t).not.toMatch(/guarantee|tax.free|AED/i); expect(t).toMatch(/decides/); }
  for (const s of Object.values(SOURCES)) expect(s.href).toMatch(/^https:\/\/([\w-]+\.)*(gov|gov\.uk|gov\.ae|u\.ae)\//);
});
