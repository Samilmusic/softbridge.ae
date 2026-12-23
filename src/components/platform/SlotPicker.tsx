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

const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const WEEKS = 5;
const SPAN = WEEKS * 7;
const dayNum = (d: string) => Number(d.slice(8, 10));
const named = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { ...o, timeZone: "UTC" });
const mondayOf = (d: string) => addDays(d, -((weekdayOf(d) + 6) % 7));
const PARTS: { label: string; has: (h: number) => boolean }[] = [
  { label: "Morning", has: (h) => h < 12 },
  { label: "Afternoon", has: (h) => h >= 12 && h < 17 },
  { label: "Evening", has: (h) => h >= 17 },
];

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

/** Five-week calendar with the times of the chosen day beside it. Times are Dubai time, with the visitor's own time when it differs. */
export function SlotPicker({ today, maxDaysAhead, load, depsKey, value, onChange }: Props) {
  const first = mondayOf(today);
  const [grid, setGrid] = React.useState(first);
  const [days, setDays] = React.useState<Record<string, SlotOption[]> | null>(null);
  const [date, setDate] = React.useState<string | null>(null);
  const [error, setError] = React.useState(false);
  const tz = React.useMemo(localZone, []);
  const showLocal = React.useMemo(() => zoneDiffers(tz), [tz]);
  const last = addDays(today, maxDaysAhead);

  React.useEffect(() => { setGrid(first); }, [depsKey, first]);
  React.useEffect(() => {
    let live = true;
    setDays(null); setError(false);
    const from = grid < today ? today : grid;
    const span = Math.round((Date.parse(addDays(grid, SPAN)) - Date.parse(from)) / 86_400_000);
    load(from, span).then((d) => {
      if (!live) return;
      setDays(d);
      setDate((cur) => (cur && d[cur]?.length ? cur : Object.keys(d).sort()[0] ?? null));
    }).catch(() => live && setError(true));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grid, depsKey]);

  // Drop a selected time that is no longer offered.
  React.useEffect(() => {
    if (value && days && !Object.values(days).flat().some((s) => s.start === value.start)) onChange(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days]);

  const cells = Array.from({ length: SPAN }, (_, i) => addDays(grid, i));
  const slots = date && days ? days[date] ?? [] : [];
  const empty = days && Object.keys(days).length === 0;
  const a = grid < today ? today : grid;
  const z = cells[SPAN - 1];
  const months = a.slice(0, 7) === z.slice(0, 7) ? named(z, { month: "long", year: "numeric" }) : `${named(a, { month: "short" })} to ${named(z, { month: "short", year: "numeric" })}`;

  return (
    <div className="grid gap-x-10 gap-y-8 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div>
        <div className="flex h-11 items-center justify-between">
          <div className="text-[17px] font-medium">{months}</div>
          {(grid > first || addDays(grid, SPAN) <= last) && (
            <div className="flex gap-1.5">
              <button type="button" aria-label="Earlier dates" disabled={grid <= first} onClick={() => setGrid(addDays(grid, -SPAN))} className="grid h-11 w-11 place-items-center rounded-full bg-[#EEF2FA] disabled:opacity-40"><ChevronLeft className="h-5 w-5" /></button>
              <button type="button" aria-label="Later dates" disabled={addDays(grid, SPAN) > last} onClick={() => setGrid(addDays(grid, SPAN))} className="grid h-11 w-11 place-items-center rounded-full bg-[#EEF2FA] disabled:opacity-40"><ChevronRight className="h-5 w-5" /></button>
            </div>
          )}
        </div>
        <div className="mt-3 grid grid-cols-7 text-center text-[13px] text-muted-foreground" aria-hidden>{DOW.map((d) => <span key={d}>{d}</span>)}</div>
        <div className="mt-2 grid grid-cols-7 gap-1" role="group" aria-label="Choose a date">
          {cells.map((d, i) => {
            const has = !!days?.[d]?.length;
            const sel = d === date;
            return (
              <button key={d} type="button" disabled={!has} aria-pressed={sel} aria-label={`${named(d, { weekday: "long", day: "numeric", month: "long" })}${has ? "" : ", no times"}`}
                onClick={() => { setDate(d); if (d !== date) onChange(null); }}
                className={`grid h-12 place-content-center rounded-[16px] text-[17px] leading-none tabular-nums transition-colors ${sel ? "bg-[var(--night)] font-medium text-white" : has ? "bg-[#E9EEFB] font-medium text-foreground hover:bg-[#D5DFF8]" : "text-[#8A91A5]"}`}>
                {dayNum(d)}
                {(i === 0 || dayNum(d) === 1) && <span className="mt-1 text-[11px] font-normal leading-none">{named(d, { month: "short" })}</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div className="min-h-[220px]" aria-live="polite">
        {error && <p className="text-[15px] text-destructive">The times could not be loaded. Please refresh the page.</p>}
        {!days && !error && <p className="flex h-11 items-center gap-2 text-[15px] text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />Loading times</p>}
        {empty && <p className="text-[15px] text-muted-foreground">No open times in these weeks. Try later dates with the arrow.</p>}
        {date && slots.length > 0 && (
          <div key={date} className="sb-answer">
            <p className="flex h-11 items-center text-[17px] font-medium">{named(date, { weekday: "long", day: "numeric", month: "long" })}</p>
            <p className="text-[14px] text-muted-foreground">Dubai time{showLocal ? `. Your time (${tz.split("/").pop()!.replace(/_/g, " ")}) is underneath.` : ""}</p>
            <div role="group" aria-label="Choose a time">
              {PARTS.map((part) => {
                const list = slots.filter((s) => part.has(Number(hhmm(s.start, "Asia/Dubai").slice(0, 2))));
                return list.length > 0 && (
                  <div key={part.label} className="mt-4">
                    <div className="mb-2 text-[14px] text-muted-foreground">{part.label}</div>
                    <div className="grid grid-cols-3 gap-2">
                      {list.map((s) => {
                        const sel = value?.start === s.start;
                        return (
                          <button key={s.start} type="button" aria-pressed={sel} onClick={() => onChange(s)}
                            className={`min-h-[48px] rounded-full px-2 text-center leading-tight transition-colors ${sel ? "bg-[var(--night)] text-white" : "bg-[#EEF2FA] hover:bg-[#D5DFF8]"}`}>
                            <span className="block text-[16px] font-medium tabular-nums">{hhmm(s.start, "Asia/Dubai")}</span>
                            {showLocal && <span className={`block text-[12px] tabular-nums ${sel ? "text-white/80" : "text-muted-foreground"}`}>{hhmm(s.start, tz)}</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
