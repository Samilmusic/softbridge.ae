// Official activity catalogue: loaded on demand from /data/activities/<key>.json.
// Every record was read from a file published by the licensing authority itself
// (see scripts/build_activities.py and src/data/activity-sources.json). Nothing here is inferred.
import sourcesJson from "@/data/activity-sources.json";
import { kindBySlug, officialRank, officialTest } from "@/lib/kinds";
import { readIntent } from "@/lib/intent";

export interface ActivityRecord { c?: string; n: string; a?: string; l?: string; g?: string; d?: string; x?: string }
export interface ActivitySource {
  key: string; authority: string; jurisdictions: string[]; kind: "mainland" | "free_zone"; sourceUrl: string; document: string;
  documentDate: string | null; retrieved: string; count: number; hasCodes: boolean; note: string | null;
}
export const ACTIVITY_SOURCES = sourcesJson as ActivitySource[];
export const sourcesFor = (jurisdictionKey: string) => ACTIVITY_SOURCES.filter((s) => s.jurisdictions.includes(jurisdictionKey));
export const hasCatalogue = (jurisdictionKey: string) => sourcesFor(jurisdictionKey).length > 0;
export const TOTAL_ACTIVITIES = ACTIVITY_SOURCES.reduce((a, s) => a + s.count, 0);

const cache = new Map<string, Promise<ActivityRecord[]>>();
export function loadCatalogue(key: string): Promise<ActivityRecord[]> {
  if (!cache.has(key)) {
    cache.set(key, fetch(`/data/activities/${key}.json`).then((r) => { if (!r.ok) throw new Error("Could not load the activity list"); return r.json(); }).catch((e) => { cache.delete(key); throw e; }));
  }
  return cache.get(key)!;
}

/** A recognised kind of business and the test its published activities must pass (strict wording in kinds.ts). */
export interface Term { slug: string; label: string; match: (name: string) => boolean; rank: (name: string) => number; nearest: boolean }

export function termFor(slug: string, detail?: string | null, label?: string): Term | null {
  const kind = kindBySlug(slug), match = officialTest(slug, detail);
  return kind && match ? { slug, label: label || kind.label, match, rank: officialRank(slug, detail), nearest: !!kind.nearest } : null;
}
/** The kind of business a free-text description is about, or null when it is not clear enough to filter by. */
export function detectBusiness(text: string): Term | null {
  if (text.trim().length < 2) return null;
  const i = readIntent(text);
  return i.kind && i.confidence !== "low" ? termFor(i.kind, i.detail, i.label) : null;
}

const norm = (s: string) => s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9\u0600-\u06ff ]+/g, " ").replace(/\s+/g, " ").trim();
const stem = (w: string) => (w.length > 4 ? w.replace(/(ing|es|s)$/i, "") : w);

/**
 * Search official records. With a recognised business only records that pass its strict test are returned;
 * sharing a word ("software") is not enough. Short queries and codes still search the wording directly.
 */
export function searchActivities(records: ActivityRecord[], query: string, term?: Term | null, limit = 40): ActivityRecord[] {
  if (term && (!query.trim() || query.trim().split(/\s+/).length > 2)) {
    return records.filter((r) => term.match(r.n)).sort((a, b) => term.rank(a.n) - term.rank(b.n) || a.n.localeCompare(b.n)).slice(0, limit);
  }
  const q = norm(query);
  const words = q.split(" ").filter((w) => w.length > 1 && !["and", "the", "for", "of", "in", "company", "business", "shop"].includes(w)).map(stem);
  const scored: [number, ActivityRecord][] = [];
  for (const r of records) {
    const name = norm(r.n);
    let s = 0;
    if (q && r.c && r.c.replace(/\D/g, "").startsWith(q.replace(/\D/g, "")) && /^\d[\d -]*$/.test(q)) s += 60;
    if (q && name === q) s += 50;
    else if (q && name.includes(q)) s += 30;
    const hits = words.filter((w) => name.includes(w)).length;
    if (words.length && hits) s += (hits / words.length) * 20 + (hits === words.length ? 8 : 0);
    if (term?.match(r.n)) s += 40;
    if (!s && q.length > 3 && r.d && norm(r.d).includes(q)) s += 4;
    if (!s && r.a && query.trim() && r.a.includes(query.trim())) s += 20;
    if (s > 0) scored.push([s - Math.min(4, name.length / 40), r]);
  }
  return scored.sort((a, b) => b[0] - a[0] || a[1].n.localeCompare(b[1].n)).slice(0, limit).map(([, r]) => r);
}
