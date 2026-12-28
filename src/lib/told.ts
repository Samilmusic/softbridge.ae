// What the visitor told us, whichever country it was about: the UAE brief (src/lib/brief.ts) or the answers from the US and
// UK pages. Quotation forms, WhatsApp links and the booking page read it from here.
import * as React from "react";
import { PATH, type CountryId } from "@/data/global";
import { briefLines, briefTopic, loadBrief, saveBrief } from "@/lib/brief";
import { tripLines, tripTopic, type Trip } from "@/lib/global";
import { waLink } from "@/lib/site";

const BRIEF = "sb-brief", EVENT = "sb-brief", TRIP = "sb-trip-", LAST = "sb-trip-last";
/** Remembers the newest US or UK answers and how the UAE brief looked then; a UAE brief that changed since is newer. */
const snapshot = (c: CountryId) => sessionStorage.setItem(LAST, JSON.stringify([c, sessionStorage.getItem(BRIEF)]));
function latestTrip(): CountryId | null {
  try { const [c, uae] = JSON.parse(sessionStorage.getItem(LAST) || "[]"), now = sessionStorage.getItem(BRIEF); return (c === "usa" || c === "uk") && (!now || now === uae) ? c : null; } catch { return null; }
}
/** Answers from the US and UK pages are kept apart from the UAE brief, so the simulator and price tools never mix them up. */
export function saveTrip(country: CountryId, t: Trip | null) {
  try { if (t) { sessionStorage.setItem(TRIP + country, JSON.stringify(t)); snapshot(country); } else sessionStorage.removeItem(TRIP + country); window.dispatchEvent(new Event(EVENT)); } catch { /* storage blocked: links still carry the answers */ }
}
export function loadTrip(country: CountryId): Trip | null {
  try { const t = JSON.parse(sessionStorage.getItem(TRIP + country) || "null"); return t?.country === country && t.replies?.idea?.text ? (t as Trip) : null; } catch { return null; }
}
/** What a visitor told us, whichever country it was about. */
export interface Told { topic: string; lines: [string, string][]; text: string; clear: () => void }
const fromLines = (topic: string, lines: [string, string][], clear: () => void): Told => ({ topic, lines, text: lines.map(([k, v]) => `${k}: ${v}`).join("\n"), clear });
export const toldTrip = (t: Trip): Told => fromLines(tripTopic(t), tripLines(t), () => saveTrip(t.country, null));
/** `country` limits it to one country page; without it the latest answers count. */
export function loadTold(country?: CountryId): Told | null {
  const last = country ?? latestTrip();
  if (last) { const t = loadTrip(last); if (t || country) return t && toldTrip(t); }
  const b = loadBrief(); return b && fromLines(briefTopic(b), briefLines(b), () => saveBrief(null));
}
export function useTold(country?: CountryId): Told | null {
  const [t, setT] = React.useState<Told | null>(null);
  React.useEffect(() => { const f = () => setT(loadTold(country)); f(); window.addEventListener(EVENT, f); return () => window.removeEventListener(EVENT, f); }, [country]);
  return t;
}
export const toldWhatsApp = (t: Told) => waLink(`Hello Soft Bridge, I would like a written quotation.\n\n${t.text}`);
export const toldBooking = (t: Told) => `/book-consultation?mode=online&topic=${encodeURIComponent(t.topic)}&details=${encodeURIComponent(t.text.slice(0, 1500))}`;
const pageCountry = (): CountryId | undefined => (Object.keys(PATH) as CountryId[]).find((c) => window.location.pathname.replace(/\/$/, "") === PATH[c]);
/** Every general WhatsApp link on the page opens with the visitor's requirements once we know them. */
export function useToldWhatsApp() {
  React.useEffect(() => {
    const f = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href^='https://wa.me/']") as HTMLAnchorElement | null;
      if (!a || a.dataset.own !== undefined) return;
      const c = pageCountry(), t = loadTold(c);
      if (t) a.href = toldWhatsApp(t); else if (c) a.href = waLink(`Hello Soft Bridge, I would like to start a company in the ${c === "usa" ? "United States" : "United Kingdom"}.`);
    };
    document.addEventListener("click", f, true); document.addEventListener("auxclick", f, true);
    return () => { document.removeEventListener("click", f, true); document.removeEventListener("auxclick", f, true); };
  }, []);
}
