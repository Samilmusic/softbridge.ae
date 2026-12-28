// What the visitor told us, whichever country it was about: the UAE brief (src/lib/brief.ts), the answers from the US, UK and
// Singapore pages, or the first description on the homepage. Quotation forms, WhatsApp links and the booking page read it here.
import * as React from "react";
import { type TripId } from "@/data/global";
import { briefLines, briefTopic, loadBrief, saveBrief } from "@/lib/brief";
import type { Place } from "@/lib/choose";
import { countryName, tripLines, tripTopic, type Trip } from "@/lib/global";
import { WA_LINK, waLink } from "@/lib/site";

const BRIEF = "sb-brief", EVENT = "sb-brief", TRIP = "sb-trip-", LAST = "sb-trip-last", DESK = "sb-desk-told";
/** What the homepage heard. `idea` is the visitor's own sentence. */
export interface DeskNote { idea: string; topic: string; lines: [string, string][] }
const TRIPS: TripId[] = ["usa", "uk", "singapore"];
type Newest = TripId | "desk";
/** Remembers the newest answers outside the UAE brief and how that brief looked then; a brief that changed since is newer. */
const snapshot = (c: Newest) => sessionStorage.setItem(LAST, JSON.stringify([c, sessionStorage.getItem(BRIEF)]));
function newest(): Newest | null {
  try { const [c, uae] = JSON.parse(sessionStorage.getItem(LAST) || "[]"), now = sessionStorage.getItem(BRIEF); return (TRIPS.includes(c) || c === "desk") && (!now || now === uae) ? c : null; } catch { return null; }
}
/** Answers from the other country pages are kept apart from the UAE brief, so the simulator and price tools never mix them up. */
export function saveTrip(country: TripId, t: Trip | null) {
  try { if (t) { sessionStorage.setItem(TRIP + country, JSON.stringify(t)); snapshot(country); } else sessionStorage.removeItem(TRIP + country); window.dispatchEvent(new Event(EVENT)); } catch { /* storage blocked: links still carry the answers */ }
}
export function loadTrip(country: TripId): Trip | null {
  try { const t = JSON.parse(sessionStorage.getItem(TRIP + country) || "null"); return t?.country === country && t.replies?.idea?.text ? (t as Trip) : null; } catch { return null; }
}
export function saveDesk(n: DeskNote | null) {
  try {
    if (n) { const s = JSON.stringify(n); if (s === sessionStorage.getItem(DESK)) return; sessionStorage.setItem(DESK, s); snapshot("desk"); } else sessionStorage.removeItem(DESK);
    window.dispatchEvent(new Event(EVENT));
  } catch { /* storage blocked */ }
}
function loadDesk(): DeskNote | null {
  try { const n = JSON.parse(sessionStorage.getItem(DESK) || "null"); return n?.idea && Array.isArray(n.lines) ? (n as DeskNote) : null; } catch { return null; }
}
/** What a visitor told us, whichever country it was about. */
export interface Told { topic: string; lines: [string, string][]; text: string; clear: () => void }
const fromLines = (topic: string, lines: [string, string][], clear: () => void): Told => ({ topic, lines, text: lines.map(([k, v]) => `${k}: ${v}`).join("\n"), clear });
export const toldTrip = (t: Trip): Told => fromLines(tripTopic(t), tripLines(t), () => saveTrip(t.country, null));
const toldBrief = (): Told | null => { const b = loadBrief(); return b && fromLines(briefTopic(b), briefLines(b), () => saveBrief(null)); };
const toldDesk = (): Told | null => { const n = loadDesk(); return n && fromLines(n.topic, n.lines, () => saveDesk(null)); };
const forget = () => { saveBrief(null); saveDesk(null); TRIPS.forEach((c) => saveTrip(c, null)); };
/** The business in the visitor's own words, wherever they last described it. */
function idea(): string {
  const last = newest(), all = [last === "desk" ? loadDesk()?.idea : last ? loadTrip(last)?.replies.idea?.text : null, loadBrief()?.text, loadDesk()?.idea, ...TRIPS.map((c) => loadTrip(c)?.replies.idea?.text)];
  return all.find((x) => x?.trim())?.trim() ?? "";
}
const DESTINATION: Record<Place, string> = { uae: "UAE", ...countryName };
/**
 * `place` limits it to one country, so a message sent from the US page never asks for a UAE licence. If nothing was answered for
 * that country yet, only the description of the business comes along. Without `place` the latest answers count.
 */
export function loadTold(place?: Place): Told | null {
  if (!place) {
    const last = newest(), t = last === "desk" ? toldDesk() : last ? loadTrip(last) : null;
    return (t && ("text" in t ? t : toldTrip(t))) || toldBrief() || toldDesk();
  }
  if (place === "uae") { const b = toldBrief(); if (b) return b; } else { const t = loadTrip(place); if (t) return toldTrip(t); }
  const text = idea();
  return text ? fromLines(`${DESTINATION[place]} company formation: ${text}`.slice(0, 120), [["Destination", DESTINATION[place]], ["Business", text]], forget) : null;
}
export function useTold(place?: Place): Told | null {
  const [t, setT] = React.useState<Told | null>(null);
  React.useEffect(() => { const f = () => setT(loadTold(place)); f(); window.addEventListener(EVENT, f); return () => window.removeEventListener(EVENT, f); }, [place]);
  return t;
}
export const toldWhatsApp = (t: Told, about = "") => waLink(`Hello Soft Bridge, I would like a written quotation.\n\n${about ? `About: ${about}\n` : ""}${t.text}`);
export const toldBooking = (t: Told) => `/book-consultation?mode=online&topic=${encodeURIComponent(t.topic)}&details=${encodeURIComponent(t.text.slice(0, 1500))}`;

const IN: Record<Place, string> = { uae: "the UAE", usa: "the United States", uk: "the United Kingdom", singapore: "Singapore" };
/** The country a page is about, or undefined where all three are offered. */
export function placeOf(path: string): Place | undefined {
  const m = /^\/(uae|usa|uk|singapore)-company-formation\/?$/.exec(path);
  return m ? (m[1] as Place) : /^\/(mainland|free-zones|remote-company-setup|calculator)(\/|$)/.test(path) ? "uae" : undefined;
}
/** A general WhatsApp link, opened from this page by this visitor. */
export function contactWhatsApp(place: Place | undefined, about = ""): string {
  const t = loadTold(place);
  return t ? toldWhatsApp(t, about) : about ? waLink(`Hello Soft Bridge, I have a question about ${about}.`) : place ? waLink(`Hello Soft Bridge, I would like to start a company in ${IN[place]}.`) : WA_LINK;
}
/** A booking link with what the visitor told us. A subject or a meeting type that is already in the link stays. */
export function contactBooking(href: string, place: Place | undefined, about = ""): string {
  const u = new URL(href, "https://softbridge.ae"), t = loadTold(place), q = u.searchParams;
  if (q.get("details")) return href;
  const topic = q.get("topic") || about || t?.topic || (place ? `${DESTINATION[place]} company formation` : "");
  if (topic) q.set("topic", topic.slice(0, 150));
  if (t) q.set("details", t.text.slice(0, 1500));
  return `${u.pathname}${q.size ? `?${q}` : ""}${u.hash}`;
}
/**
 * Every general WhatsApp and booking link on the page is completed at the moment it is used, with the destination and the
 * business as they are then. `data-own` marks a link that already carries its own message, `data-place` one for a given country.
 */
export function useToldLinks(about?: string) {
  React.useEffect(() => {
    const f = (e: Event) => {
      const a = (e.target as Element | null)?.closest?.("a[href^='https://wa.me/'], a[href^='/book-consultation']") as HTMLAnchorElement | null;
      if (!a || a.dataset.own !== undefined) return;
      const place = (a.dataset.place as Place | undefined) || placeOf(window.location.pathname), first = (a.dataset.link ??= a.getAttribute("href")!);
      a.setAttribute("href", first.startsWith("/") ? contactBooking(first, place, about) : contactWhatsApp(place, about));
    };
    // Pressing comes before clicking, so "open in a new tab" from the menu gets the same link.
    const on = ["pointerdown", "click", "auxclick"] as const;
    on.forEach((k) => document.addEventListener(k, f, true));
    return () => on.forEach((k) => document.removeEventListener(k, f, true));
  }, [about]);
}
