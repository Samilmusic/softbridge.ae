// Staff-only API: consultation management, CRM, management dashboard and
// pricing / payment configuration. Every handler authenticates the caller and
// re-checks their role server-side with the service client.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { db, assertStaff, assertAdmin, audit, captureLead, PublicError } from "./platform.server";
import { createAppointment, rescheduleAppointment, cancelAppointment, loadSettings, slotsForDate } from "./consult.server";
import { dubaiInstant, addDays } from "./slots";

type Ctx = { context: { userId: string } };
const uid = (c: unknown) => (c as Ctx["context"]).userId;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const must = (r: { data: any; error: { message: string } | null }): any => {
  if (r.error) throw new Error(r.error.message);
  return r.data;
};
function rethrow(e: unknown): never {
  if (e instanceof PublicError) throw new Error(e.message);
  throw e;
}

const dateZ = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const timeZ = z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/);
const langsZ = z.array(z.enum(["en", "ar", "fa"])).min(1);
const modesZ = z.array(z.enum(["in_person", "online"])).min(1);

// ------------------------------------------------------------------ consultations
export const getConsultationAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ from: dateZ, to: dateZ }).parse(d))
  .handler(async ({ data, context }) => {
    await assertStaff(uid(context));
    const from = dubaiInstant(data.from, 0).toISOString();
    const to = dubaiInstant(addDays(data.to, 1), 0).toISOString();
    const [appts, consultants, hours, blocked, settings] = await Promise.all([
      db().from("appointments").select("id, reference, consultant_id, lead_id, starts_at, ends_at, mode, provider, language, service, full_name, email, phone, requirements, customer_timezone, status, meeting_url, internal_notes, converted, converted_value_aed, cancel_reason, created_by, created_at")
        .gte("starts_at", from).lt("starts_at", to).order("starts_at"),
      db().from("consultants").select("*").order("full_name"),
      db().from("consultant_hours").select("*").order("weekday").order("start_time"),
      db().from("blocked_periods").select("*").gte("ends_at", new Date(Date.now() - 86400_000).toISOString()).order("starts_at"),
      loadSettings(),
    ]);
    return { appointments: must(appts) ?? [], consultants: must(consultants) ?? [], hours: must(hours) ?? [], blocked: must(blocked) ?? [], settings };
  });

export const getAppointmentHistory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertStaff(uid(context));
    return { events: must(await db().from("appointment_events").select("*").eq("appointment_id", data.id).order("created_at")) ?? [] };
  });

export const adminSlots = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ date: dateZ, mode: z.enum(["in_person", "online"]), language: z.enum(["en", "ar", "fa"]), consultantId: z.string().uuid().optional(), ignoreId: z.string().uuid().optional() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertStaff(uid(context));
    let ignore: { consultant_id: string; starts_at: string } | undefined;
    if (data.ignoreId) {
      const { data: a } = await db().from("appointments").select("consultant_id, starts_at").eq("id", data.ignoreId).maybeSingle();
      if (a) ignore = a;
    }
    // Staff see every slot from now on (no minimum-notice restriction).
    const settings = await loadSettings();
    const { computeSlots } = await import("./slots");
    const { loadAvailabilityData } = await import("./consult.server");
    const d = await loadAvailabilityData(data.date, data.date);
    const slots = computeSlots({ date: data.date, mode: data.mode, language: data.language, consultantId: data.consultantId, now: new Date(), ignoreAppointment: ignore }, { ...settings, min_notice_hours: 0 }, d.consultants, d.hours, d.appointments, d.blocked);
    return { slots: slots.map((s) => ({ start: s.start, end: s.end, free: s.consultantIds.length })) };
  });

export const adminCreateAppointment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    start: z.string().datetime(), mode: z.enum(["in_person", "online"]), provider: z.enum(["google_meet", "zoom", "teams"]).optional(),
    language: z.enum(["en", "ar", "fa"]), consultantId: z.string().uuid().optional(), service: z.string().trim().max(160).optional(),
    fullName: z.string().trim().min(2).max(200), email: z.string().trim().email().max(320), phone: z.string().trim().min(5).max(40),
    requirements: z.string().trim().max(4000).optional(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    try {
      await assertStaff(uid(context));
      const leadId = await captureLead({ fullName: data.fullName, email: data.email, phone: data.phone, language: data.language, source: "manual_booking", serviceInterest: data.service, status: "consultation_booked" });
      const r = await createAppointment({ startIso: data.start, mode: data.mode, provider: data.provider, language: data.language, consultantId: data.consultantId, service: data.service, fullName: data.fullName, email: data.email, phone: data.phone, requirements: data.requirements, leadId, createdBy: uid(context), staffOverride: true });
      await audit(uid(context), "appointment.create", "appointments", r.appointment.id, { reference: r.appointment.reference });
      return { reference: r.appointment.reference as string };
    } catch (e) { rethrow(e); }
  });

export const adminUpdateAppointment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    id: z.string().uuid(),
    status: z.enum(["completed", "no_show"]).optional(),
    internalNotes: z.string().max(8000).optional(),
    meetingUrl: z.string().url().max(500).startsWith("https://").optional().or(z.literal("")),
    converted: z.boolean().optional(),
    convertedValueAed: z.number().min(0).max(100_000_000).nullable().optional(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    await assertStaff(uid(context));
    const patch: Record<string, unknown> = {};
    if (data.status) patch.status = data.status;
    if (data.internalNotes !== undefined) patch.internal_notes = data.internalNotes || null;
    if (data.meetingUrl !== undefined) patch.meeting_url = data.meetingUrl || null;
    if (data.converted !== undefined) patch.converted = data.converted;
    if (data.convertedValueAed !== undefined) patch.converted_value_aed = data.convertedValueAed;
    const row = must(await db().from("appointments").update(patch).eq("id", data.id).select("id, lead_id, status, converted").single());
    await db().from("appointment_events").insert({ appointment_id: data.id, kind: data.status ?? "updated", actor: "staff", actor_id: uid(context), detail: { fields: Object.keys(patch) } });
    if (data.converted && row.lead_id) {
      await db().from("leads").update({ status: "won", won_at: new Date().toISOString(), estimated_value_aed: data.convertedValueAed ?? undefined }).eq("id", row.lead_id).neq("status", "won");
    }
    await audit(uid(context), "appointment.update", "appointments", data.id, { fields: Object.keys(patch) });
    return { ok: true };
  });

export const adminReschedule = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), start: z.string().datetime() }).parse(d))
  .handler(async ({ data, context }) => {
    try {
      await assertStaff(uid(context));
      const appt = must(await db().from("appointments").select("*").eq("id", data.id).single());
      await rescheduleAppointment(appt, data.start, "staff", uid(context));
      await audit(uid(context), "appointment.reschedule", "appointments", data.id, { to: data.start });
      return { ok: true };
    } catch (e) { rethrow(e); }
  });

export const adminCancel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), reason: z.string().trim().max(500).optional() }).parse(d))
  .handler(async ({ data, context }) => {
    try {
      await assertStaff(uid(context));
      const appt = must(await db().from("appointments").select("*").eq("id", data.id).single());
      await cancelAppointment(appt, "staff", data.reason, uid(context));
      await audit(uid(context), "appointment.cancel", "appointments", data.id, {});
      return { ok: true };
    } catch (e) { rethrow(e); }
  });

export const saveConsultant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    id: z.string().uuid().optional(), fullName: z.string().trim().min(2).max(120), email: z.string().trim().email(), title: z.string().trim().max(120).optional().or(z.literal("")),
    languages: langsZ, modes: modesZ, active: z.boolean(),
    hours: z.array(z.object({ weekday: z.number().int().min(0).max(6), start: timeZ, end: timeZ })).max(42),
  }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(uid(context));
    for (const h of data.hours) if (h.start >= h.end) throw new Error("Each working period must end after it starts.");
    const row = { full_name: data.fullName, email: data.email.toLowerCase(), title: data.title || null, languages: data.languages, modes: data.modes, active: data.active };
    const saved = data.id
      ? must(await db().from("consultants").update(row).eq("id", data.id).select("id").single())
      : must(await db().from("consultants").insert(row).select("id").single());
    must(await db().from("consultant_hours").delete().eq("consultant_id", saved.id));
    if (data.hours.length) must(await db().from("consultant_hours").insert(data.hours.map((h) => ({ consultant_id: saved.id, weekday: h.weekday, start_time: h.start, end_time: h.end }))));
    await audit(uid(context), data.id ? "consultant.update" : "consultant.create", "consultants", saved.id, { hours: data.hours.length });
    return { id: saved.id as string };
  });

export const saveBlockedPeriod = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ consultantId: z.string().uuid().nullable(), from: dateZ, to: dateZ, reason: z.string().trim().max(200).optional() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertStaff(uid(context));
    if (data.to < data.from) throw new Error("End date is before start date.");
    must(await db().from("blocked_periods").insert({ consultant_id: data.consultantId, starts_at: dubaiInstant(data.from, 0).toISOString(), ends_at: dubaiInstant(addDays(data.to, 1), 0).toISOString(), reason: data.reason || null }));
    await audit(uid(context), "blocked.create", "blocked_periods", null, data);
    return { ok: true };
  });

export const deleteBlockedPeriod = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertStaff(uid(context));
    must(await db().from("blocked_periods").delete().eq("id", data.id));
    await audit(uid(context), "blocked.delete", "blocked_periods", data.id);
    return { ok: true };
  });

export const saveBookingSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    slot_minutes: z.number().int().min(15).max(180), buffer_minutes: z.number().int().min(0).max(120),
    min_notice_hours: z.number().int().min(0).max(336), max_days_ahead: z.number().int().min(1).max(365),
    in_person_from: dateZ, online_providers: z.array(z.enum(["google_meet", "zoom", "teams"])).min(1),
  }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(uid(context));
    must(await db().from("booking_settings").update(data).eq("id", true));
    await audit(uid(context), "booking_settings.update", "booking_settings", "true", data);
    return { ok: true };
  });

// ------------------------------------------------------------------ CRM
const LEAD_STATUSES = ["new", "contacted", "qualified", "consultation_booked", "proposal_sent", "negotiation", "won", "lost"] as const;

export const listLeads = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ status: z.enum(LEAD_STATUSES).optional(), q: z.string().trim().max(100).optional() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertStaff(uid(context));
    let q = db().from("leads").select("*").order("created_at", { ascending: false }).limit(300);
    if (data.status) q = q.eq("status", data.status);
    if (data.q) {
      const term = data.q.replace(/[%,()]/g, " ");
      q = q.or(`full_name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`);
    }
    const consultants = must(await db().from("consultants").select("id, full_name").order("full_name")) ?? [];
    return { leads: must(await q) ?? [], consultants };
  });

export const getLead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertStaff(uid(context));
    const [lead, acts, appts, calcs, rev] = await Promise.all([
      db().from("leads").select("*").eq("id", data.id).single(),
      db().from("lead_activities").select("*").eq("lead_id", data.id).order("created_at", { ascending: false }).limit(100),
      db().from("appointments").select("id, reference, starts_at, mode, status, converted").eq("lead_id", data.id).order("starts_at", { ascending: false }),
      db().from("calculator_submissions").select("reference, input, created_at").eq("lead_id", data.id).order("created_at", { ascending: false }),
      db().from("revenue_entries").select("id, description, amount_aed, status, due_date").eq("lead_id", data.id),
    ]);
    return { lead: must(lead), activities: must(acts) ?? [], appointments: must(appts) ?? [], calculations: must(calcs) ?? [], revenue: rev.data ?? [] };
  });

export const updateLead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    id: z.string().uuid(), status: z.enum(LEAD_STATUSES).optional(), assignedConsultantId: z.string().uuid().nullable().optional(),
    estimatedValueAed: z.number().min(0).max(100_000_000).nullable().optional(), lostReason: z.string().trim().max(300).nullable().optional(),
    nextFollowUpAt: z.string().datetime().nullable().optional(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    await assertStaff(uid(context));
    const before = must(await db().from("leads").select("status").eq("id", data.id).single());
    const patch: Record<string, unknown> = {};
    if (data.status) {
      patch.status = data.status;
      if (data.status === "won") patch.won_at = new Date().toISOString();
      if (data.status === "lost" && !data.lostReason) throw new Error("Please record why the lead was lost.");
    }
    if (data.assignedConsultantId !== undefined) patch.assigned_consultant_id = data.assignedConsultantId;
    if (data.estimatedValueAed !== undefined) patch.estimated_value_aed = data.estimatedValueAed;
    if (data.lostReason !== undefined) patch.lost_reason = data.lostReason;
    if (data.nextFollowUpAt !== undefined) patch.next_follow_up_at = data.nextFollowUpAt;
    must(await db().from("leads").update(patch).eq("id", data.id));
    if (data.status && data.status !== before.status) {
      await db().from("lead_activities").insert({ lead_id: data.id, kind: "status_change", body: `${before.status} → ${data.status}${data.lostReason ? ` (${data.lostReason})` : ""}`, created_by: uid(context) });
    }
    await audit(uid(context), "lead.update", "leads", data.id, { fields: Object.keys(patch) });
    return { ok: true };
  });

export const addLeadActivity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ leadId: z.string().uuid(), kind: z.enum(["note", "call", "email", "whatsapp", "meeting"]), body: z.string().trim().min(1).max(8000) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertStaff(uid(context));
    must(await db().from("lead_activities").insert({ lead_id: data.leadId, kind: data.kind, body: data.body, created_by: uid(context) }));
    if (data.kind !== "note") await db().from("leads").update({ last_contacted_at: new Date().toISOString() }).eq("id", data.leadId);
    return { ok: true };
  });

export const createLead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ fullName: z.string().trim().min(2).max(200), email: z.string().trim().email().optional().or(z.literal("")), phone: z.string().trim().max(40).optional().or(z.literal("")), interest: z.string().trim().max(160).optional(), source: z.string().trim().max(60).default("manual") }).parse(d))
  .handler(async ({ data, context }) => {
    await assertStaff(uid(context));
    if (!data.email && !data.phone) throw new Error("Email or phone is required.");
    const id = await captureLead({ fullName: data.fullName, email: data.email || null, phone: data.phone || null, source: data.source, serviceInterest: data.interest });
    await audit(uid(context), "lead.create", "leads", id);
    return { id };
  });

// ------------------------------------------------------------------ management dashboard
export const getManagementDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const roles = await assertStaff(uid(context));
    const isAdmin = roles.includes("admin");
    const now = new Date();
    const d30 = new Date(now.getTime() - 30 * 86400_000).toISOString();
    const d90 = new Date(now.getTime() - 90 * 86400_000).toISOString();
    const [leads, upcoming, past, consultants, revenue] = await Promise.all([
      db().from("leads").select("id, status, source, lost_reason, assigned_consultant_id, created_at, estimated_value_aed, next_follow_up_at, full_name").gte("created_at", d90).limit(5000),
      db().from("appointments").select("id, reference, full_name, starts_at, mode, consultant_id, service").eq("status", "confirmed").gte("starts_at", now.toISOString()).order("starts_at").limit(20),
      db().from("appointments").select("consultant_id, status, converted, converted_value_aed").gte("starts_at", d90).lt("starts_at", now.toISOString()).limit(5000),
      db().from("consultants").select("id, full_name"),
      isAdmin ? db().from("revenue_entries").select("service_category, amount_aed, cost_aed, recurring, status, due_date, paid_at").neq("status", "void").limit(10000) : Promise.resolve({ data: [], error: null }),
    ]);
    const L = (must(leads) ?? []) as any[];
    const P = (must(past) ?? []) as any[];
    const R = ((revenue as any).data ?? []) as any[];
    const count = <T,>(arr: T[], key: (x: T) => string | null | undefined) => {
      const m: Record<string, number> = {};
      for (const x of arr) { const k = key(x) || "unspecified"; m[k] = (m[k] ?? 0) + 1; }
      return m;
    };
    const closed = L.filter((l) => l.status === "won" || l.status === "lost");
    const won = L.filter((l) => l.status === "won");
    const held = P.filter((a) => a.status === "completed");
    const today = now.toISOString().slice(0, 10);
    const paid = R.filter((r) => r.status === "paid");
    const due = R.filter((r) => r.status === "due");
    const sum = (arr: any[], k: string) => arr.reduce((a, r) => a + Number(r[k] ?? 0), 0);
    const byService: Record<string, { revenue: number; cost: number }> = {};
    for (const r of paid) {
      const b = (byService[r.service_category] ??= { revenue: 0, cost: 0 });
      b.revenue += Number(r.amount_aed); b.cost += Number(r.cost_aed);
    }
    const recurring = R.filter((r) => r.recurring !== "none");
    const mrr = recurring.reduce((a, r) => a + (r.recurring === "monthly" ? Number(r.amount_aed) : Number(r.amount_aed) / 12), 0);
    const names: Record<string, string> = Object.fromEntries(((must(consultants) ?? []) as any[]).map((c) => [c.id, c.full_name]));
    const perConsultant = Object.entries(count(P, (a) => a.consultant_id)).map(([id, total]) => {
      const mine = P.filter((a) => (a.consultant_id || "unspecified") === id);
      return {
        name: names[id] ?? "Unassigned", consultations: total,
        completed: mine.filter((a) => a.status === "completed").length,
        noShows: mine.filter((a) => a.status === "no_show").length,
        converted: mine.filter((a) => a.converted).length,
        convertedValue: sum(mine.filter((a) => a.converted), "converted_value_aed"),
      };
    });
    return {
      isAdmin,
      leads: {
        new30: L.filter((l) => l.created_at >= d30).length,
        total90: L.length,
        byStatus: count(L, (l) => l.status),
        bySource: count(L, (l) => l.source),
        lostReasons: count(L.filter((l) => l.status === "lost"), (l) => l.lost_reason),
        winRate: closed.length ? won.length / closed.length : null,
        pendingProposals: L.filter((l) => l.status === "proposal_sent" || l.status === "negotiation").length,
        followUpsDue: L.filter((l) => l.next_follow_up_at && l.next_follow_up_at <= now.toISOString() && !["won", "lost"].includes(l.status)).map((l) => ({ id: l.id, name: l.full_name, due: l.next_follow_up_at })),
      },
      consultations: {
        upcoming: (must(upcoming) ?? []).map((a: any) => ({ ...a, consultant: names[a.consultant_id] ?? "" })),
        held90: held.length,
        noShow90: P.filter((a) => a.status === "no_show").length,
        consultationToSale: held.length ? held.filter((a) => a.converted).length / held.length : null,
        perConsultant,
      },
      finance: isAdmin ? {
        revenuePaid: sum(paid, "amount_aed"),
        costPaid: sum(paid, "cost_aed"),
        margin: sum(paid, "amount_aed") ? (sum(paid, "amount_aed") - sum(paid, "cost_aed")) / sum(paid, "amount_aed") : null,
        outstanding: sum(due, "amount_aed"),
        overdue: sum(due.filter((r) => r.due_date && r.due_date < today), "amount_aed"),
        byService,
        mrr,
        entries: R.length,
      } : null,
    };
  });

// ------------------------------------------------------------------ pricing / payment configuration (admin only)
const num = z.number().min(0).max(100_000_000);
const optNum = num.nullable().optional();
const optDate = dateZ.nullable().optional();
const optText = (n: number) => z.string().trim().max(n).nullable().optional();
const strList = z.array(z.string().trim().min(1).max(200)).max(40);

const CONFIG = {
  pricing_items: z.object({
    jurisdiction_slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/), label: z.string().trim().min(2).max(200),
    category: z.enum(["government_fee", "free_zone_fee", "third_party_fee", "service_charge"]), amount_aed: num,
    unit: z.enum(["fixed", "per_visa", "per_shareholder"]), applies_when: z.enum(["always", "visas_0", "visas_1_plus", "office_flexi", "office_physical", "banking", "tax"]),
    vat_applicable: z.boolean(), recurring_annually: z.boolean(), source_url: z.string().url().max(500).nullable().optional().or(z.literal("")),
    verified_on: optDate, valid_until: optDate, internal_cost_aed: optNum, min_price_aed: optNum, notes: optText(1000), active: z.boolean(), sort: z.number().int().min(0).max(9999),
  }),
  service_packages: z.object({
    slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/), name: z.string().trim().min(2).max(120), audience: optText(60), summary: optText(600),
    price_aed: optNum, price_prefix: z.enum(["From", ""]), billing: z.enum(["one_time", "monthly", "annual"]), inclusions: strList, exclusions: strList,
    internal_cost_aed: optNum, min_price_aed: optNum, active: z.boolean(), sort: z.number().int().min(0).max(9999),
  }),
  payment_plans: z.object({
    name: z.string().trim().min(2).max(120), description: optText(600), deposit_percent: z.number().min(0).max(100), installments: z.number().int().min(1).max(24),
    interval_days: z.number().int().min(1).max(365), min_order_aed: num, applies_to: z.enum(["service_charge", "total"]), eligibility: optText(600),
    approved: z.boolean(), active: z.boolean(), sort: z.number().int().min(0).max(9999),
  }),
  promo_codes: z.object({
    code: z.string().trim().min(3).max(32).regex(/^[A-Z0-9_-]+$/, "Use capital letters, digits, - or _"), description: optText(300),
    discount_type: z.enum(["percent", "fixed"]), discount_value: z.number().positive().max(100_000_000), valid_from: optDate, valid_until: optDate,
    max_uses: z.number().int().min(1).nullable().optional(), active: z.boolean(),
  }),
  revenue_entries: z.object({
    description: z.string().trim().min(2).max(300), service_category: z.enum(["formation", "visa", "pro", "banking", "accounting_tax", "infrastructure", "digital", "other"]),
    amount_aed: num, cost_aed: num, recurring: z.enum(["none", "monthly", "annual"]), due_date: optDate, status: z.enum(["due", "paid", "void"]),
    lead_id: z.string().uuid().nullable().optional(), consultant_id: z.string().uuid().nullable().optional(),
  }),
} as const;
type ConfigTable = keyof typeof CONFIG;
const tableZ = z.enum(Object.keys(CONFIG) as [ConfigTable, ...ConfigTable[]]);

export const listConfig = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ table: tableZ }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(uid(context));
    return { rows: must(await db().from(data.table).select("*").order("created_at", { ascending: false }).limit(1000)) ?? [] };
  });

export const saveConfig = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ table: tableZ, id: z.string().uuid().optional(), row: z.record(z.unknown()) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(uid(context));
    const parsed = CONFIG[data.table].safeParse(data.row);
    if (!parsed.success) throw new Error(parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
    const row: Record<string, unknown> = { ...parsed.data };
    for (const k of Object.keys(row)) if (row[k] === "") row[k] = null;
    if (data.table === "pricing_items" && row.verified_on && !row.source_url) throw new Error("A verified fee needs its source URL, so it can be re-checked later.");
    if (data.table === "revenue_entries") row.paid_at = row.status === "paid" ? new Date().toISOString() : null;
    if (data.table === "payment_plans" && row.active && !row.approved) throw new Error("A payment plan must be approved before it can be activated.");
    const saved = data.id
      ? must(await db().from(data.table).update(row).eq("id", data.id).select("id").single())
      : must(await db().from(data.table).insert(row).select("id").single());
    await audit(uid(context), data.id ? `${data.table}.update` : `${data.table}.create`, data.table, saved.id, row);
    return { id: saved.id as string };
  });

export const deleteConfig = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ table: tableZ, id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(uid(context));
    must(await db().from(data.table).delete().eq("id", data.id));
    await audit(uid(context), `${data.table}.delete`, data.table, data.id);
    return { ok: true };
  });

export const getAuditLog = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(uid(context));
    return { rows: must(await db().from("audit_log").select("*").order("created_at", { ascending: false }).limit(200)) ?? [] };
  });
