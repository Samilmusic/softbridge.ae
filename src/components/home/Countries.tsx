// The four companies we open, side by side with the same facts in the same order. US and UK wording comes from
// src/data/global.ts and Singapore's from src/data/singapore.ts; a time or an inclusion that is not confirmed there does not
// belong here. Singapore has no approved price or delivery time of ours, so it shows a quotation and ACRA's own times.
import { ArrowRight, Check } from "lucide-react";
import { media } from "@/components/global/Scenes";
import { DELIVERY, PACKAGE, PATH, PRICE, US_COVERED } from "@/data/global";
import { ACRA_FEE, SG_QUOTE } from "@/data/singapore";
import { LICENCE_FROM, VISA_FROM, aed } from "@/data/packages";
import "./countries.css";

interface Company { id: string; name: string; kind: string; photo: string; alt: string; at?: string; fit: string; from?: boolean; price: string; covers: string; time: string; timeNote: string; visa: string; list: string; items: string[]; href: string; go: string }
const COMPANIES: Company[] = [
  {
    id: "uae", name: "UAE company", kind: "Dubai and all seven emirates, free zone or mainland", photo: "ae-dubai-pane", alt: "Dubai with the Burj Khalifa at sunrise", at: "50% 22%",
    fit: "Choose it if you want to live, work or trade in the UAE.",
    from: true, price: aed(LICENCE_FROM), covers: `Licence only. With your visa, from ${aed(VISA_FROM).replace(" ", "\u00a0")}.`,
    time: "Often within days", timeNote: "For a simple free zone licence. Mainland takes longer.",
    visa: "Yes, with a visa package",
    list: "What we do for you", items: ["Trade licence", "Residence visa and Emirates ID", "Tax registration", "Bank account application", "Office or desk"],
    href: "/uae-company-formation", go: "Start in the UAE",
  },
  {
    id: "usa", name: "US LLC", kind: "American limited liability company", photo: "us-midtown", alt: "Midtown Manhattan and the Empire State Building at sunset",
    fit: "Choose it if your customers or selling platforms are American.",
    price: PRICE.usa.text, covers: `First year, all inclusive, in ${US_COVERED.join(" or ")}.`,
    time: DELIVERY.usa[0].time, timeNote: "Your EIN, the US tax number, takes about 2 weeks.",
    visa: "No visa. You can own it from abroad",
    list: "Included in the price", items: PACKAGE.usa.items.map((i) => i.t),
    href: PATH.usa, go: "Start a US LLC",
  },
  {
    id: "uk", name: "UK Ltd", kind: "British limited company", photo: "uk-tower", alt: "Tower Bridge in London", at: "50% 12%",
    fit: "Choose it if your customers or suppliers are British.",
    price: PRICE.uk.text, covers: "First year, all inclusive.",
    time: DELIVERY.uk[0].time, timeNote: "Including the identity check for Companies House.",
    visa: "No visa. You can own it from abroad",
    list: "Included in the price", items: PACKAGE.uk.items.map((i) => i.t),
    href: PATH.uk, go: "Start a UK Ltd",
  },
  {
    id: "singapore", name: "Singapore Pte. Ltd.", kind: "Singapore private limited company", photo: "sg-bay", alt: "The Singapore skyline around Marina Bay",
    fit: "Choose it if you want to sell and grow across Asia.",
    price: SG_QUOTE, covers: `Priced for your case. ACRA's own fees to register are ${ACRA_FEE}.`,
    time: "Up to ACRA", timeNote: "Most are approved soon after payment. Some take 15 working days or longer.",
    visa: "No visa. An Employment Pass is a separate application",
    list: "What we can quote", items: ["Registration with ACRA", "Resident director support", "Company secretary and address", "Annual filings and accounts", "Bank account application"],
    href: PATH.singapore, go: "Start in Singapore",
  },
];

export function Countries() {
  return (
    <section id="countries" className="scroll-mt-20 pt-16 lg:pt-28">
      <div className="sb-container">
        <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr] lg:items-end lg:gap-16">
          <h2 className="sb-h2 lg:!text-[56px] lg:!leading-none">Which company do you need?</h2>
          <p className="text-[18px] leading-relaxed text-[#2F374E] lg:text-[19px]">We do <a href="/uae-company-formation#dubai" className="sb-link">business setup in Dubai</a> and the other emirates, <a href={PATH.usa} className="sb-link">US LLC formation</a>, <a href={PATH.uk} className="sb-link">UK company formation</a> and <a href={PATH.singapore} className="sb-link">Singapore company formation</a>. Start from where you want to sell and where you want to live.</p>
        </div>
        <nav aria-label="Jump to a company" className="hc-jump">{COMPANIES.map((c) => <a key={c.id} href={`#company-${c.id}`}><b>{c.name}</b>{c.from ? "from " : ""}{c.price}</a>)}</nav>
        <ul className="sb-panel hc">
          {COMPANIES.map((c) => (
            <li key={c.id} id={`company-${c.id}`}>
              <img src={media(c.photo)} alt={c.alt} width={1100} height={982} loading="lazy" decoding="async" style={{ objectPosition: c.at }} />
              <div className="hc-name"><h3>{c.name}</h3><p>{c.kind}</p></div>
              <p className="hc-fit">{c.fit}</p>
              <p className="hc-price">{c.from && <small>from </small>}<b data-text={!/\d/.test(c.price) || undefined}>{c.price}</b><span>{c.covers}</span></p>
              <dl>
                <div><dt>Time</dt><dd><b>{c.time}</b>{c.timeNote}</dd></div>
                <div><dt>Residence visa</dt><dd>{c.visa}</dd></div>
              </dl>
              <div className="hc-list"><h4>{c.list}</h4><ul>{c.items.map((t) => <li key={t}><Check aria-hidden />{t}</li>)}</ul></div>
              <a href={c.href} className="sb-btn">{c.go}<ArrowRight className="h-4 w-4" aria-hidden /></a>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap items-start justify-between gap-x-10 gap-y-3 text-[16px] leading-relaxed text-muted-foreground">
          <p className="max-w-[46em]">Times start when we have your payment and papers. Banks and authorities make their own decisions.</p>
          <p>Not sure? <a href="/insights/us-llc-or-uk-ltd-or-uae-company" className="sb-link">Read the full comparison</a>, use the <a href="/calculator" className="sb-link">UAE business setup calculator</a> or see <a href="/pricing" className="sb-link">all prices</a>.</p>
        </div>
      </div>
    </section>
  );
}
