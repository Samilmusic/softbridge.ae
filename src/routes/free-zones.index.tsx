import { GuideLinks } from "@/components/platform/GuideLinks";
import { ZoneLogo } from "@/components/platform/ZoneLogo";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { PageShell, PageHero, Section, CtaBand, GuidanceNotice, seo, breadcrumbJsonLd } from "@/components/platform/ui";
import { FREE_ZONES, EMIRATES, zoneTags, TAG_LABEL, type Tag } from "@/data";

const offshoreCount = FREE_ZONES.filter((z) => z.kind === "offshore").length;
const fzCount = FREE_ZONES.length - offshoreCount;

export const Route = createFileRoute("/free-zones/")({
  head: () =>
    seo({
      title: `UAE Free Zone Directory — ${fzCount} Free Zones Compared | Soft Bridge`,
      description: `Compare ${fzCount} active UAE free zones across Dubai, Abu Dhabi, Sharjah, Ajman, Ras Al Khaimah, Umm Al Quwain and Fujairah: licence types, office options, visa rules and who each zone suits.`,
      path: "/free-zones",
      extraScripts: [
        breadcrumbJsonLd([{ name: "Free zones", path: "/free-zones" }]),
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org", "@type": "ItemList", name: "UAE free zones",
            itemListElement: FREE_ZONES.map((z, i) => ({ "@type": "ListItem", position: i + 1, name: z.name, url: `https://softbridge.ae/free-zones/${z.slug}` })),
          }),
        },
      ],
    }),
  component: Page,
});

function Page() {
  const [q, setQ] = useState("");
  const [tag, setTag] = useState<Tag | "all">("all");
  const tags = useMemo(() => {
    const seen = new Set<Tag>();
    FREE_ZONES.forEach((z) => zoneTags(z).forEach((t) => seen.add(t)));
    return [...seen];
  }, []);
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return FREE_ZONES.filter((z) => {
      if (tag !== "all" && !zoneTags(z).includes(tag)) return false;
      if (!term) return true;
      return [z.name, z.shortName, z.emirate, z.location ?? "", ...z.sectors].join(" ").toLowerCase().includes(term);
    });
  }, [q, tag]);

  return (
    <PageShell>
      <PageHero still="dubai-satellite"
        eyebrow="Free zone directory"
        crumbs={[{ label: "Free zones" }]}
        title={<>Every active UAE free zone, in one place</>}
        lead={`${fzCount} free zones and ${offshoreCount} offshore registry across all seven emirates. Each profile sets out what the zone licenses, the workspace it offers, how visas work and where it has limits, so you can shortlist before you speak to anyone.`}
      >
        <a href="/calculator" className="sb-btn">Find the right zone for me</a>
        <a href="/book-consultation?topic=Free%20zone%20company%20formation" className="sb-btn-outline">Talk to a consultant</a>
      </PageHero>

      <Section>
        <div className="mb-8 grid gap-4 lg:grid-cols-[320px_1fr] lg:items-center">
          <label className="relative block">
            <span className="sr-only">Search free zones</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input className="sb-input !pl-10" placeholder="Search by name, emirate or sector" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by sector">
            {(["all", ...tags] as const).map((t) => (
              <button key={t} type="button" aria-pressed={tag === t} onClick={() => setTag(t)} className={`rounded-full border px-3 py-1.5 text-[13px] transition-colors ${tag === t ? "border-primary bg-primary text-primary-foreground" : "border-border text-foreground/75 hover:border-foreground/40"}`}>
                {t === "all" ? "All sectors" : TAG_LABEL[t]}
              </button>
            ))}
          </div>
        </div>

        <p className="mb-6 text-sm text-muted-foreground" aria-live="polite">{filtered.length} of {FREE_ZONES.length} jurisdictions shown</p>

        {EMIRATES.map((e) => {
          const list = filtered.filter((z) => z.emirate === e);
          if (!list.length) return null;
          return (
            <div key={e} id={e.toLowerCase().replace(/\s+/g, "-")} className="mb-12 scroll-mt-28">
              <div className="mb-4 flex items-baseline justify-between border-b border-border pb-3">
                <h2 className="sb-h3">{e}</h2>
                <span className="text-sm tabular-nums text-muted-foreground">{list.length}</span>
              </div>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((z) => (
                  <li key={z.slug} className="sb-tile">
                    <a href={`/free-zones/${z.slug}`} className="group flex h-full flex-col gap-4 p-5 transition-colors hover:bg-muted/50">
                      <span className="flex h-[84px] items-center"><ZoneLogo slug={z.slug} name={z.shortName || z.name} decorative flush /></span>
                      <span className="min-w-0">
                        <span className="flex items-center gap-2">
                          <span className="font-semibold text-foreground group-hover:text-primary">{z.shortName || z.name}</span>
                          {z.kind === "offshore" && <span className="sb-chip !py-0.5">Offshore</span>}
                        </span>
                        <span className="mt-0.5 block truncate text-[13px] text-muted-foreground">{z.name}</span>
                        <span className="mt-2 block text-[13px] leading-snug text-foreground/70">{z.sectors.slice(0, 3).join(" · ")}</span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
        {filtered.length === 0 && <p className="py-10 text-center text-muted-foreground">No zone matches that search. Try a broader term, or <a className="sb-link" href="/book-consultation">ask a consultant</a>.</p>}

        <GuidanceNotice />
      </Section>
      <GuideLinks />
      <CtaBand context="Free zone company formation" />
    </PageShell>
  );
}
