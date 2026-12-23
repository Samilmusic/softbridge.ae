import { Check, Minus } from "lucide-react";
import { PACKS, PACK_CONDITIONS, PACK_ROWS, aed } from "@/data/packages";

/** The three packages side by side, so the difference is visible at a glance. */
export function PackageTable() {
  return (
    <div>
      <div className="grid gap-4 lg:grid-cols-3">
        {PACKS.map((p) => (
          <article key={p.slug} className="sb-card flex flex-col p-6 sm:p-7">
            <h3 className="text-[20px] font-medium leading-tight tracking-[-0.02em]">{p.name}</h3>
            <p className="mt-3 text-[15px] text-muted-foreground">From</p>
            <p className="text-[38px] font-medium leading-none tracking-[-0.045em] tabular-nums">{aed(p.from)}</p>
            <p className="mt-4 text-[16px] leading-relaxed">{p.forWhom}</p>
            <ul className="mt-5 space-y-2 text-[16px] leading-snug">{p.includes.map((x) => <li key={x} className="flex gap-2.5"><Check className="mt-0.5 h-[18px] w-[18px] shrink-0 text-primary" aria-hidden />{x}</li>)}</ul>
            <div className="mt-5 border-t border-foreground/10 pt-4"><p className="text-[15px] font-medium">Not included</p><ul className="mt-2 space-y-1.5 text-[15px] leading-snug text-muted-foreground">{p.excludes.map((x) => <li key={x} className="flex gap-2.5"><Minus className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{x}</li>)}</ul></div>
          </article>
        ))}
      </div>
      <details className="sb-card mt-4 px-5 py-4 sm:px-7">
        <summary className="cursor-pointer text-[17px] font-medium">Compare the three packages row by row</summary>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-[15.5px]">
            <thead><tr><th scope="col" className="pb-2 font-normal text-muted-foreground">What you get</th>{PACKS.map((p) => <th key={p.slug} scope="col" className="w-[120px] pb-2 text-center font-medium">{aed(p.from)}</th>)}</tr></thead>
            <tbody className="divide-y divide-foreground/10 border-t border-foreground/10">{PACK_ROWS.map(([t, ...has]) => <tr key={t}><th scope="row" className="py-2.5 pr-4 font-normal">{t}</th>{has.map((h, k) => <td key={k} className="py-2.5 text-center">{h ? <Check className="mx-auto h-[18px] w-[18px] text-primary" aria-label="Included" /> : <Minus className="mx-auto h-4 w-4 text-foreground/35" aria-label="Not included" />}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </details>
      <p className="mt-5 max-w-[48em] text-[16px] leading-relaxed text-muted-foreground">{PACK_CONDITIONS} Authority fees beyond the package, extra visas, office rent, outside approvals and VAT, where it applies, are separate lines. The bank alone decides whether to open an account.</p>
    </div>
  );
}

const SAMPLE: [string, string, string, string][] = [
  ["Trade licence and company registration", "Free zone authority", "In the package", "Yes"],
  ["Establishment card", "Immigration authority", "In the package", "Yes"],
  ["Residence visa and Emirates ID, one person", "Immigration authority", "In the package", "When the visa expires"],
  ["Shared desk", "Free zone authority", "Amount confirmed for the zone you choose", "Yes"],
  ["Soft Bridge service charge", "Soft Bridge FZE LLC", "In the package", "Only if we renew for you"],
  ["Professional website and tax registration support", "Soft Bridge FZE LLC", "In the package", "No"],
  ["VAT, on the lines where it applies", "Shown separately", "Amount confirmed on your quotation", ""],
];
/** The layout of a real quotation, using only the confirmed package price. */
export function SampleQuotation() {
  return (
    <figure className="sb-card overflow-hidden">
      <figcaption className="flex flex-wrap items-end justify-between gap-4 bg-[#E9EDF6] px-5 py-5 sm:px-8">
        <div><p className="text-[22px] font-medium leading-tight tracking-[-0.03em]">Sample quotation</p><p className="mt-1 text-[15px] text-muted-foreground">Management consultancy, clients abroad, one shareholder, one visa, shared desk</p></div>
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
                <td className={`max-sm:block max-sm:text-[15px] sm:py-3 sm:pr-5 ${c === "In the package" ? "text-primary" : ""}`}>{c}</td>
                <td className="text-muted-foreground max-sm:block max-sm:text-[15px] sm:py-3">{d && <span className="sm:hidden">Again next year: </span>}{d}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-2 flex flex-wrap items-baseline justify-between gap-3 border-t-2 border-[var(--night)] pt-4"><p className="text-[17px] font-medium">All-inclusive business structure, starting price</p><p className="text-[28px] font-medium tracking-[-0.035em] tabular-nums">From {aed(PACKS[2].from)}</p></div>
        <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">In your own quotation every line carries an amount in dirhams, a total for the first year and a total for the renewal.</p>
      </div>
    </figure>
  );
}
