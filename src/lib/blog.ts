// Guide index: everything a list, a link or the sitemap needs. The text of each guide is in
// src/data/guide-content.ts, which is loaded only on the guide's own page.
import dubaiFreeZonesCover from "@/assets/blog/dubai-free-zones.jpg";
import bankingDocumentsCover from "@/assets/blog/banking-documents.jpg";
import uaeRemoteCompanyCover from "@/assets/uae-remote-company-2026.png";
import abuDhabiCover from "@/assets/blog/abu-dhabi-satellite.webp";
import dubaiCover from "@/assets/blog/dubai-towers.webp";
import rakCover from "@/assets/blog/northern-emirates-satellite.webp";
import sharjahCover from "@/assets/blog/sharjah-satellite.webp";
import ifzaCover from "@/assets/blog/ifza-complete.png";
import ifzaOrRakezCover from "@/assets/blog/ifzaorrakez.png";
import usaCover from "@/assets/blog/us-bridge.webp";
import ukCover from "@/assets/blog/uk-shard.webp";
import costuaeCover from "@/assets/blog/costuae.webp";

export const BLOG_CATEGORIES = ["Company formation", "USA and UK companies", "Free zones", "Cost", "Tax and compliance", "Banking", "Residence visas"] as const;
export type BlogCategory = (typeof BLOG_CATEGORIES)[number];

export interface GuideLink { label: string; to: string }
export interface Article {
  slug: string;
  title: string;
  excerpt: string;
  category: BlogCategory;
  tags: string[];
  publishedAt: string; // ISO date
  updatedAt: string; // ISO date. Change it only when the text really changes.
  cover: string;
  /**
   * Pages this guide is about. The guide links to them, and each of those pages links back to the guide
   * (see guidesFor), so adding a page here connects both directions.
   */
  pages: GuideLink[];
  seo: { title: string; description: string };
}

const REVIEWED = "2026-12-26";
const P = {
  pricing: { label: "Prices by free zone and mainland", to: "/pricing" },
  calculator: { label: "Find the right setup", to: "/calculator" },
  zones: { label: "Free zone directory", to: "/free-zones" },
  mainland: { label: "Mainland licences by emirate", to: "/mainland" },
  dubaiMainland: { label: "Dubai mainland", to: "/mainland/dubai" },
  remote: { label: "Remote company setup", to: "/remote-company-setup" },
  formation: { label: "Business formation", to: "/services/business-formation" },
  banking: { label: "Banking preparation", to: "/services/banking-preparation" },
  bankAccount: { label: "Corporate bank account assistance", to: "/services/corporate-bank-account" },
  residency: { label: "Residence visas and relocation", to: "/services/residency-relocation" },
  ifza: { label: "IFZA", to: "/free-zones/ifza" },
  meydan: { label: "Meydan Free Zone", to: "/free-zones/meydan-free-zone" },
  spc: { label: "SPC Free Zone", to: "/free-zones/spc-free-zone" },
  nuventures: { label: "Ajman NuVentures", to: "/free-zones/ajman-nuventures-centre-free-zone" },
  shams: { label: "Shams", to: "/free-zones/shams-sharjah-media-city" },
  rakez: { label: "RAKEZ", to: "/free-zones/rakez" },
  dmcc: { label: "DMCC", to: "/free-zones/dmcc" },
  dso: { label: "Dubai Silicon Oasis", to: "/free-zones/dubai-silicon-oasis" },
  dubaiSouth: { label: "Dubai South", to: "/free-zones/dubai-south" },
  adgm: { label: "ADGM", to: "/free-zones/adgm" },
  difc: { label: "DIFC", to: "/free-zones/difc" },
  uae: { label: "Business setup in Dubai and the UAE", to: "/uae-company-formation" },
  usa: { label: "US LLC formation", to: "/usa-company-formation" },
  uk: { label: "UK company formation", to: "/uk-company-formation" },
} satisfies Record<string, GuideLink>;
const service = (label: string, slug: string): GuideLink => ({ label, to: `/services/${slug}` });
const industry = (label: string, slug: string): GuideLink => ({ label, to: `/industries/${slug}` });

export const ARTICLES: Article[] = [
  {
    slug: "uae-company-setup-real-cost-2026",
    title: "How much does it cost to set up a company in the UAE?",
    excerpt: "Our current prices by free zone, what each one covers, and the yearly costs to plan for after the first licence.",
    category: "Cost", tags: ["cost", "price", "licence", "renewal", "IFZA", "Meydan", "SPC", "Ajman"],
    publishedAt: "2026-06-04", updatedAt: REVIEWED, cover: costuaeCover,
    pages: [P.uae, P.pricing, P.calculator, P.ifza, P.meydan, P.spc, P.nuventures, P.mainland],
    seo: { title: "UAE company setup cost in 2026, with a price table | Soft Bridge", description: "What a UAE company costs: licence only, licence with one visa and with two visas, by free zone, plus the yearly costs people forget." },
  },
  {
    slug: "cheapest-free-zone-licence-uae",
    title: "The cheapest free zone licence in the UAE, and what it leaves out",
    excerpt: "Low licence prices are real, but they rarely include a visa. How to compare two offers line by line.",
    category: "Cost", tags: ["cheapest", "low cost", "licence", "Ajman", "Sharjah", "SPC"],
    publishedAt: REVIEWED, updatedAt: REVIEWED, cover: sharjahCover,
    pages: [P.nuventures, P.spc, P.pricing, P.zones, { label: "Ajman Free Zone", to: "/free-zones/ajman-free-zone" }],
    seo: { title: "Cheapest free zone licence in the UAE: what is included | Soft Bridge", description: "Our lowest licence prices, what a low headline price usually leaves out, and seven questions to ask before you pay for a cheap UAE licence." },
  },
  {
    slug: "uae-mainland-vs-free-zone",
    title: "Mainland or free zone: which one does your business need?",
    excerpt: "It mostly comes down to who your customers are and whether you need premises. A side-by-side table and a short test.",
    category: "Company formation", tags: ["mainland", "free zone", "comparison", "ownership"],
    publishedAt: "2026-03-18", updatedAt: REVIEWED, cover: abuDhabiCover,
    pages: [P.uae, P.mainland, P.dubaiMainland, P.zones, P.formation, service("Mainland company formation", "mainland-company-formation"), service("Free zone company formation", "free-zone-company-formation"), P.calculator],
    seo: { title: "UAE mainland vs free zone: comparison table | Soft Bridge", description: "Mainland or free zone? Compare customers, ownership, premises, visas, tax and cost in one table, then use a short test to choose." },
  },
  {
    slug: "dubai-free-zone-mainland-permit",
    title: "Can a Dubai free zone company work on the mainland?",
    excerpt: "Yes, for permitted activities, with the Free Zone Mainland Operating Permit. Cost, duration, tax and the alternatives.",
    category: "Company formation", tags: ["mainland permit", "Dubai", "free zone", "DET", "branch"],
    publishedAt: REVIEWED, updatedAt: REVIEWED, cover: dubaiCover,
    pages: [P.dubaiMainland, P.ifza, P.meydan, P.dmcc, service("Branch registration", "branch-registration"), service("Licence amendments", "license-amendments")],
    seo: { title: "Dubai Free Zone Mainland Operating Permit explained | Soft Bridge", description: "How a Dubai free zone company can work with mainland customers: the operating permit, its fee and term, 9% tax on that income, and other routes." },
  },
  {
    slug: "ifza-dubai-complete-setup-guide-2026",
    title: "IFZA company setup: price, steps, visas and renewal",
    excerpt: "What an IFZA licence suits, what it costs with us, how the setup runs and what the zone asks for at renewal.",
    category: "Free zones", tags: ["IFZA", "Dubai", "free zone", "visa", "renewal"],
    publishedAt: "2026-06-02", updatedAt: REVIEWED, cover: ifzaCover,
    pages: [P.ifza, P.pricing, P.remote, P.dso, service("Free zone company formation", "free-zone-company-formation")],
    seo: { title: "IFZA company setup guide: price, visas, renewal | Soft Bridge", description: "IFZA setup explained: our price with and without a visa, documents, steps, mainland work and the financial statements needed at renewal." },
  },
  {
    slug: "ifza-vs-meydan-dubai-free-zone",
    title: "IFZA or Meydan: which Dubai free zone should you choose?",
    excerpt: "Two Dubai free zones with a similar process. The differences are price, location and how visas are allocated.",
    category: "Free zones", tags: ["IFZA", "Meydan", "Dubai", "comparison"],
    publishedAt: "2026-04-08", updatedAt: REVIEWED, cover: dubaiCover,
    pages: [P.ifza, P.meydan, P.pricing, P.remote, { label: "Compare two places side by side", to: "/compare" }],
    seo: { title: "IFZA vs Meydan: price, visas and location compared | Soft Bridge", description: "IFZA and Meydan side by side: our price for one and two people, location, workspace and visa rules, and which suits which business." },
  },
  {
    slug: "ifza-vs-shams-vs-rakez-2026",
    title: "IFZA, Shams or RAKEZ: how to choose between them",
    excerpt: "One is in Dubai, one is known for media, one has warehouses and land. A comparison without the sales talk.",
    category: "Free zones", tags: ["IFZA", "Shams", "RAKEZ", "comparison", "Sharjah", "Ras Al Khaimah"],
    publishedAt: "2026-06-02", updatedAt: REVIEWED, cover: ifzaOrRakezCover,
    pages: [P.ifza, P.shams, P.rakez, P.calculator, { label: "Ras Al Khaimah mainland", to: "/mainland/ras-al-khaimah" }],
    seo: { title: "IFZA vs Shams vs RAKEZ: comparison table | Soft Bridge", description: "Compare IFZA, Shams and RAKEZ on location, business focus, workspace, visas and mainland options, with a clear pick for each kind of business." },
  },
  {
    slug: "best-free-zones-dubai-startups-2026",
    title: "Best free zones in Dubai for a startup",
    excerpt: "Five Dubai free zones matched to what a new company does: consulting, trading, technology, commodities or logistics.",
    category: "Free zones", tags: ["Dubai", "startup", "IFZA", "Meydan", "DMCC", "Dubai South"],
    publishedAt: "2026-04-12", updatedAt: REVIEWED, cover: dubaiFreeZonesCover,
    pages: [P.zones, P.ifza, P.meydan, P.dso, P.dmcc, P.dubaiSouth, P.calculator, industry("Consultancy", "consultancy")],
    seo: { title: "Best Dubai free zones for startups, by business type | Soft Bridge", description: "Which Dubai free zone suits a startup? IFZA, Meydan, Dubai Silicon Oasis, DMCC and Dubai South compared by activity, workspace and visas." },
  },
  {
    slug: "best-free-zones-for-ai-tech-startups",
    title: "Best UAE free zones for AI and technology companies",
    excerpt: "A technology park, a financial centre or a general free zone: what decides it is whether your product is regulated.",
    category: "Free zones", tags: ["AI", "technology", "software", "ADGM", "DIFC", "fintech"],
    publishedAt: "2026-02-10", updatedAt: REVIEWED, cover: rakCover,
    pages: [P.dso, P.adgm, P.difc, P.ifza, { label: "twofour54", to: "/free-zones/twofour54" }, industry("AI company", "artificial-intelligence-company"), industry("Software development", "software-development"), industry("IT consulting", "it-consulting")],
    seo: { title: "Best UAE free zones for AI and tech companies | Soft Bridge", description: "Where to register an AI, software or fintech company in the UAE: Dubai Silicon Oasis, ADGM, DIFC, twofour54 and IFZA compared." },
  },
  {
    slug: "best-uae-setup-ecommerce",
    title: "How to set up an e-commerce company in the UAE",
    excerpt: "Where your stock and customers are decides the licence. Then come the payment gateway, VAT and returns.",
    category: "Company formation", tags: ["e-commerce", "online store", "payment gateway", "VAT"],
    publishedAt: "2026-03-10", updatedAt: REVIEWED, cover: dubaiCover,
    pages: [industry("E-commerce", "e-commerce"), { label: "Dubai CommerCity", to: "/free-zones/dubai-commercity" }, P.dubaiSouth, P.meydan, service("Payment gateway integration", "payment-gateway-integration"), service("VAT registration", "vat-registration")],
    seo: { title: "E-commerce company setup in the UAE: licence to payments | Soft Bridge", description: "Choose the right e-commerce licence in the UAE by where you store and sell, then prepare the payment gateway, bank file and VAT." },
  },
  {
    slug: "open-uae-company-remotely-2026",
    title: "Can you open a UAE company without travelling?",
    excerpt: "The licence, usually yes. The residence visa, no. The bank account depends on the bank. Here is each step.",
    category: "Company formation", tags: ["remote", "online", "abroad", "non-resident"],
    publishedAt: "2026-04-02", updatedAt: REVIEWED, cover: uaeRemoteCompanyCover,
    pages: [P.remote, P.ifza, P.meydan, service("Remote company formation", "remote-company-formation"), P.banking],
    seo: { title: "Open a UAE company remotely: what needs a trip | Soft Bridge", description: "Which steps of a UAE company setup can be done from abroad and which need you in the country, with documents, order of work and prices." },
  },
  {
    slug: "freelance-permit-or-company-uae",
    title: "Freelance permit or company licence: which should you get?",
    excerpt: "A permit is for one person in a listed profession. A company can hire, add partners and trade under its own name.",
    category: "Company formation", tags: ["freelance", "permit", "self-employed", "Green Visa"],
    publishedAt: REVIEWED, updatedAt: REVIEWED, cover: abuDhabiCover,
    pages: [service("Freelance permits", "freelance-permits"), service("Freelance residency", "freelance-residency"), service("Green Visa", "green-visa"), industry("Freelancer", "freelancer"), P.pricing],
    seo: { title: "UAE freelance permit vs company licence compared | Soft Bridge", description: "Compare a UAE freelance permit with a company licence: who can hire, whose name is on the invoice, visas, tax and when to switch." },
  },
  {
    slug: "uae-corporate-tax-free-zone-companies",
    title: "Do free zone companies pay corporate tax in the UAE?",
    excerpt: "Every company registers. The 0% rate applies to qualifying income only, and most consulting income is not on that list.",
    category: "Tax and compliance", tags: ["corporate tax", "free zone", "0%", "9%", "small business relief"],
    publishedAt: REVIEWED, updatedAt: REVIEWED, cover: bankingDocumentsCover,
    pages: [service("Corporate tax registration", "corporate-tax-registration"), service("Corporate tax filing", "corporate-tax-filing"), service("Audit coordination", "audit-coordination"), service("Bookkeeping", "bookkeeping"), service("Holding companies", "holding-company-setup"), P.zones],
    seo: { title: "UAE corporate tax for free zone companies: 0% or 9%? | Soft Bridge", description: "When a UAE free zone company pays 0% and when it pays 9%, what counts as qualifying income, and how Small Business Relief works until 2029." },
  },
  {
    slug: "uae-e-invoicing-2027",
    title: "UAE e-invoicing: what a small company must do in 2027",
    excerpt: "Two dates matter if your revenue is under AED 50 million: 31 March 2027 and 1 July 2027.",
    category: "Tax and compliance", tags: ["e-invoicing", "FTA", "accounting", "2027", "VAT"],
    publishedAt: REVIEWED, updatedAt: REVIEWED, cover: bankingDocumentsCover,
    pages: [service("Bookkeeping", "bookkeeping"), service("Accounting subscriptions", "accounting-subscriptions"), service("VAT filing", "vat-filing"), service("VAT registration", "vat-registration")],
    seo: { title: "UAE e-invoicing deadlines 2027 for small companies | Soft Bridge", description: "Who must use e-invoicing in the UAE and by when, what an accredited service provider is, which sales are excluded and how to prepare." },
  },
  {
    slug: "uae-trade-licence-renewal",
    title: "How to renew a UAE trade licence",
    excerpt: "Start about two months early. What to renew, in which order, and what blocks a renewal.",
    category: "Tax and compliance", tags: ["renewal", "licence", "establishment card", "yearly cost"],
    publishedAt: REVIEWED, updatedAt: REVIEWED, cover: rakCover,
    pages: [service("Licence renewals", "license-renewal"), service("Establishment cards", "establishment-card"), service("Visa renewals", "visa-renewal"), { label: "Operational support", to: "/services/operational-support" }, P.dubaiMainland],
    seo: { title: "UAE trade licence renewal: steps and documents | Soft Bridge", description: "Renew a UAE mainland or free zone licence: timeline, documents, establishment card, financial statements and what happens if you are late." },
  },
  {
    slug: "close-a-company-uae",
    title: "How to close a company in the UAE",
    excerpt: "Letting the licence expire does not close the company. The order of steps, and the tax deadline many owners miss.",
    category: "Tax and compliance", tags: ["liquidation", "closure", "deregistration", "cancel licence"],
    publishedAt: REVIEWED, updatedAt: REVIEWED, cover: sharjahCover,
    pages: [service("Company liquidation", "company-liquidation"), service("Tax deregistration", "tax-deregistration"), service("Visa cancellations", "visa-cancellation"), service("Corporate restructuring", "corporate-restructuring")],
    seo: { title: "How to close a UAE company: liquidation steps | Soft Bridge", description: "Close a UAE mainland or free zone company properly: resolution, liquidator, creditor notice, visas, bank, licence and the tax deadline." },
  },
  {
    slug: "uae-banking-compliance-guide",
    title: "UAE compliance after the licence: owners, AML and records",
    excerpt: "Which duties apply to every company, which apply only to some, and one old rule you can stop worrying about.",
    category: "Tax and compliance", tags: ["AML", "UBO", "goAML", "compliance", "ESR"],
    publishedAt: "2026-02-17", updatedAt: REVIEWED, cover: bankingDocumentsCover,
    pages: [{ label: "AML compliance", to: "/services/aml-compliance" }, service("UBO compliance", "ubo-compliance"), service("AML compliance support", "aml-compliance-support"), service("Compliance documentation", "compliance-documentation"), service("KYC support", "kyc-support")],
    seo: { title: "UAE company compliance: UBO, AML and records | Soft Bridge", description: "The compliance duties of a UAE company: beneficial owner register, goAML for businesses in scope, accounting records, and why ESR has ended." },
  },
  {
    slug: "uae-corporate-bank-account-guide",
    title: "How to open a corporate bank account in the UAE",
    excerpt: "What a bank wants to understand, the papers that show it, and what to do if the answer is no.",
    category: "Banking", tags: ["bank account", "KYC", "source of funds", "documents"],
    publishedAt: "2026-03-25", updatedAt: REVIEWED, cover: bankingDocumentsCover,
    pages: [P.banking, P.bankAccount, service("Banking documentation preparation", "banking-documentation"), service("KYC support", "kyc-support"), service("Business payment solutions", "business-payment-solutions")],
    seo: { title: "UAE corporate bank account: documents and steps | Soft Bridge", description: "How to open a business bank account in the UAE: documents, what the bank checks, the order of steps and what to do after a refusal." },
  },
  {
    slug: "uae-visa-process-explained",
    title: "UAE residence visa through your company: the steps in order",
    excerpt: "Establishment card, entry permit, medical test, Emirates ID. What happens at each step and when you must be here.",
    category: "Residence visas", tags: ["visa", "Emirates ID", "medical test", "investor visa"],
    publishedAt: "2026-02-24", updatedAt: REVIEWED, cover: sharjahCover,
    pages: [P.residency, service("Investor visas", "investor-visa"), service("Partner visas", "partner-visa"), service("Employment visas", "employment-visa"), service("Emirates ID assistance", "emirates-id"), service("Medical fitness coordination", "medical-fitness")],
    seo: { title: "UAE residence visa through a company: steps | Soft Bridge", description: "How a business owner gets a UAE residence visa: establishment card, entry permit or status change, medical test, biometrics and Emirates ID." },
  },
  {
    slug: "sponsor-family-uae-business-owner",
    title: "How to bring your family to the UAE as a business owner",
    excerpt: "Your own residence comes first. Then income, a registered home and attested certificates.",
    category: "Residence visas", tags: ["family visa", "spouse", "children", "parents", "sponsor"],
    publishedAt: REVIEWED, updatedAt: REVIEWED, cover: dubaiCover,
    pages: [service("Family sponsorship", "family-sponsorship"), P.residency, service("Document attestation", "document-attestation"), service("Legal translation", "legal-translation"), service("Investor visas", "investor-visa")],
    seo: { title: "UAE family visa for business owners: requirements | Soft Bridge", description: "Sponsor your spouse, children or parents in the UAE: who qualifies, the income level, documents to attest and the order of steps." },
  },
  {
    slug: "uae-golden-visa-business-owners",
    title: "UAE Golden Visa for business owners: the routes",
    excerpt: "Owning a company does not give you a Golden Visa by itself. These are the routes owners actually use.",
    category: "Residence visas", tags: ["Golden Visa", "investor", "entrepreneur", "property"],
    publishedAt: REVIEWED, updatedAt: REVIEWED, cover: abuDhabiCover,
    pages: [service("Golden Visa", "golden-visa"), service("Green Visa", "green-visa"), service("Investor visas", "investor-visa"), P.residency],
    seo: { title: "UAE Golden Visa for business owners: routes compared | Soft Bridge", description: "Golden Visa routes for company owners in the UAE: property, entrepreneur and skilled professional, compared with the ordinary investor visa." },
  },
  {
    slug: "why-european-founders-move-business-to-uae",
    title: "Moving a business from Europe to the UAE: the tax picture",
    excerpt: "The rates are lower, but a UAE company alone does not end tax at home. What has to change, and who should check it.",
    category: "Tax and compliance", tags: ["Europe", "Germany", "France", "Netherlands", "UK", "tax residency"],
    publishedAt: "2026-05-30", updatedAt: REVIEWED, cover: dubaiCover,
    pages: [P.remote, P.residency, service("Corporate tax registration", "corporate-tax-registration"), service("Holding companies", "holding-company-setup"), service("Market entry consulting", "market-entry-consulting")],
    seo: { title: "Moving a business from Europe to the UAE: tax facts | Soft Bridge", description: "Corporate tax in Germany, France, the Netherlands, the UK and the UAE compared, and why your own tax residence matters more than the licence." },
  },
  {
    slug: "us-llc-for-non-residents",
    title: "How to open a US LLC as a non-resident",
    excerpt: "The steps from choosing a state to the EIN and the bank, what you need to send, and the forms a foreign owner files every year.",
    category: "USA and UK companies", tags: ["US LLC", "non-resident", "EIN", "Wyoming", "Delaware"],
    publishedAt: "2026-12-28", updatedAt: "2026-12-28", cover: usaCover, pages: [P.usa, P.pricing],
    seo: { title: "How to open a US LLC as a non-resident (2027) | Soft Bridge", description: "Open a US LLC from abroad: choose a state, file, get an EIN without a US tax number, apply to a bank, and file Form 5472 on time." },
  },
  {
    slug: "wyoming-or-delaware-llc-non-residents",
    title: "Wyoming or Delaware LLC: which one for a non-resident?",
    excerpt: "Wyoming suits most owners abroad. Delaware suits companies that plan to raise US investment. The differences that matter, in one table.",
    category: "USA and UK companies", tags: ["US LLC", "Wyoming", "Delaware", "comparison", "non-resident"],
    publishedAt: "2026-12-28", updatedAt: "2026-12-28", cover: usaCover, pages: [P.usa],
    seo: { title: "Wyoming vs Delaware LLC for non-residents | Soft Bridge", description: "Wyoming or Delaware for your LLC? Compare the yearly report, state tax date, registered agent and investors, and see when neither state fits." },
  },
  {
    slug: "uk-limited-company-non-residents",
    title: "How to register a UK limited company from abroad",
    excerpt: "Directors can live anywhere. What Companies House asks for, how identity verification works, and the dates to keep after registration.",
    category: "USA and UK companies", tags: ["UK Ltd", "non-resident", "Companies House", "identity verification"],
    publishedAt: "2026-12-28", updatedAt: "2026-12-28", cover: ukCover, pages: [P.uk, P.pricing],
    seo: { title: "Register a UK company as a non-resident | Soft Bridge", description: "Register a UK limited company from abroad: who can be a director, identity verification, registered office, time, tax dates and the bank." },
  },
  {
    slug: "us-llc-or-uk-ltd-or-uae-company",
    title: "US LLC, UK Ltd or UAE company: which one fits you?",
    excerpt: "Start from where your customers are and where you want to live. The three compared on price, time, tax duties and visas.",
    category: "USA and UK companies", tags: ["US LLC", "UK Ltd", "comparison", "non-resident", "free zone"],
    publishedAt: "2026-12-28", updatedAt: "2026-12-28", cover: ukCover, pages: [P.uae, P.usa, P.uk, P.pricing],
    seo: { title: "US LLC vs UK Ltd vs UAE company compared | Soft Bridge", description: "Compare a US LLC, a UK limited company and a UAE company: price, time to set up, yearly filings, tax and whether you get a residence visa." },
  },
];

/** Old addresses, sent permanently to the guide that replaced them. */
const MOVED: Record<string, string> = {
  "best-free-zones-in-dubai-for-startups": "best-free-zones-dubai-startups-2026",
  "ifza-vs-meydan": "ifza-vs-meydan-dubai-free-zone",
  "uae-remote-company-setup": "open-uae-company-remotely-2026",
  "uae-corporate-bank-account": "uae-corporate-bank-account-guide",
  "mainland-vs-free-zone": "uae-mainland-vs-free-zone",
  "best-uae-setup-for-ecommerce": "best-uae-setup-ecommerce",
  "banking-compliance-uae": "uae-banking-compliance-guide",
  // Two cost guides competed for the same search, so they are now one.
  "uae-business-setup-costs-2026": "uae-company-setup-real-cost-2026",
};
export const movedGuide = (slug: string): string | undefined => MOVED[slug];

export const getArticle = (slug: string): Article | undefined => ARTICLES.find((a) => a.slug === slug);

export function getRelatedArticles(slug: string, count = 3): Article[] {
  const current = getArticle(slug);
  if (!current) return [];
  const score = (a: Article) =>
    (a.category === current.category ? 2 : 0) +
    a.tags.filter((t) => current.tags.includes(t)).length +
    a.pages.filter((p) => current.pages.some((q) => q.to === p.to)).length;
  return ARTICLES.filter((a) => a.slug !== slug).sort((a, b) => score(b) - score(a)).slice(0, count);
}

/** Guides about a page, topped up with `fallback` guides so that every page links to at least a few. */
export function guidesFor(path: string, fallback: string[] = [], count = 3): Article[] {
  const own = ARTICLES.filter((a) => a.pages.some((p) => p.to === path));
  const extra = fallback.map(getArticle).filter((a): a is Article => !!a && !own.includes(a));
  return [...own, ...extra].slice(0, count);
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}
