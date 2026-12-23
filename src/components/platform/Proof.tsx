// Sections for genuine proof. Each renders nothing at all until src/data/proof.ts holds real entries.
import { Star } from "lucide-react";
import { Section } from "@/components/platform/ui";
import { CLIENT_STORIES, GOOGLE_REVIEWS, OFFICE_PHOTOS, PARTNERSHIPS, type GoogleReviews } from "@/data/proof";

export function OfficePhotos() {
  if (!OFFICE_PHOTOS.length) return null;
  return (
    <Section title="Inside the office">
      <div className="grid gap-4 md:grid-cols-6">{OFFICE_PHOTOS.map((p, i) => <img key={p.src} src={p.src} alt={p.alt} width={p.width} height={p.height} loading="lazy" className={`h-full w-full rounded-[28px] object-cover ${i % 5 < 2 ? "aspect-[4/3] md:col-span-3" : "aspect-square md:col-span-2"}`} />)}</div>
    </Section>
  );
}
export function Reviews() {
  const g = GOOGLE_REVIEWS as GoogleReviews | null;
  if (!g || !g.reviews.length) return null;
  return (
    <Section title="What clients say on Google" lead={<>{g.rating.toFixed(1)} out of 5 from {g.count} reviews, checked on {g.checkedOn}. <a className="sb-link" href={g.profileUrl} target="_blank" rel="noopener noreferrer">Read them on Google</a></>}>
      <ul className="grid gap-4 md:grid-cols-3">{g.reviews.slice(0, 6).map((r) => (
        <li key={r.author + r.date} className="sb-card p-6"><span className="flex gap-0.5 text-primary" role="img" aria-label={`${r.stars} out of 5 stars`}>{Array.from({ length: r.stars }, (_, k) => <Star key={k} className="h-4 w-4 fill-current" aria-hidden />)}</span><blockquote className="mt-3 text-[16px] leading-relaxed">{r.text}</blockquote><p className="mt-4 text-[15px] text-muted-foreground">{r.author}, {r.date}</p></li>))}</ul>
    </Section>
  );
}
export function Stories() {
  if (!CLIENT_STORIES.length) return null;
  return (
    <Section title="Companies we set up">
      <ul className="grid gap-4 md:grid-cols-2">{CLIENT_STORIES.map((c) => (
        <li key={c.business + c.consentOn} className="sb-card p-6 sm:p-8"><h3 className="text-[22px] font-medium tracking-[-0.03em]">{c.business}</h3>
          <dl className="mt-4 space-y-2 text-[16px]">{([["Licensed in", c.jurisdiction], ["Time taken", c.timeline], ["Result", c.outcome]] as const).map(([k, v]) => <div key={k} className="grid grid-cols-[110px_1fr]"><dt className="text-muted-foreground">{k}</dt><dd>{v}</dd></div>)}</dl>
          {c.quote && <blockquote className="mt-4 text-[16px] leading-relaxed">“{c.quote}”{c.client && <footer className="mt-1 text-[15px] text-muted-foreground">{c.client}</footer>}</blockquote>}</li>))}</ul>
    </Section>
  );
}
export function Partnerships() {
  if (!PARTNERSHIPS.length) return null;
  return (
    <Section title="Registered partnerships">
      <ul className="grid gap-4 md:grid-cols-3">{PARTNERSHIPS.map((p) => <li key={p.authority} className="sb-card p-6"><h3 className="text-[19px] font-medium">{p.authority}</h3><p className="mt-1 text-[16px] text-muted-foreground">{p.status}{p.validUntil ? `, valid until ${p.validUntil}` : ""}</p><a className="sb-link mt-3 inline-block" href={p.documentUrl} target="_blank" rel="noopener noreferrer">See the document</a></li>)}</ul>
    </Section>
  );
}
