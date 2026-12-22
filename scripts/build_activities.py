#!/usr/bin/env python3
"""Build the activity catalogue from official files published by each licensing authority.

Usage: python3 scripts/build_activities.py <folder-with-downloaded-source-files>

Nothing is typed in by hand and nothing is inferred: every record is read from the
authority's own file. Rows that do not parse cleanly (no code, no name) are dropped and
counted. Source files are not committed; SOURCES records where each one came from.
A file that is missing from the folder is skipped and reported.
"""
import csv, hashlib, json, os, re, sys, datetime

SRC = sys.argv[1] if len(sys.argv) > 1 else "."
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "data", "activities")
META = os.path.join(ROOT, "src", "data", "activity-sources.json")
TODAY = os.environ.get("RETRIEVED", datetime.date.today().isoformat())

def clean(s):
    return re.sub(r"\s+", " ", (s or "").replace("\xa0", " ")).strip()

def dmcc(path):
    import openpyxl
    ws = openpyxl.load_workbook(path, read_only=True).worksheets[0]
    rows, head = [], None
    for r in ws.iter_rows(values_only=True):
        if head is None:
            if r and "Activity Code" in [clean(str(c)) for c in r if c]: head = [clean(str(c)) if c else "" for c in r]
            continue
        g = lambda k: clean(str(r[head.index(k)])) if k in head and r[head.index(k)] is not None else ""
        code, name = g("Activity Code"), g("Activity Name")
        if not code or not name: continue
        rows.append({"c": code, "n": name, "a": g("Activity Name Arabic"), "l": g("License Type*"), "g": " / ".join(x for x in [g("Business Sector"), g("Sub Sector")] if x), "x": g("Activity ISIC4 Code"), "d": g("Activity Description")})
    return rows

def adgm(path):
    import openpyxl
    ws = openpyxl.load_workbook(path, read_only=True).worksheets[0]
    rows, started, updated = [], False, None
    for r in ws.iter_rows(values_only=True):
        c0 = clean(str(r[0])) if r and r[0] is not None else ""
        if c0.startswith("Last Updated"): updated = c0.split(":", 1)[1].strip()
        if c0 == "Class Code": started = True; continue
        if not started or not c0: continue
        name = clean(str(r[1] or ""))
        if not re.fullmatch(r"\d{4}[A-Za-z]?", c0) or not name or "WITHDRAWN" in name.upper(): continue
        rows.append({"c": c0, "n": name, "a": clean(str(r[2] or "")), "g": clean(str(r[3] or "")), "l": clean(str(r[4] or "")), "d": clean(str(r[5] or ""))})
    return rows, updated

def pdf_tables(path):
    import pdfplumber
    with pdfplumber.open(path) as pdf:
        for page in pdf.pages:
            for t in page.extract_tables():
                for row in t: yield [clean(c) for c in row]

def rakez_fz(path):
    rows = []
    for r in pdf_tables(path):
        if len(r) < 5 or not re.fullmatch(r"\d{4}-\d{2}|\d{6,7}", r[0]) or not r[1]: continue
        rows.append({"c": r[0], "n": r[1], "d": r[2], "l": r[3], "g": r[4]})
    return rows

def rakez_nfz(path):
    import subprocess
    txt = subprocess.run(["pdftotext", "-layout", path, "-"], capture_output=True, text=True).stdout
    rows, bad = [], 0
    head = re.compile(r"(?<!\d)(\d{7})\s+([A-Z][A-Za-z]+ Licence)\s+")
    for line in txt.splitlines():
        ms = list(head.finditer(line))
        for k, m in enumerate(ms):
            name = clean(line[m.end(): ms[k + 1].start() if k + 1 < len(ms) else len(line)])
            # A clean cell is words only; anything carrying another code or licence label is a mis-split row.
            if not name or re.search(r"\d{5,}|Licence", name): bad += 1; continue
            rows.append({"c": m.group(1), "l": m.group(2), "n": name})
    if bad: print(f"     rakez-non-free-zone: {bad} rows dropped (did not parse cleanly)")
    return rows

def jafza(path):
    import subprocess
    txt = subprocess.run(["pdftotext", "-layout", path, "-"], capture_output=True, text=True).stdout
    rows, group, lic = [], "", ""
    for line in txt.splitlines():
        m = re.match(r"\s*Jebel Ali Free Zone\s+([A-Z &]+)$", line)
        if m: lic = clean(m.group(1)).title(); continue
        m = re.match(r"\s*Group Code\s+\S+\s+(.+)$", line)
        if m: group = clean(m.group(1)).title(); continue
        m = re.match(r"\s*(\d{6})\s+([A-Za-z(].*?)(?:\s{3,}|$)", line)
        if m: rows.append({"c": m.group(1), "n": clean(m.group(2)), "l": lic, "g": group})
    return rows

def dafz(path):
    rows, lic = [], ""
    for r in pdf_tables(path):
        if len(r) < 4: continue
        code = next((c for c in r if re.fullmatch(r"\d{4}-\d{3}", c)), None)
        if not code: continue
        i = r.index(code)
        name = r[i + 1] if i + 1 < len(r) else ""
        if r[-1] and re.fullmatch(r"[A-Za-z /&]+", r[-1]) and r[-1] != name: lic = r[-1]
        if name and re.search(r"[A-Za-z]{3}", name): rows.append({"c": code, "n": name, "l": lic})
    return rows

def dso(path):
    import subprocess
    txt = subprocess.run(["pdftotext", path, "-"], capture_output=True, text=True).stdout
    rows = []
    for m in re.finditer(r"•\s*([^\n]+(?:\n(?!\s*Activity Code)[^\n•]+)*)\n\s*Activity Code:\s*(\d{7})\s*\n\s*License Type:\s*([^\n]+)\n\s*Activity Description:\s*((?:[^\n]+\n?)+?)(?=\n\s*\n|\n•|\Z)", txt):
        rows.append({"c": m.group(2), "n": clean(m.group(1)).title(), "l": clean(m.group(3)), "d": clean(m.group(4))})
    return rows

def ajman(path):
    rows = []
    for r in json.load(open(path, encoding="utf8")):
        n = clean(r.get("nameen", "")).lstrip(",").strip()
        if n: rows.append({"n": n, "a": clean(r.get("namear", ""))})
    return rows

def det(path):
    """Dubai DET 'Business_Activities.csv' from Dubai Pulse (dataset ded_business_activities-open)."""
    rows = []
    with open(path, encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            k = {a.lower().strip(): b for a, b in r.items()}
            code, name = clean(k.get("activity_code", "")), clean(k.get("activity_name_en", ""))
            if code and name:
                rows.append({"c": code, "n": name, "a": clean(k.get("activity_name_ar", "")), "x": clean(k.get("activity_code_isic_4", "")), "d": clean(k.get("activity_desc_en", "")), "l": clean(k.get("activity_category_en", "")), "g": clean(k.get("activity_group_en", ""))})
    return rows

SOURCES = [
    dict(key="dubai-det", file="det.csv", parse=det, authority="Dubai Department of Economy and Tourism (DET)", jurisdictions=["mainland-dubai"], kind="mainland",
         url="https://www.dubaipulse.gov.ae/data/ded-licenses/ded_business_activities-open", document="Business_Activities.csv (Dubai Pulse open data)"),
    dict(key="dmcc", file="dmcc.xlsx", parse=dmcc, authority="Dubai Multi Commodities Centre (DMCC)", jurisdictions=["dmcc"], kind="free_zone",
         url="https://dmcc.ae/hubfs/website%20support%20documents/DMCC%20Business%20Activities%202026.xlsx", document="DMCC Business Activities 2026 (sheet July26)"),
    dict(key="adgm", file="adgm.xlsx", parse=adgm, authority="Abu Dhabi Global Market (ADGM) Registration Authority", jurisdictions=["adgm"], kind="free_zone",
         url="https://www.adgm.com/setting-up/permitted-activities", document="Permitted Activities List (Excel export)"),
    dict(key="rakez-free-zone", file="rakez_fz.pdf", parse=rakez_fz, authority="Ras Al Khaimah Economic Zone (RAKEZ), Free Zone", jurisdictions=["rakez"], kind="free_zone",
         url="https://rakez.com/Portals/30/Download/Form-Docs/Licencing-Renewals/RAKEZ-List-Business-Activity-List-Free-Zone-(English).pdf", document="RAKEZ Business Activity List, Free Zone"),
    dict(key="rakez-non-free-zone", file="rakez_nfz.pdf", parse=rakez_nfz, authority="Ras Al Khaimah Economic Zone (RAKEZ), Non-Free Zone", jurisdictions=["rakez"], kind="free_zone",
         url="https://rakez.com/portals/30/download/form-docs/licencing-renewals/rakez-list-business-activity-list-non-free-zone-(english).pdf", document="RAKEZ Business Activity List, Non-Free Zone"),
    dict(key="jafza", file="jafza.pdf", parse=jafza, authority="Jebel Ali Free Zone (JAFZA)", jurisdictions=["jafza"], kind="free_zone",
         url="https://www.jafza.ae/wp-content/uploads/dlm_uploads/2022/11/Activity-List.pdf", document="Activity List (published November 2022)", note="Published in 2022; confirm the current code with JAFZA."),
    dict(key="dafz", file="dafz.pdf", parse=dafz, authority="Dubai Airport Free Zone (DAFZ)", jurisdictions=["dafz"], kind="free_zone",
         url="https://www.dafz.ae/wp-content/uploads/2020/01/ISIC_Activity-Lists_2019_New_1.pdf", document="ISIC Activity List 2019", note="Published in 2019 and marked by DAFZ as not final; confirm the current code with DAFZ."),
    dict(key="dso-dtec", file="dso.pdf", parse=dso, authority="Dubai Silicon Oasis (Dtec)", jurisdictions=["dubai-silicon-oasis"], kind="free_zone",
         url="https://dso.ae/documents/d/dubai-silicon-oasis/dtec-list-of-approved-activities_2023-pdf?download=true", document="Dtec List of Approved Activities 2023", note="Covers activities approved for Dtec (the DSO technology entrepreneur campus), not every DSO activity."),
    dict(key="ajman-ded", file="ajman.json", parse=ajman, authority="Ajman Department of Economic Development", jurisdictions=["mainland-ajman"], kind="mainland",
         url="https://data.ajman.ae/explore/dataset/available-activities/information/", document="Available activities (Ajman Data, CC BY 4.0)", note="The open dataset gives official activity names without codes."),
]

def main():
    os.makedirs(OUT, exist_ok=True)
    meta = []
    for s in SOURCES:
        path = os.path.join(SRC, s["file"])
        if not os.path.exists(path) or os.path.getsize(path) == 0:
            print(f"SKIP {s['key']}: {s['file']} not in {SRC}")
            prev = os.path.join(OUT, s["key"] + ".json")
            if os.path.exists(prev):  # keep what an earlier run produced
                old = next((m for m in (json.load(open(META)) if os.path.exists(META) else []) if m["key"] == s["key"]), None)
                if old: meta.append(old)
            continue
        res = s["parse"](path)
        rows, doc_date = res if isinstance(res, tuple) else (res, None)
        seen, out = set(), []
        for r in rows:
            k = (r.get("c", ""), r["n"].lower())
            if k in seen: continue
            seen.add(k); out.append({a: b for a, b in r.items() if b})
        out.sort(key=lambda r: (r["n"].lower(), r.get("c", "")))
        with open(os.path.join(OUT, s["key"] + ".json"), "w", encoding="utf8") as f:
            json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
        sha = hashlib.sha256(open(path, "rb").read()).hexdigest()
        meta.append({"key": s["key"], "authority": s["authority"], "jurisdictions": s["jurisdictions"], "kind": s["kind"], "sourceUrl": s["url"], "document": s["document"],
                     "documentDate": doc_date, "retrieved": TODAY, "count": len(out), "hasCodes": any("c" in r for r in out), "note": s.get("note"), "sha256": sha})
        print(f"OK   {s['key']}: {len(out)} activities ({len(rows) - len(out)} duplicates dropped)")
    json.dump(meta, open(META, "w", encoding="utf8"), ensure_ascii=False, indent=1)

if __name__ == "__main__":
    main()
