import * as React from "react";
import { ArrowRight, Pause, Play } from "lucide-react";
import { ZoneLogo, ZONES_WITH_LOGO } from "@/components/platform/ZoneLogo";
import { FREE_ZONES } from "@/data";

const zones = ZONES_WITH_LOGO.flatMap((s) => FREE_ZONES.filter((z) => z.slug === s));
const ROWS = [zones.filter((_, i) => i % 2 === 0), zones.filter((_, i) => i % 2 === 1)];

/** Free zones as a slow moving band of logos. Each one opens its profile on this site. */
export function AuthorityBand() {
  const [paused, setPaused] = React.useState(false);
  const band = React.useRef<HTMLDivElement>(null);
  // Out of sight, the band stands still.
  React.useEffect(() => {
    const el = band.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) delete el.dataset.offscreen; else el.dataset.offscreen = ""; });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <section aria-label="Free zones" className="py-12 lg:py-16">
      <div className="sb-container mb-5 flex items-center justify-between gap-4">
        <h2 className="text-[22px] font-medium tracking-[-0.03em] lg:text-[28px]">Which free zone fits you?</h2>
        <div className="flex shrink-0 items-center gap-3">
          <a href="/free-zones" className="group flex items-center gap-2 text-[16px] font-medium hover:text-primary">All {FREE_ZONES.length}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden /></a>
          <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? "Move the list" : "Pause the list"} className="sb-band-toggle grid h-11 w-11 place-items-center rounded-full bg-white">{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}</button>
        </div>
      </div>
      <div ref={band} data-paused={paused ? "" : undefined}>
        {ROWS.map((row, r) => (
          <div key={r} className="sb-band">
            <div className="sb-band-track" data-reverse={r ? "" : undefined}>
              {[0, 1].map((copy) => (
                <ul key={copy} aria-hidden={copy === 1 || undefined} className="sb-band-row">
                  {row.map((z) => (
                    <li key={z.slug}><a href={`/free-zones/${z.slug}`} aria-label={z.name} title={z.name} tabIndex={copy ? -1 : undefined} className="block rounded-[18px] transition-shadow hover:shadow-[0_14px_30px_-14px_rgb(16_22_43/0.45)]"><ZoneLogo slug={z.slug} name={z.shortName} decorative /></a></li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="sb-container mt-1 text-[14px] text-muted-foreground">Logos identify each free zone. They do not mean partnership.</p>
    </section>
  );
}
