import * as React from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ChevronRight, Check } from "lucide-react";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { FloatingActions } from "@/components/site/FloatingActions";
import { SITE } from "@/lib/site";
import { DATA_REVIEWED } from "@/data";
import { Photo, type PhotoInfo } from "@/components/platform/Photo";

/** `film`: the page opens on a full-screen film, so the bar at the top is replaced by a logo and a menu button. */
export function PageShell({ children, film = false }: { children: React.ReactNode; film?: boolean }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-xl focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-foreground">
        Skip to content
      </a>
      <Header film={film} />
      <main id="main" className={film ? "flex-1" : "flex-1 pt-[64px] lg:pt-[72px]"}>{children}</main>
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

export function PageHero({ eyebrow, title, lead, crumbs, children, aside, photo }: { eyebrow?: string; title: React.ReactNode; lead?: React.ReactNode; crumbs?: Crumb[]; children?: React.ReactNode; aside?: React.ReactNode; photo?: PhotoInfo }) {
  return (
    <section className="border-b border-foreground/10">
      <div className="sb-container pb-10 pt-7 md:pb-16 md:pt-10">
        {crumbs && <Breadcrumbs items={crumbs} />}
        <div className={`mt-8 grid gap-10 md:mt-12 ${aside || photo ? "lg:grid-cols-[1.25fr_1fr] lg:items-end lg:gap-16" : ""}`}>
          <div className="max-w-3xl">
            {eyebrow && <p className="sb-eyebrow">{eyebrow}</p>}
            <h1 className={`sb-h1 ${eyebrow ? "mt-3" : ""}`}>{title}</h1>
            {lead && <p className="sb-lead mt-5">{lead}</p>}
            {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
          </div>
          {aside}
          {!aside && photo && <Photo photo={photo} className="aspect-[4/3] w-full" sizes="(min-width:1024px) 40vw, 100vw" eager />}
        </div>
      </div>
    </section>
  );
}

export function Section({ id, eyebrow, title, lead, children, className = "" }: { id?: string; eyebrow?: string; title?: React.ReactNode; lead?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} className={`scroll-mt-24 py-14 md:py-20 ${className}`}>
      <div className="sb-container">
        {(eyebrow || title) && (
          <header className="mb-9 max-w-3xl md:mb-12">
            {eyebrow && <p className="sb-eyebrow">{eyebrow}</p>}
            {title && <h2 className={`sb-h2 ${eyebrow ? "mt-2" : ""}`}>{title}</h2>}
            {lead && <p className="sb-lead mt-4">{lead}</p>}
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
    <dl className="divide-y divide-foreground/12 border-y border-foreground/12">
      {shown.map((r) => (
        <div key={r.label} className="grid gap-1 py-4 md:grid-cols-[220px_1fr] md:gap-8">
          <dt className="text-[14.5px] text-muted-foreground">{r.label}</dt>
          <dd className="text-[16px] leading-relaxed text-foreground">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function CheckList({ items, tone = "check" }: { items: string[]; tone?: "check" | "dash" }) {
  return (
    <ul className="space-y-2.5">
      {items.map((t) => (
        <li key={t} className="flex gap-3 text-[16px] leading-relaxed">
          {tone === "check" ? <Check className="mt-1.5 h-4 w-4 shrink-0 text-[var(--primary)]" aria-hidden /> : <span className="mt-[13px] h-px w-3 shrink-0 bg-foreground/40" aria-hidden />}
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

export function Steps({ items }: { items: string[] }) {
  return (
    <ol className="max-w-3xl border-t border-foreground/12">
      {items.map((t, i) => (
        <li key={i} className="flex gap-5 border-b border-foreground/12 py-4">
          <span className="sb-num w-7 shrink-0 text-[22px] leading-tight text-[var(--primary)]">{i + 1}</span>
          <span className="text-[16px] leading-relaxed">{t}</span>
        </li>
      ))}
    </ol>
  );
}

export function Notice({ children, title }: { children: React.ReactNode; title?: string }) {
  return (
    <aside className="border-l-2 border-[var(--accent)] pl-4 text-[14.5px] leading-relaxed text-muted-foreground">
      {title && <strong className="mb-0.5 block font-semibold text-foreground">{title}</strong>}{children}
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
    <div className="max-w-3xl divide-y divide-foreground/12 border-y border-foreground/12">
      {items.map((f) => (
        <details key={f.q} className="group py-5">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-6 text-[17px] font-medium">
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
    <span aria-hidden className="inline-flex shrink-0 items-center justify-center rounded-full border border-foreground/20 font-display text-foreground/80" style={{ width: size, height: size, fontSize: Math.max(11, size / (mark.length > 3 ? 3.4 : 2.8)) }}>
      {mark}
    </span>
  );
}

export function CtaBand({ title, lead, context }: { title?: string; lead?: string; context?: string }) {
  const q = context ? `&topic=${encodeURIComponent(context)}` : "";
  return (
    <section className="sb-dark">
      <div className="sb-container grid gap-10 py-14 md:py-20 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-16">
        <div>
          <h2 className="sb-h2">{title ?? "Talk it through with a consultant"}</h2>
          <p className="sb-lead mt-4 max-w-xl">{lead ?? "You leave with a recommended structure and an itemised quotation: authority fees and our service charge shown separately."}</p>
          <p className="mt-5 text-[15px]"><a className="sb-link" href={`/calculator${context ? `?q=${encodeURIComponent(context)}` : ""}`}>Or find the right setup yourself first</a></p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <a href={`/book-consultation?mode=in_person${q}`} className="sb-glass-dark block p-5 transition-colors hover:bg-white/10">
            <span className="font-display text-[24px] leading-tight text-white">Meet us in Business Bay</span>
            <span className="mt-2 block text-[14.5px] text-white/70">Office 1017, Park Lane Tower, Dubai</span>
          </a>
          <a href={`/book-consultation?mode=online${q}`} className="sb-glass-dark block p-5 transition-colors hover:bg-white/10">
            <span className="font-display text-[24px] leading-tight text-white">Meet us online</span>
            <span className="mt-2 block text-[14.5px] text-white/70">A video call from wherever you are</span>
          </a>
        </div>
      </div>
    </section>
  );
}

export function ArrowLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <a href={to} className="group inline-flex items-center gap-1.5 text-[15px] font-semibold text-foreground underline decoration-[var(--accent)] decoration-1 underline-offset-[6px]">
      {children}
      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
    </a>
  );
}

// Re-export so pages can import Link from one place when they need client-side navigation.
export { Link };
