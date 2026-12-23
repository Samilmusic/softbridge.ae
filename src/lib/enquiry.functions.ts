// Public lead capture + public pricing + calculator submissions.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { LANG_CODES } from "./slots";
import { PublicError, rateLimit, clientIp, captureLead, db, requestOrigin } from "./platform.server";
import { sendEmail } from "./email/send.server";
import { ADMIN_NOTIFY_EMAIL } from "./email/notify";
import { recommend, calcInputZ, priceShortlist, type PublicPricingItem } from "./calculator";

function fail(e: unknown): never {
  if (e instanceof PublicError) throw new Error(e.message);
  console.error(e);
  throw new Error("Something went wrong on our side. Please try again or contact us on WhatsApp.");
}

const contactZ = z
  .object({
    fullName: z.string().trim().min(2).max(200),
    email: z.string().trim().email().max(320).optional().or(z.literal("")),
    phone: z.string().trim().max(40).regex(/^[+\d][\d\s().-]{4,}$/, "Enter a valid phone number").optional().or(z.literal("")),
    interest: z.string().trim().max(160).optional().or(z.literal("")),
    message: z.string().trim().max(4000).optional().or(z.literal("")),
    kind: z.enum(["contact", "quote", "demo_request", "callback"]).default("contact"),
    language: z.enum(LANG_CODES).optional(),
    sourcePage: z.string().trim().max(200).optional(),
    utm: z.record(z.string().max(200)).optional(),
    website: z.string().max(0).optional().or(z.literal("")),
  })
  .refine((d) => !!d.email || !!d.phone, { message: "Please give an email address or a phone number." });

async function notifyLead(source: string, name: string, email: string | undefined, phone: string | undefined, interest: string | undefined, lines: string[]) {
  try {
    await sendEmail(ADMIN_NOTIFY_EMAIL, {
      name: "internal_lead_notice",
      subject: `[Lead · ${source}] ${name}${interest ? ` · ${interest}` : ""}`,
      props: { source, name, email, phone, interest, lines, adminUrl: `${requestOrigin()}/admin/crm` },
    });
  } catch (e) { console.error("lead notice failed", e); }
}

export const submitEnquiry = createServerFn({ method: "POST" })
  .inputValidator((d) => contactZ.parse(d))
  .handler(async ({ data }) => {
    try {
      await rateLimit("enquiry_ip", clientIp(), 8, 60);
      const leadId = await captureLead({
        fullName: data.fullName, email: data.email || null, phone: data.phone || null, language: data.language,
        source: data.kind, sourcePage: data.sourcePage, utm: data.utm, serviceInterest: data.interest || null,
        details: { message: data.message || null },
      });
      if (data.message) await db().from("lead_activities").insert({ lead_id: leadId, kind: "note", body: `Customer message: ${data.message}` });
      await notifyLead(data.kind, data.fullName, data.email || undefined, data.phone || undefined, data.interest || undefined, data.message ? [data.message] : []);
      return { ok: true };
    } catch (e) { fail(e); }
  });

const PUBLIC_PRICE_COLS = "id, jurisdiction_slug, label, category, amount_aed, unit, applies_when, vat_applicable, recurring_annually, source_url, verified_on, sort";

async function loadPublicPricing(): Promise<PublicPricingItem[]> {
  const today = new Date().toISOString().slice(0, 10);
  const { data, error } = await db()
    .from("pricing_items").select(PUBLIC_PRICE_COLS)
    .eq("active", true).not("verified_on", "is", null)
    .or(`valid_until.is.null,valid_until.gte.${today}`)
    .order("sort");
  if (error) throw new Error(error.message);
  return (data ?? []) as PublicPricingItem[];
}

/** Everything the public pricing page may show: only verified fees, published packages and approved payment plans. */
export const getPublicPricing = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const [items, pk, pl] = await Promise.all([
      loadPublicPricing(),
      db().from("service_packages").select("slug, name, audience, summary, price_aed, price_prefix, billing, inclusions, exclusions, sort").eq("active", true).order("sort"),
      db().from("payment_plans").select("name, description, deposit_percent, installments, interval_days, min_order_aed, applies_to, eligibility, sort").eq("active", true).eq("approved", true).order("sort"),
    ]);
    return { items, packages: pk.data ?? [], plans: pl.data ?? [] };
  } catch (e) { fail(e); }
});

/** Run the calculator on the server so the recommendation and any prices come from one source of truth. */
export const runCalculator = createServerFn({ method: "POST" })
  .inputValidator((d) => calcInputZ.parse(d))
  .handler(async ({ data }) => {
    try {
      const rec = recommend(data);
      const items = await loadPublicPricing();
      return { ...rec, shortlist: priceShortlist(rec.shortlist, items, data) };
    } catch (e) { fail(e); }
  });

const saveZ = z.object({
  input: calcInputZ,
  fullName: z.string().trim().min(2).max(200),
  email: z.string().trim().email().max(320),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  wantsCustomQuote: z.boolean().default(false),
  sourcePage: z.string().trim().max(200).optional(),
  utm: z.record(z.string().max(200)).optional(),
  website: z.string().max(0).optional().or(z.literal("")),
});

export const saveCalculation = createServerFn({ method: "POST" })
  .inputValidator((d) => saveZ.parse(d))
  .handler(async ({ data }) => {
    try {
      await rateLimit("calc_ip", clientIp(), 8, 60);
      const rec = recommend(data.input);
      const items = await loadPublicPricing();
      const result = { ...rec, shortlist: priceShortlist(rec.shortlist, items, data.input) };
      const top = result.shortlist[0];
      const leadId = await captureLead({
        fullName: data.fullName, email: data.email, phone: data.phone || null,
        source: data.wantsCustomQuote ? "calculator_quote" : "calculator", sourcePage: data.sourcePage, utm: data.utm,
        serviceInterest: top ? `${top.name} (${result.route})` : result.route,
        details: { calculator: data.input },
      });
      const { data: row, error } = await db().from("calculator_submissions").insert({ lead_id: leadId, input: data.input, result }).select("reference").single();
      if (error) throw new Error(error.message);
      await notifyLead(data.wantsCustomQuote ? "calculator — custom quote requested" : "calculator", data.fullName, data.email, data.phone || undefined, top?.name, [
        `Reference ${row.reference}`,
        `In their words: ${data.input.activityText || "not given"}`,
        `Activity: ${data.input.activity}${data.input.detail ? ` (${data.input.detail})` : ""}`,
        `Customers: ${data.input.market}${data.input.zone ? ` · Named free zone: ${data.input.zone}` : ""}`,
        ...(data.input.operations ? [data.input.operations] : []),
        `Visas: ${data.input.visas} · Shareholders: ${data.input.shareholders} · Office: ${data.input.office}`,
        `Preference: ${data.input.structure} · Emirate: ${data.input.emirate}`,
      ]);
      return { reference: row.reference as string, result };
    } catch (e) { fail(e); }
  });
