// Paying for the US and UK packages from their own pages. Prices and eligibility are decided here, never by the browser.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { PACKAGE } from "@/data/global";
import { orderCheck } from "./global";
import { PublicError, captureLead, clientIp, db, rateLimit, requestOrigin } from "./platform.server";
import { cardsOn, createCheckout, getCheckout, paidOrder, recordPaid } from "./stripe.server";

function fail(e: unknown): never {
  if (e instanceof PublicError) throw new Error(e.message);
  console.error(e);
  throw new Error("The payment page did not open. Nothing was charged. Please try again or message us on WhatsApp.");
}

/** Whether the pages may offer card payment. False until both Stripe secrets are on the Worker. */
export const cardPayments = createServerFn({ method: "GET" }).handler(async () => cardsOn());

const text = (max: number) => z.string().trim().max(max);
const orderZ = z.object({
  country: z.enum(["usa", "uk"]), fullName: text(200).min(2), email: text(320).email(),
  phone: text(40).regex(/^[+\d][\d\s().-]{4,}$/, "Please enter a valid phone number.").optional().or(z.literal("")),
  home: text(80).min(2), state: text(40).default(""), business: text(400).min(2), company: text(120).default(""),
  told: text(3000).default(""), agreed: z.literal(true), utm: z.record(z.string().max(200)).optional(), website: z.string().max(0).optional().or(z.literal("")),
});

export const startPayment = createServerFn({ method: "POST" })
  .inputValidator((d) => orderZ.parse(d))
  .handler(async ({ data: d }) => {
    try {
      if (!cardsOn()) throw new PublicError("Please send your request and we will reply with a payment link.");
      const stop = orderCheck(d);
      if (stop) throw new PublicError(stop);
      await rateLimit("pay_ip", clientIp(), 10, 60);
      const what = PACKAGE[d.country].name, state = d.country === "usa" ? d.state : "";
      const leadId = await captureLead({
        fullName: d.fullName, email: d.email, phone: d.phone || null, country: d.home, source: "checkout", sourcePage: `/${d.country}-company-formation`,
        utm: d.utm, serviceInterest: `${what}${state ? ` (${state})` : ""}`, details: { business: d.business, company: d.company, state, home: d.home },
      });
      await db().from("lead_activities").insert({ lead_id: leadId, kind: "note", body: `Opened the payment page, not paid yet.\nBusiness: ${d.business}\nCompany name: ${d.company || "not given"}${state ? `\nState: ${state}` : ""}\nLives in: ${d.home}${d.told ? `\n\n${d.told}` : ""}` });
      const session = await createCheckout({ country: d.country, leadId, email: d.email, fullName: d.fullName, company: d.company, state, home: d.home }, requestOrigin());
      if (!session.url) throw new Error("Stripe returned no checkout address");
      return { url: session.url };
    } catch (e) { fail(e); }
  });

/** For the page after payment. Only says whether our order is paid, never who paid. */
export const paymentStatus = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.string().regex(/^cs_[A-Za-z0-9_]{10,200}$/) }).parse(d))
  .handler(async ({ data }) => {
    try {
      if (!cardsOn()) return { paid: false, country: null };
      const session = await getCheckout(data.id), country = paidOrder(session);
      // Usually the webhook was first and this does nothing.
      if (country) await recordPaid(session).catch((e) => console.error("[stripe] record on return", e));
      return { paid: !!country, country };
    } catch (e) { console.error(e); return { paid: false, country: null }; }
  });
