// Card payment for the US and UK packages through Stripe Checkout. The customer pays on Stripe's own page; no card number
// reaches this site. Two secrets on the Worker switch it on: STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET.
import crypto from "crypto";
import { PACKAGE, PRICE, type CountryId } from "@/data/global";
import { getRuntimeEnv } from "./config.server";
import { ADMIN_NOTIFY_EMAIL } from "./email/notify";
import { sendEmail } from "./email/send.server";
import { db } from "./platform.server";
import { SITE } from "./site";

/** Marks our own sessions: the same Stripe account also takes payment links that this code must ignore. */
const ORDER = "formation-package";
const key = () => getRuntimeEnv("STRIPE_SECRET_KEY");
const webhookSecret = () => getRuntimeEnv("STRIPE_WEBHOOK_SECRET");
/** Both secrets are needed: without the webhook a paid order could go unnoticed. */
export const cardsOn = () => !!key() && !!webhookSecret();

export interface CheckoutSession {
  id: string; url: string | null; status: string | null; payment_status: string; amount_total: number | null; currency: string | null;
  customer_details?: { email?: string | null; name?: string | null } | null; metadata?: Record<string, string> | null;
}

async function stripe<T>(path: string, form?: Record<string, string>): Promise<T> {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: form ? "POST" : "GET",
    headers: { authorization: `Bearer ${key()}`, ...(form ? { "content-type": "application/x-www-form-urlencoded" } : {}) },
    body: form ? new URLSearchParams(form).toString() : undefined,
  });
  const body = (await res.json().catch(() => ({}))) as T & { error?: { message?: string; code?: string } };
  if (!res.ok) throw new Error(`Stripe ${res.status}: ${body.error?.code ?? ""} ${body.error?.message ?? ""}`);
  return body;
}

export interface Order { country: CountryId; leadId: string; email: string; fullName: string; company: string; state: string; home: string }

export function createCheckout(o: Order, origin: string) {
  const back = `${origin}/${o.country}-company-formation`, price = PRICE[o.country];
  const meta: Record<string, string> = { order: ORDER, country: o.country, lead_id: o.leadId, name: o.fullName, company: o.company, state: o.state, home: o.home };
  const form: Record<string, string> = {
    mode: "payment", customer_email: o.email, client_reference_id: o.leadId,
    success_url: `${origin}/payment-received?session_id={CHECKOUT_SESSION_ID}`, cancel_url: `${back}#quote`,
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": price.currency.toLowerCase(),
    "line_items[0][price_data][unit_amount]": String(price.amount * 100),
    "line_items[0][price_data][product_data][name]": `${PACKAGE[o.country].name}${o.state ? ` (${o.state})` : ""}`,
    "line_items[0][price_data][product_data][description]": PACKAGE[o.country].items.map((i) => i.t).join(", ").slice(0, 500),
  };
  for (const [k, v] of Object.entries(meta)) if (v) { form[`metadata[${k}]`] = v.slice(0, 500); form[`payment_intent_data[metadata][${k}]`] = v.slice(0, 500); }
  return stripe<CheckoutSession>("checkout/sessions", form);
}
export const getCheckout = (id: string) => stripe<CheckoutSession>(`checkout/sessions/${encodeURIComponent(id)}`);

/** Checks the Stripe-Signature header: HMAC-SHA256 of "timestamp.body", at most five minutes old. */
export function validSignature(body: string, header: string | null, secret = webhookSecret(), now = Date.now()): boolean {
  if (!header || !secret) return false;
  const parts = header.split(",").map((x) => x.trim().split("=") as [string, string]), t = parts.find(([k]) => k === "t")?.[1];
  if (!t || !/^\d+$/.test(t) || Math.abs(now / 1000 - Number(t)) > 300) return false;
  const want = Buffer.from(crypto.createHmac("sha256", secret).update(`${t}.${body}`).digest("hex"));
  return parts.some(([k, v]) => { const got = Buffer.from(v ?? ""); return k === "v1" && got.length === want.length && crypto.timingSafeEqual(got, want); });
}

/** The country of a session that is ours and fully paid at our price. */
export function paidOrder(s: CheckoutSession): CountryId | null {
  const c = s.metadata?.country as CountryId | undefined;
  if (s.metadata?.order !== ORDER || (c !== "usa" && c !== "uk") || s.payment_status !== "paid") return null;
  return s.currency?.toUpperCase() === PRICE[c].currency ? c : null;
}

/** One fixed id for each session, so Stripe repeating an event never records or emails twice. */
const activityId = (session: string) => crypto.createHash("sha256").update(`stripe:${session}`).digest("hex").replace(/^(.{8})(.{4}).(.{3}).(.{3})(.{12}).*$/, "$1-$2-4$3-8$4-$5");

/** Notes the payment on the lead, then tells the office and the customer. Safe to call more than once. */
export async function recordPaid(s: CheckoutSession): Promise<boolean> {
  const c = paidOrder(s), lead = s.metadata?.lead_id;
  if (!c || !lead) return false;
  const m = s.metadata!, amount = `${c === "usa" ? "$" : "£"}${((s.amount_total ?? 0) / 100).toFixed(2)}`, what = `${PACKAGE[c].name}${m.state ? ` (${m.state})` : ""}`;
  const { error } = await db().from("lead_activities").insert({ id: activityId(s.id), lead_id: lead, kind: "system", body: `PAID ${amount} by card for ${what}. Stripe session ${s.id}` });
  if (error) { if (error.code === "23505") return false; throw new Error(error.message); }
  const { error: e2 } = await db().from("leads").update({ status: "won", won_at: new Date().toISOString() }).eq("id", lead);
  if (e2) console.error("[stripe] lead status", e2.message);
  const name = m.name || s.customer_details?.name || "Customer", email = s.customer_details?.email || undefined;
  const sent = await Promise.allSettled([
    sendEmail(ADMIN_NOTIFY_EMAIL, { name: "internal_lead_notice", subject: `[PAID ${amount}] ${name} · ${what}`, props: { source: "Paid online by card", name, email, interest: what, lines: [`Amount: ${amount}`, m.company ? `Company: ${m.company}` : "", m.home ? `Lives in: ${m.home}` : "", `Stripe session: ${s.id}`].filter(Boolean), adminUrl: `${SITE.website}/admin/crm` } }),
    ...(email ? [sendEmail(email, { name: "order_paid", subject: `Payment received: ${what}`, props: { name, what, amount, country: c, company: m.company || undefined } })] : []),
  ]);
  for (const r of sent) if (r.status === "rejected") console.error("[stripe] email failed", r.reason);
  return true;
}

/** Safety net, run every 15 minutes: finds orders paid in the last two days that the webhook did not report. */
export async function findMissedPayments(now = Date.now()): Promise<number> {
  if (!cardsOn()) return 0;
  const since = Math.floor(now / 1000) - 2 * 86_400;
  let found = 0, after = "";
  for (let page = 0; page < 10; page++) {
    const list = await stripe<{ data: CheckoutSession[]; has_more: boolean }>(`checkout/sessions?limit=100&status=complete&created[gte]=${since}${after ? `&starting_after=${after}` : ""}`);
    for (const s of list.data) {
      try { if (await recordPaid(s)) found++; } catch (e) { console.error("[stripe] could not record", s.id, e); }
    }
    if (!list.has_more || !list.data.length) break;
    after = list.data[list.data.length - 1].id;
  }
  return found;
}
