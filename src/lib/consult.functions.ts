// Public consultation booking API (no login). Every handler validates input,
// is rate limited, and returns only what the customer is entitled to see.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { PublicError, rateLimit, clientIp, captureLead, db } from "./platform.server";
import { computeSlots, dubaiDateOf, addDays, LANG_CODES, type Lang } from "./slots";
import { loadSettings, loadAvailabilityData, createAppointment, findByToken, rescheduleAppointment, cancelAppointment, LANG_LABEL, PROVIDER_LABEL } from "./consult.server";
import { googleConfigured } from "./meeting.server";

const modeZ = z.enum(["in_person", "online"]);
const langZ = z.enum(LANG_CODES);
const dateZ = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

function fail(e: unknown): never {
  if (e instanceof PublicError) throw new Error(e.message);
  console.error(e);
  throw new Error("Something went wrong on our side. Please try again or contact us on WhatsApp.");
}

/** Booking configuration + which consultants exist for a mode/language. */
export const getBookingOptions = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const settings = await loadSettings();
    const today = dubaiDateOf(new Date());
    const { consultants } = await loadAvailabilityData(today, today);
    return {
      slotMinutes: settings.slot_minutes,
      maxDaysAhead: settings.max_days_ahead,
      inPersonFrom: settings.in_person_from,
      onlineProviders: settings.online_providers.map((p) => ({ id: p, label: PROVIDER_LABEL[p] ?? p })),
      // True only when a provider that can generate links automatically is configured.
      autoMeetingLinks: googleConfigured() && settings.online_providers.includes("google_meet"),
      today,
      consultants: consultants.map((c) => ({ id: c.id, name: c.full_name, title: c.title, languages: c.languages, modes: c.modes })),
    };
  } catch (e) { fail(e); }
});

const availabilityZ = z.object({
  from: dateZ,
  days: z.number().int().min(1).max(42),
  mode: modeZ,
  language: langZ,
  consultantId: z.string().uuid().optional(),
  token: z.string().max(80).optional(), // when rescheduling, the current slot stays selectable
});

/** Open slots per Dubai date. Consultant identities are not exposed per slot. */
export const getAvailability = createServerFn({ method: "POST" })
  .inputValidator((d) => availabilityZ.parse(d))
  .handler(async ({ data }) => {
    try {
      const settings = await loadSettings();
      const to = addDays(data.from, data.days - 1);
      const d = await loadAvailabilityData(data.from, to);
      let ignore: { consultant_id: string; starts_at: string } | undefined;
      if (data.token) {
        const appt = await findByToken(data.token);
        if (appt) ignore = { consultant_id: appt.consultant_id, starts_at: appt.starts_at };
      }
      const now = new Date();
      const out: Record<string, { start: string; end: string }[]> = {};
      for (let i = 0; i < data.days; i++) {
        const date = addDays(data.from, i);
        const slots = computeSlots(
          { date, mode: data.mode, language: data.language, consultantId: data.consultantId, now, ignoreAppointment: ignore },
          settings, d.consultants, d.hours, d.appointments, d.blocked,
        );
        if (slots.length) out[date] = slots.map((s) => ({ start: s.start, end: s.end }));
      }
      return { days: out };
    } catch (e) { fail(e); }
  });

const bookZ = z.object({
  start: z.string().datetime(),
  mode: modeZ,
  provider: z.enum(["google_meet", "zoom", "teams"]).optional(),
  language: langZ,
  consultantId: z.string().uuid().optional(),
  service: z.string().trim().min(1).max(160),
  fullName: z.string().trim().min(2).max(200),
  email: z.string().trim().email().max(320),
  phone: z.string().trim().min(5).max(40).regex(/^[+\d][\d\s().-]+$/, "Enter a valid phone number"),
  requirements: z.string().trim().max(4000).optional().or(z.literal("")),
  timezone: z.string().trim().max(64).optional(),
  sourcePage: z.string().trim().max(200).optional(),
  utm: z.record(z.string().max(200)).optional(),
  website: z.string().max(0).optional().or(z.literal("")), // honeypot: real visitors leave this empty
});

export const bookConsultation = createServerFn({ method: "POST" })
  .inputValidator((d) => bookZ.parse(d))
  .handler(async ({ data }) => {
    try {
      await rateLimit("booking_ip", clientIp(), 6, 60);
      await rateLimit("booking_email", data.email.toLowerCase(), 3, 60 * 24);

      // One person may not hold more than two upcoming consultations.
      const { count } = await db().from("appointments").select("id", { count: "exact", head: true })
        .ilike("email", data.email).eq("status", "confirmed").gt("starts_at", new Date().toISOString());
      if ((count ?? 0) >= 2) throw new PublicError("You already have upcoming consultations booked. Use the link in your confirmation email to change them.");

      const leadId = await captureLead({
        fullName: data.fullName, email: data.email, phone: data.phone, language: data.language,
        source: "booking", sourcePage: data.sourcePage, utm: data.utm, serviceInterest: data.service,
        details: { mode: data.mode, requirements: data.requirements || null, timezone: data.timezone || null },
        status: "consultation_booked",
      });

      const { appointment: a, consultantName, manageUrl, emailSent } = await createAppointment({
        startIso: data.start, mode: data.mode, provider: data.provider, language: data.language,
        consultantId: data.consultantId, service: data.service, fullName: data.fullName, email: data.email,
        phone: data.phone, requirements: data.requirements || undefined, customerTimezone: data.timezone, leadId,
      });

      return {
        reference: a.reference as string,
        start: a.starts_at as string,
        end: a.ends_at as string,
        mode: a.mode as "in_person" | "online",
        provider: a.provider ? PROVIDER_LABEL[a.provider] : null,
        meetingUrl: (a.meeting_url as string | null) ?? null,
        consultantName,
        language: LANG_LABEL[a.language],
        manageUrl,
        emailSent,
      };
    } catch (e) { fail(e); }
  });

function publicView(a: Record<string, any>, consultantName: string | null) {
  return {
    reference: a.reference as string,
    status: a.status as string,
    start: a.starts_at as string,
    end: a.ends_at as string,
    mode: a.mode as "in_person" | "online",
    provider: a.provider ? PROVIDER_LABEL[a.provider] : null,
    meetingUrl: (a.meeting_url as string | null) ?? null,
    language: a.language as Lang,
    languageLabel: LANG_LABEL[a.language],
    service: (a.service as string | null) ?? null,
    firstName: String(a.full_name).split(" ")[0],
    consultantName,
  };
}

const tokenZ = z.object({ token: z.string().min(20).max(80) });

export const getManagedBooking = createServerFn({ method: "POST" })
  .inputValidator((d) => tokenZ.parse(d))
  .handler(async ({ data }) => {
    try {
      await rateLimit("manage_ip", clientIp(), 40, 60);
      const a = await findByToken(data.token);
      if (!a) return { booking: null };
      const { data: c } = await db().from("consultants").select("full_name").eq("id", a.consultant_id).maybeSingle();
      return { booking: publicView(a, c?.full_name ?? null) };
    } catch (e) { fail(e); }
  });

export const rescheduleBooking = createServerFn({ method: "POST" })
  .inputValidator((d) => tokenZ.extend({ start: z.string().datetime() }).parse(d))
  .handler(async ({ data }) => {
    try {
      await rateLimit("manage_ip", clientIp(), 40, 60);
      const a = await findByToken(data.token);
      if (!a) throw new PublicError("This link is not valid.");
      const { requestOrigin } = await import("./platform.server");
      const updated = await rescheduleAppointment(a, data.start, "customer", null, `${requestOrigin()}/booking/manage?token=${data.token}`);
      const { data: c } = await db().from("consultants").select("full_name").eq("id", updated.consultant_id).maybeSingle();
      return { booking: publicView(updated, c?.full_name ?? null) };
    } catch (e) { fail(e); }
  });

export const cancelBooking = createServerFn({ method: "POST" })
  .inputValidator((d) => tokenZ.extend({ reason: z.string().trim().max(500).optional() }).parse(d))
  .handler(async ({ data }) => {
    try {
      await rateLimit("manage_ip", clientIp(), 40, 60);
      const a = await findByToken(data.token);
      if (!a) throw new PublicError("This link is not valid.");
      const updated = await cancelAppointment(a, "customer", data.reason);
      return { booking: publicView(updated, null) };
    } catch (e) { fail(e); }
  });

