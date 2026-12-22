// Blocks shared by the mainland and free zone profile pages.
import * as React from "react";
import { Atlas } from "@/components/atlas/Atlas";
import { useCompare } from "@/components/atlas/compare";
import { ActivityExplorer } from "@/components/platform/ActivityExplorer";
import { Section } from "@/components/platform/ui";
import { sourcesFor } from "@/lib/activities";
import { MISSING_NOTE } from "@/components/finder/OfficialActivity";

/** A live map framed on the jurisdiction's emirate with this place highlighted. */
export function LocatorMap({ placeKey, emirate, name }: { placeKey: string; emirate: string; name: string }) {
  const [em, setEm] = React.useState<string | null>(emirate);
  const [sel, setSel] = React.useState<string | null>(null);
  return <Atlas className="h-[360px] w-full rounded-[6px] lg:h-[440px]" emirate={em} onEmirate={setEm} selectedKey={sel} onSelect={setSel} highlight={[placeKey]} highlightLabel={`: ${name}`} showList={false} />;
}

export function CompareButton({ placeKey }: { placeKey: string }) {
  const c = useCompare();
  const on = c.keys.includes(placeKey);
  return <button type="button" className="sb-btn-outline" aria-pressed={on} onClick={() => c.toggle(placeKey)}>{on ? "In your comparison" : "Add to comparison"}</button>;
}

export function ActivitiesSection({ placeKey, name, authority }: { placeKey: string; name: string; authority?: string | null }) {
  const sources = sourcesFor(placeKey);
  const quote = (a: string) => `/book-consultation?topic=${encodeURIComponent(`${name}: ${a}`.slice(0, 150))}`;
  return (
    <Section id="activities" className="sb-sand border-y border-foreground/10" title={`Activities ${name} licenses`}
      lead={sources.length ? "Search the authority's own published list. Open any activity for its description and ask for a quotation on it." : undefined}>
      {sources.length ? <ActivityExplorer sources={sources} jurisdictionName={name} quoteHref={quote} /> : (
        <div className="max-w-2xl">
          <p className="text-[17px] leading-relaxed">{MISSING_NOTE[placeKey] ?? `We do not hold ${authority ?? name}'s activity list in our catalogue, so we show no activity names or codes for it here.`}</p>
          <p className="mt-4 text-[16px] leading-relaxed text-muted-foreground">Tell us what the business will do and a consultant checks it against the authority's current list before you commit to anything.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a className="sb-btn" href={`/calculator`}>Describe my business</a>
            <a className="sb-btn-outline" href="/activities">Search the lists we do hold</a>
          </div>
        </div>
      )}
    </Section>
  );
}
