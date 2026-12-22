// Searchable list of an authority's official activities, with a route to a quotation for any of them.
import * as React from "react";
import { Search } from "lucide-react";
import { loadCatalogue, searchActivities, detectBusiness, type ActivityRecord, type ActivitySource } from "@/lib/activities";
import { SourceLine } from "@/components/finder/OfficialActivity";

export function ActivityExplorer({ sources, jurisdictionName, initialQuery = "", quoteHref }: { sources: ActivitySource[]; jurisdictionName: string; initialQuery?: string; quoteHref: (activity: string) => string }) {
  const [src, setSrc] = React.useState(sources[0]?.key ?? "");
  const [q, setQ] = React.useState(initialQuery);
  const [rows, setRows] = React.useState<ActivityRecord[] | null>(null);
  const [failed, setFailed] = React.useState(false);
  const [open, setOpen] = React.useState<string | null>(null);
  const [limit, setLimit] = React.useState(25);
  const source = sources.find((s) => s.key === src);
  const id = React.useId();

  React.useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("q");
    if (p && !initialQuery) setQ(p.slice(0, 120));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  React.useEffect(() => {
    let live = true; setRows(null); setFailed(false);
    if (!src) return;
    loadCatalogue(src).then((r) => { if (live) setRows(r); }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [src]);
  React.useEffect(() => { setLimit(25); setOpen(null); }, [q, src]);

  const term = q.trim().length > 2 ? detectBusiness(q) : null;
  const found = React.useMemo(() => (rows ? (q.trim() ? searchActivities(rows, q, term, 400) : rows) : []), [rows, q, term]);
  if (!source) return null;

  return (
    <div>
      {sources.length > 1 && (
        <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Activity list">
          {sources.map((s) => <button key={s.key} type="button" aria-pressed={src === s.key} onClick={() => setSrc(s.key)} className={`sb-chip ${src === s.key ? "!border-foreground !bg-foreground !text-background" : ""}`}>{s.authority.replace(/^.*\), /, "").replace(/^.*RAKEZ\), /, "")} ({s.count.toLocaleString("en")})</button>)}
        </div>
      )}
      <div className="relative max-w-2xl">
        <label htmlFor={id} className="sr-only">Search {jurisdictionName} activities</label>
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input id={id} type="search" className="sb-input !h-[54px] !pl-12 !text-[17px]" placeholder={`Search ${source.count.toLocaleString("en")} activities by name${source.hasCodes ? " or code" : ""}`} value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
      </div>
      <p className="mt-3 text-[14px] text-muted-foreground" aria-live="polite">
        {failed ? "The list could not be loaded. Reload the page to try again." : !rows ? "Loading the list" : q.trim() ? `${found.length}${found.length === 400 ? "+" : ""} match${found.length === 1 ? "" : "es"}${term ? `, including the authority's wording for “${term.label.toLowerCase()}”` : ""}` : `${rows.length.toLocaleString("en")} activities, A to Z`}
      </p>
      {rows && found.length === 0 && q.trim() && (
        <p className="mt-4 max-w-2xl text-[16px] leading-relaxed">Nothing in this list matches “{q.trim()}”. Authorities often use different wording. <a className="sb-link" href={quoteHref(q.trim())}>Ask a consultant to find the right activity</a>.</p>
      )}
      {found.length > 0 && (
        <ul className="mt-4 divide-y divide-foreground/10 border-y border-foreground/10">
          {found.slice(0, limit).map((r) => {
            const k = (r.c ?? "") + r.n, isOpen = open === k;
            return (
              <li key={k}>
                <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : k)} className="flex w-full items-baseline gap-4 px-1 py-3 text-left hover:bg-foreground/[0.03]">
                  <span className="w-[92px] shrink-0 text-[13.5px] tabular-nums text-[var(--champagne-deep)]">{r.c ?? ""}</span>
                  <span className="min-w-0 flex-1 text-[16px] leading-snug">{r.n}</span>
                  {r.l && <span className="hidden shrink-0 text-[13.5px] text-muted-foreground sm:block">{r.l}</span>}
                </button>
                {isOpen && (
                  <div className="pb-4 pl-1 sm:pl-[112px]">
                    {r.d && <p className="max-w-2xl text-[15px] leading-relaxed text-muted-foreground">{r.d}</p>}
                    <dl className="mt-2 flex flex-wrap gap-x-8 gap-y-1 text-[14px]">
                      {r.l && <div><dt className="inline text-muted-foreground">Licence: </dt><dd className="inline">{r.l}</dd></div>}
                      {r.g && <div><dt className="inline text-muted-foreground">Group: </dt><dd className="inline">{r.g}</dd></div>}
                      {r.x && <div><dt className="inline text-muted-foreground">ISIC code: </dt><dd className="inline tabular-nums">{r.x}</dd></div>}
                      {r.a && <div><dt className="inline text-muted-foreground">Arabic name: </dt><dd className="inline" lang="ar" dir="rtl">{r.a}</dd></div>}
                    </dl>
                    <a className="sb-btn mt-4 !min-h-[42px]" href={quoteHref(`${r.n}${r.c ? ` (${r.c})` : ""}`)}>Get a quotation for this activity</a>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {found.length > limit && <button type="button" className="sb-btn-outline mt-5" onClick={() => setLimit(limit + 50)}>Show more</button>}
      <div className="mt-5 max-w-3xl"><SourceLine s={source} /></div>
    </div>
  );
}
