// Comparison list shared across pages (kept in this browser only).
import * as React from "react";

const KEY = "sb.compare";
const listeners = new Set<() => void>();
let keys: string[] = [];
let loaded = false;
function load() { if (loaded || typeof window === "undefined") return; loaded = true; try { keys = JSON.parse(localStorage.getItem(KEY) || "[]").filter((x: unknown) => typeof x === "string").slice(0, 4); } catch { keys = []; } }
function save(next: string[]) { keys = next; try { localStorage.setItem(KEY, JSON.stringify(keys)); } catch { /* private mode */ } listeners.forEach((l) => l()); }
const EMPTY: string[] = [];

export const MAX_COMPARE = 4;
export function useCompare() {
  const current = React.useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, () => { load(); return keys; }, () => EMPTY);
  return {
    keys: current,
    toggle: (k: string) => save(current.includes(k) ? current.filter((x) => x !== k) : [...current, k].slice(-MAX_COMPARE)),
    set: (ks: string[]) => save(ks.slice(0, MAX_COMPARE)),
    clear: () => save([]),
  };
}

/** Slim bar that appears once two or more places are in the comparison. */
export function CompareBar() {
  const { keys: ks, clear } = useCompare();
  if (ks.length < 1) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/15 bg-[var(--midnight)] text-white shadow-[0_-10px_30px_rgb(0_0_0/0.25)]">
      <div className="sb-container flex items-center gap-3 py-2.5">
        <p className="min-w-0 flex-1 truncate text-[13.5px]">{ks.length} in your comparison{ks.length < 2 ? ". Add one more to compare side by side." : ""}</p>
        <button type="button" onClick={clear} className="text-[13px] text-white/60 underline-offset-4 hover:text-white hover:underline">Clear</button>
        <a href={`/compare?items=${ks.join(",")}`} aria-disabled={ks.length < 2} className={`sb-btn-champagne !min-h-[40px] !px-4 ${ks.length < 2 ? "pointer-events-none opacity-50" : ""}`}>Compare</a>
      </div>
    </div>
  );
}
