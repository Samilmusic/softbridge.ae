import { EnquiryForm } from "@/components/platform/EnquiryForm";
import { SITE, WA_LINK } from "@/lib/site";

/** "Get your price in writing": the quotation form of the homepage and of the UAE page. */
export function QuoteSection() {
  return (
    <section id="quote" className="scroll-mt-20 px-2 md:px-4">
      <div className="relative isolate overflow-hidden rounded-[32px] bg-[var(--night)] py-10 text-white md:rounded-[36px] lg:py-20">
        <div className="sb-container grid gap-9 lg:grid-cols-[1fr_minmax(0,540px)] lg:gap-14">
          <div>
            <h2 className="sb-h2 !text-white md:!text-[60px] md:!leading-none">Get your price in writing</h2>
            <p className="mt-5 max-w-[24em] text-[19px] leading-relaxed lg:text-[21px]">Free, itemised, within one working day.</p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              <a href={WA_LINK} target="_blank" rel="noopener noreferrer" className="sb-btn-light !bg-white">WhatsApp</a>
              <a href={`tel:+${SITE.phoneRaw}`} className="sb-btn-light !bg-white">{SITE.phone}</a>
            </div>
          </div>
          <div className="text-foreground"><EnquiryForm title="Your quotation" submitLabel="Send me the price" messageLabel="Anything we should know? (optional)" /></div>
        </div>
      </div>
    </section>
  );
}
