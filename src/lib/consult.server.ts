// Server-only core of the consultation booking system (shared by public and admin functions).
import { db, PublicError, sha256, newToken, requestOrigin } from "./platform.server";
import { computeSlots, dubaiInstant, addDays, formatDubaiLong, formatInZone, type Settings, type ConsultantRow, type HoursRow, type BusyRow, type Mode, type Lang, type Slot } from "./slots";
import { sendEmail } from "./email/send.server";
import { ADMIN_NOTIFY_EMAIL } from "./email/notify";
import { syncCalendarEvent, deleteCalendarEvent } from "./meeting.server";
import { OFFICE } from "./site";

export const LANG_LABEL: Record<string, string> = { en: "English", fil: "Filipino", ur: "Urdu", ar: "Arabic", fa: "Persian (Farsi)" };
export const PROVIDER_LABEL: Record<string, string> = { google_meet: "Google Meet", zoom: "Zoom", teams: "Microsoft Teams" };

export async function loadSettings(): Promise<Settings> {
  const { data, error } = await db().from("booking_settings").select("*").limit(1).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Booking settings missing");
  return data as Settings;
}

export async function loadAvailabilityData(fromDate: string, toDate: string) {
  const from = dubaiInstant(fromDate, 0).toISOString();
  const to = dubaiInstant(addDays(toDate, 1), 0).toISOString();
  const [c, h, a, b] = await Promise.all([
    db().from("consultants").select("id, full_name, title, languages, modes, active").eq("active", true),
    db().from("consultant_hours").select("consultant_id, weekday, start_time, end_time"),
    db().from("appointments").select("consultant_id, starts_at, ends_at").eq("status", "confirmed").lt("starts_at", to).gt("ends_at", from),
    db().from("blocked_periods").select("consultant_id, starts_at, ends_at").lt("starts_at", to).gt("ends_at", from),
  ]);
  for (const r of [c, h, a, b]) if (r.error) throw new Error(r.error.message);
  return {
    consultants: (c.data ?? []) as (ConsultantRow & { title: string | null })[],
    hours: (h.data ?? []) as HoursRow[],
    appointments: (a.data ?? []) as BusyRow[],
    blocked: (b.data ?? []) as BusyRow[],
  };
}

export async function slotsForDate(q: { date: string; mode: Mode; language: Lang; consultantId?: string; ignore?: { consultant_id: string; starts_at: string } }): Promise<Slot[]> {
  const settings = await loadSettings();
  const d = await loadAvailabilityData(q.date, q.date);
  return computeSlots(
    { date: q.date, mode: q.mode, language: q.language, consultantId: q.consultantId, now: new Date(), ignoreAppointment: q.ignore },
    settings, d.consultants, d.hours, d.appointments, d.blocked,
  );
}

export interface CreateInput {
  startIso: string;
  mode: Mode;
  provider?: string | null;
  language: Lang;
  consultantId?: string;
  service?: string;
  fullName: string;
  email: string;
  phone: string;
  requirements?: string;
  customerTimezone?: string;
  leadId?: string | null;
  createdBy?: string | null;
  /** Staff may book inside the minimum-notice window; double booking is still impossible. */
  staffOverride?: boolean;
}

function isOverlapError(err: { code?: string; message?: string } | null) {
  return !!err && (err.code === "23P01" || /appointments_no_overlap/.test(err.message ?? ""));
}

export async function createAppointment(input: CreateInput) {
  const settings = await loadSettings();
  const start = new Date(input.startIso);
  if (Number.isNaN(start.getTime())) throw new PublicError("Invalid time.");
  const date = new Date(start.getTime() + 240 * 60_000).toISOString().slice(0, 10);

  if (input.mode === "online") {
    const provider = input.provider || settings.online_providers[0];
    if (!provider || !settings.online_providers.includes(provider)) throw new PublicError("That meeting provider is not available.");
    input.provider = provider;
  } else {
    input.provider = null;
  }

  const d = await loadAvailabilityData(date, date);
  const effective = input.staffOverride ? { ...settings, min_notice_hours: 0 } : settings;
  const slots = computeSlots(
    { date, mode: input.mode, language: input.language, consultantId: input.consultantId, now: new Date() },
    effective, d.consultants, d.hours, d.appointments, d.blocked,
  );
  const slot = slots.find((s) => new Date(s.start).getTime() === start.getTime());
  if (!slot) throw new PublicError("That time is no longer available. Please choose another slot.");

  const token = newToken();
  const end = new Date(slot.end);
  let row: Record<string, any> | null = null;
  // Try each free consultant; the exclusion constraint is the final arbiter under concurrency.
  for (const consultantId of slot.consultantIds) {
    const { data, error } = await db()
      .from("appointments")
      .insert({
        consultant_id: consultantId,
        lead_id: input.leadId ?? null,
        starts_at: start.toISOString(),
        ends_at: end.toISOString(),
        mode: input.mode,
        provider: input.provider,
        language: input.language,
        service: input.service || null,
        full_name: input.fullName,
        email: input.email.toLowerCase(),
        phone: input.phone,
        requirements: input.requirements || null,
        customer_timezone: input.customerTimezone || null,
        manage_token_hash: sha256(token),
        created_by: input.createdBy ?? null,
      })
      .select("*")
      .single();
    if (!error) { row = data; break; }
    if (!isOverlapError(error)) throw new Error(error.message);
  }
  if (!row) throw new PublicError("That time was just taken. Please choose another slot.");

  const consultant = d.consultants.find((c) => c.id === row!.consultant_id);
  const { data: cFull } = await db().from("consultants").select("email").eq("id", row.consultant_id).maybeSingle();

  const cal = await syncCalendarEvent({
    reference: row.reference,
    startIso: row.starts_at,
    endIso: row.ends_at,
    mode: row.mode,
    provider: row.provider,
    customerName: row.full_name,
    customerEmail: row.email,
    consultantEmail: cFull?.email,
    location: OFFICE.full,
    description: [row.service && `Topic: ${row.service}`, `Language: ${LANG_LABEL[row.language]}`, `Phone: ${row.phone}`, row.requirements].filter(Boolean).join("\n"),
  });
  if (cal.eventId || cal.meetingUrl) {
    await db().from("appointments").update({ calendar_event_id: cal.eventId, meeting_url: cal.meetingUrl }).eq("id", row.id);
    row.calendar_event_id = cal.eventId;
    row.meeting_url = cal.meetingUrl;
  }

  await db().from("appointment_events").insert({
    appointment_id: row.id, kind: "created",
    actor: input.createdBy ? "staff" : "customer", actor_id: input.createdBy ?? null,
    detail: { starts_at: row.starts_at, mode: row.mode },
  });

  const manageUrl = `${requestOrigin()}/booking/manage?token=${token}`;
  const emailSent = await notify("confirmed", row, consultant?.full_name, manageUrl);
  return { appointment: row, consultantName: consultant?.full_name ?? null, manageUrl, emailSent };
}

export async function findByToken(token: string) {
  if (!token || token.length < 20 || token.length > 80) return null;
  const { data } = await db().from("appointments").select("*").eq("manage_token_hash", sha256(token)).maybeSingle();
  return data as Record<string, any> | null;
}

export async function rescheduleAppointment(appt: Record<string, any>, newStartIso: string, actor: "customer" | "staff", actorId?: string | null, manageUrl?: string) {
  if (appt.status !== "confirmed") throw new PublicError("This consultation can no longer be changed.");
  const settings = await loadSettings();
  const start = new Date(newStartIso);
  const date = new Date(start.getTime() + 240 * 60_000).toISOString().slice(0, 10);
  const d = await loadAvailabilityData(date, date);
  const effective = actor === "staff" ? { ...settings, min_notice_hours: 0 } : settings;
  const slots = computeSlots(
    { date, mode: appt.mode, language: appt.language, now: new Date(), ignoreAppointment: { consultant_id: appt.consultant_id, starts_at: appt.starts_at } },
    effective, d.consultants, d.hours, d.appointments, d.blocked,
  );
  const slot = slots.find((s) => new Date(s.start).getTime() === start.getTime());
  if (!slot) throw new PublicError("That time is no longer available. Please choose another slot.");

  // Prefer keeping the same consultant.
  const order = [...slot.consultantIds].sort((a, b) => (a === appt.consultant_id ? -1 : b === appt.consultant_id ? 1 : 0));
  let updated: Record<string, any> | null = null;
  for (const consultantId of order) {
    const { data, error } = await db()
      .from("appointments")
      .update({ consultant_id: consultantId, starts_at: slot.start, ends_at: slot.end, reminder_24h_sent_at: null, reminder_2h_sent_at: null })
      .eq("id", appt.id).eq("status", "confirmed")
      .select("*").maybeSingle();
    if (!error && data) { updated = data; break; }
    if (error && !isOverlapError(error)) throw new Error(error.message);
  }
  if (!updated) throw new PublicError("That time was just taken. Please choose another slot.");

  await db().from("appointment_events").insert({
    appointment_id: appt.id, kind: "rescheduled", actor, actor_id: actorId ?? null,
    detail: { from: appt.starts_at, to: updated.starts_at },
  });
  const { data: c } = await db().from("consultants").select("full_name, email").eq("id", updated.consultant_id).maybeSingle();
  await syncCalendarEvent({
    reference: updated.reference, startIso: updated.starts_at, endIso: updated.ends_at, mode: updated.mode, provider: updated.provider,
    customerName: updated.full_name, customerEmail: updated.email, consultantEmail: c?.email, location: OFFICE.full, description: updated.requirements || "",
  }, updated.calendar_event_id);
  await notify("rescheduled", updated, c?.full_name, manageUrl);
  return updated;
}

export async function cancelAppointment(appt: Record<string, any>, actor: "customer" | "staff", reason?: string, actorId?: string | null) {
  if (appt.status !== "confirmed") throw new PublicError("This consultation is already closed.");
  const { data, error } = await db()
    .from("appointments")
    .update({ status: "cancelled", cancelled_at: new Date().toISOString(), cancel_reason: reason || null })
    .eq("id", appt.id).eq("status", "confirmed").select("*").maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new PublicError("This consultation is already closed.");
  await db().from("appointment_events").insert({ appointment_id: appt.id, kind: "cancelled", actor, actor_id: actorId ?? null, detail: { reason: reason || null } });
  await deleteCalendarEvent(appt.calendar_event_id);
  await notify("cancelled", data, undefined, undefined);
  return data;
}

export function emailPropsFor(kind: "confirmed" | "rescheduled" | "cancelled" | "reminder", a: Record<string, any>, consultantName?: string | null, manageUrl?: string) {
  const tz = a.customer_timezone as string | null;
  const whenLocal =
    tz && tz !== "Asia/Dubai" && tz !== "Asia/Muscat"
      ? `${formatInZone(a.starts_at, tz, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hour12: false })} (${tz.replace(/_/g, " ")})`
      : undefined;
  return {
    kind,
    name: a.full_name as string,
    reference: a.reference as string,
    whenDubai: formatDubaiLong(a.starts_at),
    whenLocal,
    mode: a.mode as "in_person" | "online",
    providerLabel: a.provider ? PROVIDER_LABEL[a.provider] : undefined,
    meetingUrl: a.meeting_url || undefined,
    consultantName: consultantName || undefined,
    languageLabel: LANG_LABEL[a.language],
    service: a.service || undefined,
    manageUrl,
    officeAddress: OFFICE.full,
    mapsUrl: OFFICE.mapsUrl,
  };
}

const SUBJECT = {
  confirmed: "Your Soft Bridge consultation is confirmed",
  rescheduled: "Your Soft Bridge consultation has been rescheduled",
  cancelled: "Your Soft Bridge consultation has been cancelled",
  reminder: "Reminder: your Soft Bridge consultation",
} as const;

/** Customer + internal emails. Failures are logged, never thrown: the booking itself already succeeded. */
/** Emails the customer, the office inbox and the consultant. Returns whether the customer email went out. */
async function notify(kind: "confirmed" | "rescheduled" | "cancelled", a: Record<string, any>, consultantName?: string | null, manageUrl?: string): Promise<boolean> {
  let customerSent = false;
  try {
    await sendEmail(a.email, { name: "appointment", subject: `${SUBJECT[kind]} — ${a.reference}`, props: emailPropsFor(kind, a, consultantName, manageUrl) });
    customerSent = true;
  } catch (e) { console.error("appointment email failed", e); }
  const { data: c } = await db().from("consultants").select("full_name, email").eq("id", a.consultant_id).maybeSingle();
  const inboxes = new Set([ADMIN_NOTIFY_EMAIL.toLowerCase(), ...(c?.email ? [String(c.email).toLowerCase()] : [])]);
  for (const inbox of inboxes) try {
    await sendEmail(inbox, {
      name: "internal_appointment_notice",
      subject: `[Consultation ${kind}] ${a.reference} · ${a.full_name}`,
      props: {
        event: `Consultation ${kind}`, reference: a.reference, name: a.full_name, email: a.email, phone: a.phone,
        whenDubai: formatDubaiLong(a.starts_at), mode: a.mode === "in_person" ? "In person — Business Bay office" : `Online${a.provider ? ` (${PROVIDER_LABEL[a.provider]})` : ""}`,
        consultantName: consultantName || c?.full_name || undefined, language: LANG_LABEL[a.language], service: a.service || undefined,
        requirements: a.requirements || undefined, adminUrl: `${requestOrigin()}/admin/consultations`,
      },
    });
  } catch (e) { console.error("internal appointment email failed", e); }
  return customerSent;
}

/**
 * Send due reminders (24h and 2h before). Idempotent: each reminder is claimed with a
 * conditional update before sending, so overlapping runs cannot send it twice.
 * Note: reminders are emailed without the manage link, because only its hash is stored.
 */
export async function sendDueReminders(now = new Date()) {
  let sent = 0;
  for (const [col, hoursAhead] of [["reminder_24h_sent_at", 24], ["reminder_2h_sent_at", 2]] as const) {
    const until = new Date(now.getTime() + hoursAhead * 3600_000).toISOString();
    const { data } = await db().from("appointments").select("*")
      .eq("status", "confirmed").is(col, null).gt("starts_at", now.toISOString()).lte("starts_at", until).limit(50);
    for (const a of data ?? []) {
      // Skip the 24h reminder for bookings made less than ~20h ahead; the confirmation is recent enough.
      const lead = new Date(a.starts_at).getTime() - new Date(a.created_at).getTime();
      const { data: claimed } = await db().from("appointments").update({ [col]: now.toISOString() }).eq("id", a.id).is(col, null).select("id").maybeSingle();
      if (!claimed) continue;
      if (hoursAhead === 24 && lead < 20 * 3600_000) continue;
      try {
        const { data: c } = await db().from("consultants").select("full_name").eq("id", a.consultant_id).maybeSingle();
        await sendEmail(a.email, { name: "appointment", subject: `${SUBJECT.reminder} — ${a.reference}`, props: emailPropsFor("reminder", a, c?.full_name) });
        await db().from("appointment_events").insert({ appointment_id: a.id, kind: "reminder_sent", actor: "system", detail: { hours_ahead: hoursAhead } });
        sent++;
      } catch (e) { console.error("reminder failed", a.reference, e); }
    }
  }
  return { sent };
}
