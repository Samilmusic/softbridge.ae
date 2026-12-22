import { createFileRoute } from "@tanstack/react-router";
import * as React from "react";
import { PageShell, PageHero, Section, seo, breadcrumbJsonLd } from "@/components/platform/ui";
import { ActivityExplorer } from "@/components/platform/ActivityExplorer";
import { ACTIVITY_SOURCES, TOTAL_ACTIVITIES } from "@/lib/activities";
import { FREE_ZONES, MAINLAND } from "@/data";

export const Route = createFileRoute("/activities")({
  head: () => seo({
    title: "Official UAE business activity lists, searchable | Soft Bridge",
    description: `Search ${TOTAL_ACTIVITIES.toLocaleString("en")} business activities read directly from the published lists of DMCC, ADGM, RAKEZ, JAFZA, DAFZ, Dubai Silicon Oasis and Ajman DED, each linked to its source.`,
    path: "/activities",
    extraScripts: [breadcrumbJsonLd([{ name: "Activities", path: "/activities" }])],
  }),
  component: Page,
});

const covered = new Set(ACTIVITY_SOURCES.flatMap((s) => s.jurisdictions));
const missingMainland = MAINLAND.filter((m) => !covered.has(`mainland-${m.slug}`));
const missingZones = FREE_ZONES.filter((z) => !covered.has(z.slug));

function Page() {
  const [key, setKey] = React.useState(ACTIVITY_SOURCES[0].key);
  React.useEffect(() => { const l = new URLSearchParams(window.location.search).get("list"); if (l && ACTIVITY_SOURCES.some((s) => s.key === l)) setKey(l); }, []);
  const source = ACTIVITY_SOURCES.find((s) => s.key === key)!;
  return (
    <PageShell>
      <PageHero crumbs={[{ label: "Activities" }]} title="Find your official activity" lead={`Every UAE licence names its activities from the authority's own list. These ${TOTAL_ACTIVITIES.toLocaleString("en")} records were read directly from ${ACTIVITY_SOURCES.length} published lists. Names and codes are shown exactly as each authority wrote them.`} />
      <Section>
        <div className="mb-6">
          <label htmlFor="list" className="sb-label">Authority</label>
          <select id="list" className="sb-input max-w-xl" value={key} onChange={(e) => setKey(e.target.value)}>
            {ACTIVITY_SOURCES.map((s) => <option key={s.key} value={s.key}>{s.authority} ({s.count.toLocaleString("en")})</option>)}
          </select>
        </div>
        <ActivityExplorer key={key} sources={[source]} jurisdictionName={source.authority} quoteHref={(a) => `/book-consultation?topic=${encodeURIComponent(`${a}, ${source.authority}`.slice(0, 150))}`} />
      </Section>
      <Section className="sb-tint border-t border-foreground/10" title="Lists we do not hold yet" lead="We only publish records we could read from the authority's own file. For the jurisdictions below there is no such file in this catalogue, so their pages show no activity codes. A consultant confirms the activity with the authority instead.">
        <div className="grid gap-10 md:grid-cols-[1fr_2fr]">
          <div>
            <h3 className="sb-h3">Mainland</h3>
            <ul className="mt-3 space-y-1.5 text-[15.5px]">{missingMainland.map((m) => <li key={m.slug}><a className="hover:underline" href={`/mainland/${m.slug}`}>{m.emirate}</a><span className="text-muted-foreground">{m.slug === "dubai" ? ": published on Dubai Pulse, which refused our download" : ""}</span></li>)}</ul>
          </div>
          <div>
            <h3 className="sb-h3">Free zones and offshore registries</h3>
            <ul className="mt-3 columns-2 gap-8 text-[15.5px] lg:columns-3">{missingZones.map((z) => <li key={z.slug} className="mb-1.5 break-inside-avoid"><a className="hover:underline" href={`/free-zones/${z.slug}`}>{z.shortName || z.name}</a></li>)}</ul>
          </div>
        </div>
      </Section>
    </PageShell>
  );
}
