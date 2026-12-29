import { describe, expect, test } from "bun:test";
import { advise, chooseAsks, chooseTotal, leaning, readChoice, readPlaces, tripReplies, type Choices, type ChooseId } from "@/lib/choose";
import { LICENCE_FROM, MAINLAND_FROM, VISA_FROM, aed } from "@/data/packages";
import { PRICE, SOURCES } from "@/data/global";

/** Answer every question that comes up; anything not listed is typed as words nobody can read. */
function walk(said: Partial<Record<ChooseId, string>>) {
  const c: Choices = {}, seen: ChooseId[] = [];
  for (let q = chooseAsks(c)[0]; q; q = chooseAsks(c)[0]) {
    expect(seen).not.toContain(q.id); seen.push(q.id);
    const text = said[q.id] ?? "zzz qqq"; c[q.id] = { text, key: q.options.find((o) => o.label === text)?.key ?? readChoice(q.id, text) };
  }
  expect(chooseTotal(c)).toBe(seen.length);
  return { c, seen, a: advise(c) };
}

describe("which country", () => {
  test("premises decide before anything else", () => {
    const { a, seen } = walk({ idea: "Italian restaurant", base: "London", visa: "Yes, I want the visa", home: "India" });
    expect(a.place).toBe("uk"); expect(a.also?.place).toBe("uae"); expect(seen).not.toContain("market");
  });
  test("a wish to live in the UAE leads to the UAE, with the visa price", () => {
    const { a } = walk({ idea: "Software company", base: "Nowhere, I work online", visa: "Yes, I want the visa", home: "Pakistan" });
    expect([a.place, a.price]).toEqual(["uae", `From ${aed(VISA_FROM)}`]);
  });
  test("customers decide when nothing else does", () => {
    const go = (customers: string) => walk({ idea: "I sell handmade bags online", base: "online only", visa: "No", market: customers, home: "India" }).a;
    expect([go("USA").place, go("USA").price]).toEqual(["usa", PRICE.usa.text]); expect([go("mostly British shops").place, go("UK").price]).toEqual(["uk", PRICE.uk.text]); expect([go("Dubai").place, go("Dubai").price]).toEqual(["uae", `From ${aed(LICENCE_FROM)}`]);
  });
  test("customers everywhere: home first, otherwise a suggestion that says it is a matter of preference", () => {
    const go = (home: string) => walk({ idea: "Consulting", base: "Nowhere, I work online", visa: "No", market: "Several countries", home }).a;
    expect(go("United Kingdom").place).toBe("uk"); expect(go("United Arab Emirates").place).toBe("uae");
    expect(go("India").place).toBe("usa"); expect(go("India").also?.place).toBe("uk"); expect(go("India").checks.length).toBeGreaterThan(0);
  });
  test("the US price is shown only for the states it covers", () => {
    expect(walk({ idea: "Coffee shop", base: "Austin, Texas", visa: "No", home: "India" }).a.price).toBe("On quotation");
    expect(walk({ idea: "Coffee shop", base: "Wyoming", visa: "No", home: "India" }).a.price).toBe(PRICE.usa.text);
  });
  test("a shop in the UAE gets the mainland price", () => { expect(walk({ idea: "Restaurant", base: "Dubai", visa: "No", home: "India" }).a.price).toBe(`From ${aed(MAINLAND_FROM)}`); });
  test("regulated work, sanctions and unread words go to a consultant", () => {
    expect(walk({ idea: "crypto exchange", base: "online", visa: "no", market: "USA", home: "Iran" }).a.checks.length).toBe(2);
    expect(walk({}).a.checks.length).toBeGreaterThan(1);
  });
  test("no advice promises a bank account, a visa or no tax", () => {
    for (const base of ["UAE", "USA", "UK", "Nowhere, I work online"]) for (const visa of ["No", "Yes, I want the visa"]) {
      const { a } = walk({ idea: "Consulting", base, visa, market: "USA", home: "India" });
      expect(JSON.stringify(a)).not.toMatch(/guarantee|tax.free|undefined/i); for (const n of a.needs) if (n.source) expect(SOURCES[n.source]).toHaveProperty("checked"); else expect(n.href).toStartWith("/");
    }
  });
});
test("reading places", () => {
  expect(readPlaces("London and New York")).toEqual(["usa", "uk"]); expect(readPlaces("people find us in Berlin")).toEqual([]); expect(readChoice("customers", "Dubai and London")).toBe("many"); expect(readChoice("visa", "no thanks")).toBe("no");
});
test("windows light up while answering, and answers travel on", () => {
  expect(leaning({ idea: { text: "x" }, base: { text: "UK", key: "uk" } })).toBe("uk");
  expect(tripReplies({ idea: { text: "online store" }, home: { text: "India", key: "India" } })).toEqual({ idea: { text: "online store", key: "ecommerce" }, home: { text: "India", key: "India" } });
});

describe("Singapore", () => {
  test("customers in Asia lead there, quoted in writing", () => {
    const { a } = walk({ idea: "Software company", base: "Nowhere, I work online", visa: "No", market: "Singapore and Malaysia", home: "Saudi Arabia" });
    expect(a.place).toBe("singapore"); expect(a.price).toBe("Written quote"); expect(a.price).not.toMatch(/\d/);
  });
});
