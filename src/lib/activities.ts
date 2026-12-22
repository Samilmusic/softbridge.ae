// Official activity catalogue: loaded on demand from /data/activities/<key>.json.
// Every record was read from a file published by the licensing authority itself
// (see scripts/build_activities.py and src/data/activity-sources.json). Nothing here is inferred.
import sourcesJson from "@/data/activity-sources.json";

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

/**
 * Everyday words people use, mapped to the wording authorities use in their lists.
 * These only widen the search; the results are always the authority's own records.
 */
export const TERMS: { slug: string; label: string; words: RegExp; official: RegExp }[] = [
  { slug: "barber-shop", label: "Barbershop", words: /barber|men'?s? (hair|salon|groom)|gents? salon|haircut/i, official: /\b(gents?|men|mens|male)\b.*(hair|salon|barber)|barber|hair ?cutting|haircutting|hairdressing/i },
  { slug: "beauty-salon", label: "Beauty salon", words: /beauty|ladies salon|nail|makeup|make-up|hair salon|hairdress|salon/i, official: /beauty|ladies.*(salon|hair)|hairdress|haircutting|nail|manicure|make-?up|cosmetic (and|&) personal care (cent|salon)/i },
  { slug: "spa", label: "Spa", words: /\bspa\b|massage|wellness cent/i, official: /\bspa\b|massage|relaxation|wellness|health club/i },
  { slug: "restaurant", label: "Restaurant", words: /restaurant|diner|eatery|bistro|fast food|food outlet/i, official: /^(?!.*(manufactur|cart|machinery)).*(restaurant|fast[- ]?food|food service|cafeteria)/i },
  { slug: "cafe", label: "Café", words: /caf[eé]|coffee ?shop|coffee|tea shop|juice bar/i, official: /caf[eé]|coffee ?shop|coffee and tea|tea ?shop|juice|refreshment/i },
  { slug: "bakery", label: "Bakery", words: /bakery|baker|pastr|cake shop|sweets/i, official: /baker|pastr|bread|cake|sweets|confectioner/i },
  { slug: "cloud-kitchen", label: "Cloud kitchen", words: /cloud kitchen|ghost kitchen|dark kitchen|delivery kitchen|catering/i, official: /catering|food preparation|central kitchen|meals? prepar|cooked food|cloud kitchen/i },
  { slug: "grocery-store", label: "Grocery store", words: /grocery|baqala|mini ?mart|convenience store/i, official: /grocer|baqala|mini ?mart|convenience store|foodstuff.*retail/i },
  { slug: "supermarket", label: "Supermarket", words: /supermarket|hypermarket/i, official: /supermarket|hypermarket|department store/i },
  { slug: "e-commerce", label: "Online shop", words: /online (shop|store|business|sell)|e-?commerce|web ?shop|dropship|sell(ing)? online|marketplace/i, official: /e-?commerce|internet|online|electronic (trading|commerce)|portal|social media/i },
  { slug: "retail-shop", label: "Retail shop", words: /retail|shop|store|boutique|showroom/i, official: /retail|\bshop\b|boutique|showroom/i },
  { slug: "general-trading", label: "Trading business", words: /general trad|trading (business|company)|trading|trader|wholesale/i, official: /^general trading|general trading$|trading \(general\)|non-specialized wholesale/i },
  { slug: "import-export", label: "Import and export", words: /import|export|re-?export/i, official: /import|export|general trading/i },
  { slug: "artificial-intelligence-company", label: "AI company", words: /\bai\b|artificial intelligence|machine learning|\bml\b|llm|gen ?ai/i, official: /artificial intelligence|machine learning/i },
  { slug: "software-development", label: "Software company", words: /software|app develop|saas|web develop|programming|coding|developer|mobile app/i, official: /software|computer programming|web-?site|web ?design|application develop|portal|computer systems/i },
  { slug: "it-consulting", label: "IT consulting", words: /it (consult|service|support)|information technology|cyber|network/i, official: /information technology|\bit\b (consult|infrastructure|service)|computer consult|cyber|network/i },
  { slug: "cloud-service-provider", label: "Cloud services", words: /cloud|hosting|data cent/i, official: /cloud|hosting|data cent|data processing/i },
  { slug: "exhibition-stand-design", label: "Exhibition design studio", words: /exhibition|stand (design|build)|booth|expo stand|trade show/i, official: /exhibition (stands?|design|fit)|stands? (fitting|manufactur|design|install)|creation of stands|display structures/i },
  { slug: "interior-design", label: "Interior design", words: /interior|fit-?out|decor/i, official: /interior|d[eé]cor|fit-?out/i },
  { slug: "event-management", label: "Event management", words: /event|wedding plan|conference organi/i, official: /event|exhibition organi|conference|parties|festival|wedding/i },
  { slug: "marketing-agency", label: "Marketing agency", words: /marketing|advertis|social media agency|branding|seo|digital agency|pr agency/i, official: /marketing|advertis|public relations|brand|social media/i },
  { slug: "media-production", label: "Media production", words: /film|video|production house|photograph|podcast|studio|content creat|youtube|influencer/i, official: /film|video|photograph|production|broadcast|audio|content|media/i },
  { slug: "consultancy", label: "Consultancy", words: /consult|advis|coach/i, official: /consult|advisory/i },
  { slug: "freelancer", label: "Freelancer", words: /freelanc|self-?employ|solo/i, official: /freelanc/i },
  { slug: "real-estate-brokerage", label: "Real estate brokerage", words: /real estate|property|broker|realtor/i, official: /real estate|propert(y|ies).*(broker|leasing|management|buying)|brokerage/i },
  { slug: "construction-contracting", label: "Construction", words: /construction|contracting|contractor|building maint/i, official: /contracting|construction|building (maintenance|projects)/i },
  { slug: "travel-agency", label: "Travel agency", words: /travel agen|ticketing|visa service/i, official: /travel|ticket/i },
  { slug: "tourism-company", label: "Tourism company", words: /touris|tour operator|desert safari|tours/i, official: /touris|tour|safari/i },
  { slug: "hotel-hospitality", label: "Hotel and hospitality", words: /hotel|holiday home|short[- ]term rent|hospitality|guest house|airbnb/i, official: /hotel|holiday homes?|guest ?house|resort|hostel|vacation/i },
  { slug: "car-wash", label: "Car wash", words: /car ?wash|detailing/i, official: /car (wash|clean|polish)|vehicles? (wash|clean)|auto.*(wash|polish)/i },
  { slug: "auto-repair-workshop", label: "Auto repair workshop", words: /garage|auto repair|car repair|workshop|mechanic/i, official: /(auto|car|vehicle|motor).*(repair|maintenance|workshop|mechanic)|garage/i },
  { slug: "car-rental", label: "Car rental", words: /car rental|rent a car|car hire|limousine/i, official: /(car|vehicle|bus|motorcycle).*(rent|leas|hire)|rent a car/i },
  { slug: "logistics-freight", label: "Logistics and freight", words: /logistic|freight|shipping|cargo|courier|delivery/i, official: /freight|cargo|shipping|logistic|courier|customs (broker|clear)|delivery/i },
  { slug: "warehouse", label: "Warehouse", words: /warehouse|storage|fulfil/i, official: /warehous|storage|store-?keeping/i },
  { slug: "manufacturing", label: "Manufacturing", words: /manufactur|factory|production line|assembl/i, official: /manufactur|assembl/i },
  { slug: "medical-clinic", label: "Medical clinic", words: /clinic|medical|dental|doctor|physio|pharmac|health ?care/i, official: /clinic|medical (cent|complex)|dental|polyclinic|physiotherap|hospital|pharmacy/i },
  { slug: "educational-institution", label: "School or nursery", words: /school|nursery|kindergarten|university|college/i, official: /school|nursery|kindergarten|university|college|education/i },
  { slug: "training-centre", label: "Training centre", words: /training|institute|tutor|course|academy/i, official: /training|institute|tutor|coaching/i },
  { slug: "music-art-academy", label: "Music or art academy", words: /music|art (school|academy|class)|dance|painting class/i, official: /music|\barts?\b|dance|drawing|painting/i },
  { slug: "holding-company", label: "Holding company", words: /holding|spv|family office|asset protect|investment compan/i, official: /holding|special purpose|family office|investment in|proprietary/i },
];

/** Find the kind of business a free-text description is about. Returns the best match, or null if none is clear. */
export function detectBusiness(text: string) {
  const t = text.trim();
  if (t.length < 2) return null;
  let best: { term: (typeof TERMS)[number]; at: number; len: number } | null = null;
  for (const term of TERMS) {
    const m = term.words.exec(t);
    // Prefer the most specific wording (longest matched phrase), then the earliest.
    if (m && (!best || m[0].length > best.len || (m[0].length === best.len && m.index < best.at))) best = { term, at: m.index, len: m[0].length };
  }
  return best?.term ?? null;
}
export const termFor = (slug: string) => TERMS.find((t) => t.slug === slug) ?? null;

const norm = (s: string) => s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9\u0600-\u06ff ]+/g, " ").replace(/\s+/g, " ").trim();
const stem = (w: string) => (w.length > 4 ? w.replace(/(ing|es|s)$/i, "") : w);

/** Search official records. `query` is free text; `term` widens it with the authority's own wording. */
export function searchActivities(records: ActivityRecord[], query: string, term?: { official: RegExp } | null, limit = 40): ActivityRecord[] {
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
    if (term?.official.test(r.n)) s += 40;
    if (!s && q.length > 3 && r.d && norm(r.d).includes(q)) s += 4;
    if (!s && r.a && query.trim() && r.a.includes(query.trim())) s += 20;
    if (s > 0) scored.push([s - Math.min(4, name.length / 40), r]);
  }
  return scored.sort((a, b) => b[0] - a[0] || a[1].n.localeCompare(b[1].n)).slice(0, limit).map(([, r]) => r);
}
