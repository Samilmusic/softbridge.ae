// Pure availability engine. No I/O — used by the server (source of truth) and unit tests.
// All office times are Asia/Dubai, which is UTC+4 all year (no daylight saving).

export const DUBAI_OFFSET_MIN = 240;

export type Mode = "in_person" | "online";
/** Offered to visitors. */
export const LANGUAGES = [
  { id: "en", label: "English", native: "English" },
  { id: "fil", label: "Filipino", native: "Filipino" },
  { id: "ur", label: "Urdu", native: "اردو" },
] as const;
/** Every language a record may hold; Arabic and Persian stay valid for older records. */
export const LANG_CODES = ["en", "fil", "ur", "ar", "fa"] as const;
export type Lang = (typeof LANG_CODES)[number];

export interface ConsultantRow {
  id: string;
  full_name: string;
  languages: string[];
  modes: string[];
  active: boolean;
}
export interface HoursRow { consultant_id: string; weekday: number; start_time: string; end_time: string }
export interface BusyRow { consultant_id: string | null; starts_at: string; ends_at: string }
export interface Settings {
  slot_minutes: number;
  buffer_minutes: number;
  min_notice_hours: number;
  max_days_ahead: number;
  in_person_from: string; // YYYY-MM-DD
  online_providers: string[];
}

export interface Slot {
  start: string; // ISO UTC
  end: string;
  consultantIds: string[];
}

/** Dubai calendar date (YYYY-MM-DD) for an instant. */
export function dubaiDateOf(d: Date): string {
  return new Date(d.getTime() + DUBAI_OFFSET_MIN * 60_000).toISOString().slice(0, 10);
}

/** Instant for a Dubai wall-clock date + minutes after midnight. */
export function dubaiInstant(date: string, minutes: number): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 0, 0) + (minutes - DUBAI_OFFSET_MIN) * 60_000);
}

export function weekdayOf(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

function toMin(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + (m || 0);
}

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number) {
  return aStart < bEnd && bStart < aEnd;
}

export interface SlotQuery {
  date: string; // Dubai date
  mode: Mode;
  language: Lang;
  consultantId?: string;
  now: Date;
  /** Appointment to ignore when checking conflicts (used when rescheduling). */
  ignoreAppointment?: { consultant_id: string; starts_at: string };
}

export function eligibleConsultants(consultants: ConsultantRow[], q: Pick<SlotQuery, "mode" | "language" | "consultantId">) {
  return consultants.filter(
    (c) =>
      c.active &&
      c.modes.includes(q.mode) &&
      c.languages.includes(q.language) &&
      (!q.consultantId || c.id === q.consultantId),
  );
}

/**
 * Slots offered for one Dubai date. A slot is offered when at least one eligible
 * consultant is working, is not blocked, and has no confirmed appointment within
 * [start - buffer, end + buffer).
 */
export function computeSlots(
  q: SlotQuery,
  settings: Settings,
  consultants: ConsultantRow[],
  hours: HoursRow[],
  appointments: BusyRow[],
  blocked: BusyRow[],
): Slot[] {
  const today = dubaiDateOf(q.now);
  if (q.date < today || q.date > addDays(today, settings.max_days_ahead)) return [];
  if (q.mode === "in_person" && q.date < settings.in_person_from) return [];

  const pool = eligibleConsultants(consultants, q);
  if (pool.length === 0) return [];

  const earliest = q.now.getTime() + settings.min_notice_hours * 3600_000;
  const wd = weekdayOf(q.date);
  const step = settings.slot_minutes + settings.buffer_minutes;
  const bufMs = settings.buffer_minutes * 60_000;
  const byStart = new Map<number, Slot>();

  for (const c of pool) {
    const windows = hours.filter((h) => h.consultant_id === c.id && h.weekday === wd);
    const busy = appointments
      .filter((a) => a.consultant_id === c.id)
      .filter((a) => !(q.ignoreAppointment && q.ignoreAppointment.consultant_id === c.id && new Date(a.starts_at).getTime() === new Date(q.ignoreAppointment.starts_at).getTime()))
      .map((a) => [new Date(a.starts_at).getTime() - bufMs, new Date(a.ends_at).getTime() + bufMs] as const);
    const off = blocked
      .filter((b) => b.consultant_id === null || b.consultant_id === c.id)
      .map((b) => [new Date(b.starts_at).getTime(), new Date(b.ends_at).getTime()] as const);

    for (const w of windows) {
      const wStart = toMin(w.start_time);
      const wEnd = toMin(w.end_time);
      for (let m = wStart; m + settings.slot_minutes <= wEnd; m += step) {
        const s = dubaiInstant(q.date, m).getTime();
        const e = s + settings.slot_minutes * 60_000;
        if (s < earliest) continue;
        if (busy.some(([bs, be]) => overlaps(s, e, bs, be))) continue;
        if (off.some(([bs, be]) => overlaps(s, e, bs, be))) continue;
        const existing = byStart.get(s);
        if (existing) existing.consultantIds.push(c.id);
        else byStart.set(s, { start: new Date(s).toISOString(), end: new Date(e).toISOString(), consultantIds: [c.id] });
      }
    }
  }
  return [...byStart.values()].sort((a, b) => a.start.localeCompare(b.start));
}

export function formatInZone(iso: string, timeZone: string, opts: Intl.DateTimeFormatOptions = {}) {
  try {
    return new Intl.DateTimeFormat("en-GB", { timeZone, ...opts }).format(new Date(iso));
  } catch {
    return new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dubai", ...opts }).format(new Date(iso));
  }
}

export function formatDubaiLong(iso: string) {
  return (
    formatInZone(iso, "Asia/Dubai", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) +
    " at " +
    formatInZone(iso, "Asia/Dubai", { hour: "2-digit", minute: "2-digit", hour12: false }) +
    " (Dubai time, GST)"
  );
}

const FIXED_HOLIDAYS = ["01-01", "12-02", "12-03"];

/**
 * Times a visitor may ASK for while no consultant calendar is connected: office hours,
 * Monday to Friday 9:00 to 19:00, less fixed public holidays. These are requests that a
 * person confirms, never bookings, and the page must say so.
 */
export function officeHourSlots(from: string, days: number, mode: Mode, settings: Pick<Settings, "slot_minutes" | "max_days_ahead" | "in_person_from">): Record<string, Slot[]> {
  const office: ConsultantRow = { id: "office", full_name: "", languages: ["en"], modes: ["in_person", "online"], active: true };
  const hours = [1, 2, 3, 4, 5].map((weekday) => ({ consultant_id: "office", weekday, start_time: "09:00", end_time: "19:00" }));
  const rules: Settings = { ...settings, buffer_minutes: Math.max(0, 60 - settings.slot_minutes), min_notice_hours: 12, online_providers: [] };
  const out: Record<string, Slot[]> = {};
  for (let i = 0; i < days; i++) {
    const date = addDays(from, i);
    if (FIXED_HOLIDAYS.includes(date.slice(5))) continue;
    const s = computeSlots({ date, mode, language: "en", now: new Date() }, rules, [office], hours, [], []);
    if (s.length) out[date] = s;
  }
  return out;
}
