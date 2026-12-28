import { ArrowRight } from "lucide-react";
import { ZoneLogo } from "@/components/platform/ZoneLogo";
import { FREE_ZONES, freeZoneBySlug } from "@/data";

const SHOWN = ["ifza", "meydan-free-zone", "spc-free-zone", "ajman-free-zone", "ajman-nuventures-centre-free-zone", "rakez", "dafz", "jafza"];

/** One still row of authorities, each opening its profile on this site. */
export function AuthorityStrip() {
  return (
    <section aria-label="Authorities we compare" className="sb-container">
      <div className="border-y border-foreground/10 py-6 lg:flex lg:items-center lg:gap-8 lg:py-5">
        <h2 className="shrink-0 text-[17px] font-medium leading-snug tracking-[-0.02em] lg:w-[150px]">Authorities we compare for you</h2>
        <ul className="hm-strip">
          {SHOWN.map((slug) => { const z = freeZoneBySlug(slug)!; return (
            <li key={slug}><a href={`/free-zones/${slug}`} aria-label={z.name} title={z.name}><ZoneLogo slug={slug} name={z.shortName} size="sm" decorative flush /></a></li>
          ); })}
        </ul>
        <a href="/free-zones" className="group inline-flex min-h-[44px] shrink-0 items-center gap-2 text-[16px] font-medium hover:text-primary">All {FREE_ZONES.length} authorities<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden /></a>
      </div>
      <p className="mt-3 text-[14px] text-muted-foreground">Logos identify each authority. They do not mean partnership.</p>
    </section>
  );
}
