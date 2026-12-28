import { afterAll, beforeEach, describe, expect, mock, test } from "bun:test";
import crypto from "crypto";
import { orderCheck } from "@/lib/global";

const rows = new Map<string, Record<string, unknown>>(), updates: unknown[] = [], mails: { to: string; name: string }[] = [], calls: { url: string; body: URLSearchParams }[] = [];
mock.module("@/lib/platform.server", () => ({ db: () => ({ from: () => ({
  insert: async (r: { id: string }) => (rows.has(r.id) ? { error: { code: "23505", message: "duplicate" } } : (rows.set(r.id, r), { error: null })),
  update: (u: unknown) => ({ eq: async () => { updates.push(u); return { error: null }; } }),
}) }) }));
mock.module("@/lib/email/send.server", () => ({ sendEmail: async (to: string, t: { name: string }) => { mails.push({ to, name: t.name }); } }));
process.env.STRIPE_SECRET_KEY = "sk_test_x"; process.env.STRIPE_WEBHOOK_SECRET = "whsec_x";
const realFetch = globalThis.fetch;
let listed: unknown[] = [];
globalThis.fetch = (async (url: string, init: RequestInit) => {
  if (url.includes("status=complete")) return Response.json({ data: listed, has_more: false });
  calls.push({ url, body: new URLSearchParams(String(init.body)) }); return Response.json({ id: "cs_test_1", url: "https://checkout.stripe.com/c/1" }); }) as unknown as typeof fetch;
const { createCheckout, findMissedPayments, paidOrder, recordPaid, validSignature, cardsOn } = await import("@/lib/stripe.server");
afterAll(() => { globalThis.fetch = realFetch; delete process.env.STRIPE_SECRET_KEY; delete process.env.STRIPE_WEBHOOK_SECRET; });
beforeEach(() => { rows.clear(); updates.length = mails.length = calls.length = 0; });

const session = { id: "cs_test_1", url: null, status: "complete", payment_status: "paid", amount_total: 69900, currency: "usd", customer_details: { email: "a@b.co" }, metadata: { order: "formation-package", country: "usa", lead_id: "l1", name: "Ana", state: "Wyoming" } };
const sign = (body: string, t: number, secret = "whsec_x") => `t=${t},v1=${crypto.createHmac("sha256", secret).update(`${t}.${body}`).digest("hex")}`;

describe("card payment", () => {
  test("the price comes from the site's own data, in the country's currency", async () => {
    const o = { leadId: "l1", email: "a@b.co", fullName: "Ana", company: "", home: "Oman" };
    await createCheckout({ ...o, country: "usa", state: "Wyoming" }, "https://softbridge.ae"); await createCheckout({ ...o, country: "uk", state: "" }, "https://softbridge.ae");
    const line = (i: number, k: string) => calls[i].body.get(`line_items[0][price_data][${k}]`);
    expect([line(0, "unit_amount"), line(0, "currency"), line(1, "unit_amount"), line(1, "currency")]).toEqual(["69900", "usd", "79900", "gbp"]);
    expect(calls[0].body.get("metadata[state]")).toBe("Wyoming"); expect(calls[0].body.get("success_url")).toContain("{CHECKOUT_SESSION_ID}");
  });
  test("only a fresh, correctly signed event is accepted", () => {
    const now = 1_800_000_000, body = '{"a":1}';
    const ok = (h: string | null, b = body) => validSignature(b, h, "whsec_x", now * 1000);
    expect([ok(sign(body, now)), ok(sign(body, now), '{"a":2}'), ok(sign(body, now, "other")), ok(sign(body, now - 301)), ok(null), ok("t=1"), ok("v1=abc")]).toEqual([true, false, false, false, false, false, false]);
  });
  test("other payments in the same Stripe account are ignored", () => {
    expect(paidOrder(session)).toBe("usa");
    expect([paidOrder({ ...session, metadata: {} }), paidOrder({ ...session, payment_status: "unpaid" }), paidOrder({ ...session, currency: "aed" })]).toEqual([null, null, null]);
  });
  test("a repeated event records and emails once", async () => {
    expect([await recordPaid(session), await recordPaid(session)]).toEqual([true, false]);
    expect(rows.size).toBe(1); expect([...rows.keys()][0]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(updates).toHaveLength(1); expect(mails.map((m) => m.name)).toEqual(["internal_lead_notice", "order_paid"]);
  });
  test("a payment the webhook missed is found once, and nothing else is touched", async () => {
    listed = [session, { ...session, id: "cs_other", metadata: {} }];
    expect([await findMissedPayments(), await findMissedPayments()]).toEqual([1, 0]); expect(rows.size).toBe(1); expect(mails).toHaveLength(2);
    listed = [session]; rows.clear(); await recordPaid(session); expect(await findMissedPayments()).toBe(0);
  });
  test("nothing is offered until both secrets are set", () => { expect(cardsOn()).toBe(true); delete process.env.STRIPE_WEBHOOK_SECRET; expect(cardsOn()).toBe(false); process.env.STRIPE_WEBHOOK_SECRET = "whsec_x"; });
});
test("cases that need a person first cannot pay", () => {
  const o = { country: "usa" as const, home: "Oman", state: "Wyoming", business: "online clothing store" };
  expect(orderCheck(o)).toBeNull(); expect(orderCheck({ ...o, country: "uk", state: "" })).toBeNull();
  expect(orderCheck({ ...o, state: "Texas" })).toContain("other states"); expect(orderCheck({ ...o, home: "Iran" })).toContain("country of residence"); expect(orderCheck({ ...o, home: "Another country" })).toContain("question first"); expect(orderCheck({ ...o, business: "crypto exchange" })).toContain("licence");
});
