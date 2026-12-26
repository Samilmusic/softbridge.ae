import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { ArrowLink, Breadcrumbs, CtaBand, FaqList, Notice, PageShell, Section, breadcrumbJsonLd, faqJsonLd, seo } from "@/components/platform/ui";
import { formatDate, getArticle, getRelatedArticles, movedGuide } from "@/lib/blog";
import { ORG_REF, jsonLd } from "@/lib/entity";
import { SITE } from "@/lib/site";
import type { GuideBlock, GuideContent } from "@/data/guide-content";

const plain = (text: string) => text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");

function readingMinutes(c: GuideContent) {
  const text = JSON.stringify([c.answer, c.sections, c.faqs]);
  return Math.max(2, Math.round(text.split(/\s+/).length / 200));
}

export const Route = createFileRoute("/insights/$slug")({
  loader: async ({ params }) => {
    const moved = movedGuide(params.slug);
    if (moved) throw redirect({ to: "/insights/$slug", params: { slug: moved }, statusCode: 301 });
    const article = getArticle(params.slug);
    if (!article) throw notFound();
    const { GUIDE_CONTENT } = await import("@/data/guide-content");
    const content = GUIDE_CONTENT[article.slug];
    if (!content) throw notFound();
    return { article, content, minutes: readingMinutes(content) };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Guide | Soft Bridge" }] };
    const { article: a, content: c } = loaderData;
    const path = `/insights/${a.slug}`;
    const url = `${SITE.website}${path}`;
    const cover = `${SITE.website}${a.cover}`;
    const base = seo({
      title: a.seo.title, description: a.seo.description, path,
      extraScripts: [
        breadcrumbJsonLd([{ name: "Guides", path: "/insights" }, { name: a.title, path }]),
        faqJsonLd([c.answer, ...c.faqs]),
        jsonLd({
          "@type": "Article", "@id": `${url}#article`, headline: a.title, description: a.excerpt, abstract: c.answer.a, image: cover,
          datePublished: a.publishedAt, dateModified: a.updatedAt, inLanguage: "en", articleSection: a.category, keywords: a.tags.join(", "),
          author: ORG_REF, publisher: ORG_REF, mainEntityOfPage: url,
          ...(c.sources?.length ? { citation: c.sources.map((x) => x.url) } : {}),
        }),
      ],
    });
    return {
      ...base,
      meta: [
        ...base.meta,
        { property: "og:type", content: "article" }, { property: "og:image", content: cover }, { name: "twitter:image", content: cover },
        { property: "article:published_time", content: a.publishedAt }, { property: "article:modified_time", content: a.updatedAt },
      ],
    };
  },
  component: ArticlePage,
  notFoundComponent: () => (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="text-center">
        <h1 className="text-3xl font-semibold">Guide not found</h1>
        <Link to="/insights" className="mt-4 inline-flex items-center gap-2 text-primary"><ArrowLeft className="h-4 w-4" /> Back to all guides</Link>
      </div>
    </div>
  ),
});

/** Text with links written [like this](/path). */
function Rich({ text }: { text: string }): ReactNode {
  return text.split(/(\[[^\]]+\]\([^)]+\))/g).map((part, i) => {
    const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    return m ? <a key={i} className="sb-link" href={m[2]}>{m[1]}</a> : part;
  });
}

function Block({ b }: { b: GuideBlock }) {
  const list = "my-4 space-y-2 pl-5 text-[17px] leading-relaxed text-foreground/85 marker:text-[var(--primary)]";
  switch (b.type) {
    case "h3": return <h3 className="mb-2 mt-7 text-[20px] font-medium tracking-tight">{b.text}</h3>;
    case "p": return <p className="mb-4 text-[17px] leading-[1.7] text-foreground/85"><Rich text={b.text} /></p>;
    case "ul": return <ul className={`${list} list-disc`}>{b.items.map((t) => <li key={t}><Rich text={t} /></li>)}</ul>;
    case "ol": return <ol className={`${list} list-decimal`}>{b.items.map((t) => <li key={t}><Rich text={t} /></li>)}</ol>;
    case "table": return (
      <div className="my-5 overflow-x-auto rounded-[22px] bg-white" tabIndex={0} role="region" aria-label={b.caption}>
        <table className={`w-full text-left text-[15.5px] leading-snug ${b.head.length > 3 ? "min-w-[640px]" : b.head.length === 3 ? "min-w-[460px]" : ""}`}>
          <caption className="sr-only">{b.caption}</caption>
          <thead><tr>{b.head.map((h, i) => <th key={i} scope="col" className="px-5 py-3.5 align-bottom text-[14px] font-medium text-muted-foreground">{h}</th>)}</tr></thead>
          <tbody>
            {b.rows.map((r) => (
              <tr key={r[0]} className="border-t border-foreground/8 align-top">
                {r.map((cell, i) => i === 0
                  ? <th key={i} scope="row" className="px-5 py-3.5 font-medium"><Rich text={cell} /></th>
                  : <td key={i} className="px-5 py-3.5 text-foreground/85"><Rich text={cell} /></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
}

function ArticlePage() {
  const { article, content, minutes } = Route.useLoaderData();
  const related = getRelatedArticles(article.slug, 3);
  const toc = [...content.sections.map((s) => ({ id: s.id, heading: s.heading })), { id: "questions", heading: "Questions" }];
  const [activeId, setActiveId] = useState<string>(toc[0].id);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActiveId(visible[0].target.id);
      },
      { rootMargin: "-20% 0px -65% 0px" },
    );
    [...content.sections.map((s) => s.id), "questions"].forEach((id) => { const el = document.getElementById(id); if (el) observer.observe(el); });
    return () => observer.disconnect();
  }, [content]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* clipboard not allowed */ }
  };

  return (
    <PageShell>
      <article>
        <header className="sb-container pt-7 md:pt-10">
          <Breadcrumbs items={[{ label: "Guides", to: "/insights" }, { label: article.category }]} />
          <h1 className="sb-h1 mt-8 max-w-4xl md:mt-12">{article.title}</h1>
          <p className="sb-lead mt-5">{article.excerpt}</p>
          <p className="mt-5 text-[15px] text-foreground/70">By <a className="sb-link" href="/about">Soft Bridge</a>. Updated <time dateTime={article.updatedAt}>{formatDate(article.updatedAt)}</time>. {minutes} min read</p>
        </header>
        <div className="sb-container grid gap-10 py-10 md:py-16 lg:grid-cols-[240px_1fr] lg:gap-16">
          <nav aria-label="On this page" className="hidden lg:block">
            <ul className="sticky top-28 space-y-1">
              {toc.map((s) => (
                <li key={s.id}><a href={`#${s.id}`} aria-current={activeId === s.id ? "true" : undefined} className="block rounded-2xl px-4 py-2 text-[15px] leading-snug text-muted-foreground hover:text-foreground aria-[current]:bg-white aria-[current]:font-medium aria-[current]:text-foreground">{s.heading}</a></li>
              ))}
            </ul>
          </nav>
          <div className="min-w-0 max-w-[72ch]">
            <section className="rounded-[28px] bg-white px-6 py-6 md:px-8 md:py-7">
              <h2 className="text-[20px] font-medium leading-snug tracking-tight">{content.answer.q}</h2>
              <p className="mt-2.5 text-[18px] leading-relaxed text-foreground/85">{plain(content.answer.a)}</p>
            </section>
            {content.sections.map((s) => (
              <section key={s.id} id={s.id} className="mt-10 scroll-mt-28">
                <h2 className="sb-h3 mb-4">{s.heading}</h2>
                {s.blocks.map((b, i) => <Block key={i} b={b} />)}
              </section>
            ))}
            <section id="questions" className="mt-12 scroll-mt-28">
              <h2 className="sb-h3 mb-4">Questions</h2>
              <FaqList items={content.faqs} />
            </section>
            <section className="mt-12">
              <h2 className="sb-h3 mb-4">Pages for the next step</h2>
              <ul className="flex flex-wrap gap-x-7 gap-y-3">{article.pages.map((x) => <li key={x.to}><ArrowLink to={x.to}>{x.label}</ArrowLink></li>)}</ul>
            </section>
            {content.sources && (
              <section className="mt-12">
                <h2 className="sb-h3 mb-4">Sources</h2>
                <ul className="list-disc space-y-1.5 pl-5 text-[15.5px] leading-relaxed">{content.sources.map((x) => <li key={x.url}><a className="sb-link" href={x.url} target="_blank" rel="noopener noreferrer">{x.label}</a></li>)}</ul>
              </section>
            )}
            <div className="mt-10"><Notice>General information, not legal or tax advice. Authorities change rules and fees. We confirm both for your case in a written quotation before you pay anything.</Notice></div>
            <div className="mt-6 flex flex-wrap gap-2">
              <button type="button" onClick={copyLink} className="sb-btn-outline">{copied ? "Link copied" : "Copy link"}</button>
              <a className="sb-btn-outline" target="_blank" rel="noopener noreferrer" href={`https://www.linkedin.com/sharing/share-offsite/?url=${SITE.website}/insights/${article.slug}`}>Share on LinkedIn</a>
            </div>
          </div>
        </div>
      </article>
      <Section title="Read next" className="!pt-0">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {related.map((a) => (
            <Link key={a.slug} to="/insights/$slug" params={{ slug: a.slug }} className="sb-tile block p-6">
              <span className="text-[14px] text-muted-foreground">{a.category}</span>
              <span className="mt-1.5 block text-[19px] font-medium leading-snug tracking-tight">{a.title}</span>
            </Link>
          ))}
        </div>
      </Section>
      <CtaBand context={article.title} />
    </PageShell>
  );
}
