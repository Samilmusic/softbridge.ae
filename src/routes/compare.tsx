import { createFileRoute } from "@tanstack/react-router";
import * as React from "react";
import { X } from "lucide-react";
import { PageShell, PageHero, Section, seo, breadcrumbJsonLd } from "@/components/platform/ui";
import { FREE_ZONES, MAINLAND, freeZoneBySlug } from "@/data";
import { PLACES, placeByKey } from "@/data/geo";
import { sourcesFor, termFor, detectBusiness, loadCatalogue, searchActivities } from "@/lib/activities";
import { useCompare, MAX_COMPARE } from "@/components/atlas/compare";

export const Route = createFileRoute("/compare")({
  head: () => seo({
    title: "Compare UAE jurisdictions side by side | Soft Bridge",
    description: "Put up to four UAE mainland authorities and free zones side by side: licensing authority, licence types, workspace, visas, ownership, renewal and official activity coverage.",
    path: "/compare",
    extraScripts: [breadcrumbJsonLd([{ name: "Compare", path: "/compare" }])],
  }),
  component: Page,
});

interface Col { key: string; name: string; href: string; rows: Record<string, React.ReactNode> }
function build(key: string): Col | null {
  const p = placeByKey(key);
  if (!p) return null;
  const srcs = sourcesFor(key);
  const list = srcs.length ? `${srcs.reduce((a, s) => a + s.count, 0).toLocaleString("en")} activities in our catalogue${srcs.every((s) => s.hasCodes) ? ", with codes" : ""}` : "Not in our catalogue; confirmed with the authority case by case";
  if (p.type === "mainland") {
    const m = MAINLAND.find((x) => x.emirate === p.emirate)!;
    return { key, name: p.name, href: p.href, rows: {
      Type: "Mainland", Emirate: m.emirate, "Licensing authority": m.licensingAuthority, "Where you can trade": "Anywhere in the UAE, including shops and offices open to the public",
      "Licence types": m.licenseTypes.map((l) => l.name).join(", "), "Premises": m.premisesNote, "Ownership": m.ownershipNote, Visas: "Linked to the size of the leased premises and the authority's rules",
      Renewal: m.renewalNote, "Official activity list": list, "Verified fees": "Shown in the setup finder when verified; otherwise quoted in writing",
    } };
  }
  const z = freeZoneBySlug(key)!;
  return { key, name: z.shortName || z.name, href: p.href, rows: {
    Type: z.kind === "offshore" ? "Offshore registry" : "Free zone", Emirate: z.emirate, "Licensing authority": z.authority, "Where you can trade": z.kind === "offshore" ? "Outside the UAE only; no local trading and no visas" : "Inside the zone and internationally; mainland trade needs a distributor, branch or permit",
    "Licence types": z.licenseTypes.join(", "), "Premises": z.officeOptions.join(", "), "Ownership": z.shareholderNotes, Visas: z.visaNotes, "Set-up time": z.processingTime,
    Renewal: z.renewalNote, "Mainland access": z.dualLicenseOrMainlandNote, "Official activity list": list, "Verified fees": "Shown in the setup finder when verified; otherwise quoted in writing",
  } };
}
const ROWS = ["Type", "Emirate", "Licensing authority", "Where you can trade", "Activity match", "Licence types", "Premises", "Visas", "Ownership", "Set-up time", "Renewal", "Mainland access", "Official activity list", "Verified fees"];

function Page() {
  const compare = useCompare();
  const [q, setQ] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [detail, setDetail] = React.useState("");
  const [match, setMatch] = React.useState<Record<string, string>>({});
  React.useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const items = (p.get("items") ?? "").split(",").filter((k) => placeByKey(k)).slice(0, MAX_COMPARE);
    if (items.length) compare.set(items);
    setQ(p.get("q")?.slice(0, 500) ?? ""); setDetail(p.get("detail") ?? ""); setSlug(p.get("activity") ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const keys = compare.keys;
  const term = termFor(slug, detail) ?? (q ? detectBusiness(q) : null);
  React.useEffect(() => {
    let live = true;
    if (!term && !q) { setMatch({}); return; }
    Promise.all(keys.map(async (k) => {
      const srcs = sourcesFor(k);
      if (!srcs.length) return [k, "List not in our catalogue"] as const;
      const hits = (await Promise.all(srcs.map(async (s) => searchActivities(await loadCatalogue(s.key), term ? "" : q, term, 3)))).flat();
      return [k, hits.length ? hits.slice(0, 3).map((h) => `${h.c ? h.c + " " : ""}${h.n}`).join("; ") : "No matching activity in the published list"] as const;
    })).then((r) => { if (live) setMatch(Object.fromEntries(r)); }).catch(() => {});
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keys.join(","), term?.label, q]);

  const cols = keys.map(build).filter(Boolean) as Col[];
  const options = PLACES.filter((p) => !keys.includes(p.key));
  const rows = ROWS.filter((r) => r === "Activity match" ? (term || q) && cols.length > 0 : cols.some((c) => c.rows[r]));
  const what = term?.label.toLowerCase() ?? q;

  return (
    <PageShell>
      <PageHero crumbs={[{ label: "Compare" }]} title="Compare jurisdictions" lead={what ? `Side by side, for ${/^[aeiou]/i.test(what) ? "an" : "a"} ${what}.` : "Up to four mainland authorities or free zones, side by side."} />
      <Section>
        {keys.length < MAX_COMPARE && (
          <div className="mb-8 max-w-md">
            <label htmlFor="add" className="sb-label">Add a jurisdiction</label>
            <select id="add" className="sb-input" value="" onChange={(e) => e.target.value && compare.toggle(e.target.value)}>
              <option value="">Choose</option>
              <optgroup label="Mainland">{options.filter((p) => p.type === "mainland").map((p) => <option key={p.key} value={p.key}>{p.name}</option>)}</optgroup>
              <optgroup label={`Free zones (${FREE_ZONES.length})`}>{options.filter((p) => p.type !== "mainland").sort((a, b) => a.emirate.localeCompare(b.emirate) || a.short.localeCompare(b.short)).map((p) => <option key={p.key} value={p.key}>{p.short}, {p.emirate}</option>)}</optgroup>
            </select>
          </div>
        )}
        {cols.length === 0 ? (
          <p className="sb-lead">Nothing to compare yet. Add jurisdictions above, from the <a className="sb-link" href="/atlas">Business Atlas</a>, or let the <a className="sb-link" href="/calculator">setup finder</a> shortlist them for you.</p>
        ) : (
          <div className="sb-scroll-x -mx-5 overflow-x-auto px-5 lg:mx-0 lg:px-0" tabIndex={0} role="region" aria-label="Comparison table">
            <table className="w-full min-w-[640px] border-collapse text-left text-[15px]" style={{ minWidth: `${160 + cols.length * 230}px` }}>
              <thead>
                <tr>
                  <th className="sticky left-0 z-10 w-[160px] bg-[var(--background)] align-bottom" />
                  {cols.map((c) => (
                    <th key={c.key} scope="col" className="border-b border-foreground/25 px-4 pb-4 align-bottom font-normal">
                      <div className="flex items-start justify-between gap-2">
                        <a href={c.href} className="font-display text-[26px] leading-[1.1] hover:underline">{c.name}</a>
                        <button type="button" onClick={() => compare.toggle(c.key)} aria-label={`Remove ${c.name}`} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-foreground/5 hover:text-foreground"><X className="h-4 w-4" /></button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r} className="align-top">
                    <th scope="row" className="sticky left-0 z-10 border-b border-foreground/10 bg-[var(--background)] py-4 pr-4 text-[14px] font-normal text-muted-foreground">{r}</th>
                    {cols.map((c) => <td key={c.key} className="border-b border-foreground/10 px-4 py-4 leading-relaxed">{r === "Activity match" ? (match[c.key] ?? "Checking") : (c.rows[r] ?? <span className="text-muted-foreground">Not applicable</span>)}</td>)}
                  </tr>
                ))}
                <tr>
                  <th className="sticky left-0 bg-[var(--background)]" />
                  {cols.map((c) => <td key={c.key} className="px-4 py-5"><a className="sb-btn !min-h-[42px] w-full" href={`/book-consultation?topic=${encodeURIComponent(`${what ? what + ": " : ""}${c.name}`.slice(0, 150))}`}>Get a quotation</a></td>)}
                </tr>
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-8 max-w-3xl text-[14px] leading-relaxed text-muted-foreground">General guidance drawn from each authority's published information. Rules and fees change; we confirm them in a written quotation before you pay anything. Soft Bridge is independent of every authority named here.</p>
      </Section>
    </PageShell>
  );
}
