import * as React from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ChevronRight, Info, Check } from "lucide-react";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { FloatingActions } from "@/components/site/FloatingActions";
import { SITE } from "@/lib/site";
import { DATA_REVIEWED } from "@/data";

export function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-foreground">
        Skip to content
      </a>
      <Header />
      <main id="main" className="flex-1 pt-[72px] lg:pt-[84px]">{children}</main>
      <Footer />
      <FloatingActions />
    </div>
  );
}

export interface Crumb { label: string; to?: string }

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-[13px] text-muted-foreground">
      <ol className="flex flex-wrap items-center gap-1.5">
        <li><a href="/" className="hover:text-foreground">Home</a></li>
        {items.map((c, i) => (
          <li key={i} className="flex items-center gap-1.5">
            <ChevronRight className="h-3.5 w-3.5 opacity-60" aria-hidden />
            {c.to ? <a href={c.to} className="hover:text-foreground">{c.label}</a> : <span aria-current="page" className="text-foreground">{c.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHero({ eyebrow, title, lead, crumbs, children, aside }: { eyebrow?: string; title: React.ReactNode; lead?: React.ReactNode; crumbs?: Crumb[]; children?: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="border-b border-border">
      <div className="sb-container py-10 md:py-16">
        {crumbs && <Breadcrumbs items={crumbs} />}
        <div className={`mt-6 grid gap-10 ${aside ? "lg:grid-cols-[1.35fr_1fr] lg:items-end" : ""}`}>
          <div className="max-w-3xl">
            {eyebrow && <div className="sb-eyebrow">{eyebrow}</div>}
            <h1 className="sb-h1 mt-4">{title}</h1>
            {lead && <p className="sb-lead mt-5">{lead}</p>}
            {children && <div className="mt-7 flex flex-wrap gap-3">{children}</div>}
          </div>
          {aside}
        </div>
      </div>
    </section>
  );
}

export function Section({ id, eyebrow, title, lead, children, className = "" }: { id?: string; eyebrow?: string; title?: React.ReactNode; lead?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} className={`py-12 md:py-16 ${className}`}>
      <div className="sb-container">
        {(eyebrow || title) && (
          <header className="mb-8 max-w-3xl">
            {eyebrow && <div className="sb-eyebrow">{eyebrow}</div>}
            {title && <h2 className="sb-h2 mt-3">{title}</h2>}
            {lead && <p className="sb-lead mt-3">{lead}</p>}
          </header>
        )}
        {children}
      </div>
    </section>
  );
}

/** Definition-style facts: label on the left, value on the right. */
export function FactList({ rows }: { rows: { label: string; value: React.ReactNode }[] }) {
  const shown = rows.filter((r) => r.value !== null && r.value !== undefined && r.value !== "");
  return (
    <dl className="divide-y divide-border border-y border-border">
      {shown.map((r) => (
        <div key={r.label} className="grid gap-1 py-4 md:grid-cols-[220px_1fr] md:gap-8">
          <dt className="text-[13px] font-semibold uppercase tracking-wide text-muted-foreground">{r.label}</dt>
          <dd className="text-[15px] leading-relaxed text-foreground">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function CheckList({ items, tone = "check" }: { items: string[]; tone?: "check" | "dash" }) {
  return (
    <ul className="space-y-2.5">
      {items.map((t) => (
        <li key={t} className="flex gap-3 text-[15px] leading-relaxed">
          {tone === "check" ? <Check className="mt-1 h-4 w-4 shrink-0 text-primary" aria-hidden /> : <span className="mt-[11px] h-px w-3 shrink-0 bg-foreground/40" aria-hidden />}
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

export function Steps({ items }: { items: string[] }) {
  return (
    <ol className="grid gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-2">
      {items.map((t, i) => (
        <li key={i} className="flex gap-4 bg-card p-5">
          <span className="font-display text-sm font-semibold tabular-nums text-brass">{String(i + 1).padStart(2, "0")}</span>
          <span className="text-[15px] leading-relaxed">{t}</span>
        </li>
      ))}
    </ol>
  );
}

export function Notice({ children, title }: { children: React.ReactNode; title?: string }) {
  return (
    <aside className="flex gap-3 rounded-lg border border-border bg-muted/60 p-4 text-[13.5px] leading-relaxed text-muted-foreground">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-foreground/60" aria-hidden />
      <div>{title && <strong className="mb-0.5 block text-foreground">{title}</strong>}{children}</div>
    </aside>
  );
}

/** Standard disclaimer for jurisdiction/industry reference pages. */
export function GuidanceNotice({ authority, authorityUrl }: { authority?: string | null; authorityUrl?: string | null }) {
  return (
    <Notice title={`General guidance, reviewed ${DATA_REVIEWED}`}>
      Licensing rules, fees and eligibility are set by the authority{authority ? ` (${authority})` : ""} and change without notice.
      Soft Bridge is an independent consultancy and is not part of, or endorsed by, any authority named on this page.
      Fees are confirmed in a written, itemised quotation before you pay anything.
      {authorityUrl && <> Official source: <a className="sb-link" href={authorityUrl} target="_blank" rel="noopener noreferrer nofollow">{new URL(authorityUrl).hostname.replace(/^www\./, "")}</a>.</>}
    </Notice>
  );
}

export function FaqList({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="divide-y divide-border border-y border-border">
      {items.map((f) => (
        <details key={f.q} className="group py-4">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-6 text-[15px] font-semibold">
            {f.q}
            <span className="mt-0.5 text-xl leading-none text-muted-foreground transition-transform group-open:rotate-45" aria-hidden>+</span>
          </summary>
          <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-muted-foreground">{f.a}</p>
        </details>
      ))}
    </div>
  );
}

export function faqJsonLd(items: { q: string; a: string }[]) {
  return {
    type: "application/ld+json",
    children: JSON.stringify({
      "@context": "https://schema.org", "@type": "FAQPage",
      mainEntity: items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    }),
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    type: "application/ld+json",
    children: JSON.stringify({
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [{ name: "Home", path: "/" }, ...items].map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: `${SITE.website}${c.path === "/" ? "" : c.path}` })),
    }),
  };
}

/** Consistent per-page SEO head. */
export function seo({ title, description, path, extraScripts = [] }: { title: string; description: string; path: string; extraScripts?: { type: string; children: string }[] }) {
  const url = `${SITE.website}${path === "/" ? "" : path}`;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
    ],
    links: [{ rel: "canonical", href: url }],
    scripts: extraScripts,
  };
}

/** Typographic mark used instead of third-party logos (which need each authority's permission). */
export function Monogram({ text, size = 44 }: { text: string; size?: number }) {
  const letters = text.replace(/[^A-Za-z0-9 ]/g, "").split(/\s+/).filter(Boolean);
  const mark = (letters.length === 1 ? letters[0].slice(0, 4) : letters.map((w) => w[0]).join("").slice(0, 4)).toUpperCase();
  return (
    <span aria-hidden className="inline-flex shrink-0 items-center justify-center rounded-md border border-border bg-muted font-display font-semibold tracking-tight text-foreground/80" style={{ width: size, height: size, fontSize: Math.max(10, size / (mark.length > 3 ? 3.6 : 3)) }}>
      {mark}
    </span>
  );
}

export function CtaBand({ title, lead, context }: { title?: string; lead?: string; context?: string }) {
  const q = context ? `?topic=${encodeURIComponent(context)}` : "";
  return (
    <section className="sb-dark">
      <div className="sb-container grid gap-8 py-12 md:grid-cols-[1.4fr_1fr] md:items-center md:py-16">
        <div>
          <h2 className="sb-h2">{title ?? "Talk it through with a consultant"}</h2>
          <p className="sb-lead mt-3 max-w-xl">{lead ?? "Meet us at our Business Bay office or online. You leave with a recommended structure and an itemised quotation: authority fees and our service charge shown separately."}</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row md:flex-col lg:flex-row md:justify-end">
          <a href={`/book-consultation${q}`} className="sb-btn-light">Book a consultation <ArrowRight className="h-4 w-4" /></a>
          <a href="/calculator" className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/30 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10">Calculate setup cost</a>
        </div>
      </div>
    </section>
  );
}

export function ArrowLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <a href={to} className="group inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
      {children}
      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
    </a>
  );
}

// Re-export so pages can import Link from one place when they need client-side navigation.
export { Link };
