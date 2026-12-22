// Pre-computes, for each kind of business the finder recognises, which official records each
// catalogue holds. The finder uses this to prefer jurisdictions whose own list names the activity.
// Run after build_activities.py:  node scripts/build_activity_matches.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const src = fs.readFileSync(path.join(root, "src/lib/activities.ts"), "utf8");
const m = src.match(/export const TERMS[^=]*= (\[[\s\S]*?\n\]);/);
const TERMS = (0, eval)(m[1]);
const sources = JSON.parse(fs.readFileSync(path.join(root, "src/data/activity-sources.json"), "utf8"));
const out = {};
for (const s of sources) {
  const rows = JSON.parse(fs.readFileSync(path.join(root, "public/data/activities", s.key + ".json"), "utf8"));
  for (const t of TERMS) {
    const hits = rows.filter((r) => t.official.test(r.n)).sort((a, b) => a.n.length - b.n.length).slice(0, 3).map((r) => (r.c ? { c: r.c, n: r.n } : { n: r.n }));
    for (const j of s.jurisdictions) {
      out[j] ??= {};
      out[j][t.slug] = [...(out[j][t.slug] ?? []), ...hits].slice(0, 3);
    }
  }
}
fs.writeFileSync(path.join(root, "src/data/activity-matches.json"), JSON.stringify(out));
console.log("jurisdictions:", Object.keys(out).join(", "));
