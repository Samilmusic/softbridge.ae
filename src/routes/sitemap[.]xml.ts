import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { ARTICLES } from "@/lib/blog";
import { FREE_ZONES, MAINLAND, INDUSTRIES } from "@/data";
import { ALL_SERVICES, DIGITAL_SOLUTIONS } from "@/data/services";

const BASE_URL = "https://softbridge.ae";

interface SitemapEntry {
  path: string;
  lastmod?: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
}

const STATIC_ENTRIES: SitemapEntry[] = [
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/about", changefreq: "monthly", priority: "0.8" },
  { path: "/advisor", changefreq: "monthly", priority: "0.8" },
  { path: "/book-consultation", changefreq: "monthly", priority: "0.9" },
  { path: "/calculator", changefreq: "monthly", priority: "0.9" },
  { path: "/pricing", changefreq: "monthly", priority: "0.9" },
  { path: "/free-zones", changefreq: "weekly", priority: "0.9" },
  { path: "/mainland", changefreq: "monthly", priority: "0.9" },
  { path: "/industries", changefreq: "monthly", priority: "0.8" },
  { path: "/services", changefreq: "monthly", priority: "0.8" },
  { path: "/digital-solutions", changefreq: "monthly", priority: "0.8" },
  { path: "/dubai-office", changefreq: "monthly", priority: "0.8" },
  { path: "/contact", changefreq: "yearly", priority: "0.7" },
  { path: "/faq", changefreq: "monthly", priority: "0.7" },
  { path: "/start", changefreq: "weekly", priority: "0.9" },
  { path: "/remote-company-setup", changefreq: "monthly", priority: "0.8" },
  { path: "/resources", changefreq: "monthly", priority: "0.6" },
  { path: "/blog", changefreq: "weekly", priority: "0.8" },
  { path: "/insights", changefreq: "weekly", priority: "0.8" },
  // Services
  { path: "/services/business-formation", changefreq: "monthly", priority: "0.8" },
  { path: "/services/banking-preparation", changefreq: "monthly", priority: "0.8" },
  { path: "/services/residency-relocation", changefreq: "monthly", priority: "0.8" },
  { path: "/services/operational-support", changefreq: "monthly", priority: "0.8" },
  { path: "/services/aml-compliance", changefreq: "monthly", priority: "0.8" },
  { path: "/services/web-advertising", changefreq: "monthly", priority: "0.8" },
  { path: "/services/uae-company-formation-locations", changefreq: "monthly", priority: "0.8" },
  // Jurisdictions
  { path: "/dubai-company-formation", changefreq: "monthly", priority: "0.9" },
  { path: "/abu-dhabi-company-formation", changefreq: "monthly", priority: "0.9" },
  { path: "/sharjah-company-formation", changefreq: "monthly", priority: "0.9" },
  { path: "/ajman-company-formation", changefreq: "monthly", priority: "0.9" },
  { path: "/rak-company-formation", changefreq: "monthly", priority: "0.9" },
  { path: "/fujairah-company-formation", changefreq: "monthly", priority: "0.9" },
  { path: "/uaq-company-formation", changefreq: "monthly", priority: "0.9" },
  // Legal
  { path: "/privacy-policy", changefreq: "yearly", priority: "0.3" },
  { path: "/terms", changefreq: "yearly", priority: "0.3" },
];

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const articleEntries: SitemapEntry[] = ARTICLES.map((a) => ({
          path: `/insights/${a.slug}`,
          lastmod: a.publishedAt,
          changefreq: "monthly",
          priority: "0.7",
        }));

        const dir = (paths: string[], priority: string): SitemapEntry[] => paths.map((path) => ({ path, changefreq: "monthly", priority }));
        const existing = new Set(STATIC_ENTRIES.map((e) => e.path));
        const directoryEntries = [
          ...dir(FREE_ZONES.map((z) => `/free-zones/${z.slug}`), "0.8"),
          ...dir(MAINLAND.map((m) => `/mainland/${m.slug}`), "0.8"),
          ...dir(INDUSTRIES.map((i) => `/industries/${i.slug}`), "0.7"),
          ...dir(ALL_SERVICES.map((c) => `/services/${c.slug}`), "0.7"),
          ...dir(DIGITAL_SOLUTIONS.map((d) => `/digital-solutions/${d.slug}`), "0.6"),
        ].filter((e) => !existing.has(e.path));

        const entries = [...STATIC_ENTRIES, ...directoryEntries, ...articleEntries];

        const urls = entries.map((e) =>
          [
            `  <url>`,
            `    <loc>${BASE_URL}${e.path}</loc>`,
            e.lastmod ? `    <lastmod>${e.lastmod}</lastmod>` : null,
            e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
            e.priority ? `    <priority>${e.priority}</priority>` : null,
            `  </url>`,
          ]
            .filter(Boolean)
            .join("\n"),
        );

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
          ...urls,
          `</urlset>`,
        ].join("\n");

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
