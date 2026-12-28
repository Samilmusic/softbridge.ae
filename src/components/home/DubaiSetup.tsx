// Business setup in Dubai: who licenses it, our confirmed Dubai prices, what the first year covers and what comes back every year.
import { SOURCES } from "@/data/global";
import { MAINLAND_FROM, ZONE_PRICES, aed } from "@/data/packages";

const ZONES = ZONE_PRICES.filter((z) => z.emirate === "Dubai");
const Row = ({ name, href, text, price, note }: { name: string; href: string; text: string; price: string; note: string }) => (
  <li className="grid gap-x-8 gap-y-1 border-t border-foreground/12 py-5 sm:grid-cols-[1fr_auto]">
    <h3 className="text-[21px] font-medium leading-tight tracking-[-0.03em] lg:text-[23px]"><a className="hover:text-primary hover:underline hover:underline-offset-4" href={href}>{name}</a></h3>
    <p className="text-[21px] font-medium tabular-nums tracking-[-0.03em] sm:text-right lg:text-[23px]">{price}</p>
    <p className="text-[16.5px] leading-relaxed text-[#434B62]">{text}</p>
    <p className="text-[15px] leading-relaxed text-muted-foreground sm:text-right">{note}</p>
  </li>
);

export function DubaiSetup() {
  return (
    <section id="dubai" className="scroll-mt-24 pb-16 lg:pb-24">
      <div className="sb-container grid gap-8 lg:grid-cols-[0.75fr_1.6fr] lg:gap-16">
        <div>
          <h2 className="sb-h2">Business setup in Dubai</h2>
          <p className="mt-4 text-[17.5px] leading-relaxed text-[#434B62]">A Dubai company is licensed either on the mainland, by the <a className="sb-link" href={SOURCES.det.href} target="_blank" rel="noopener noreferrer">Department of Economy and Tourism</a>, or by one of the city's free zones. Your activity and your customers decide which one fits.</p>
          <div className="mt-6 flex flex-wrap gap-2.5"><a href="/calculator?emirate=Dubai" className="sb-btn">Business setup calculator</a><a href="/dubai-office" className="sb-btn-outline">Our Dubai office</a></div>
        </div>
        <div>
          <ul>
            <Row name="Dubai mainland" href="/mainland/dubai" text="For shops, restaurants, clinics and site work, and for trade anywhere in the UAE." price={`From ${aed(MAINLAND_FROM)}`} note="Your activity sets the price" />
            {ZONES.map((z) => <Row key={z.slug} name={z.name} href={`/free-zones/${z.slug}`} text="For consultants, online businesses and trading companies whose activity the zone licenses." price={aed(z.one)} note={`One person with a visa. ${aed(z.oneAbroad!)} if you are outside the UAE`} />)}
          </ul>
          <dl className="grid gap-x-10 gap-y-6 border-t border-foreground/12 pt-6 sm:grid-cols-2">
            <div><dt className="text-[18px] font-medium">In the first-year price at {ZONES.map((z) => z.name.replace(" Free Zone", "")).join(" and ")}</dt><dd className="mt-2"><ul className="space-y-1.5 text-[16px] leading-snug text-[#434B62]">{ZONES[0].includes.map((x) => <li key={x}>{x}</li>)}</ul></dd></div>
            <div><dt className="text-[18px] font-medium">What you pay again</dt><dd className="mt-2 text-[16px] leading-relaxed text-[#434B62]">The licence, the establishment card and any desk or office renew every year. Visas renew when they expire{ZONES.find((z) => z.note) ? `. With ${ZONES.find((z) => z.note)!.name}, the visa renewal for one person is free for life` : ""}. Your quotation shows next year's cost before you start. <a className="sb-link" href="/insights/uae-trade-licence-renewal">How renewal works</a></dd></div>
          </dl>
          <p className="mt-6 text-[16px] leading-relaxed text-muted-foreground">Prices are for eligible activities. <a className="sb-link" href="/pricing">All UAE prices</a> · <a className="sb-link" href="/insights/uae-mainland-vs-free-zone">Mainland or free zone?</a> · <a className="sb-link" href="/free-zones#dubai">All Dubai free zones</a></p>
        </div>
      </div>
    </section>
  );
}
