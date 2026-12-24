import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { PageHero, PageShell, seo } from "@/components/platform/ui";
import { ARTICLES, BLOG_CATEGORIES, formatDate } from "@/lib/blog";

export const Route = createFileRoute("/insights/")({
  head: () => seo({
    title: "Guides to setting up in the UAE | Soft Bridge",
    description: "Guides on UAE company formation, free zones, bank accounts, residence visas and tax.",
    path: "/insights",
  }),
  component: InsightsPage,
});

function InsightsPage() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("All");

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return ARTICLES.filter((a) => {
      if (cat !== "All" && a.category !== cat) return false;
      if (!query) return true;
      return (
        a.title.toLowerCase().includes(query) ||
        a.excerpt.toLowerCase().includes(query) ||
        a.tags.some((t) => t.toLowerCase().includes(query))
      );
    });
  }, [q, cat]);

  return (
    <PageShell>
      <PageHero still="dubai-sunset" title="Guides to setting up in the UAE" lead="Free zones, mainland, bank accounts, visas and tax. Rules and fees change, so check the date on each guide and confirm your case with us." crumbs={[{ label: "Guides" }]} />
      <section className="sb-container pb-16 md:pb-24">
        <label htmlFor="guide-q" className="sr-only">Search the guides</label>
        <input id="guide-q" type="search" className="sb-input max-w-xl" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the guides" />
        <div className="sb-scroll-x -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 py-1 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label="Topic">
          {["All", ...BLOG_CATEGORIES].map((c) => (
            <button key={c} type="button" onClick={() => setCat(c)} aria-pressed={cat === c} className="sb-chip shrink-0">{c}</button>
          ))}
        </div>
        {filtered.length === 0 ? (
          <p className="py-16 text-muted-foreground">No guide matches. Try another word or choose All.</p>
        ) : (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((a) => (
              <Link key={a.slug} to="/insights/$slug" params={{ slug: a.slug }} className="sb-tile flex flex-col overflow-hidden !p-0">
                <span className="flex min-h-[190px] flex-1 flex-col p-6">
                  <span className="text-[14px] text-muted-foreground">{a.category}</span>
                  <span className="mt-1.5 text-[20px] font-medium leading-snug tracking-tight">{a.title}</span>
                  <span className="mt-auto pt-4 text-[14px] text-muted-foreground">{formatDate(a.publishedAt)}, {a.readingMinutes} min read</span>
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </PageShell>
  );
}
