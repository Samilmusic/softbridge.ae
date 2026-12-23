import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Breadcrumbs, CtaBand, Notice, PageShell, Section } from "@/components/platform/ui";
import {
  getArticle,
  getRelatedArticles,
  formatDate,
  type Article,
} from "@/lib/blog";

export const Route = createFileRoute("/insights/$slug")({
  loader: ({ params }) => {
    const article = getArticle(params.slug);
    if (!article) throw notFound();
    return { article };
  },
  head: ({ params, loaderData }) => {
    const a = loaderData?.article;
    if (!a) return { meta: [{ title: "Insight — Soft Bridge" }] };
    const siteUrl = "https://softbridge.ae";
    const pageUrl = `${siteUrl}/insights/${params.slug}`;
    const coverAbs = a.cover.startsWith("http") ? a.cover : `${siteUrl}${a.cover}`;
    return {
      meta: [
        { title: a.seo.title },
        { name: "description", content: a.seo.description },
        { property: "og:title", content: a.seo.title },
        { property: "og:description", content: a.seo.description },
        { property: "og:image", content: coverAbs },
        { property: "og:url", content: pageUrl },
        { property: "og:type", content: "article" },
        { name: "twitter:image", content: coverAbs },
      ],
      links: [{ rel: "canonical", href: pageUrl }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: a.title,
            description: a.excerpt,
            image: coverAbs,
            datePublished: a.publishedAt,
            author: { "@type": "Organization", name: "Soft Bridge Insights" },
            publisher: {
              "@type": "Organization",
              name: "Soft Bridge FZE LLC",
              logo: {
                "@type": "ImageObject",
                url: `${siteUrl}/logo-sb.png`,
              },
            },
            mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
          }),
        },
      ],
    };
  },
  component: ArticlePage,
  notFoundComponent: () => (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <h1 className="text-3xl font-semibold">Insight not found</h1>
        <Link
          to="/insights"
          className="mt-4 inline-flex items-center gap-2 text-violet-600"
        >
          <ArrowLeft className="w-4 h-4" /> Back to all insights
        </Link>
      </div>
    </div>
  ),
});

function ArticlePage() {
  const { article } = Route.useLoaderData() as { article: Article };
  const related = getRelatedArticles(article.slug, 3);
  const [activeId, setActiveId] = useState<string>(article.sections[0]?.id);
  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState("");

  useEffect(() => {
    setShareUrl(window.location.href);
    const ids = article.sections.map((s) => s.id);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActiveId(visible[0].target.id);
      },
      { rootMargin: "-30% 0px -60% 0px", threshold: 0 },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [article.slug, article.sections]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  };

  return (
    <PageShell>
      <article>
        <header className="sb-container pt-7 md:pt-10">
          <Breadcrumbs items={[{ label: "Guides", to: "/insights" }, { label: article.category }]} />
          <h1 className="sb-h1 mt-8 max-w-4xl md:mt-12">{article.title}</h1>
          <p className="sb-lead mt-5">{article.excerpt}</p>
          <p className="mt-5 text-[15px] text-foreground/70">{article.author.name}, {formatDate(article.publishedAt)}, {article.readingMinutes} min read</p>
        </header>
        <div className="sb-container grid gap-10 py-10 md:py-16 lg:grid-cols-[240px_1fr] lg:gap-16">
          <nav aria-label="On this page" className="hidden lg:block">
            <ul className="sticky top-28 space-y-1">
              {article.sections.map((s) => (
                <li key={s.id}><a href={`#${s.id}`} aria-current={activeId === s.id ? "true" : undefined} className="block rounded-2xl px-4 py-2 text-[15px] leading-snug text-muted-foreground hover:text-foreground aria-[current]:bg-white aria-[current]:font-medium aria-[current]:text-foreground">{s.heading}</a></li>
              ))}
            </ul>
          </nav>
          <div className="min-w-0 max-w-[72ch]">
            <Notice>Written on {formatDate(article.publishedAt)}. Any figures are examples, not a quotation. We confirm current fees with the authority before you pay anything.</Notice>
            {article.sections.map((s) => (
              <section key={s.id} id={s.id} className="mt-10 scroll-mt-28">
                <h2 className="sb-h3 mb-4">{s.heading}</h2>
                {s.blocks.map((b, i) => {
                  if (b.type === "p") return <p key={i} className="mb-4 text-[17px] leading-[1.7] text-foreground/85">{b.text}</p>;
                  if (b.type === "ul") return <ul key={i} className="my-4 list-disc space-y-2 pl-5 text-[17px] leading-relaxed text-foreground/85 marker:text-[var(--primary)]">{b.items.map((item, j) => <li key={j}>{item}</li>)}</ul>;
                  return <blockquote key={i} className="my-6 rounded-[22px] bg-white px-6 py-5 text-[18px] leading-relaxed">{b.text}</blockquote>;
                })}
              </section>
            ))}
            <div className="mt-10 flex flex-wrap gap-2">
              <button type="button" onClick={copyLink} className="sb-btn-outline">{copied ? "Link copied" : "Copy link"}</button>
              <a className="sb-btn-outline" target="_blank" rel="noopener noreferrer" href={`https://www.linkedin.com/sharing/share-offsite/?url=https://softbridge.ae/insights/${article.slug}`}>Share on LinkedIn</a>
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
      <CtaBand />
    </PageShell>
  );
}
