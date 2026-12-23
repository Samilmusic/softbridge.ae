import * as React from "react";
import { Pause, Play } from "lucide-react";
import { Monogram } from "@/components/platform/ui";
import { FREE_ZONES, MAINLAND } from "@/data";

type Item = { key: string; name: string; place: string; to: string };
const mainland: Item[] = MAINLAND.map((m) => ({ key: m.slug, name: `${m.emirate} mainland`, place: "Mainland licence", to: `/mainland/${m.slug}` }));
const zones: Item[] = FREE_ZONES.map((z) => ({ key: z.slug, name: z.shortName, place: z.emirate, to: `/free-zones/${z.slug}` }));
const all = zones.flatMap((z, i) => (i % 6 === 0 && mainland[i / 6] ? [mainland[i / 6], z] : [z]));
const half = Math.ceil(all.length / 2);
const ROWS = [all.slice(0, half), all.slice(half)];

/** Every jurisdiction with a profile on this site, as a slow moving band. Names and monograms, not the authorities' logos. */
export function AuthorityBand() {
  const [paused, setPaused] = React.useState(false);
  return (
    <section aria-label="Where we register companies" className="pb-14 lg:pb-20">
      <div className="sb-container mb-5 flex items-center justify-between gap-4">
        <h2 className="text-[20px] font-medium tracking-[-0.03em] lg:text-[24px]">{MAINLAND.length} emirates, {FREE_ZONES.length} free zones and registries. Open any one to see its rules.</h2>
        <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? "Move the list" : "Pause the list"} className="sb-band-toggle grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white">{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}</button>
      </div>
      <div className="space-y-2.5" data-paused={paused ? "" : undefined}>
        {ROWS.map((row, r) => (
          <div key={r} className="sb-band">
            <div className="sb-band-track" data-reverse={r ? "" : undefined}>
              {[0, 1].map((copy) => (
                <ul key={copy} aria-hidden={copy === 1 || undefined} className="sb-band-row">
                  {row.map((x) => (
                    <li key={x.key}><a href={x.to} tabIndex={copy ? -1 : undefined} className="flex items-center gap-3 whitespace-nowrap rounded-full bg-white py-2 pl-2 pr-5 transition-shadow hover:shadow-[0_12px_28px_-14px_rgb(16_22_43/0.4)]">
                      <Monogram text={x.name.replace(" mainland", "")} size={44} />
                      <span><span className="block text-[16px] font-medium leading-tight">{x.name}</span><span className="block text-[14px] text-muted-foreground">{x.place}</span></span>
                    </a></li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
