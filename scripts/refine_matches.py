"""Keep only official records that really describe each kind of business in activity-matches.json.

The first pass (build_activities.py) searches by loose wording, which let records such as "Music Consultant"
stand for a consultancy. Here each business gets a strict pattern, applied to the authorities' full lists.
Records are copied as published. A list with no strict match but a loose one makes no claim (key removed)."""
import json, re
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
STRICT = {
  "consultancy": r"^(business |management |marketing |administrative |project management |economic |commercial )?(and |& )?(management|business|administrative|economic feasibility).{0,25}(consult|advis)",
  "e-commerce": r"e-?commerce|(sale|trad|sell|retail).{0,20}(internet|online|website)|online (sale|trad|market)",
  "artificial-intelligence-company": r"artificial intelligence",
  "software-development": r"software (house|develop|design|publish)|computer programming|(design|develop).{0,20}(software|application)|(it|information technology) solutions|publishing of ready-made .*software",
  "marketing-agency": r"^advertis(ing|ement)( agency|ing services)?$|marketing (management|agency|services|consult)",
  "interior-design": r"^interior (design|decoration)|interior design",
  "real-estate-brokerage": r"real estate (broker|agent|activities on a fee)|(leasing|buying|selling).*(property|real estate).*broker|^real estate consultanc",
  "event-management": r"events? (management|organi)|exhibition organi|(parties|weddings?).*organi",
  "media-production": r"(film|video|media|cinema|tv|television|motion picture|content|documentary).{0,25}(produc|filming)|photography services|photographic activities",
  "it-consulting": r"it infrastructure|computer consultancy|(information technology|it) (consult|services)|network consultanc|cyber security consult|computer systems.*consult",
  "import-export": r"^general trading|^import|^export",
  "logistics-freight": r"^(freight broker|courier|parcels delivery|customs broker|logistics)|cargo (services|agent)|freight (forward|broker)|shipping (services|agent)",
  "holding-company": r"(activities of holding companies|^holding company|commercial holding|family office)",
}
path = ROOT / "src/data/activity-matches.json"
m = json.loads(path.read_text()); src = json.loads((ROOT / "src/data/activity-sources.json").read_text())
full = {}
for s in src:
    for j in s["jurisdictions"]:
        full.setdefault(j, []).extend(json.loads((ROOT / f"public/data/activities/{s['key']}.json").read_text()))
for j, by in m.items():
    for slug, rx in STRICT.items():
        hits = sorted({(r["n"].strip(), r.get("c")) for r in full.get(j, []) if re.search(rx, r["n"], re.I) and not re.search(r"training|plastic|oil &", r["n"], re.I)}, key=lambda t: (len(t[0]), t[0]))[:3]
        if hits: by[slug] = [{**({"c": c} if c else {}), "n": n} for n, c in hits]
        elif by.get(slug): del by[slug]
        print(j, slug, "|", " ; ".join(n for n, _ in hits))
path.write_text(json.dumps(m, ensure_ascii=False, separators=(",", ":")))
