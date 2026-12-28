// What the visitor has told us so far, kept in this browser tab and carried into WhatsApp, quotations and bookings
// so nobody has to repeat it. It holds business requirements only, never contact details.
import * as React from "react";
import type { Answers, Intent } from "@/lib/intent";
import { goodsByKey } from "@/lib/kinds";
import { waLink } from "@/lib/site";

/** The name the visitor would like, and the look of its logo (src/components/simulator/artwork.ts). */
export interface Brand { name: string; style: number; color: number }
export interface Brief {
  text: string; label: string; place: string; market: string; premises: string; sells: string;
  visas: number | null; shareholders: number | null; remote: boolean;
  options: string[]; activity: string; price: string;
  /** Undefined until the visitor was asked; an empty name means they have none yet. */
  brand?: Brand;
  /** What the visitor added in their own words, by question. */
  words?: [string, string][];
  /** Follow-up answers, so another page can pick up exactly where the visitor stopped. */
  answers: Answers;
}
export const MARKET_LABEL: Record<string, string> = { uae_public: "The public in the UAE", uae_b2b: "Companies in the UAE", uae_online: "Shoppers online in the UAE", international: "Clients outside the UAE", online: "Online customers abroad" };
export const OFFICE_LABEL: Record<string, string> = { none: "No office", flexi: "Shared desk", office: "Private office", retail: "Shop or outlet", warehouse: "Warehouse or workshop" };

const ASKED: Record<string, string> = { nature: "What it does", kind: "What it does, more exactly", emirate: "Place, as described", market: "Customers, as described", detail: "Products or field, as described", office: "Workspace, as described", visas: "People, as described", remote: "Where they are now", extra: "Also mentioned" };
function ownWords(a: Answers): [string, string][] {
  const said = Object.entries(a.own ?? {}).filter(([, v]) => v).map(([k, v]) => [ASKED[k] ?? "Also mentioned", v!] as [string, string]);
  return [...(a.extra && a.extra !== "own" ? [["Also asked", a.extra] as [string, string]] : []), ...said, ...(a.notes?.length ? [["Remarks", a.notes.join(" / ")] as [string, string]] : [])];
}
export function briefFrom(i: Intent, answers: Answers = {}, more: { options?: string[]; activity?: string; price?: string; brand?: Brand } = {}): Brief {
  return {
    text: i.text, label: i.label || i.reserved || "",
    place: i.emirateIsMarket ? `Customers in ${i.emirate}, office not decided` : i.emirate ? (i.area && i.area !== i.emirate ? `${i.area}, ${i.emirate}` : i.emirate) : i.anyEmirate ? "Not decided" : "",
    market: i.market ? MARKET_LABEL[i.market] ?? "" : "", premises: i.office ? OFFICE_LABEL[i.office] : "", sells: goodsByKey(i.detail)?.label ?? "",
    visas: i.visas, shareholders: i.shareholders, remote: !!i.remote,
    options: more.options ?? [], activity: more.activity ?? "", price: more.price ?? "", answers, brand: more.brand, words: ownWords(answers),
  };
}
export function briefLines(b: Brief): [string, string][] {
  const same = b.text.trim().toLowerCase() === b.label.toLowerCase();
  return ([
    ["Company name (proposed)", b.brand?.name ?? ""], ["Business", b.text.trim() || b.label], ["Type", same || !b.text ? "" : b.label], ["Selling", b.sells], ["Location", b.place], ["Customers", b.market], ["Premises", b.premises],
    ["Visas", b.visas === null ? "" : String(b.visas)], ["Shareholders", b.shareholders === null ? "" : String(b.shareholders)], ["Setting up from abroad", b.remote ? "Yes" : ""],
    ...(b.words ?? []),
    ["Options shown", b.options.join(", ")], [/^[\d][\w.-]* /.test(b.activity) || /\(\d[\w.-]*\)/.test(b.activity) ? "Activity on the authority's list" : "Activity to be confirmed", b.activity], ["Price shown", b.price],
  ] as [string, string][]).filter(([, v]) => v);
}
export const briefText = (b: Brief) => briefLines(b).map(([k, v]) => `${k}: ${v}`).join("\n");
export const briefTopic = (b: Brief) => (b.label || b.text || "Company setup").slice(0, 120);
export const briefWhatsApp = (b: Brief) => waLink(`Hello Soft Bridge, I would like a written quotation.\n\n${briefText(b)}`);
export const briefBooking = (b: Brief, mode?: "in_person" | "online") => `/book-consultation?${mode ? `mode=${mode}&` : ""}topic=${encodeURIComponent(briefTopic(b))}&details=${encodeURIComponent(briefText(b).slice(0, 1500))}`;

const KEY = "sb-brief", EVENT = "sb-brief";
export function saveBrief(b: Brief | null) {
  // Pages that do not ask for the name keep the one already given for the same business.
  if (b && !b.brand) { const old = loadBrief(); if (old?.brand && old.text === b.text) b = { ...b, brand: old.brand }; }
  try { if (b) sessionStorage.setItem(KEY, JSON.stringify(b)); else sessionStorage.removeItem(KEY); window.dispatchEvent(new Event(EVENT)); } catch { /* storage blocked: links still carry the brief */ }
}
export function loadBrief(): Brief | null {
  try { const b = JSON.parse(sessionStorage.getItem(KEY) || "null"); return b && typeof b.text === "string" && Array.isArray(b.options) && b.answers ? (b as Brief) : null; } catch { return null; }
}
/** The saved brief, or null during server rendering and for visitors who have not described a business. */
export function useBrief(): Brief | null {
  const [b, setB] = React.useState<Brief | null>(null);
  React.useEffect(() => { const f = () => setB(loadBrief()); f(); window.addEventListener(EVENT, f); return () => window.removeEventListener(EVENT, f); }, []);
  return b;
}
/** Every general WhatsApp link on the page opens with the visitor's requirements once we know them. */
export function useBriefedWhatsApp() {
  React.useEffect(() => {
    const f = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href^='https://wa.me/']") as HTMLAnchorElement | null;
      const b = a && loadBrief();
      if (a && b && !a.dataset.own) a.href = briefWhatsApp(b);
    };
    document.addEventListener("click", f, true); document.addEventListener("auxclick", f, true);
    return () => { document.removeEventListener("click", f, true); document.removeEventListener("auxclick", f, true); };
  }, []);
}
