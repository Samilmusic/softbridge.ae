// Corporate services catalogue.
//
// `delivery` records HOW each service reaches the client, so the site never
// presents third-party or licence-dependent work as if Soft Bridge performs it alone:
//   direct    – advisory, preparation and government-portal coordination done by our team
//   partner   – carried out by a licensed third party (auditor, translator, bank, broker…) that we coordinate
//   regulated – the outcome is decided by a regulator or needs a specific approval; we prepare and submit
//
// IMPORTANT (operations): the `partner` rows assume a signed partner is in place.
// docs/strategy/05-service-classification.md lists what must be confirmed before each is promoted.

export type Delivery = "direct" | "partner" | "regulated";

export interface ServiceItem {
  slug: string;
  name: string;
  summary: string;
  delivery: Delivery;
  /** Existing in-depth page for this topic, when there is one. */
  guide?: string;
}

export interface ServiceCategory {
  slug: string;
  name: string;
  short: string;
  intro: string;
  steps: string[];
  youProvide: string[];
  items: ServiceItem[];
}

export const DELIVERY_LABEL: Record<Delivery, { label: string; note: string }> = {
  direct: { label: "Handled by our team", note: "Our consultants prepare, submit and follow up this service themselves." },
  partner: { label: "Coordinated with licensed partners", note: "The regulated part of this work is performed by a licensed third party. We brief them, manage the paperwork and stay your single point of contact. Their fees are quoted separately and shown before you commit." },
  regulated: { label: "Subject to authority approval", note: "We prepare and submit the application. The decision, timeline and final fee belong to the authority concerned and cannot be guaranteed by any consultant." },
};

const s = (slug: string, name: string, summary: string, delivery: Delivery, guide?: string): ServiceItem => ({ slug, name, summary, delivery, guide });

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  {
    slug: "company-formation",
    name: "Company Formation",
    short: "Mainland, free zone, offshore and changes to existing companies",
    intro: "Every route to a UAE trade licence, and every change a company goes through afterwards: from the first activity check to amendments, restructuring and orderly closure.",
    steps: [
      "Activity and jurisdiction check against your business model",
      "Itemised quotation separating authority fees from our service charge",
      "Document preparation, name reservation and application",
      "Licence issue, establishment card and handover of corporate documents",
    ],
    youProvide: ["Passport copy for each shareholder and manager", "Three trade-name options", "A short description of the business activity", "Proof of address and a brief professional profile (requested by most authorities and banks)"],
    items: [
      s("mainland-company-formation", "Mainland company formation", "LLC, sole establishment, civil company or branch licensed by the economic department of any of the seven emirates.", "regulated"),
      s("free-zone-company-formation", "Free zone company formation", "FZCO, FZ-LLC or branch in the free zone that fits your activity, visa needs and budget.", "regulated", "/services/business-formation"),
      s("offshore-company-formation", "Offshore company formation", "International business companies for holding, asset protection and cross-border structuring. No UAE trading, no visas.", "regulated"),
      s("international-company-formation", "International company formation", "Entities outside the UAE, arranged through corporate service providers licensed in the destination country.", "partner"),
      s("branch-registration", "Branch registration", "Register a branch of a foreign or UAE company, on the mainland or in a free zone.", "regulated"),
      s("subsidiary-formation", "Subsidiary formation", "A UAE subsidiary owned by your existing company, with attested parent-company documents.", "regulated"),
      s("holding-company-setup", "Holding companies", "Structures that own shares, property or intellectual property across a group.", "regulated"),
      s("remote-company-formation", "Remote company formation", "Incorporate without travelling to the UAE where the chosen authority allows remote signing.", "regulated", "/remote-company-setup"),
      s("freelance-permits", "Freelance permits", "Individual permits for listed professions in the free zones that offer them.", "regulated"),
      s("license-renewal", "Licence renewals", "Annual renewal with tenancy, establishment card and compliance checks handled before the deadline.", "direct"),
      s("license-amendments", "Licence amendments", "Add or remove activities, change the trade name, address or manager.", "regulated"),
      s("shareholder-changes", "Shareholder changes", "Share transfers, new partners and exits, with updated constitutional documents.", "regulated"),
      s("corporate-restructuring", "Corporate restructuring", "Change of legal form, group reorganisation and migration between jurisdictions where permitted.", "regulated"),
      s("company-liquidation", "Company liquidation", "Deregistration with clearances from the authority, immigration, labour and utilities. The liquidation report is issued by a registered auditor.", "partner"),
    ],
  },
  {
    slug: "visa-residency",
    name: "Visa & Residency",
    short: "Investor, employee, family and long-term residence",
    intro: "Residence for owners, staff and families: entry permit, medical fitness, Emirates ID and stamping coordinated as one process, plus the long-term categories.",
    steps: [
      "Eligibility check for the visa category",
      "Entry permit or status change application",
      "Medical fitness test and Emirates ID biometrics appointment",
      "Residence issue and Emirates ID delivery",
    ],
    youProvide: ["Passport valid for at least six months", "Passport-size photo with white background", "Current visa or entry stamp if already in the UAE", "Attested degree or marriage/birth certificates where the category requires them"],
    items: [
      s("investor-visa", "Investor visas", "Residence for company shareholders, tied to the licence and establishment card.", "regulated", "/services/residency-relocation"),
      s("partner-visa", "Partner visas", "Residence for partners in mainland or free zone companies, subject to the authority's shareholding rules.", "regulated"),
      s("employment-visa", "Employment visas", "Work permit, labour contract and residence for staff, within your company's visa quota.", "regulated"),
      s("family-sponsorship", "Family sponsorship", "Sponsor a spouse, children or parents once the sponsor's residence and income requirements are met.", "regulated"),
      s("golden-visa", "Golden Visa", "Long-term residence for eligible investors, entrepreneurs, specialists and outstanding talent. We assess eligibility and prepare the nomination file.", "regulated"),
      s("green-visa", "Green Visa", "Five-year self-sponsored residence for skilled employees, freelancers and investors who meet the criteria.", "regulated"),
      s("freelance-residency", "Freelance residency", "Residence linked to a freelance permit.", "regulated"),
      s("visa-renewal", "Visa renewals", "Renewal before expiry, including medical and Emirates ID renewal.", "direct"),
      s("visa-cancellation", "Visa cancellations", "Cancellation of residence and work permit with end-of-service paperwork.", "direct"),
      s("emirates-id", "Emirates ID assistance", "Application, biometrics booking, renewal and replacement.", "direct"),
      s("medical-fitness", "Medical fitness coordination", "Booking and follow-up at government-approved medical fitness centres.", "direct"),
      s("immigration-services", "Immigration services", "Status changes, entry permits, overstay regularisation guidance and file updates.", "direct"),
    ],
  },
  {
    slug: "pro-government",
    name: "PRO & Government Services",
    short: "Registrations, approvals, attestation and corporate paperwork",
    intro: "The government-facing work that keeps a company operating: establishment cards, labour and immigration files, approvals, attestations and corporate documents.",
    steps: ["Confirm the authority, form and supporting documents", "Prepare and submit", "Track the application and answer authority queries", "Deliver the approved document with a record of fees paid"],
    youProvide: ["Trade licence and establishment card copy", "Signatory's Emirates ID or passport", "The original document for attestation or translation", "A signed authorisation where we act on your behalf"],
    items: [
      s("establishment-card", "Establishment cards", "The immigration file every company needs before applying for visas.", "direct"),
      s("immigration-registration", "Immigration registration", "Open and update the company's immigration file.", "direct"),
      s("labour-registration", "Labour registration", "Register the company with the Ministry of Human Resources and Emiratisation.", "direct"),
      s("mohre-services", "MOHRE services", "Work permits, labour contracts, quota requests and contract amendments.", "direct"),
      s("government-documentation", "Government documentation", "Typing, submission and collection across federal and emirate-level portals.", "direct"),
      s("document-attestation", "Document attestation", "Attestation chains for degrees, certificates and corporate documents issued in the UAE or abroad.", "partner"),
      s("legal-translation", "Legal translation", "Certified translation by Ministry of Justice licensed legal translators.", "partner"),
      s("municipality-approvals", "Municipality approvals", "Premises, signage, food-safety and health-and-safety approvals for your location.", "regulated"),
      s("government-permits", "Government permits", "Activity-specific permits from the regulator concerned, such as tourism, education, health or transport.", "regulated"),
      s("trademark-registration", "Trademark registration", "Search, filing and follow-up with the Ministry of Economy and Tourism.", "regulated"),
      s("intellectual-property", "Intellectual property assistance", "Copyright deposits, IP assignments and brand-protection planning with IP counsel where legal advice is needed.", "partner"),
      s("corporate-documentation", "Corporate documentation", "Board resolutions, powers of attorney, MOA amendments, share certificates and incumbency certificates.", "direct"),
    ],
  },
  {
    slug: "banking-finance",
    name: "Banking & Financial Infrastructure",
    short: "Account preparation and payment infrastructure",
    intro: "A well-prepared banking file is the difference between a smooth application and months of back-and-forth. We prepare the file and introduce you; the bank makes the decision.",
    steps: ["Review of the business model, counterparties and source of funds", "Bank shortlist matched to your profile", "KYC pack and application preparation", "Introduction to the bank and follow-up until a decision is issued"],
    youProvide: ["Company documents and shareholder passports", "Six months of personal or corporate bank statements", "Business plan or summary of expected transactions", "Contracts, invoices or other proof of activity where available"],
    items: [
      s("corporate-bank-account", "Corporate bank account assistance", "File preparation and introductions to UAE banks suited to your activity and shareholder profile.", "partner", "/services/banking-preparation"),
      s("personal-bank-account", "Personal bank account assistance", "Guidance on resident and non-resident personal accounts.", "partner"),
      s("banking-documentation", "Banking documentation preparation", "Business profile, transaction forecast, ownership chart and supporting evidence in the format banks expect.", "direct"),
      s("kyc-support", "KYC support", "Help answering compliance questions and periodic KYC refreshes.", "direct"),
      s("business-payment-solutions", "Business payment solutions", "Selecting merchant accounts, payment links and POS providers for your sales channels.", "partner"),
      s("payment-gateway-integration", "Payment gateway integration", "Technical integration of an approved gateway into your website or app.", "direct"),
      s("fintech-consulting", "Financial technology consulting", "Structuring payment flows and choosing providers for platforms and marketplaces.", "direct"),
      s("international-payments", "International business payment infrastructure", "Multi-currency accounts and cross-border collection through licensed providers.", "partner"),
    ],
  },
  {
    slug: "accounting-tax",
    name: "Accounting, Tax & Compliance",
    short: "Books, VAT, corporate tax, payroll and statutory filings",
    intro: "Every UAE company now has tax and record-keeping duties, whether or not it owes tax. We keep the books and the calendar so filings are made on time.",
    steps: ["Review of your current registrations and deadlines", "Bookkeeping set-up and monthly or quarterly close", "Returns prepared for your approval before filing", "Compliance calendar with reminders for every statutory date"],
    youProvide: ["Trade licence and tax registration details", "Bank statements, sales invoices and purchase bills", "Payroll list and contracts", "Access to your accounting system, if you already have one"],
    items: [
      s("bookkeeping", "Bookkeeping", "Monthly books kept to the standard required for UAE tax records.", "direct"),
      s("accounting-subscriptions", "Accounting subscriptions", "Fixed monthly plans combining bookkeeping, reports and filing reminders.", "direct"),
      s("vat-registration", "VAT registration", "Registration with the Federal Tax Authority when the mandatory or voluntary threshold is reached.", "regulated"),
      s("vat-filing", "VAT filing", "Preparation and submission of periodic VAT returns.", "direct"),
      s("corporate-tax-registration", "Corporate tax registration", "Registration on EmaraTax for mainland and free zone entities.", "regulated"),
      s("corporate-tax-filing", "Corporate tax filing", "Annual corporate tax return with supporting computations.", "direct"),
      s("tax-deregistration", "Tax deregistration", "VAT and corporate tax deregistration when a business closes or falls below thresholds.", "regulated"),
      s("audit-coordination", "Audit coordination", "Preparing your records and managing the engagement with an auditor registered in your jurisdiction.", "partner"),
      s("payroll-management", "Payroll management", "Monthly payroll, payslips, leave and end-of-service calculations.", "direct"),
      s("wps-assistance", "WPS assistance", "Wages Protection System set-up and salary file submission.", "direct"),
      s("financial-reporting", "Financial reporting", "Management accounts and year-end financial statements.", "direct"),
      s("ubo-compliance", "UBO compliance", "Register of beneficial owners and filings with the licensing authority.", "direct"),
      s("aml-compliance-support", "AML compliance support", "Policies, risk assessment, goAML registration and staff training for businesses in scope.", "direct", "/services/aml-compliance"),
      s("compliance-documentation", "Compliance documentation", "Statutory registers, annual confirmations and record-keeping.", "direct"),
    ],
  },
  {
    slug: "business-infrastructure",
    name: "Business Infrastructure",
    short: "Premises, people, insurance and planning",
    intro: "What a company needs around the licence in order to operate: a place to work, people, cover and a plan.",
    steps: ["Define the requirement and budget", "Shortlist options or draft the document", "Site visits, negotiation or review rounds", "Contracts, registration and handover"],
    youProvide: ["Location and size preferences", "Budget range and timing", "Trade licence, or the planned activity if not yet licensed", "Any authority requirements already known for your activity"],
    items: [
      s("office-sourcing", "Office sourcing", "Shortlists and viewings for offices that satisfy your licence and visa-quota requirements.", "partner"),
      s("retail-shop-sourcing", "Retail shop sourcing", "Retail units matched to your activity's zoning and approval requirements.", "partner"),
      s("commercial-property-sourcing", "Commercial property sourcing", "Showrooms, clinics, kitchens and other activity-specific premises.", "partner"),
      s("warehouse-sourcing", "Warehouse sourcing", "Storage and light-industrial units on the mainland and in free zones.", "partner"),
      s("business-centre-solutions", "Business centre solutions", "Serviced offices with tenancy registration accepted by the licensing authority.", "partner"),
      s("coworking-solutions", "Coworking solutions", "Flexi-desk and shared workspace packages.", "partner"),
      s("recruitment-assistance", "Recruitment assistance", "Hiring support through licensed recruitment agencies.", "partner"),
      s("hr-services", "HR services", "Employment contracts, policies, onboarding and leave administration.", "direct"),
      s("business-insurance", "Business insurance coordination", "Health, liability and property cover arranged through licensed insurance brokers.", "partner"),
      s("business-plans", "Business plans", "Plans written for banks, authorities and investors.", "direct"),
      s("feasibility-studies", "Feasibility studies", "Market, cost and regulatory feasibility for a planned venture.", "direct"),
      s("market-entry-consulting", "Market entry consulting", "Structure, location, licensing and sequencing for companies entering the UAE.", "direct"),
      s("business-expansion-consulting", "Business expansion consulting", "Adding branches, activities or emirates to an existing business.", "direct"),
      s("operational-support", "Operational support", "A retained team for renewals, government work and administration.", "direct", "/services/operational-support"),
    ],
  },
];

export const ALL_SERVICES = SERVICE_CATEGORIES.flatMap((c) => c.items.map((i) => ({ ...i, category: c })));
export const serviceBySlug = (slug: string) => ALL_SERVICES.find((x) => x.slug === slug);
export const categoryBySlug = (slug: string) => SERVICE_CATEGORIES.find((c) => c.slug === slug);

// ---------------------------------------------------------------------
// Digital solutions
// ---------------------------------------------------------------------
// `status` is deliberately conservative:
//   live    – running in production on softbridge.ae today, so a real demonstration exists
//   service – a professional service we deliver per project
//   custom  – built to order for each client; there is no finished off-the-shelf product yet
export type DigitalStatus = "live" | "service" | "custom";

export interface DigitalSolution {
  slug: string;
  name: string;
  group: "Websites & commerce" | "Business software" | "AI & automation" | "Infrastructure & growth";
  summary: string;
  features: string[];
  status: DigitalStatus;
  recurring: boolean;
  demoPath?: string;
}

export const DIGITAL_STATUS_LABEL: Record<DigitalStatus, { label: string; note: string }> = {
  live: { label: "In production", note: "This runs on softbridge.ae today, so we can demonstrate the real system rather than a mock-up." },
  service: { label: "Professional service", note: "Delivered per project by our team, scoped and quoted before work starts." },
  custom: { label: "Built to order", note: "We design and build this around your processes. It is not a finished off-the-shelf product, so scope, timeline and price are agreed after a discovery call." },
};

const d = (slug: string, name: string, group: DigitalSolution["group"], summary: string, features: string[], status: DigitalStatus, recurring: boolean, demoPath?: string): DigitalSolution => ({ slug, name, group, summary, features, status, recurring, demoPath });

export const DIGITAL_SOLUTIONS: DigitalSolution[] = [
  d("website-development", "Professional website development", "Websites & commerce", "Fast, search-friendly company websites with enquiry capture built in.", ["Responsive design for phone, tablet and desktop", "Structured data, sitemap and metadata for search engines", "Enquiry forms connected to email or a CRM", "English, Arabic and Persian layouts including right-to-left"], "service", false),
  d("ecommerce-platforms", "E-commerce platforms", "Websites & commerce", "Online stores with catalogue, checkout and order management.", ["Product catalogue and stock levels", "Checkout with an approved payment gateway", "Order, delivery and returns workflow", "Sales reports"], "custom", true),
  d("online-booking-system", "Online appointment booking", "Business software", "Real-time appointment booking with staff availability and double-booking protection.", ["Live availability per staff member", "Working hours, breaks, holidays and blocked dates", "Confirmation emails with reschedule and cancel links", "Admin calendar, no-show and conversion tracking"], "live", true, "/book-consultation"),
  d("crm-systems", "CRM systems", "Business software", "Lead capture, pipeline and follow-up tracking for sales teams.", ["Automatic lead capture from every form", "Pipeline stages with lost-reason analysis", "Activity history and follow-up reminders", "Conversion and source reports"], "live", true),
  d("customer-portals", "Customer portals", "Business software", "A secure login area where your clients follow progress and exchange documents.", ["Passwordless sign-in", "Stage-by-stage progress timeline", "Document requests and secure uploads", "Email notifications on every status change"], "live", true, "/login"),
  d("employee-portals", "Employee portals", "Business software", "Internal portals for requests, documents and announcements.", ["Leave and document requests", "Policy and document library", "Role-based access", "Approval workflows"], "custom", true),
  d("school-management", "School management systems", "Business software", "Admissions, classes, attendance, fees and parent communication.", ["Student records and enrolment", "Timetables and attendance", "Fee schedules and receipts", "Parent and teacher accounts"], "custom", true),
  d("music-academy-management", "Music academy management", "Business software", "Lesson scheduling, teacher allocation and tuition billing for academies.", ["Lesson and room scheduling", "Teacher availability and payroll inputs", "Packages, credits and invoices", "Student progress notes"], "custom", true),
  d("salon-management", "Salon and barber shop management", "Business software", "Bookings, staff rotas, services and customer history for salons.", ["Online and walk-in bookings", "Staff rota and commission reports", "Service menu and packages", "Customer history and reminders"], "custom", true),
  d("customer-loyalty", "Customer loyalty systems", "Business software", "Points, tiers and rewards linked to purchases or visits.", ["Points and stamp cards", "Tiers and reward rules", "Member wallet or card", "Campaign reporting"], "custom", true),
  d("restaurant-management", "Restaurant management systems", "Business software", "Menus, orders, tables and kitchen flow.", ["Digital menu and ordering", "Table and reservation management", "Kitchen display tickets", "Daily sales summaries"], "custom", true),
  d("inventory-management", "Inventory management", "Business software", "Stock, purchasing and multi-location tracking.", ["Stock levels by location", "Purchase orders and suppliers", "Low-stock alerts", "Movement history"], "custom", true),
  d("accounting-dashboards", "Accounting dashboards", "Business software", "Management dashboards on top of your accounting data.", ["Revenue, cost and margin views", "Receivables ageing", "Monthly recurring revenue", "Export to spreadsheet"], "custom", true),
  d("custom-business-software", "Custom business management software", "Business software", "Software designed around a process that off-the-shelf tools do not fit.", ["Discovery and process mapping", "Role-based access and audit trail", "Integrations with your existing tools", "Hosting, support and change requests"], "custom", true),
  d("ai-business-tools", "AI-powered business tools", "AI & automation", "Assistants that answer from your own documents and data.", ["Guided advisors and intake wizards", "Answers grounded in your content", "Hand-over to a person when needed", "Usage and quality monitoring"], "live", true, "/advisor"),
  d("ai-automation", "AI automation", "AI & automation", "Automating document handling, classification and routine replies.", ["Document extraction and checks", "Enquiry triage and routing", "Draft replies for staff approval", "Human review on every sensitive step"], "custom", true),
  d("whatsapp-automation", "WhatsApp automation", "AI & automation", "Confirmations, reminders and enquiry handling on the WhatsApp Business Platform.", ["Approved message templates", "Booking confirmations and reminders", "Shared team inbox", "Opt-in and opt-out handling"], "custom", true),
  d("business-process-automation", "Business process automation", "AI & automation", "Connecting forms, approvals and systems so work moves without re-typing.", ["Workflow mapping", "Form-to-system integrations", "Approval chains and alerts", "Exception reports"], "custom", true),
  d("cloud-infrastructure", "Cloud infrastructure", "Infrastructure & growth", "Architecture, deployment and monitoring on major cloud platforms.", ["Environment set-up and deployment pipelines", "Backups and recovery planning", "Access control and secrets management", "Monitoring and alerting"], "service", true),
  d("hosting-services", "Hosting services", "Infrastructure & growth", "Managed hosting for the sites and applications we build.", ["Managed deployments", "SSL and domain management", "Uptime monitoring", "Regular backups"], "service", true),
  d("website-maintenance", "Website maintenance", "Infrastructure & growth", "Updates, fixes and content changes on a monthly plan.", ["Security and dependency updates", "Content and layout changes", "Performance checks", "Monthly report"], "service", true),
  d("digital-marketing", "Digital marketing", "Infrastructure & growth", "Search, paid and social campaigns measured against enquiries.", ["Search engine optimisation", "Paid search and social campaigns", "Landing pages and conversion tracking", "Monthly performance report"], "service", true, "/services/web-advertising"),
  d("branding", "Branding", "Infrastructure & growth", "Name, identity and brand guidelines for new companies.", ["Logo and visual identity", "Brand guidelines", "Stationery and templates", "Social profile assets"], "service", false),
];

export const digitalBySlug = (slug: string) => DIGITAL_SOLUTIONS.find((x) => x.slug === slug);
