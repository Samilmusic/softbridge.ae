import * as React from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { addDays, weekdayOf, formatInZone } from "@/lib/slots";

export interface SlotOption { start: string; end: string }

export function localZone(): string {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Dubai"; } catch { return "Asia/Dubai"; }
}
/** True when the visitor's clock differs from Dubai's at this instant. */
export function zoneDiffers(tz: string, iso = new Date().toISOString()) {
  const f = (z: string) => formatInZone(iso, z, { hour: "2-digit", minute: "2-digit", day: "2-digit", hour12: false });
  return f(tz) !== f("Asia/Dubai");
}
export const hhmm = (iso: string, tz: string) => formatInZone(iso, tz, { hour: "2-digit", minute: "2-digit", hour12: false });

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dayNum = (d: string) => Number(d.slice(8, 10));
const monthLabel = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

interface Props {
  today: string;                     // Dubai date
  maxDaysAhead: number;
  /** Loads availability for `days` Dubai dates starting at `from`. */
  load: (from: string, days: number) => Promise<Record<string, SlotOption[]>>;
  /** Changing this value reloads availability (mode, language, consultant…). */
  depsKey: string;
  value: SlotOption | null;
  onChange: (s: SlotOption | null) => void;
}

/** Two-week date strip + time slots. Times are Dubai time, with the visitor's local time alongside when it differs. */
export function SlotPicker({ today, maxDaysAhead, load, depsKey, value, onChange }: Props) {
  const WINDOW = 14;
  const [from, setFrom] = React.useState(today);
  const [days, setDays] = React.useState<Record<string, SlotOption[]> | null>(null);
  const [date, setDate] = React.useState<string | null>(null);
  const [error, setError] = React.useState(false);
  const tz = React.useMemo(localZone, []);
  const showLocal = React.useMemo(() => zoneDiffers(tz), [tz]);
  const last = addDays(today, maxDaysAhead);

  React.useEffect(() => { setFrom(today); }, [depsKey, today]);
  React.useEffect(() => {
    let live = true;
    setDays(null); setError(false);
    load(from, WINDOW).then((d) => {
      if (!live) return;
      setDays(d);
      setDate((cur) => (cur && d[cur]?.length ? cur : Object.keys(d).sort()[0] ?? null));
    }).catch(() => live && setError(true));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, depsKey]);

  // Drop a selected time that is no longer offered.
  React.useEffect(() => {
    if (value && days && !Object.values(days).flat().some((s) => s.start === value.start)) onChange(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days]);

  const strip = Array.from({ length: WINDOW }, (_, i) => addDays(from, i));
  const slots = date && days ? days[date] ?? [] : [];
  const empty = days && Object.keys(days).length === 0;

  return (
    <div>
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold">{monthLabel(strip[0])}{monthLabel(strip[0]) !== monthLabel(strip[WINDOW - 1]) ? ` – ${monthLabel(strip[WINDOW - 1])}` : ""}</div>
        <div className="flex gap-1.5">
          <button type="button" aria-label="Earlier dates" disabled={from <= today} onClick={() => setFrom(addDays(from, -WINDOW) < today ? today : addDays(from, -WINDOW))} className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button>
          <button type="button" aria-label="Later dates" disabled={addDays(from, WINDOW) > last} onClick={() => setFrom(addDays(from, WINDOW))} className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-1.5" role="group" aria-label="Choose a date">
        {strip.map((d) => {
          const has = !!days?.[d]?.length;
          const sel = d === date;
          return (
            <button key={d} type="button" disabled={!has} aria-pressed={sel} aria-label={`${DOW[weekdayOf(d)]} ${dayNum(d)}${has ? "" : ", no times available"}`}
              onClick={() => { setDate(d); onChange(null); }}
              className={`flex flex-col items-center rounded-lg border py-2 text-center transition-colors ${sel ? "border-primary bg-primary text-primary-foreground" : has ? "border-border hover:border-primary" : "border-transparent text-muted-foreground/50"}`}>
              <span className="text-[11px] uppercase tracking-wide">{DOW[weekdayOf(d)]}</span>
              <span className="text-[15px] font-semibold tabular-nums">{dayNum(d)}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 min-h-[96px]" aria-live="polite">
        {error && <p className="text-sm text-destructive">Availability could not be loaded. Please refresh the page.</p>}
        {!days && !error && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />Checking availability…</p>}
        {empty && <p className="text-sm text-muted-foreground">No open times in these two weeks. Try later dates with the arrow above.</p>}
        {slots.length > 0 && (
          <>
            <p className="mb-2.5 text-[13px] text-muted-foreground">
              Times shown in Dubai time (GST, UTC+4){showLocal ? <> with your local time ({tz.replace(/_/g, " ")}) underneath</> : null}.
            </p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5" role="group" aria-label="Choose a time">
              {slots.map((s) => {
                const sel = value?.start === s.start;
                return (
                  <button key={s.start} type="button" aria-pressed={sel} onClick={() => onChange(s)}
                    className={`rounded-lg border px-2 py-2 text-center transition-colors ${sel ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary"}`}>
                    <span className="block text-sm font-semibold tabular-nums">{hhmm(s.start, "Asia/Dubai")}</span>
                    {showLocal && <span className={`block text-[11px] tabular-nums ${sel ? "text-primary-foreground/80" : "text-muted-foreground"}`}>{hhmm(s.start, tz)} local</span>}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
