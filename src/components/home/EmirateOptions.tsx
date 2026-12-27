// Everything that can license a company in one emirate, with a price only where the owner confirmed one for that place.
import * as React from "react";
import { ArrowRight, ChevronDown, X } from "lucide-react";
import { MAINLAND, zonesIn, type FreeZone } from "@/data";
import { MAINLAND_FROM, aed, zonePrice } from "@/data/packages";
import { sourcesFor } from "@/lib/activities";

const shortName = (z: FreeZone) => (/^(IFZA|DMCC|RAKEZ|Jafza|DAFZ|ADGM|DIFC|KEZAD|DUQE|twofour54)$/i.test(z.shortName) || z.shortName.length > 6 ? z.shortName : z.name.replace(/ \(.*$/, ""));
const priceLine = (slug: string): [string, string] | null => {
  const p = zonePrice(slug);
  return !p ? null : p.licence ? ["Licence only", aed(p.licence)] : ["With one visa", aed(p.one)];
};
const listed = (key: string) => sourcesFor(key).reduce((a, s) => a + s.count, 0);

const SHORT = 6;

export function EmirateOptions({ emirate, open, onOpen, onClose }: { emirate: string; open: string | null; onOpen: (key: string | null) => void; onClose: () => void }) {
  const ml = MAINLAND.find((m) => m.emirate === emirate);
  const zones = React.useMemo(() => [...zonesIn(emirate)].sort((a, b) => Number(!!zonePrice(b.slug)) - Number(!!zonePrice(a.slug)) || Number(a.kind === "offshore") - Number(b.kind === "offshore")), [emirate]);
  const free = zones.filter((z) => z.kind !== "offshore").length, off = zones.length - free;
  const list = React.useRef<HTMLDivElement>(null);
  // A marker pressed on the map opens its row here; bring that row into the list's view without moving the page.
  React.useEffect(() => {
    const box = list.current, row = open ? box?.querySelector<HTMLElement>(`[data-key="${open}"]`) : null;
    if (box && row) box.scrollTo({ top: row.offsetTop - 8, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [open]);
  // Phones show the first options and a button for the rest, so the page does not become one long list.
  const [all, setAll] = React.useState(false);
  const more = zones.length > SHORT && !all && !zones.slice(SHORT).some((z) => z.slug === open);
  const mlKey = ml ? `mainland-${ml.slug}` : "";
  return (
    <div className="hm-options-in">
      <div className="hm-options-head">
        <div>
          <h2 className="text-[26px] leading-none !text-white">{emirate}</h2>
          <p className="mt-2 text-[14.5px] text-white/75">Mainland, {free} free zone{free === 1 ? "" : "s"}{off ? ` and ${off} offshore registry` : ""}</p>
        </div>
        <button type="button" onClick={onClose} aria-label={`Close ${emirate}`} className="hm-close"><X className="h-[18px] w-[18px]" aria-hidden />Close</button>
      </div>
      <div ref={list} className="hm-options-list" data-short={more || undefined}>
        {ml && (
          <Row k={mlKey} name={`${emirate} mainland`} sub={ml.licensingAuthority.split(/,| \(named/)[0]} price={["Mainland from", aed(MAINLAND_FROM)]} open={open === mlKey} onOpen={onOpen}
            facts={[["Lets you", `Trade anywhere in the UAE and open premises to the public in ${emirate}`], ["Licences", ml.licenseTypes.map((l) => l.name).join(", ")], ["Price", "Your activity sets the exact amount"]]}
            count={listed(mlKey)} href={`/mainland/${ml.slug}`} />
        )}
        {zones.map((z) => (
          <Row key={z.slug} k={z.slug} name={shortName(z)} sub={z.kind === "offshore" ? "Offshore registry" : z.sectors.slice(0, 2).join(", ")} price={priceLine(z.slug)} open={open === z.slug} onOpen={onOpen}
            facts={[["Licences", z.licenseTypes.slice(0, 5).join(", ")], ["Suited to", z.sectors.slice(0, 4).join(", ")], ["Workspace", z.officeOptions.slice(0, 3).join(", ")]]}
            count={listed(z.slug)} href={`/free-zones/${z.slug}`} />
        ))}
      </div>
      {more && <button type="button" onClick={() => setAll(true)} className="hm-more">Show all {zones.length + (ml ? 1 : 0)} options</button>}
      <p className="border-t border-white/15 px-5 py-3 text-[13px] leading-snug text-white/70">Where no price is shown, we quote that place in writing.</p>
    </div>
  );
}

function Row({ k, name, sub, price, open, onOpen, facts, count, href }: { k: string; name: string; sub: string; price: [string, string] | null; open: boolean; onOpen: (k: string | null) => void; facts: [string, string][]; count: number; href: string }) {
  return (
    <div data-key={k} className="hm-row">
      <button type="button" aria-expanded={open} onClick={() => onOpen(open ? null : k)} className="flex w-full items-start gap-3 py-3 text-left">
        <span className="min-w-0 flex-1"><span className="block text-[16px] font-medium leading-tight">{name}</span><span className="mt-1 block text-[13.5px] leading-snug text-white/70">{sub}</span></span>
        {price && <span className="shrink-0 text-right"><span className="block text-[12.5px] leading-tight text-white/70">{price[0]}</span><span className="mt-1 block text-[15px] font-medium leading-tight tabular-nums">{price[1]}</span></span>}
        <ChevronDown className={`mt-0.5 h-4 w-4 shrink-0 text-white/60 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {open && (
        <div className="pb-4">
          <dl className="space-y-2 text-[14px] leading-snug">
            {facts.filter(([, v]) => v).map(([t, v]) => <div key={t} className="grid grid-cols-[84px_1fr] gap-2"><dt className="text-white/65">{t}</dt><dd>{v}</dd></div>)}
            {count > 0 && <div className="grid grid-cols-[84px_1fr] gap-2"><dt className="text-white/65">Activities</dt><dd>{count.toLocaleString("en")} on its official list</dd></div>}
          </dl>
          <a href={href} className="mt-3 inline-flex min-h-[44px] items-center gap-2 text-[15px] font-medium underline decoration-white/40 underline-offset-4 hover:decoration-white">Full profile<ArrowRight className="h-4 w-4" aria-hidden /></a>
        </div>
      )}
    </div>
  );
}
