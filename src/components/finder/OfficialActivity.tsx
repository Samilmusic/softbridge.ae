// What the authority's own published list says about this kind of business.
import * as React from "react";
import { loadCatalogue, searchActivities, sourcesFor, type ActivityRecord, type ActivitySource, type Term } from "@/lib/activities";

export interface ChosenActivity { key: string; code?: string; name: string; authority: string }
const fmtDate = (iso: string) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export function SourceLine({ s }: { s: ActivitySource }) {
  return (
    <p className="text-[13px] leading-snug text-muted-foreground">
      Source: <a className="underline underline-offset-2 hover:text-foreground" href={s.sourceUrl} target="_blank" rel="noopener noreferrer nofollow">{s.authority}, {s.document}</a>
      {s.documentDate ? `, dated ${s.documentDate}` : ""}. Read on {fmtDate(s.retrieved)}.{s.note ? ` ${s.note}` : ""}
    </p>
  );
}

export const MISSING_NOTE: Record<string, string> = {
  "mainland-dubai": "Dubai's Department of Economy and Tourism publishes its activity list on Dubai Pulse and Invest in Dubai. We do not hold that list here, so no code is shown. Your consultant confirms the exact DET activity and code in writing before you apply.",
};

export function OfficialActivity({ jurisdictionKey, jurisdictionName, query, term, chosen, onChoose }: { jurisdictionKey: string; jurisdictionName: string; query: string; term: Term | null; chosen: ChosenActivity | null; onChoose: (c: ChosenActivity | null) => void }) {
  const sources = sourcesFor(jurisdictionKey);
  const [hits, setHits] = React.useState<{ s: ActivitySource; rows: ActivityRecord[] }[] | null>(null);
  const [failed, setFailed] = React.useState(false);
  const [all, setAll] = React.useState(false);
  const srcKey = sources.map((s) => s.key).join(",");
  React.useEffect(() => {
    let live = true;
    setHits(null); setFailed(false);
    if (!sources.length) return;
    Promise.all(sources.map(async (s) => ({ s, rows: searchActivities(await loadCatalogue(s.key), term ? "" : query, term, 12) })))
      .then((r) => { if (live) setHits(r); }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [srcKey, query, term?.slug, term?.label]);

  const title = <h4 className="text-[14.5px] text-muted-foreground">Official activity</h4>;
  if (!sources.length) {
    return <div>{title}<p className="mt-1.5 text-[15.5px] leading-relaxed">{MISSING_NOTE[jurisdictionKey] ?? `${jurisdictionName}'s activity list is not in our catalogue yet, so we show no code. Your consultant confirms the exact activity with the authority before you apply.`}</p></div>;
  }
  if (failed) return <div>{title}<p className="mt-1.5 text-[15.5px]">The activity list could not be loaded. Reload the page to try again.</p></div>;
  if (!hits) return <div>{title}<p className="mt-1.5 text-[15.5px] text-muted-foreground">Checking the published list</p></div>;
  const total = hits.reduce((a, h) => a + h.rows.length, 0);
  return (
    <div>
      {title}
      {total === 0 ? (
        <p className="mt-1.5 text-[15.5px] leading-relaxed"><strong className="font-semibold">No matching activity in this authority's published list.</strong> Treat this option with caution until a consultant has checked it with the authority.</p>
      ) : (
        <>
          <p className="mt-1.5 text-[14px] text-muted-foreground">{term?.nearest ? "No activity on this list names your work exactly. These are the closest; the authority has to confirm that one covers it." : "Choose the one that describes your business. It travels with your enquiry."}</p>
          {hits.filter((h) => h.rows.length).map(({ s, rows }) => (
            <div key={s.key} className="mt-2">
              <ul className="divide-y divide-foreground/10 border-y border-foreground/10">
                {(all ? rows : rows.slice(0, 3)).map((r) => {
                  const on = chosen?.key === jurisdictionKey && chosen.name === r.n && chosen.code === r.c;
                  return (
                    <li key={(r.c ?? "") + r.n}>
                      <button type="button" aria-pressed={on} onClick={() => onChoose(on ? null : { key: jurisdictionKey, code: r.c, name: r.n, authority: s.authority })}
                        className={`flex w-full items-baseline gap-3 px-2 py-2.5 text-left hover:bg-foreground/[0.04] ${on ? "bg-foreground/[0.06]" : ""}`}>
                        <span className="w-[86px] shrink-0 text-[13.5px] tabular-nums text-[var(--primary)]">{r.c ?? "no code"}</span>
                        <span className="min-w-0 flex-1 text-[15.5px] leading-snug">{r.n}{r.l && <span className="ml-2 text-[13px] text-muted-foreground">{r.l}</span>}</span>
                        <span className="shrink-0 text-[13px] text-muted-foreground">{on ? "Chosen" : "Choose"}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {rows.length > 3 && !all && <button type="button" className="mt-2 text-[14px] underline underline-offset-4" onClick={() => setAll(true)}>Show {rows.length - 3} more</button>}
              <div className="mt-2"><SourceLine s={s} /></div>
            </div>
          ))}
          <p className="mt-2 text-[13px] leading-snug text-muted-foreground">A listed activity is licensed for premises inside {jurisdictionName}. The authority assigns the final activity when it reviews your application.</p>
        </>
      )}
    </div>
  );
}
