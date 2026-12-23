// The kinds of business this site can recognise, and how each one is worded in the authorities' own lists.
// `topic`    words that name the business in everyday language.
// `needs`    ways of working that make this reading right; `blocks` ways of working that make it wrong
//            (a "restaurant equipment supplier" is a trader, not a restaurant).
// `official` strict wording a published activity must have to count as this business; `not` rules records out.
// No activity name or code is written here: codes only ever come from the published lists.
import { INDUSTRY_TAGS, industryBySlug, isMainlandFirst, type Industry, type Tag } from "@/data";

export type Model = "make" | "develop" | "consult" | "resell" | "design" | "install" | "repair" | "rent" | "train";
export const MODEL_WORDS: Record<Model, RegExp> = {
  make: /manufactur|\bfactory\b|fabricat|\bassembl|\bproduce\b|\bmake\b|\bmaking\b/,
  develop: /\bdevelop|\bbuild(s|ing)? (an? |our |my |own |custom |new |ai |mobile |web )*(software|apps?|platforms?|websites?|saas|tools?|products?|ai|models?|systems?)|programming|\bcoding\b|\bsaas\b|software house/,
  consult: /consult|\badvis(e|ory|er|or|ing)|\bcoach(ing)?\b/,
  resell: /\bre-?sell|\bre-?sale|resellers?|distribut|wholesale|subscriptions?|\bdealers?\b|\bimport|\bexport|\btrad(e|er|ers|ing)\b|\bsuppl(y|ies|ier|iers|ying)\b|third[- ]party (software|licen)/,
  design: /\bdesign/,
  install: /\binstall|fit-?out|\bfitting\b|\berect/,
  repair: /\brepair|\bmaintenance\b|\bservicing\b|\bfix(ing)?\b/,
  rent: /\brent(al|als|ing)?\b|\bleas(e|ing)\b|\bhire\b/,
  train: /\btraining\b|\bcourses?\b|\bteach|\bacademy\b|\binstitute\b|\bclasses\b|\btutor/,
};

export interface Kind {
  slug: string; label: string; topic: RegExp; weak?: RegExp; needs?: Model[]; blocks?: Model[];
  official: RegExp; not?: RegExp; prefer?: RegExp;
  /** The published wording is only the nearest fit, so it is never presented as an exact match. */
  nearest?: boolean;
  /** The lists name this trade by its products or subject, so there is no single activity to show. */
  generic?: boolean;
  /** Profile in industries.json this kind borrows from, when it is not one of them. */
  parent?: string; tags?: Tag[]; profile?: Partial<Industry>; workshop?: boolean;
}

const NOT_SHOP: Model[] = ["make", "develop", "consult", "resell", "design", "install", "repair", "rent", "train"];
const JUNK = /training|manufactur|consult|equipment|outfit|machinery|wholesale|\bcarts?\b|requisites|connected to|\bpets?\b/i;

export const KINDS: Kind[] = [
  // Personal care
  { slug: "barber-shop", label: "Gents barbershop", topic: /barber ?shops?|barbers?\b|(gents?|men'?s?|male) (hair ?)?(salons?|saloons?|groom\w*|hair ?cut\w*|hair ?dress\w*|parlou?rs?)|haircuts? for men/, blocks: NOT_SHOP, official: /\b(gents?|men)('?s)?\b.*hair/i, not: JUNK },
  { slug: "beauty-salon", label: "Beauty salon", topic: /beauty (salons?|parlou?rs?|cent(er|re)s?|lounges?)|(ladies|women'?s?|hair|nail|beauty) ?(salons?|saloons?|studios?|bars?)|hairdress\w*|eyelash\w*|make-?up studio/, weak: /\bsalons?\b|\bsaloons?\b|\bnails?\b|\bbeauty\b|make-?up/, blocks: NOT_SHOP, official: /(ladies|women).*hair|beauty (cent(er|re)|salon)|^hairdressing and other beauty/i, not: JUNK },
  { slug: "spa", label: "Spa", topic: /\bspas?\b|massage (cent(er|re)|parlou?r|studio)?|wellness cent(er|re)/, blocks: NOT_SHOP, official: /^(gents|ladies) spa|\bspa$|relaxation and massage cent|massage and relaxation cent|massage salons/i },
  // Food
  { slug: "restaurant", label: "Restaurant", topic: /rest[ao]u?r[ae]nts?|\bdiners?\b|eater(y|ies)|\bbistros?\b|fast[- ]food|food (outlet|court)|steak ?house|pizzeria|shawarma|burger (shop|place|joint)/, blocks: NOT_SHOP, official: /^(tourist |fast[- ]?food )?restaurants?( and mobile food.*| & mini store)?$/i, prefer: /^restaurants?$/i },
  { slug: "cafe", label: "Café", topic: /\bcafes?\b|coffee ?(shops?|house|kiosk|bar|corner)|tea ?(shop|house|room)s?|juice (bar|shop|corner)|shisha (lounge|cafe)/, blocks: NOT_SHOP, official: /^(coffee ?shops?|cafeterias?|caf[eé]s?|.*\bcafes?|coffee and tea.*)$/i, not: /internet|training|manufactur/i, prefer: /coffee ?shop/i },
  { slug: "bakery", label: "Bakery", topic: /baker(y|ies)|patisserie|pastr(y|ies)|cake (shop|studio|business)|sweets? shop/, blocks: ["consult", "resell", "repair", "rent", "train", "develop"], official: /^(bakery|bakeries|kiln bread bakery|pastry preparing|bread bakery)$|^(retail? sale of )?bread and baker|^manufacture of bakery products$|^bakery products manufacturing$/i, prefer: /^bakery|bread and baker/i },
  { slug: "cloud-kitchen", label: "Cloud kitchen", topic: /(cloud|ghost|dark|delivery|virtual|central) kitchens?|\bcatering\b/, blocks: ["consult", "resell", "repair", "rent", "train", "develop"], official: /^(foodstuff |ready-made food )?catering( services| contracts.*)?$|cloud kitchen|central kitchen/i, prefer: /catering services/i },
  { slug: "grocery-store", label: "Grocery store", topic: /grocer(y|ies)|baqala|mini ?-?marts?|convenience stores?/, blocks: ["consult", "develop", "design", "repair", "rent"], official: /grocer|baqala|mini ?mart|convenience store/i, not: /wholesale|equipment/i },
  { slug: "supermarket", label: "Supermarket", topic: /supermarkets?|hypermarkets?/, blocks: ["consult", "develop", "design", "repair", "rent"], official: /supermarket|hypermarket/i, not: /equipment|wholesale/i },
  // Trade
  { slug: "e-commerce", label: "Online shop", topic: /e-?commerce|\be-?shops?\b|(online|web|internet)( \w+){0,2} (shops?|stores?|boutiques?|retail\w*|sales?)|web ?shops?|webstores?|drop-?ship\w*|(sell(ing|s)?|sold)( \w+){0,4} online|online( \w+){0,2} (sell\w*|marketplace)|amazon (seller|store|fba)|noon seller/, blocks: ["make", "consult", "develop", "design", "repair", "train"], official: /e-?commerce|e-trading|(retail|sale|trading).*(internet|online)/i, not: /game|gaming|payment|training|consult/i, prefer: /e-?commerce|website/i },
  { slug: "retail-shop", label: "Retail shop", topic: /\bretail (shops?|stores?|outlets?|business)|\bretail\b|\bboutiques?\b|\bshowrooms?\b|(physical|street|walk-in|mall)( \w+){0,2} (shops?|stores?|outlets?|kiosks?)|\bkiosks?\b/, weak: /\bshops?\b|\bstores?\b|\boutlets?\b/, blocks: ["make", "consult", "develop", "design", "repair", "rent", "train"], generic: true, official: /$^/ },
  { slug: "general-trading", label: "Trading company", topic: /general trad\w*|trading (business|company|firm|llc)|\bcommodit(y|ies)\b|\bwholesal\w*/, weak: /\btrad(e|er|ers|ing)\b|\bsuppl(y|ier|iers|ying)\b|distribut\w*|\bdealers?\b/, blocks: ["consult", "develop", "repair", "train"], official: /^general trading|general trading$|trading \(general\)|^non-specialized wholesale/i },
  { slug: "import-export", label: "Import and export company", topic: /\bimport\w*|\bexport\w*|re-?export\w*/, blocks: ["consult", "develop", "train"], official: /^general trading|^(exporting|importing)$/i },
  { slug: "logistics-freight", label: "Logistics company", topic: /logistics?|freight|\bcargo\b|\bcouriers?\b|customs (clear\w*|brok\w*)|shipping (company|agent|agency|line)|delivery (company|service|business)|last[- ]mile/, blocks: ["consult", "develop", "train", "make"], official: /^logistics$|^(freight broker|air cargo agent|parcels delivery|courier activities|customs clearance services|customs broker|general cargo.*)$|freight forward/i, prefer: /^logistics$|freight/i },
  { slug: "warehouse", label: "Warehouse", topic: /warehous\w*|(cold|self) storage|storage (facility|units?|business)|fulfil\w* cent(er|re)/, blocks: ["consult", "develop", "train", "make"], official: /^general warehousing|^storehouses and warehouses management|^cold storage$|^warehousing$/i, prefer: /general|storehouses/i, workshop: true },
  { slug: "manufacturing", label: "Manufacturer", topic: /manufactur\w*|\bfactor(y|ies)\b|production line|assembly (line|plant)/, blocks: ["consult", "develop", "train"], generic: true, official: /$^/, workshop: true },
  // Technology
  { slug: "software-reselling", label: "Software reseller", topic: /software|\bsaas\b|\bapps?\b|\bai\b|artificial intelligence|antivirus|(microsoft|adobe|google workspace|crm|erp|cloud) licen[cs]es?|licen[cs]es? of software/, needs: ["resell"], official: /software.*(trad|sale|retail)|(retai|wholesale).*software/i, not: /development|blockchain|encryption|training|video games|peripheral/i, tags: ["trading", "tech"],
    profile: { name: "Software reseller", regulated: false, licenseType: "Commercial", approvalBodies: [], premisesNote: "", keyRequirements: [], mainlandOrFreeZone: "Either works. A free zone can suit invoices to clients abroad or inside the zone; a mainland licence is the direct route for selling to businesses across the UAE." } },
  { slug: "artificial-intelligence-company", label: "AI software company", topic: /\bai\b|artificial intelligence|machine learning|\bllms?\b|gen(erative)? ?ai|chatbots?/, blocks: ["resell", "consult", "train"], official: /artificial intelligence develop|^computer programming activities|^software house|(computer systems|software).*(design|develop)/i, not: /blockchain|oil|media software|robot|electronic equipment|training/i, prefer: /artificial intelligence develop/i },
  { slug: "software-development", label: "Software company", topic: /software|\bsaas\b|(mobile|web|phone|iphone|android) apps?|\bapps?\b|web ?(site)? ?(develop|design)\w*|websites?|programming|\bcoding\b/, blocks: ["resell", "consult", "train"], official: /^computer programming activities|^software house|(computer systems|software).*(design|develop)|(design|develop)\w* .*software/i, not: /blockchain|oil|media software|electronic equipment|training/i, prefer: /^computer systems|software house|programming/i },
  { slug: "ai-consulting", label: "AI consultancy", topic: /\bai\b|artificial intelligence|machine learning/, needs: ["consult"], official: /artificial intelligence.*consult|information technology consult|computer (systems? )?(software )?consult|^computer consult/i, not: /training/i, prefer: /artificial/i, parent: "it-consulting" },
  { slug: "it-consulting", label: "IT services company", topic: /\bit (consult\w*|services?|support|company|solutions?)|information technology|cyber ?-?security|network(ing)? (services?|solutions?|support)|managed services/, blocks: ["resell", "train", "make"], official: /information technology consult|computer (systems? )?(software )?consult|^computer consult|network consult|cyber ?security consult/i, not: /training/i, prefer: /information technology|computer/i },
  { slug: "cloud-service-provider", label: "Cloud services company", topic: /cloud (services?|hosting|provider|computing)|(web|server) hosting|data cent(er|re)s?/, blocks: ["resell", "consult", "train"], official: /^cloud service|^data processing|web-?hosting|hosting activities/i },
  // Design, build, events
  { slug: "exhibition-stand-manufacturing", label: "Exhibition stand builder", topic: /(exhibition|expo|trade[- ]show|event)( \w+)? (stands?|stalls?|booths?)|\bbooths?\b/, needs: ["make", "install"], official: /exhibitions? (stands? )?(manufactur|fitting|install)/i, parent: "manufacturing", tags: ["industrial"], workshop: true,
    profile: { name: "Exhibition stand builder", licenseType: "Industrial for making stands; contracting or service activity for installing them", regulated: true, approvalBodies: ["Ministry of Industry and Advanced Technology (MoIAT) - Industrial Production Licence", "Dubai Municipality (environment)", "Dubai Civil Defence", "Venue operators (contractor accreditation)"],
      mainlandOrFreeZone: "Either; a mainland workshop is the direct route when you build and install at venues across the UAE. A free zone unit can hold the manufacturing, with on-site work outside the zone needing a mainland branch or permit." } },
  { slug: "exhibition-stand-design", label: "Exhibition stand design studio", topic: /(exhibition|expo|trade[- ]show|event)( \w+)? (stands?|stalls?|booths?)|\bbooths?\b|exhibition design\w*/, blocks: ["make", "install", "consult", "resell"], official: /^design (&|and) artwork|^specialized design activities|^creation of stands|^interior design$/i, nearest: true, prefer: /creation of stands/i },
  { slug: "interior-design", label: "Interior design studio", topic: /interior (design\w*|decorat\w*|fit-?out)|\binteriors?\b|home decor\w* (design|service)|fit-?out/, blocks: ["resell", "consult", "train", "make"], official: /^interior (design|decoration)( consultancy services \(DMCC\))?$|^interior design engineering consult/i },
  { slug: "event-management", label: "Event management company", topic: /events? (management|planning|planner|compan(y|ies)|organi\w*|agency|business)|wedding (planning|planner|organi\w*)|(conference|exhibition|concert)s? (organi\w*|management)/, weak: /\bevents?\b/, blocks: ["consult", "train", "develop", "make"], official: /^((social|business) )?events? management$|^organization and event management|^parties and events organi|^wedding( and)? parties organi/i, prefer: /events? management/i },
  { slug: "construction-contracting", label: "Contracting company", topic: /construction|contracting|(building|civil|electrical|mechanical|mep|general) contractors?|building maintenance|renovation|plumbing/, blocks: ["consult", "train", "develop", "resell"], official: /^building (projects|maintenance|contracting)|^buildings? (projects )?contracting|^construction of buildings|^general contracting/i },
  // Media
  { slug: "marketing-agency", label: "Marketing agency", topic: /marketing|advertis\w*|social media (agency|management|manager)|branding|\bseo\b|(digital|pr|creative) agency|public relations/, blocks: ["train", "resell"], official: /^advertis(ing|ement)s?( agency| services)?$|^marketing (management|consult|services|agency)/i, not: /training/i, prefer: /advertising agency|marketing management/i },
  { slug: "media-production", label: "Media production company", topic: /film (production|making|maker)|filmmaking|video (production|editing|studio)|production (house|company|studio)|photograph\w*|podcast\w*|content creat\w*|youtube\w*|influencers?/, blocks: ["train", "resell", "repair"], official: /\b(films?|video|media|cinema|television|documentary)\b.{0,25}(produc|filming)|photograph(y|ic) (services|activities)/i, not: /training|consult|distribut|rental|cards|underwater|aerial|gaming|post.?production|broadcast equipment|music/i },
  // Property, tourism, vehicles
  { slug: "real-estate-brokerage", label: "Real estate brokerage", topic: /real estate|property (broker\w*|agen\w*|management|business|company)|realtors?/, blocks: ["develop", "train", "consult"], official: /real estate (broker|agent|activities on a fee)|(leasing|buying|selling|purchase|sale).*(propert|real estate).*brok|brok.*(leasing|selling|purchase).*(propert|real estate)/i, not: /training|consult/i },
  { slug: "travel-agency", label: "Travel agency", topic: /travel (agen\w*|company|business)|(air|flight) ticket\w*|ticketing/, blocks: ["develop", "train", "consult"], official: /^(airline )?travel agen(t|cy)|^travel tickets? selling/i, prefer: /travel agen/i },
  { slug: "tourism-company", label: "Tourism company", topic: /touris\w*|tour (operator|company|business)|\btours\b|desert safari|yacht (charter|tours?)/, blocks: ["develop", "train", "consult"], official: /(in|out) ?bound tour operator|^tour operator|^tourist guid/i },
  { slug: "hotel-hospitality", label: "Holiday home or hotel", topic: /\bhotels?\b|holiday homes?|short[- ]term (rent\w*|lets?)|guest ?houses?|airbnb|hostels?/, blocks: ["develop", "train", "consult", "resell"], official: /^hotels?$|^hotel - |^resort$|holiday homes?|^guest ?houses?$/i },
  { slug: "car-wash", label: "Car wash", topic: /car ?-?wash\w*|(car|auto) detailing/, blocks: ["consult", "develop", "resell", "make"], official: /^(parking )?car (washing|polishing)/i, prefer: /^car washing/i },
  { slug: "auto-repair-workshop", label: "Auto repair workshop", topic: /(auto|car|vehicle|motor\w*|truck)s? (repair\w*|service\w*|maintenance|mechanic\w*|workshops?|garages?)|\bgarages?\b|mechanic(al)? workshop|tyre shop/, blocks: ["consult", "develop", "resell", "make"], official: /^(auto|cars?|vehicles?|motor vehicles?)( general| mechanical)? (repair|maintenance|mechanic)|maintenance and repair of motor vehicles/i, not: /training|equipment|trading|exhaust/i, prefer: /general/i, workshop: true },
  { slug: "car-rental", label: "Car rental company", topic: /(car|vehicle|limousine|bike|motorbike)s? (rent\w*|hire|leas\w*)|rent[- ]a[- ]car|limousine/, blocks: ["consult", "develop", "make"], official: /^(cars?|motor vehicles?) rental$|renting and leasing of motor vehicles|^rent a car/i },
  // Education, health
  { slug: "educational-institution", label: "School or nursery", topic: /\b(nurser(y|ies)|kindergartens?|universit(y|ies)|colleges?|day ?care|(primary|private|international|secondary|high|language) schools?)\b/, weak: /\bschools?\b/, blocks: ["consult", "develop", "resell", "make"], official: /^(college|university|kindergartens?|nursery|higher education|general secondary education|primary (education|school)|private school|.*\bschool)$/i, not: /driving|training/i },
  { slug: "training-centre", label: "Training centre", topic: /training (cent(er|re)|institute|company|business|academy)|\bacademy\b|\binstitute\b|\btutor\w*|(online )?courses?/, weak: /\btraining\b|\bteach\w*/, blocks: ["develop", "resell", "make"], generic: true, official: /$^/ },
  { slug: "music-art-academy", label: "Music or art academy", topic: /(music|art|dance|ballet|painting|drama)( \w+)? (schools?|academy|class(es)?|studio|institute|lessons?|cent(er|re))/, blocks: ["develop", "resell", "make", "consult"], official: /^\.?(music|music and dance|dance|fine arts|plastic arts) (training|institutes?|teaching)( cent(er|re))?$/i, prefer: /music/i },
  { slug: "medical-clinic", label: "Medical clinic", topic: /\bclinics?\b|(medical|dental|physio\w*|aesthetic) (cent(er|re)|practice|clinic)s?|dentists?|physiotherap\w*|polyclinic|\bhospitals?\b/, blocks: ["consult", "develop", "resell", "make", "train", "design"], official: /^(general|poly|medical|dental|pediatric) ?clinics?$|^medical (complex|cent(er|re))|^medical and dental practice/i, prefer: /general|poly|medical (complex|and)/i },
  // Professional, corporate
  { slug: "consultancy", label: "Consultancy", topic: /consult\w*|advis(ory|ors?|ers?)|business coach\w*/, weak: /\bcoach\w*/, blocks: ["train", "make"], official: /^(management|administrative) consult\w*|^administrative consultancy and studies|^management consultancy activities/i },
  { slug: "holding-company", label: "Holding company", topic: /holding (company|structure|group)|\bholding\b|\bspvs?\b|family office|asset protection|investment company|hold shares/, blocks: ["consult", "develop"], official: /^activities of holding companies|^holding company|^commercial holding|^special purpose vehicle|family office/i, prefer: /holding/i },
  { slug: "freelancer", label: "Freelancer", topic: /freelanc\w*|self-?employ\w*/, blocks: [], official: /freelanc/i },
];

export const kindBySlug = (slug: string) => KINDS.find((k) => k.slug === slug) ?? null;

/** What is being sold, when the business sells goods. Each product group is its own licensed activity. */
export const GOODS: { key: string; label: string; words: RegExp; record: RegExp; not?: RegExp; best?: RegExp; controlled?: string }[] = [
  { key: "clothing", label: "Clothing", words: /cloth(es|ing)|garments?|apparel|fashion|abayas?|dress(es)?\b|shoes?|footwear|t-?shirts?|jeans|kidswear/, record: /cloth(es|ing)\b|garment|apparel/i, not: /hanger|military|protective|used|fur\b|clean|curtain|upholstery|stall|accessor|professional|workrooms/i },
  { key: "food", label: "Food and drinks", words: /\bfood(stuff)?s?\b|snacks?|dates\b|spices?|coffee|\btea\b|chocolates?|fruits?|vegetables?|\bhoney\b|beverages?|\bmeat\b/, record: /food ?stuff|foodstuffs|\bfood\b|beverage/i, not: /restaurant|catering|animal|equipment|additive|processing|health|mobile food|baby|snack|supplement|pet food|not predominant|addition|children|organic/i, best: /^food|retail sale of food|foodstuff/i, controlled: "Food is checked by the emirate's food safety authority." },
  { key: "electronics", label: "Electronics and phones", words: /electronics?\b|(mobile )?phones?|laptops?|computers?|gadgets?|home appliances?/, record: /electronic|mobile phone|computers?|electrical (household )?appliances/i, not: /industr|chips|robot|component|medical|toys|control|software|numbers|cards?\b|valves|requisites|electric accessories|electronic trading|precis|cigarette|\bused\b/i, best: /consumer electronics|mobile phones?|retail sale of (computers|electrical)/i },
  { key: "cosmetics", label: "Perfume and cosmetics", words: /cosmetics?|perfumes?|\boud\b|skin ?care|beauty products?|fragrances?/, record: /perfume|cosmetic/i, not: /personal care cent|raw|equipment/i, controlled: "Cosmetics and perfume normally need product registration before sale." },
  { key: "furniture", label: "Furniture and home", words: /furniture|carpets?|home decor|curtains?|mattress\w*|kitchenware/, record: /furniture|carpet|household/i, not: /used|electrical|repair|clean|office|school|utensil/i, best: /furniture|household/i },
  { key: "jewellery", label: "Gold and jewellery", words: /jewel\w*|\bgold\b|diamonds?|watches/, record: /jewel|gold|pearls?|precious/i, not: /design|scrap|plating|imitation|raw|test|goldfish|used/i, best: /jewel/i },
  { key: "vehicles", label: "Cars and parts", words: /(used |new |luxury )?\bcars?\b|vehicles?|(auto|car|spare) parts|tyres?|motorbikes?/, record: /(motor|new|used) ?(car|vehicle)|auto(mobile)? .*(parts|trad)|spare parts|^cars/i, not: /rent|toys|machinery|aircraft|marine|accessories|air ?condition|washing|charging|off-road|machines/i, best: /new|used|motor|auto/i },
  { key: "building", label: "Building materials", words: /building materials?|\btiles?\b|\bsteel\b|\bcement\b|\bmarble\b|paints?\b|hardware/, record: /building material|cement|\btiles|marble|steel/i, not: /engineer|scrap|artificial|textile/i, best: /building material/i },
  { key: "medical", label: "Medical products", words: /medical (devices?|equipment|supplies|products?)|pharma\w*|medicines?|supplements?|vitamins?/, record: /medical|pharma|medicine|supplement/i, not: /clinic|cent(er|re)|consult|test|waste|insurance|gas|veterin|animal|herbs/i, best: /pharmaceutical|medical (goods|equip|and)/i, controlled: "Medicines, supplements and medical devices need approval from the health regulator." },
  { key: "flowers", label: "Flowers and gifts", words: /flowers?|florists?|\bgifts?\b/, record: /flower|gift/i, not: /artificial|dried|coordination|seedling/i, best: /flower/i },
  { key: "tobacco", label: "Tobacco and vapes", words: /tobacco|\bvapes?\b|cigar\w*|e-?cigarettes?|shisha (flavou?rs?|products?|tobacco)/, record: /tobacco|cigar/i, controlled: "Tobacco and vape products are controlled goods and need their own approval." },
];
export const goodsByKey = (key?: string | null) => GOODS.find((g) => g.key === key) ?? null;

/** Consulting fields that authorities license separately from general management consultancy. */
export const FIELDS: { key: string; label: string; words: RegExp; record: RegExp; reserved: boolean }[] = [
  { key: "legal", label: "Legal consultancy", words: /\blegal\b|\blaw\b|lawyers?/, record: /^legal consult/i, reserved: true },
  { key: "tax", label: "Tax and accounting consultancy", words: /\btax\b|\bvat\b|account(ing|ants?)|audit\w*|bookkeep\w*/, record: /^tax consult/i, reserved: true },
  { key: "financial", label: "Financial consultancy", words: /financ\w*|investment|wealth|banking/, record: /^financ\w+ (invest\w+ |analysis and )?consult|banking.*consult/i, reserved: true },
  { key: "engineering", label: "Engineering consultancy", words: /engineering|architect\w*|structural/, record: /engineering consult/i, reserved: true },
  { key: "medical", label: "Healthcare consultancy", words: /medical|healthcare|\bhealth\b/, record: /health (planning )?consult/i, reserved: true },
  { key: "hr", label: "HR consultancy", words: /\bhr\b|human resources?/, record: /human resources? consult/i, reserved: false },
  { key: "education", label: "Education consultancy", words: /education\w*|student/, record: /educational consult/i, reserved: false },
  { key: "environment", label: "Environmental consultancy", words: /environment\w*|sustainab\w*|\besg\b/, record: /environmental consult/i, reserved: false },
];
export const fieldByKey = (key?: string | null) => FIELDS.find((f) => f.key === key) ?? null;

/** True when a published activity really describes this business. `detail` is a goods or consulting-field key. */
export function officialTest(slug: string, detail?: string | null): ((name: string) => boolean) | null {
  const k = kindBySlug(slug);
  if (!k) return null;
  const g = goodsByKey(detail), f = slug === "consultancy" ? fieldByKey(detail) : null;
  if (f) return (n) => f.record.test(n) && !/training/i.test(n);
  if (k.generic && !g) return null; // "a shop" is not an activity: the authority licenses what the shop sells
  if (slug === "manufacturing") return g ? (n) => /manufactur/i.test(n) && g.record.test(n) && !/machinery|equipment|consult/i.test(n) : null;
  if (slug === "retail-shop") {
    if (!g) return null;
    return (n) => g.record.test(n) && !g.not?.test(n) && /retai|shop|\bstores?\b|trading/i.test(n) && !/manufactur|wholesale|repair|training|print|making|e-trading|consult|\bvia\b/i.test(n);
  }
  if (slug === "general-trading" && g) return (n) => (g.record.test(n) && !g.not?.test(n) && /trading|wholesale/i.test(n) && !/manufactur|retai|repair|training|print|making|e-trading|consult/i.test(n)) || (!g.controlled && k.official.test(n));
  // "Garments E-Trading" is only right for someone who sells garments online
  if (slug === "e-commerce") return (n) => k.official.test(n) && !k.not?.test(n) && (!/e-trading/i.test(n) || !!g?.record.test(n));
  return (n) => k.official.test(n) && !k.not?.test(n);
}
/** Best published records first: the preferred wording, then goods-specific ones, then the shortest name. */
export function officialRank(slug: string, detail?: string | null) {
  const k = kindBySlug(slug), g = goodsByKey(detail);
  return (n: string) => (g?.record.test(n) ? 0 : 20) + (g?.best && !g.best.test(n) ? 5 : 0) + (k?.prefer?.test(n) ? 0 : 10) + (/^retai|^ready|^clothing/i.test(n) ? 0 : 3) + n.length / 100;
}

/** Licensing profile for a kind: the industry record, or the one it borrows from with its own differences. */
export function profileBySlug(slug: string): Industry | undefined {
  const own = industryBySlug(slug);
  if (own) return own;
  const k = kindBySlug(slug);
  if (!k) return undefined;
  const base = (k.parent && industryBySlug(k.parent)) || industryBySlug("consultancy")!;
  return { ...base, name: k.label, ...k.profile, slug: k.parent ?? "" } as Industry;
}
export const tagsFor = (slug: string): Tag[] => kindBySlug(slug)?.tags ?? INDUSTRY_TAGS[slug] ?? (kindBySlug(slug)?.parent ? INDUSTRY_TAGS[kindBySlug(slug)!.parent!] : undefined) ?? ["services"];
const WALK_IN = new Set(["retail-shop", "grocery-store", "supermarket", "restaurant", "cafe", "bakery", "cloud-kitchen", "barber-shop", "beauty-salon", "spa", "car-wash", "auto-repair-workshop", "medical-clinic", "music-art-academy", "hotel-hospitality", "educational-institution"]);
/** The business runs from premises the authority inspects, so the licence follows the place where it opens. */
export const needsPremises = (slug: string) => WALK_IN.has(slug);
/** No shop, but the industry profile says the work itself is licensed on the mainland. */
export const mainlandWork = (slug: string) => { const i = industryBySlug(slug); return !!i && !WALK_IN.has(slug) && !["manufacturing", "warehouse"].includes(slug) && isMainlandFirst(i); };
export const needsWorkshop = (slug: string) => !!kindBySlug(slug)?.workshop;
