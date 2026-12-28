import * as React from "react";
import { EnquiryForm } from "@/components/platform/EnquiryForm";
import type { Place } from "@/lib/choose";
import { SITE, WA_LINK } from "@/lib/site";

/** "Get your price in writing": the quotation form of the homepage and of the UAE page. `choose` asks which company it is for. */
const PLACE: Record<string, Place | undefined> = { "UAE company": "uae", "US LLC": "usa", "UK Ltd": "uk", "Singapore Pte. Ltd.": "singapore" };
const COMPANIES = ["UAE company", "US LLC", "UK Ltd", "Singapore Pte. Ltd.", "Not sure yet"];
export function QuoteSection({ choose = false }: { choose?: boolean }) {
  const [company, setCompany] = React.useState("");
  return (
    <section id="quote" className="scroll-mt-20 px-2 md:px-4">
      <div className="relative isolate overflow-hidden rounded-[32px] bg-[var(--night)] py-10 text-white md:rounded-[36px] lg:py-20">
        <div className="sb-container grid gap-9 lg:grid-cols-[1fr_minmax(0,540px)] lg:gap-14">
          <div>
            <h2 className="sb-h2 !text-white md:!text-[60px] md:!leading-none">Get your price in writing</h2>
            <p className="mt-5 max-w-[24em] text-[19px] leading-relaxed lg:text-[21px]">Free, itemised, within one working day.</p>
            {choose && (
              <fieldset className="mt-8">
                <legend className="text-[17px]">Which company is it for?</legend>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  {COMPANIES.map((c) => (
                    <label key={c} className="inline-flex min-h-[48px] cursor-pointer items-center rounded-full border border-white/35 px-5 text-[16px] font-medium transition-colors hover:bg-white/15 has-[:checked]:border-white has-[:checked]:bg-white has-[:checked]:text-foreground has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-white">
                      <input type="radio" name="company" value={c} checked={company === c} onChange={() => setCompany(c)} className="sr-only" />{c}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            <div className="mt-7 flex flex-wrap gap-2.5">
              <a href={WA_LINK} data-place={PLACE[company]} target="_blank" rel="noopener noreferrer" className="sb-btn-light !bg-white">WhatsApp</a>
              <a href={`tel:+${SITE.phoneRaw}`} className="sb-btn-light !bg-white">{SITE.phone}</a>
            </div>
          </div>
          <div className="text-foreground"><EnquiryForm country={PLACE[company]} interest={company === "Not sure yet" ? "Choosing between the UAE, US, UK and Singapore" : company || undefined} title="Your quotation" submitLabel="Send me the price" messageLabel="Anything we should know? (optional)" /></div>
        </div>
      </div>
    </section>
  );
}
