import { Check } from "lucide-react";
import { ZoneLogo } from "@/components/platform/ZoneLogo";
import { MAINLAND_FROM, PRICE_CONDITIONS, VAT_NOTE, ZONE_PRICES, aed, zonePrice } from "@/data/packages";

function PriceRow({ label, price, abroad }: { label: string; price: number; abroad?: number }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3">
      <dt className="text-[16px]">{label}</dt>
      <dd className="text-right"><span className="block whitespace-nowrap text-[22px] font-medium leading-tight tracking-[-0.03em] tabular-nums">{aed(price)}</span>{abroad && <span className="block whitespace-nowrap text-[14.5px] text-muted-foreground tabular-nums">{aed(abroad)} if abroad</span>}</dd>
    </div>
  );
}

/** Every confirmed price, one card per free zone, then the mainland. */
export function PriceList() {
  return (
    <div>
      <div className="grid gap-4 md:grid-cols-2">
        {ZONE_PRICES.map((z) => (
          <article key={z.slug} className="sb-card flex flex-col p-6 sm:p-7">
            <div className="flex items-center justify-between gap-4">
              <div><h3 className="text-[22px] font-medium leading-tight tracking-[-0.02em]"><a href={`/free-zones/${z.slug}`} className="hover:underline">{z.name}</a></h3><p className="mt-1 text-[15px] text-muted-foreground">Free zone in {z.emirate}</p></div>
              <ZoneLogo slug={z.slug} name={z.name} size="sm" decorative flush />
            </div>
            <dl className="mt-5 divide-y divide-foreground/10 border-y border-foreground/10">
              {z.licence && <PriceRow label="Licence only" price={z.licence} />}
              <PriceRow label="One person, with visa" price={z.one} abroad={z.oneAbroad} />
              {z.two && <PriceRow label="Two people, with visas" price={z.two} abroad={z.twoAbroad} />}
            </dl>
            {z.note && <p className="mt-4 text-[16px] font-medium text-primary">{z.note}</p>}
            <p className="mt-4 text-[15px] font-medium">Included with a visa</p>
            <ul className="mt-2 space-y-1.5 text-[15.5px] leading-snug">{z.includes.map((x) => <li key={x} className="flex gap-2.5"><Check className="mt-0.5 h-[18px] w-[18px] shrink-0 text-primary" aria-hidden />{x}</li>)}</ul>
          </article>
        ))}
      </div>
      <article className="sb-dark mt-4 flex flex-wrap items-end justify-between gap-5 rounded-[28px] p-6 sm:p-7">
        <div><h3 className="text-[22px] font-medium tracking-[-0.02em]">Mainland company</h3><p className="mt-1 text-[16px]">The activity sets the price.</p></div>
        <p className="text-[32px] font-medium leading-none tracking-[-0.04em] tabular-nums">From {aed(MAINLAND_FROM)}</p>
      </article>
      <p className="mt-5 max-w-[48em] text-[16px] leading-relaxed text-muted-foreground">A professional website is free with every price here. {PRICE_CONDITIONS} Extra visas, office rent, outside approvals and VAT, where it applies, are separate lines. {VAT_NOTE} The bank alone decides whether to open an account.</p>
    </div>
  );
}

const SAMPLE: [string, string, string, string][] = [
  ["Trade licence and company registration", "IFZA", "In the price", "Yes"],
  ["Establishment card", "Immigration authority", "In the price", "Yes"],
  ["Residence visa and Emirates ID, one person", "Immigration authority", "In the price", "Free renewal for one person"],
  ["Shared desk", "Free zone authority", "Amount confirmed on your quotation", "Yes"],
  ["Soft Bridge service charge", "Soft Bridge FZE LLC", "In the price", "Only if we renew for you"],
  ["Tax registration and professional website", "Soft Bridge FZE LLC", "In the price", "No"],
  ["VAT, on the lines where it applies", "Shown separately", "Amount confirmed on your quotation", ""],
];
/** The layout of a real quotation, using only the confirmed IFZA price. */
export function SampleQuotation() {
  return (
    <figure className="sb-card overflow-hidden">
      <figcaption className="flex flex-wrap items-end justify-between gap-4 bg-[#E9EDF6] px-5 py-5 sm:px-8">
        <div><p className="text-[22px] font-medium leading-tight tracking-[-0.03em]">Sample quotation</p><p className="mt-1 text-[15px] text-muted-foreground">IFZA, management consultancy, one owner living in the UAE, one visa, shared desk</p></div>
        <p className="rounded-full bg-white px-4 py-1.5 text-[14.5px]">Example of the layout, not an offer</p>
      </figcaption>
      <div className="overflow-x-auto px-5 py-4 sm:px-8 sm:py-6">
        <table className="w-full text-left max-sm:block">
          <thead className="max-sm:sr-only"><tr className="text-[14.5px] text-muted-foreground">{["Line", "Paid to", "First year", "Again next year"].map((h) => <th key={h} scope="col" className="pb-2.5 pr-5 font-normal">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-foreground/10 border-t border-foreground/10 max-sm:block">
            {SAMPLE.map(([a, b, c, d]) => (
              <tr key={a} className="align-top text-[16px] max-sm:block max-sm:py-3">
                <th scope="row" className="font-medium max-sm:block sm:py-3 sm:pr-5">{a}</th>
                <td className="text-muted-foreground max-sm:block max-sm:text-[15px] sm:py-3 sm:pr-5">{b}</td>
                <td className={`max-sm:block max-sm:text-[15px] sm:py-3 sm:pr-5 ${c === "In the price" ? "text-primary" : ""}`}>{c}</td>
                <td className="text-muted-foreground max-sm:block max-sm:text-[15px] sm:py-3">{d && <span className="sm:hidden">Again next year: </span>}{d}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-2 flex flex-wrap items-baseline justify-between gap-3 border-t-2 border-[var(--night)] pt-4"><p className="text-[17px] font-medium">IFZA, one person with a visa</p><p className="text-[28px] font-medium tracking-[-0.035em] tabular-nums">{aed(zonePrice("ifza")!.one)}</p></div>
        <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">In your own quotation every line carries an amount in dirhams, a total for the first year and a total for the renewal.</p>
      </div>
    </figure>
  );
}
