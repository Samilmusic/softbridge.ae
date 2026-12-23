// PDF copy of a saved estimate. jspdf is loaded only when the visitor asks for the file.
import { CATEGORY_LABEL, formatAed, type CalcInput } from "@/lib/calculator";
import type { runCalculator } from "@/lib/enquiry.functions";
import { profileBySlug } from "@/lib/kinds";
import { SITE, OFFICE } from "@/lib/site";

type Result = Awaited<ReturnType<typeof runCalculator>>;
export const MARKETS: [CalcInput["market"], string][] = [["uae_public", "The public in the UAE (shop, outlet, walk-in)"], ["uae_b2b", "Businesses in the UAE"], ["international", "Clients outside the UAE"], ["uae_online", "Shoppers online in the UAE"], ["online", "Online customers abroad"], ["not_sure", "Not decided yet"]];
export const OFFICES: [CalcInput["office"], string][] = [["none", "No office needed"], ["flexi", "Flexi desk / co-working"], ["office", "Private office"], ["retail", "Shop or outlet"], ["warehouse", "Warehouse / industrial unit"]];

export async function downloadPdf(ref: string, name: string, input: CalcInput, result: Result) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = 595, M = 48; let y = 56;
  const line = (t: string, size = 10, bold = false, color: [number, number, number] = [30, 34, 54]) => {
    doc.setFont("helvetica", bold ? "bold" : "normal"); doc.setFontSize(size); doc.setTextColor(...color);
    for (const l of doc.splitTextToSize(t, W - M * 2) as string[]) { if (y > 780) { doc.addPage(); y = 56; } doc.text(l, M, y); y += size + 4; }
  };
  line("SOFT BRIDGE", 9, true, [140, 111, 60]); line("Business setup estimate", 20, true); y += 4;
  line(`Reference ${ref}  ·  Prepared for ${name}  ·  ${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`, 9, false, [100, 110, 130]); y += 10;
  line("Your requirements", 12, true);
  line(`Activity: ${profileBySlug(input.activity)?.name ?? "Other"}${input.activityText ? ` — ${input.activityText}` : ""}`);
  line(`Emirate: ${input.emirate === "any" ? "No preference" : input.emirate}   Shareholders: ${input.shareholders}   Visas: ${input.visas}`);
  line(`Office: ${OFFICES.find((o) => o[0] === input.office)![1]}   Market: ${MARKETS.find((m) => m[0] === input.market)![1]}`); y += 10;
  line("Recommended route", 12, true);
  line(`${result.route === "mainland" ? "Mainland" : result.route === "free_zone" ? "Free zone" : "Mainland or free zone"}. ${result.routeReason}`); y += 10;
  line("Shortlist", 12, true);
  for (const s of result.shortlist) {
    y += 4; line(`${s.name} (${s.emirate})`, 11, true);
    s.reasons.forEach((r) => line(`•  ${r}`));
    s.limits?.forEach((r) => line(`Note: ${r}`, 9, false, [100, 110, 130]));
    if (s.priced) {
      s.lines.forEach((l) => line(`${l.label}${l.qty > 1 ? ` × ${l.qty}` : ""} — ${formatAed(l.amount)}  [${CATEGORY_LABEL[l.category]}, verified ${l.verifiedOn}]`, 9));
      line(`VAT (5% where applicable): ${formatAed(s.vat)}   Estimated total: ${formatAed(s.total)}`, 10, true);
    } else line("Fees: to be confirmed in a written, itemised quotation.", 9, false, [100, 110, 130]);
  }
  y += 10; line("Important notes", 12, true);
  result.notes.forEach((n) => line(`•  ${n}`, 9));
  line("•  This document is an estimate, not a quotation or an offer. Authority fees are set by the authorities and may change. Eligibility, licences, visas and bank accounts are decided by the relevant authority or bank.", 9);
  y += 14; line(`${SITE.name}  ·  ${OFFICE.full}`, 8, false, [100, 110, 130]);
  line(`${SITE.phone}  ·  ${SITE.email}  ·  softbridge.ae`, 8, false, [100, 110, 130]);
  doc.save(`soft-bridge-estimate-${ref}.pdf`);
}
