import { useLocation } from "@tanstack/react-router";
import { Section } from "@/components/platform/ui";
import { guidesFor } from "@/lib/blog";

/** Guides about the current page. The pairs come from `pages` in src/lib/blog.ts. */
export function GuideLinks({ title = "Guides on this subject", fallback, className = "!pt-0" }: { title?: string; fallback?: string[]; className?: string }) {
  const path = useLocation({ select: (l) => l.pathname.replace(/\/$/, "") });
  const guides = guidesFor(path, fallback);
  if (!guides.length) return null;
  return (
    <Section title={title} className={className}>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {guides.map((g) => (
          <li key={g.slug}>
            <a href={`/insights/${g.slug}`} className="sb-tile block h-full p-6">
              <span className="text-[14px] text-muted-foreground">{g.category}</span>
              <span className="mt-1.5 block text-[19px] font-medium leading-snug tracking-tight">{g.title}</span>
            </a>
          </li>
        ))}
      </ul>
    </Section>
  );
}
