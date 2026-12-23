// Pre-computes, for each kind of business (and each product group or consulting field), which records on the
// authorities' published lists really describe it. Records are copied exactly as published.
// Run after build_activities.py:  bun scripts/build_activity_matches.ts
import fs from "node:fs";
import path from "node:path";
import { FIELDS, GOODS, KINDS, officialRank, officialTest } from "../src/lib/kinds";

const root = path.join(import.meta.dirname, "..");
const sources = JSON.parse(fs.readFileSync(path.join(root, "src/data/activity-sources.json"), "utf8"));
const lists: Record<string, { c?: string; n: string }[]> = {};
for (const s of sources) for (const j of s.jurisdictions) (lists[j] ??= []).push(...JSON.parse(fs.readFileSync(path.join(root, "public/data/activities", s.key + ".json"), "utf8")));
const out: Record<string, Record<string, { c?: string; n: string }[]>> = {};
const verbose = process.argv.includes("-v");
for (const [j, rows] of Object.entries(lists)) {
  out[j] = {};
  const add = (key: string, slug: string, detail?: string) => {
    const test = officialTest(slug, detail), rank = officialRank(slug, detail);
    if (!test) return; // no single activity exists for it
    out[j][key] = rows.filter((r) => test(r.n)).sort((a, b) => rank(a.n) - rank(b.n)).filter((r, i, a) => a.findIndex((x) => x.n === r.n) === i).slice(0, 3).map((r) => (r.c ? { c: r.c, n: r.n } : { n: r.n }));
    if (verbose) console.log(j.padEnd(20), key.padEnd(30), out[j][key].map((r) => r.n).join(" ; "));
  };
  for (const k of KINDS) add(k.slug, k.slug);
  for (const g of GOODS) for (const s of ["retail-shop", "general-trading", "e-commerce", "manufacturing"]) add(`${s}:${g.key}`, s, g.key);
  for (const f of FIELDS) add(`consultancy:${f.key}`, "consultancy", f.key);
}
fs.writeFileSync(path.join(root, "src/data/activity-matches.json"), JSON.stringify(out));
