// Text of every guide. Rules for editing:
// - Soft Bridge prices come from packages.ts, never typed here, so a price change reaches the guides too.
// - Do not state an authority's fee, an approval rate or a processing time we cannot source.
// - Links inside text are written [like this](/path).
// - After a real change, update `updatedAt` for the guide in src/lib/blog.ts.
import { MAINLAND_FROM, ZONE_PRICES, aed, zonePrice } from "@/data/packages";
import { PRICE, SOURCES, type SourceId } from "@/data/global";

export type GuideBlock =
  | { type: "h3"; text: string }
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "table"; caption: string; head: string[]; rows: string[][] };
export interface GuideSection { id: string; heading: string; blocks: GuideBlock[] }
export interface GuideContent {
  /** The question the guide answers and a 40 to 60 word answer, shown first. */
  answer: { q: string; a: string };
  sections: GuideSection[];
  faqs: { q: string; a: string }[];
  sources?: { label: string; url: string }[];
}

const p = (text: string): GuideBlock => ({ type: "p", text });
const h3 = (text: string): GuideBlock => ({ type: "h3", text });
const ul = (...items: string[]): GuideBlock => ({ type: "ul", items });
const ol = (...items: string[]): GuideBlock => ({ type: "ol", items });
const table = (caption: string, head: string[], ...rows: string[][]): GuideBlock => ({ type: "table", caption, head, rows });
const s = (id: string, heading: string, ...blocks: GuideBlock[]): GuideSection => ({ id, heading, blocks });

const ifza = zonePrice("ifza")!, meydan = zonePrice("meydan-free-zone")!, spc = zonePrice("spc-free-zone")!, nuv = zonePrice("ajman-nuventures-centre-free-zone")!;
const some = (n?: number) => (n === undefined ? "On request" : aed(n));

const SRC = {
  sbr: { label: "Ministry of Finance: Small Business Relief extended to 31 December 2029", url: "https://mof.gov.ae/en/news/ministry-of-finance-announces-extension-of-small-business-relief-for-corporate-tax-purposes-until-31-december-2029/" },
  pwcCt: { label: "PwC Tax Summaries: UAE taxes on corporate income", url: "https://taxsummaries.pwc.com/united-arab-emirates/corporate/taxes-on-corporate-income" },
  qualifying: { label: "PwC: Ministerial Decisions 229 and 230 of 2025 on qualifying activities", url: "https://www.pwc.com/m1/en/services/tax/me-tax-legal-news/2025/new-ministerial-decisions-no-229-and-no-230-of-regarding-qualifying-free-zone-persons-regime.html" },
  cms: { label: "CMS: what counts as qualifying income for free zone persons", url: "https://cms.law/en/are/legal-updates/uae-corporate-tax-law-what-constitutes-qualifying-income-for-free-zone-persons" },
  audit: { label: "Ministry of Finance: Ministerial Decision 84 of 2025 on audited financial statements", url: "https://mof.gov.ae/wp-content/uploads/2025/04/Ministerial-Decision-No.-84-of-2025-on-Audited-Financial-Statements.pdf" },
  vat: { label: "Federal Tax Authority: registration for VAT", url: "https://tax.gov.ae/en/taxes/Vat/Vat.Topics/registration.for.vat.aspx" },
  permit: { label: "Zawya: Dubai launches Free Zone Mainland Operating Permit", url: "https://www.zawya.com/en/economy/gcc/dubai-launches-free-zone-mainland-operating-permit-for-investors-u85jcp84" },
  ifzaFaq: { label: "IFZA: FAQ on financial statements at renewal", url: "https://cdn.ifza.com/marketing/FAQs%20Update_.pdf" },
  einvoice: { label: "Zawya: FTA sets 2027 e-invoicing deadlines by revenue", url: "https://www.zawya.com/en/economy/uae-fta-sets-2027-e-invoicing-deadlines-based-on-business-revenues-1439068" },
  einvoiceMd: { label: "EY: Ministerial Decisions 243 and 244 of 2025 on e-invoicing", url: "https://globaltaxnews.ey.com/news/2025-1964-uae-ministry-of-finance-publishes-ministerial-decisions-on-e-invoicing" },
  golden: { label: "UAE Government portal: Golden Visa", url: "https://u.ae/en/information-and-services/visa-and-emirates-id/residence-visas/golden-visa" },
  green: { label: "ICP: Green Residency", url: "https://icp.gov.ae/en/green-residency/" },
  family: { label: "UAE Government portal: residence visa for family members", url: "https://u.ae/en/information-and-services/visa-and-emirates-id/residence-visas/residence-visa-for-family-members" },
  medical: { label: "UAE Government portal: medical test for residence", url: "https://u.ae/en/information-and-services/visa-and-emirates-id/residence-visas/general-provisions-for-the-residence-visa/medical-test" },
  ownership: { label: "UAE Government portal: full foreign ownership of commercial companies", url: "https://u.ae/en/information-and-services/business/doing-business/doing-business-on-the-mainland/full-foreign-ownership-of-commercial-companies" },
  dereg: { label: "Sovereign Group: corporate tax deregistration in the UAE", url: "https://www.sovereigngroup.com/news/news-and-views/corporate-tax-deregistration-in-the-uae" },
  aml: { label: "CMS: the 2025 UAE anti-money-laundering regulations", url: "https://cms.law/en/are/legal-updates/operationalising-the-new-uae-aml-law-a-deep-dive-into-the-new-2025-executive-regulations" },
  esr: { label: "Ministry of Finance: amendment to the economic substance rules", url: "https://mof.gov.ae/en/news/ministry-of-finance-announces-amendment-to-cabinet-decision-on-economic-substance-requirements/" },
  ubo: { label: "UAE Legislation: Cabinet Resolution 109 of 2023 on real beneficiaries", url: "https://uaelegislation.gov.ae/en/legislations/2176/download" },
};

const official = (...ids: SourceId[]) => ids.map((i) => ({ label: SOURCES[i].label, url: SOURCES[i].href }));
const US = PRICE.usa.text, UK = PRICE.uk.text;

const PRICE_TABLE = table("Soft Bridge prices in dirhams, by free zone",
  ["Free zone", "Emirate", "Licence only", "One person with a visa", "Two people with visas"],
  ...ZONE_PRICES.map((z) => [`[${z.name}](/free-zones/${z.slug})`, z.emirate, z.licence ? aed(z.licence) : z.licenceFromAbroad ? `${aed(z.licenceFromAbroad)}, set up from abroad` : "On request", aed(z.one), some(z.two)]));

export const GUIDE_CONTENT: Record<string, GuideContent> = {
  "uae-company-setup-real-cost-2026": {
    answer: { q: "How much does it cost to set up a company in the UAE?", a: `With Soft Bridge, a free zone licence without a visa starts from ${aed(nuv.licence!)} in Ajman and ${aed(spc.licence!)} in Sharjah. A company with one residence visa starts from ${aed(nuv.one)}, and from ${aed(ifza.one)} in Dubai with IFZA. Mainland setup starts from ${aed(MAINLAND_FROM)}. Your activity decides the final price.` },
    sections: [
      s("prices", "Prices by free zone", PRICE_TABLE,
        p(`IFZA and Meydan cost less if you are outside the UAE when you apply, because you need no change of status: ${aed(ifza.oneAbroad!)} and ${aed(meydan.oneAbroad!)} for one person. Mainland setup starts from ${aed(MAINLAND_FROM)}. A professional website is included with every price. See [what each price covers](/pricing).`)),
      s("what-you-pay-for", "What makes up the cost",
        ul("The licence and company registration, charged by the free zone or the economic department", "The establishment card, which the company needs before its first visa", "The visa for each person: entry permit or change of status, medical test and Emirates ID", "The workspace: a flexi desk, an office, a shop or a warehouse", "Outside approvals, if your activity is regulated", "Our service charge, shown on its own line in the quotation")),
      s("after-year-one", "What you pay again each year",
        table("Costs after the first year", ["Item", "How often", "Who needs it"],
          ["Licence renewal", "Every year, unless you bought a longer licence", "Every company"],
          ["Establishment card", "Every year", "Companies that sponsor visas"],
          ["Workspace", "Every year", "Most licences"],
          ["Visa and Emirates ID", "At the end of each visa", "Each person sponsored"],
          ["Bookkeeping and corporate tax return", "Every year", "Every company, even with no tax to pay"],
          ["Audit or financial statements", "Every year where required", "Depends on the zone and on your tax status"]),
        p(`With our IFZA package, visa renewal for one person is free for life. Read more in the [licence renewal guide](/insights/uae-trade-licence-renewal).`)),
      s("changes-price", "What moves the price up or down",
        ul("The activity. Food, health, education, finance and property need extra approvals.", "The number of visas. Each person adds cost now and at renewal.", "The premises. A shop or a warehouse can cost more than the licence.", "Where you are now. Applying from inside the UAE usually adds a change of status.", "The owners. A company as shareholder needs attested documents from its home country.")),
    ],
    faqs: [
      { q: "What is the cheapest way to start a company in the UAE?", a: `A licence without a visa in a northern emirate. Our lowest price is ${aed(nuv.licence!)} with Ajman NuVentures. If you need to live in the UAE, compare prices that include the visa instead.` },
      { q: "Is there a hidden cost after the licence?", a: "The costs people most often miss are the establishment card, health insurance, the yearly renewal and bookkeeping for corporate tax. Our quotation lists what is included, what is not, and what you will pay again next year." },
      { q: "Do I need to deposit share capital?", a: "Many free zones do not ask you to deposit it before the licence is issued, although a share capital figure appears in the company documents. The rule depends on the zone and the activity, so we confirm it for your case." },
    ],
  },

  "cheapest-free-zone-licence-uae": {
    answer: { q: "What is the cheapest free zone licence in the UAE?", a: `Of the free zones we price, Ajman NuVentures is the lowest at ${aed(nuv.licence!)} for a licence without a visa, followed by SPC Free Zone in Sharjah at ${aed(spc.licence!)}. With one residence visa, they cost ${aed(nuv.one)} and ${aed(spc.one)}. Other zones run promotions, so compare what is included, not only the headline.` },
    sections: [
      s("lowest", "Our lowest prices",
        table("Lowest licence prices with Soft Bridge", ["Free zone", "Licence only", "With one visa", "Good fit"],
          ["[Ajman NuVentures](/free-zones/ajman-nuventures-centre-free-zone)", aed(nuv.licence!), aed(nuv.one), "Online services, IT, marketing, consulting"],
          ["[SPC Free Zone](/free-zones/spc-free-zone)", aed(spc.licence!), aed(spc.one), "Publishing, e-commerce, consulting, general trading"],
          ["[IFZA](/free-zones/ifza)", `${aed(ifza.licenceFromAbroad!)}, from abroad`, aed(ifza.one), "Consulting and trading with a Dubai licence"])),
      s("left-out", "What a low price usually leaves out",
        ul("The residence visa, medical test and Emirates ID", "The establishment card", "Change of status if you are already in the UAE", "Health insurance", "Extra activities or shareholders", "The renewal price, which can be higher than a first-year promotion")),
      s("questions", "Seven questions to ask before you pay",
        ol("Is my exact activity allowed at this price?", "How many visas are included, and how many can I add later?", "Is the establishment card included?", "What is the renewal price next year?", "Which workspace does the licence come with?", "Which fees go to the authority and which are your own charge?", "Will the bank I want accept a company from this zone?"),
        p("Ask for the answers in writing. If a seller cannot tell you the second-year cost, the first-year price tells you very little.")),
      s("when-not", "When the cheapest licence is the wrong one",
        p("A low-cost free zone licence does not suit you if you will open a shop or restaurant, sell mainly to customers on the UAE mainland, or need a regulator's approval. In those cases start with the [mainland or free zone comparison](/insights/uae-mainland-vs-free-zone).")),
    ],
    faqs: [
      { q: "Can I get a UAE visa with the cheapest licence?", a: "Not with a licence sold without a visa. You can often add one later, but you will pay for the establishment card and the visa, so the total can be close to a package that includes them." },
      { q: "Is a cheap free zone licence legal and valid?", a: "Yes. A licence from any recognised UAE free zone authority is valid for the activities written on it. The price does not change its legal standing." },
      { q: "Can I move to another free zone later?", a: "Sometimes, where both authorities allow a transfer. Often you open a new company and close the old one, which costs more than choosing well at the start." },
    ],
  },

  "uae-mainland-vs-free-zone": {
    answer: { q: "What is the difference between mainland and free zone?", a: "A mainland company is licensed by an emirate's economic department and can trade anywhere in the UAE. A free zone company is licensed by a free zone authority and works inside the zone and internationally; mainland sales usually need a permit, a branch or a distributor. Both can be fully foreign-owned for most activities." },
    sections: [
      s("table", "Side by side",
        table("Mainland and free zone compared", ["", "Mainland", "Free zone"],
          ["Licensed by", "The emirate's economic department", "The free zone authority"],
          ["Customers", "Anyone in the UAE and abroad", "The zone and abroad; mainland needs an extra route"],
          ["Foreign ownership", "100% for most activities", "100%"],
          ["Premises", "Usually a registered lease", "Often a flexi desk is enough"],
          ["Shops, restaurants, clinics", "Yes", "Rarely, and only inside the zone"],
          ["Corporate tax", "0% up to AED 375,000 of taxable income, then 9%", "The same, except 0% on qualifying income if all conditions are met"],
          ["Our starting price", aed(MAINLAND_FROM), `${aed(nuv.licence!)} without a visa`])),
      s("choose-mainland", "Choose mainland if",
        ul("You sell to the public or open premises: a shop, café, salon, clinic or workshop", "Most of your customers are companies or government bodies on the UAE mainland", "Your work happens at customer sites, such as contracting or maintenance"),
        p("Start with the page for your emirate, for example [Dubai mainland](/mainland/dubai) or [Sharjah mainland](/mainland/sharjah).")),
      s("choose-free-zone", "Choose a free zone if",
        ul("Your customers are abroad, or in the same free zone", "You offer consulting, software, media or another service that needs no public premises", "You import and re-export, and want your goods in a customs-free area"),
        p("The [free zone directory](/free-zones) lists what each zone licenses. A short set of questions in the [setup finder](/calculator) narrows it down.")),
      s("both", "If you need both",
        p("A Dubai free zone company can apply for a permit to do permitted work on the mainland. We explain it in [Can a Dubai free zone company work on the mainland?](/insights/dubai-free-zone-mainland-permit) Other routes are a mainland branch or a local distributor.")),
    ],
    faqs: [
      { q: "Do I still need a local sponsor for a mainland company?", a: "Not for most activities. Since the 2021 change to the companies law, most mainland commercial and industrial activities can be fully foreign-owned. A short list of activities with strategic impact has its own rules." },
      { q: "Is a free zone company tax free?", a: "Not automatically. It must register for corporate tax, and the 0% rate covers only qualifying income. Many service companies pay under the normal rules." },
      { q: "Can I switch from a free zone to the mainland later?", a: "You can add a mainland branch or open a mainland company. Moving the same company is possible only where both authorities allow it." },
    ],
    sources: [SRC.ownership, SRC.pwcCt],
  },

  "dubai-free-zone-mainland-permit": {
    answer: { q: "Can a Dubai free zone company do business on the mainland?", a: "Yes, if its activity is permitted and it holds a Free Zone Mainland Operating Permit from Dubai's Department of Economy and Tourism. The permit was launched in October 2025 at AED 5,000 for six months and can be renewed. Income earned under it is taxed at 9%, and its accounts must be kept separately." },
    sections: [
      s("permit", "The permit in short",
        table("Free Zone Mainland Operating Permit", ["Point", "Detail"],
          ["Who can apply", "Dubai free zone companies with a Dubai Unified Licence"],
          ["Activities in the first phase", "Non-regulated work such as technology, consultancy, design, professional services and trading"],
          ["Fee at launch", "AED 5,000 for six months, renewable for the same period"],
          ["Tax", "9% corporate tax on the mainland income"],
          ["Accounts", "Separate records for mainland work"],
          ["Where to apply", "The Invest in Dubai platform"]),
        p("The fee and the activity list are set by the authority and can change. We check both for your licence before you apply. DIFC companies are outside this scheme.")),
      s("steps", "How to get it",
        ol("Check that your licensed activity is on the permitted list.", "Confirm that your free zone takes part.", "Apply through Invest in Dubai with your licence details.", "Pay the fee and receive the permit.", "Open a separate account in your books for mainland income before the first invoice.")),
      s("other-routes", "Other ways to reach mainland customers",
        ul("A branch on the mainland, which suits steady, long-term work", "A separate mainland company, which suits public premises and larger teams", "A mainland distributor, often used for goods"),
        p("If most of your income will come from the mainland, a [Dubai mainland licence](/mainland/dubai) from the start is usually simpler.")),
    ],
    faqs: [
      { q: "Does the permit work outside Dubai?", a: "No. It is a Dubai permit for Dubai free zone companies. Other emirates have their own rules for free zone companies that want mainland customers." },
      { q: "Can my current staff do the mainland work?", a: "Reports at the launch said existing staff can work on mainland contracts under the permit without new hires. We confirm the current labour rules for your activity before you rely on this." },
      { q: "Do I need the permit to invoice a mainland client for consulting?", a: "Free zones and activities differ on this, so do not assume. Tell us what you do and where the work takes place, and we will check with the authority." },
    ],
    sources: [SRC.permit],
  },

  "ifza-dubai-complete-setup-guide-2026": {
    answer: { q: "How much does an IFZA company cost?", a: `With Soft Bridge, an IFZA company with one residence visa costs ${aed(ifza.one)} if you are in the UAE and ${aed(ifza.oneAbroad!)} if you are abroad. For two people it is ${aed(ifza.two!)} or ${aed(ifza.twoAbroad!)}. A licence set up from abroad without a visa costs ${aed(ifza.licenceFromAbroad!)}. Visa renewal for one person is free for life.` },
    sections: [
      s("what", "What IFZA is",
        p("IFZA is the International Free Zone Authority. Its Dubai zone is based in Dubai Silicon Oasis. It licenses consulting, trading, e-commerce, holding companies and light service businesses. Entry packages do not need a physical office, and several activities can sit on one licence.")),
      s("price", "What our price includes",
        table("IFZA with Soft Bridge", ["Package", "You are in the UAE", "You are abroad"],
          ["One person with a visa", aed(ifza.one), aed(ifza.oneAbroad!)],
          ["Two people with visas", aed(ifza.two!), aed(ifza.twoAbroad!)],
          ["Licence without a visa", "On request", aed(ifza.licenceFromAbroad!)]),
        p("The packages with a visa include:"), ul(...ifza.includes),
        p("The bank decides on the account. We prepare and submit the application, and nobody can guarantee the answer.")),
      s("steps", "How the setup runs",
        ol("We check your activity against the IFZA list.", "You send passport copies and three company names.", "We submit the application, and you sign the documents.", "IFZA issues the licence and company papers.", "We apply for the establishment card, then your visa.", "You do the medical test and biometrics in the UAE.", "We register the company for corporate tax and prepare the bank file.")),
      s("renewal", "What IFZA asks for at renewal",
        p("The licence and establishment card renew every year. For renewals from 30 September 2025, IFZA asks every company for financial statements for its last completed financial year. Smaller companies can use a simplified format, and larger ones need audited statements. IFZA sets the limits, so check which group you are in before the year ends.")),
      s("limits", "Where IFZA is not the best fit",
        ul("You need a warehouse or production space: look at [RAKEZ](/free-zones/rakez) or [JAFZA](/free-zones/jafza).", "You will open a shop or restaurant: you need a [mainland licence](/mainland/dubai).", "You run a regulated financial business: look at [DIFC](/free-zones/difc) or [ADGM](/free-zones/adgm).", "You want the lowest price and do not need a Dubai licence: see the [cheapest licences](/insights/cheapest-free-zone-licence-uae).")),
    ],
    faqs: [
      { q: "Can I open an IFZA company from abroad?", a: "Yes. IFZA supports remote incorporation, so you can sign from abroad. You must come to the UAE for the visa medical test and biometrics." },
      { q: "Can an IFZA company sell to UAE mainland customers?", a: "IFZA is a free zone, so mainland work needs an extra route. For permitted activities, that can be Dubai's Free Zone Mainland Operating Permit, a mainland branch or a distributor." },
      { q: "Is Soft Bridge part of IFZA?", a: "No. Soft Bridge is an independent consultancy. IFZA is the authority that issues the licence." },
    ],
    sources: [SRC.ifzaFaq, SRC.permit],
  },

  "ifza-vs-meydan-dubai-free-zone": {
    answer: { q: "Is IFZA or Meydan better?", a: `Choose IFZA if price matters most: with us it is ${aed(meydan.one - ifza.one)} less than Meydan for the same package. Choose Meydan if you want an address close to Downtown Dubai. Both are Dubai free zones, both license consulting, trading and e-commerce, and both can be set up from abroad.` },
    sections: [
      s("table", "Side by side",
        table("IFZA and Meydan with Soft Bridge", ["", "IFZA", "Meydan Free Zone"],
          ["One person with a visa, in the UAE", aed(ifza.one), aed(meydan.one)],
          ["One person with a visa, abroad", aed(ifza.oneAbroad!), aed(meydan.oneAbroad!)],
          ["Two people with visas, in the UAE", aed(ifza.two!), aed(meydan.two!)],
          ["Licence without a visa, from abroad", aed(ifza.licenceFromAbroad!), aed(meydan.licenceFromAbroad!)],
          ["Location", "Dubai Silicon Oasis", "Meydan, near Downtown Dubai"],
          ["Workspace", "No office needed on entry packages; desks and offices available", "Flexi desk, private office, business centre"],
          ["Extra visas", "Usually tied to leasing an office", "Bought one by one; the zone describes up to six per licence"],
          ["Warehouse", "Not the focus", "Not the focus"],
          ["Visa renewal for one person", "Free for life with our package", "Paid at renewal"])),
      s("pick-ifza", "Pick IFZA if", ul("You want the lower first-year price", "You plan to stay for years and want one visa renewed free", "You do consulting, trading or holding work and the district does not matter to clients")),
      s("pick-meydan", "Pick Meydan if", ul("Clients will visit or care about a central Dubai address", "You may add visas one at a time without leasing a larger office", "Your activity is on the Meydan list and not on the IFZA list")),
      s("same", "What does not change",
        p("Both licences are issued in Dubai. Both follow the same [corporate tax rules](/insights/uae-corporate-tax-free-zone-companies), the same visa steps and the same limits on mainland work. No bank approves a company only because of its free zone.")),
    ],
    faqs: [
      { q: "Is it easier to open a bank account with IFZA or Meydan?", a: "Banks look mainly at the owners, the activity, the expected payments and the source of funds. Both zones are familiar to UAE banks. Neither gives a guarantee." },
      { q: "Can I set up in IFZA or Meydan without visiting Dubai?", a: `Yes for the company. Our remote price without a visa is ${aed(ifza.licenceFromAbroad!)} for IFZA and ${aed(meydan.licenceFromAbroad!)} for Meydan. A residence visa needs a visit.` },
      { q: "Can I change from one to the other later?", a: "Plan as if you cannot. It usually means a new licence, new visas and closing the first company." },
    ],
  },

  "ifza-vs-shams-vs-rakez-2026": {
    answer: { q: "Which is best: IFZA, Shams or RAKEZ?", a: "IFZA suits service and trading companies that want a Dubai licence. Shams in Sharjah suits media, creative and small online businesses. RAKEZ in Ras Al Khaimah suits companies that need warehouses, land or production space, or want free zone and mainland-type licences under one authority." },
    sections: [
      s("table", "Side by side",
        table("IFZA, Shams and RAKEZ compared", ["", "IFZA", "Shams", "RAKEZ"],
          ["Emirate", "Dubai", "Sharjah", "Ras Al Khaimah"],
          ["Main focus", "Consulting, trading, holding", "Media, creative, e-commerce, services", "Trading, industry, services, education"],
          ["Workspace", "None needed on entry packages; desks and offices", "Shared desk or office", "Flexi desk to warehouse and land"],
          ["Visas", "More visas need an office", "Depends on package; confirm the current quota", "One on a flexi desk; more with larger space"],
          ["Mainland-type licence", "Through Dubai's operating permit, where eligible", "Needs a separate route", "Available from the same authority"],
          ["Set up from abroad", "Yes", "Yes", "Confirm for your activity"]),
        p(`Our IFZA price is ${aed(ifza.one)} for one person with a visa. For Shams and RAKEZ we confirm the authority's current fee first and [quote in writing](/pricing#quote), because their promotions change.`)),
      s("ifza", "When IFZA is the right one", p("Your clients expect Dubai on the licence, you do not need storage, and you want a simple package. Remember that [IFZA asks for financial statements at renewal](/insights/ifza-dubai-complete-setup-guide-2026).")),
      s("shams", "When Shams is the right one", p("You produce content, design, run a small online business or test an idea with a small budget. The zone is some distance from central Sharjah and Dubai, which matters only if you plan to work from its offices.")),
      s("rakez", "When RAKEZ is the right one", p("You need space for goods or production, or expect to grow into it. A flexi desk there carries one visa, so a team needs a larger facility from the start.")),
    ],
    faqs: [
      { q: "Which of the three is cheapest?", a: "Shams and RAKEZ usually advertise lower entry prices than IFZA for a licence without a visa. The order can change once you add visas, workspace and renewal, so compare the total for your own case." },
      { q: "Do banks prefer a Dubai free zone?", a: "Banks assess the owners, the activity and the payments first. Some ask more questions about companies with no premises in the emirate where they apply. We check this with the bank before you choose." },
      { q: "Can I compare other free zones?", a: "Yes. The compare page puts any two places side by side, and the directory covers all the active UAE free zones we track." },
    ],
    sources: [SRC.ifzaFaq],
  },

  "best-free-zones-dubai-startups-2026": {
    answer: { q: "Which Dubai free zone is best for a startup?", a: "For consulting and online services, IFZA or Meydan. For software and hardware, Dubai Silicon Oasis with its Dtec campus. For commodities and crypto, DMCC. For e-commerce with stock or logistics, Dubai South. The right one depends on your activity, the workspace you need and the number of visas." },
    sections: [
      s("table", "Five zones by business type",
        table("Dubai free zones for startups", ["Your startup", "Free zone", "Why", "Watch out for"],
          ["Consulting, agency, holding", "[IFZA](/free-zones/ifza)", "No office needed at entry, remote setup", "More visas need an office"],
          ["Services with a central address", "[Meydan](/free-zones/meydan-free-zone)", "Near Downtown, digital application", "Visas are bought one by one"],
          ["Software, hardware, research", "[Dubai Silicon Oasis](/free-zones/dubai-silicon-oasis)", "Technology park, Dtec start-up campus", "Minimum desk use on some plans"],
          ["Commodities, crypto, gaming", "[DMCC](/free-zones/dmcc)", "Large established business community", "Workspace is mandatory and costs extra"],
          ["E-commerce, logistics, aviation", "[Dubai South](/free-zones/dubai-south)", "Next to Al Maktoum airport, warehouses", "Far from central Dubai"])),
      s("decide", "How to decide in three steps",
        ol("Write down exactly what you will invoice for, then check that activity with the zone. The [official activity search](/activities) covers several zones.", "Count the people who need a visa in the first year.", "Decide whether you need a desk, an office or storage, and price that together with the licence.")),
      s("cost", "What it costs",
        p(`Our price for one person with a visa is ${aed(ifza.one)} with IFZA and ${aed(meydan.one)} with Meydan. For the other zones we confirm the authority's current fee and quote in writing. See [all prices](/pricing).`)),
    ],
    faqs: [
      { q: "Can a startup outside Dubai still serve Dubai clients?", a: "Often yes for remote services, but work on the Dubai mainland has its own rules. A free zone in Sharjah or Ajman can cost less if your clients do not need a Dubai licence." },
      { q: "Do I need an office for a startup licence?", a: "Not always. Several zones accept a flexi desk or have entry packages without an office. The workspace usually sets how many visas you can have." },
      { q: "Can investors own shares in a free zone company?", a: "Yes. Free zones allow foreign and corporate shareholders. If you expect investment rounds, ask about share classes early, because ADGM and DIFC offer more flexibility than most zones." },
    ],
  },

  "best-free-zones-for-ai-tech-startups": {
    answer: { q: "Where should an AI or tech company register in the UAE?", a: "If your product is not regulated, a general or technology free zone such as IFZA or Dubai Silicon Oasis is enough. If you handle money, investments or virtual assets, start with ADGM or DIFC, because you will need their financial regulator. Media and gaming studios fit twofour54 in Abu Dhabi." },
    sections: [
      s("table", "Zones by product",
        table("Free zones for technology companies", ["Product", "Free zone", "Reason"],
          ["Software, SaaS, AI consulting", "[IFZA](/free-zones/ifza)", "Broad activity list, no office at entry"],
          ["Hardware, IoT, research", "[Dubai Silicon Oasis](/free-zones/dubai-silicon-oasis)", "Technology park with light industrial space"],
          ["Fintech, investment, virtual assets", "[ADGM](/free-zones/adgm) or [DIFC](/free-zones/difc)", "Own financial regulators and common-law courts"],
          ["Games, film, digital media", "[twofour54](/free-zones/twofour54)", "Studios and production support"],
          ["Research with a university", "[SRTIP](/free-zones/srtip)", "Sharjah's research and technology park"])),
      s("regulated", "Is your product regulated?",
        p("Ask what the software decides, not what it is built with. A tool that writes marketing text needs an ordinary licence. A tool that gives investment advice, moves customers' money, or supports a medical diagnosis can need a regulator's approval whichever free zone you choose.")),
      s("prepare", "What to prepare",
        ul("One paragraph that explains the product to someone who is not technical", "Where customer data is stored and who can see it", "Who owns the code: the founder, the company or a developer abroad", "Expected customers and payment providers, for the bank file")),
    ],
    faqs: [
      { q: "Is there a special AI licence in the UAE?", a: "Some authorities list artificial intelligence activities by name, and others place the work under software or IT consulting. What counts is that the activity on the licence matches what you invoice for." },
      { q: "Can an AI company get Golden Visas for its team?", a: "Some specialists qualify under the skilled professional route. Each person is assessed on their own degree, job and salary. The company licence does not grant it." },
      { q: "Do I pay corporate tax on software income?", a: "Software and service income is generally not on the qualifying activity list for the 0% free zone rate. The normal rules apply, including Small Business Relief if you are eligible." },
    ],
    sources: [SRC.qualifying],
  },

  "best-uae-setup-ecommerce": {
    answer: { q: "What licence do I need for e-commerce in the UAE?", a: "You need a licence with an e-commerce activity, from the mainland or from a free zone. Choose the mainland if you store goods in the UAE and deliver to customers here. A free zone suits sales abroad, dropshipping or digital products. The payment gateway will check that the licence matches what you sell." },
    sections: [
      s("table", "Choose by where you store and sell",
        table("E-commerce setup by business model", ["Your model", "Usual route", "Reason"],
          ["Stock in the UAE, customers in the UAE", "Mainland", "Direct sale and delivery to the public"],
          ["Stock in the UAE, customers abroad", "Free zone with storage, such as [Dubai CommerCity](/free-zones/dubai-commercity) or [Dubai South](/free-zones/dubai-south)", "Goods can be re-exported from a customs-free area"],
          ["No stock, supplier ships", "Free zone", "No warehouse needed"],
          ["Digital products or subscriptions", "Free zone, with the right software or media activity", "No goods to import"],
          ["Selling on a marketplace", "Check the marketplace's own rules first", "Some ask for a certain licence or VAT number"])),
      s("steps", "The order that saves time",
        ol("Fix the products, the storage place and the countries you sell to.", "Choose the licence and get the activity confirmed.", "Open the bank account.", "Apply to the payment gateway with the licence, the bank details and a finished website.", "Set up VAT and bookkeeping before the first sales, not after.")),
      s("gateway", "What a payment gateway checks",
        ul("The activity on your licence", "A working website with prices, contact details, terms and a refund policy", "Where the goods come from and how long delivery takes", "Expected monthly sales and average order", "A company bank account in the same name")),
      s("vat", "VAT for online sales",
        p("You must register when taxable supplies pass AED 375,000 in 12 months, and you may register from AED 187,500. The standard rate is 5%. Goods stored in a designated zone and exports have their own treatment, so ask before you set prices.")),
    ],
    faqs: [
      { q: "Can I run an online shop from home in the UAE?", a: "You still need a licence. Some emirates offer home-business licences with their own limits, and social media sellers are not exempt." },
      { q: "Can a free zone e-commerce company sell to customers in the UAE?", a: "It depends on the zone, the goods and where they are stored. Goods that enter the mainland pass customs, and often need a mainland importer or distributor." },
      { q: "Can you guarantee a payment gateway?", a: "No. The provider decides. We prepare the licence, website and file so that they match each other." },
    ],
    sources: [SRC.vat],
  },

  "open-uae-company-remotely-2026": {
    answer: { q: "Can I open a UAE company without visiting?", a: `Usually yes. Several free zones, including IFZA and Meydan, accept applications and signatures from abroad, and our remote price starts from ${aed(ifza.licenceFromAbroad!)} without a visa. You must be in the UAE for the visa medical test and biometrics, and some banks want to meet you before they open an account.` },
    sections: [
      s("table", "What needs a trip",
        table("Remote and in-person steps", ["Step", "From abroad", "In the UAE"],
          ["Choosing the zone and activity", "Yes", ""], ["Company name and application", "Yes", ""], ["Signing", "Yes, in many free zones", "Sometimes, for mainland and some activities"],
          ["Licence and company papers", "Yes, issued electronically", ""], ["Establishment card", "Yes", ""],
          ["Medical test and biometrics", "", "Yes, if you want a residence visa"], ["Bank account", "The file can be prepared and submitted", "Many banks ask to meet you"])),
      s("documents", "Documents to have ready",
        ul("A clear colour copy of each owner's passport", "A photo with a white background", "Proof of address", "Three company names", "A short description of the business and its customers", "Attested company documents, if a company will be a shareholder")),
      s("steps", "The order of work",
        ol("We confirm the activity, the zone and the total price in writing.", "You send the documents by secure upload.", "We submit, and you sign online.", "The authority issues the licence.", "We apply for the establishment card and prepare the bank file.", "If you want residence, you visit once for the medical test and biometrics.")),
      s("no-visa", "Company without a visa",
        p("You can own a UAE company and live elsewhere. Your own country may still tax the company or you, especially if you manage it from home. Read [the tax picture for European owners](/insights/why-european-founders-move-business-to-uae) and ask an adviser at home before you start.")),
    ],
    faqs: [
      { q: "How long does a remote setup take?", a: "A simple free zone licence is often issued within days once the documents are complete. The visa and the bank take longer, and the bank's timing is outside anyone's control." },
      { q: "Can I open a mainland company from abroad?", a: "Often with a power of attorney, attested for use in the UAE. It takes more paperwork than a free zone company." },
      { q: "Can I open the bank account from abroad?", a: "Some banks start the process remotely. Many want the signatory to have an Emirates ID or to attend a meeting. We tell you which applies before you book flights." },
    ],
  },

  "freelance-permit-or-company-uae": {
    answer: { q: "Do I need a freelance permit or a company licence?", a: "Take a freelance permit if you work alone in a listed profession and invoice in your own name. Take a company licence if you want to hire, bring in a partner, use a business name or offer services outside the permit list. You can start with a permit and move to a company later." },
    sections: [
      s("table", "Side by side",
        table("Freelance permit and company licence", ["", "Freelance permit", "Company licence"],
          ["Who it is for", "One person", "One or more owners"],
          ["Name on the invoice", "Your own", "The company's"],
          ["Activities", "Listed professions, such as media, tech, education and design", "Any activity the authority licenses"],
          ["Hiring staff", "No", "Yes, within the visa quota"],
          ["Partners", "No", "Yes"],
          ["Your liability", "Personal", "Limited, in most company types"],
          ["Corporate tax", "Applies once your business turnover passes AED 1 million in a calendar year", "Register from the start"],
          ["Our starting price", "On request", `${aed(nuv.licence!)} without a visa`])),
      s("routes", "Where permits come from",
        ul("Some free zones issue permits for media, technology, education and design work.", "The Ministry of Human Resources and Emiratisation (MOHRE) issues a freelance work permit.", "Abu Dhabi has a freelancer licence through its economic department.")),
      s("green", "Permit and the Green Visa",
        p("The Green Visa is a five-year residence that you sponsor yourself. The freelancer route is reported to need a MOHRE permit, a degree or specialised diploma, and self-employment income of at least AED 360,000 in each of the last two years, or proof of enough funds. ICP decides, so we check the current criteria before you apply.")),
      s("switch", "When to move to a company", ul("A client asks for a company contract or a VAT number", "You want to hire or share the work", "You want to separate your own money from business risk", "Your income is close to the VAT limit of AED 375,000")),
    ],
    faqs: [
      { q: "Can I freelance while employed in the UAE?", a: "Often yes, with the right permit and, in many cases, a no-objection letter from your employer. Check your contract first." },
      { q: "Can a freelancer sponsor family?", a: "Yes, once the freelancer has their own residence and meets the income and housing conditions." },
      { q: "Is a freelance permit cheaper than a company?", a: "Not always. When you add the establishment card and visa, the total can be near a small free zone company, so compare both totals." },
    ],
    sources: [SRC.green],
  },

  "uae-corporate-tax-free-zone-companies": {
    answer: { q: "Do free zone companies pay corporate tax in the UAE?", a: "Yes, they are inside the corporate tax system and must register and file. A free zone company pays 0% only on qualifying income, and only if it meets every condition. Other income is taxed at 9%. Most consulting, marketing and software income from ordinary customers is not qualifying income." },
    sections: [
      s("rates", "Which rate applies",
        table("UAE corporate tax rates", ["Company", "Rate"],
          ["Mainland company, or free zone company under the normal rules", "0% on taxable income up to AED 375,000, then 9%"],
          ["Qualifying free zone company, qualifying income", "0%"],
          ["Qualifying free zone company, other taxable income", "9%, without the AED 375,000 allowance"],
          ["Eligible small business that elects for relief", "Treated as having no taxable income"])),
      s("qualifying", "What counts as qualifying income",
        p("Broadly, there are two groups. The first is income from other free zone companies that are the end users, except from excluded activities. The second is income from a list of qualifying activities, whoever the customer is. The list includes:"),
        ul("Manufacturing and processing goods", "Trading qualifying commodities", "Holding shares and other securities as an investment", "Logistics services", "Distributing goods from a designated zone, under set conditions", "Headquarters, treasury and financing services to related companies", "Fund, wealth and investment management under a regulator"),
        p("General consulting, marketing, software and agency services are not on the list. A foreign customer does not make the income qualify.")),
      s("conditions", "The conditions for 0%",
        ul("Real activity in the zone: people, premises and spending that fit the business", "Audited financial statements every year", "Transfer pricing rules followed for related companies", "Other income no higher than 5% of revenue or AED 5 million, whichever is lower"),
        p("If you miss a condition, the company loses the 0% rate for that year and the next four.")),
      s("sbr", "Small Business Relief",
        p("A company with revenue of AED 3 million or less can elect to be treated as having no taxable income. The Ministry of Finance extended this to tax periods ending on or before 31 December 2029. The company still registers and files. A company taxed as a qualifying free zone person cannot use the relief, so many small service companies in free zones look at this route instead of the 0% regime.")),
      s("duties", "What every company has to do",
        ol("Register for corporate tax. A new company has three months from its incorporation date. The penalty for late registration is AED 10,000.", "Keep accounting records and the documents behind them.", "File a return and pay within nine months of the end of the tax period.", "Make the Small Business Relief election in the return, if you use it.")),
    ],
    faqs: [
      { q: "Do I need to register if I made no profit?", a: "Yes. Registration and filing apply even when there is no tax to pay." },
      { q: "Do I pay tax on my salary or dividends from the company?", a: "The UAE has no personal income tax on salaries or on dividends that an individual receives. If you are also tax resident in another country, that country may tax them." },
      { q: "Does every free zone company need an audit?", a: "A company that claims the 0% free zone rate does. So does any company with revenue above AED 50 million. Many free zones also ask for accounts under their own rules." },
    ],
    sources: [SRC.pwcCt, SRC.qualifying, SRC.cms, SRC.sbr, SRC.audit],
  },

  "uae-e-invoicing-2027": {
    answer: { q: "When does e-invoicing start in the UAE?", a: "It starts on 1 January 2027 for businesses with revenue of AED 50 million or more, and on 1 July 2027 for smaller businesses. Smaller businesses must appoint an accredited service provider by 31 March 2027. It covers sales to businesses and government. Sales to consumers are excluded for now." },
    sections: [
      s("dates", "The dates",
        table("UAE e-invoicing timeline", ["Business", "Appoint a provider by", "Start by"],
          ["Revenue of AED 50 million or more", "30 October 2026", "1 January 2027"],
          ["Revenue below AED 50 million", "31 March 2027", "1 July 2027"],
          ["Government bodies", "31 March 2027", "1 October 2027"])),
      s("what", "What an e-invoice is",
        p("It is structured data that software can read, sent through an accredited service provider and reported to the Federal Tax Authority. A PDF by email is not an e-invoice under these rules, and neither is a scan.")),
      s("prepare", "How to prepare",
        ol("List who you invoice: businesses, government or consumers.", "Check that your customer records hold the correct legal names, addresses and tax numbers.", "Ask your accounting software which accredited provider it works with.", "Appoint the provider before 31 March 2027.", "Test with a few invoices before July.")),
      s("not-vat", "It is not only about VAT",
        p("The rules look at whether you do business in the UAE, not only at whether you are registered for VAT. Some sectors and transactions are excluded. If you are not sure, ask before the March date.")),
    ],
    faqs: [
      { q: "Does e-invoicing apply to free zone companies?", a: "Yes, free zone companies that invoice businesses or government are generally in scope. Being in a free zone is not an exemption by itself." },
      { q: "What is the penalty for missing the deadline?", a: "The press reports a penalty of AED 5,000 a month for businesses that do not appoint a provider or implement the system on time. Check the current amount with the Federal Tax Authority." },
      { q: "I sell only to consumers. Do I need it?", a: "Not for now. Sales to consumers are excluded until the ministry announces otherwise." },
    ],
    sources: [SRC.einvoice, SRC.einvoiceMd],
  },

  "uae-trade-licence-renewal": {
    answer: { q: "How do I renew a trade licence in the UAE?", a: "Renew the lease or desk first, then the licence, then the establishment card. Start about 60 days before the expiry date. The authority checks for unpaid fines, missing filings and, in some free zones, financial statements. Most licences last one year, and the renewed licence is issued electronically." },
    sections: [
      s("timeline", "A simple timeline",
        table("Renewal timeline", ["When", "What to do"],
          ["60 days before", "Check the lease, visas, fines and what the authority will ask for"],
          ["45 days before", "Finish the accounts, and the audit if you need one"],
          ["30 days before", "Renew the lease or desk, then apply for the renewal"],
          ["On approval", "Pay the fee and download the licence"],
          ["Within the same month", "Renew the establishment card and tell your bank"])),
      s("documents", "What you usually need",
        ul("The current licence", "A valid lease (Ejari in Dubai) or free zone workspace contract", "Passport and Emirates ID copies of the owners and manager", "Approvals from other authorities, if your activity needs them", "Financial statements, where the free zone asks for them", "An up-to-date register of beneficial owners")),
      s("blocks", "What blocks a renewal", ul("Unpaid traffic, labour or immigration fines on the company file", "An expired lease", "An expired outside approval", "Missing financial statements or owner filings")),
      s("change", "Renewal is the time to change things",
        p("It is a good moment to [add or remove an activity](/services/license-amendments), reduce workspace you do not use, or drop visas you no longer need. If you no longer trade, [close the company properly](/insights/close-a-company-uae) and do not let the licence lapse.")),
    ],
    faqs: [
      { q: "What happens if my licence expires?", a: "The authority can charge late fees. An expired licence can also block visa work and make the bank restrict the account. The rules and any grace period differ between authorities." },
      { q: "Can I renew for more than one year?", a: "Some free zones sell licences for two, three or five years, often at a lower yearly price. Visas and the establishment card keep their own dates." },
      { q: "Can Soft Bridge renew a licence it did not set up?", a: "Yes. Send us the current licence and we will list what is due, with the authority's fee and our charge on separate lines." },
    ],
    sources: [SRC.ifzaFaq],
  },

  "close-a-company-uae": {
    answer: { q: "How do I close a company in the UAE?", a: "The owners sign a resolution to close, appoint a liquidator where the authority requires one, notify creditors, cancel visas, close the bank account and cancel the licence. You must also apply to deregister from corporate tax within three months. If the licence simply expires, the company stays open and penalties can build up." },
    sections: [
      s("steps", "The steps in order",
        ol("Sign the owners' resolution. A mainland company usually has it notarised.", "Appoint a registered liquidator, where the authority asks for one.", "Publish the notice to creditors. On the mainland the notice period is commonly 45 days, and free zones set their own.", "Settle staff pay and end-of-service, then cancel work permits and visas.", "Collect clearances: landlord, utilities, telecoms, customs and immigration.", "File the final VAT and corporate tax returns and apply to deregister.", "Close the bank account, after the last payments are made.", "Submit the liquidation report and receive the cancellation certificate.")),
      s("tax", "The tax deadlines",
        table("Deadlines when you stop trading", ["Tax", "Deadline to apply", "If you are late"],
          ["Corporate tax", "Three months after the company ceases to exist or stops business", "AED 1,000, then AED 1,000 a month, up to AED 10,000"],
          ["VAT", "20 business days after you must deregister", "A separate penalty from the Federal Tax Authority"]),
        p("The authority that cancels your licence does not do this for you. They are two separate applications.")),
      s("owner-visa", "Your own visa",
        p("If the company sponsors your residence, closing it ends that residence. Arrange another visa first if you plan to stay, and cancel your family's visas before your own.")),
      s("instead", "Before you close, consider",
        ul("Selling or transferring the shares", "Changing the activity or reducing visas and workspace", "Asking the free zone whether the licence can be frozen")),
    ],
    faqs: [
      { q: "Can I just let my licence expire?", a: "No. The company stays registered, fines can build up, and the owners can have trouble with new licences or visas. A proper closure ends the obligations." },
      { q: "How long does it take to close a company?", a: "It depends on the notice period, staff, taxes and the authority. A small free zone company with no staff is quicker than a mainland company with employees and a lease." },
      { q: "Do I need an auditor to close a company?", a: "Many authorities ask for a liquidation report from a registered auditor. We coordinate one, and the auditor's fee is shown separately." },
    ],
    sources: [SRC.dereg],
  },

  "uae-banking-compliance-guide": {
    answer: { q: "What compliance does a UAE company need?", a: "Every company keeps accounting records, keeps a register of its beneficial owners, registers for corporate tax and files a return. Some businesses, such as property brokers, gold dealers, accountants and company service providers, must also follow anti-money-laundering rules and register on goAML. Economic Substance filings are no longer required." },
    sections: [
      s("table", "Which duties apply to you",
        table("Compliance duties by type of company", ["Duty", "Who", "When"],
          ["Accounting records", "Every company", "All year"],
          ["Beneficial owner register", "Mainland and most free zone companies; ADGM and DIFC have their own rules", "At setup, and again when owners change"],
          ["Corporate tax registration and return", "Every company", "Within three months of incorporation, then yearly"],
          ["VAT", "Taxable supplies above AED 375,000 in 12 months", "On reaching the limit"],
          ["goAML and AML programme", "Businesses in scope", "Before you start the activity"],
          ["Wages Protection System", "Employers registered with MOHRE", "Every month"],
          ["Economic Substance reports", "Nobody, for financial years ending after 31 December 2022", "Ended"])),
      s("ubo", "Beneficial owners",
        p("A beneficial owner is the person who ultimately owns or controls the company, normally with 25% or more. If nobody does, the senior manager is recorded. The register is filed with your licensing authority, and changes are reported within a short period, commonly given as 15 days.")),
      s("aml", "Anti-money-laundering rules",
        p("A new law, Federal Decree-Law 10 of 2025, and its 2025 regulations replaced the 2018 rules. Businesses in scope assess their risk, identify customers, check sanctions lists, train staff and report suspicious transactions on goAML. If you are not in scope, your bank will still ask you who your customers are and where the money comes from.")),
      s("bank", "What banks ask for later",
        p("Banks review accounts from time to time. Keep contracts, invoices and a short explanation for unusual payments, and tell the bank before you change owners, activity or payment pattern. Slow answers are a common reason for restrictions.")),
    ],
    faqs: [
      { q: "Do all UAE companies have to register on goAML?", a: "No. It applies to financial institutions and to listed businesses such as property brokers, dealers in precious metals and stones, accountants, lawyers and company service providers." },
      { q: "Do I still need to file an ESR report?", a: "No. The Economic Substance rules apply only to financial years from 1 January 2019 to 31 December 2022." },
      { q: "How long should I keep records?", a: "Corporate tax law asks for at least seven years after the end of the tax period. Other laws can set a different period, so seven years is a safe minimum for most companies." },
    ],
    sources: [SRC.ubo, SRC.aml, SRC.esr, SRC.pwcCt],
  },

  "uae-corporate-bank-account-guide": {
    answer: { q: "How do I open a corporate bank account in the UAE?", a: "Get the licence first, then prepare one file that explains the business, its customers, the expected payments and where the owners' money comes from. Choose a bank that accepts your activity, submit once and answer questions quickly. The bank alone decides, so nobody can guarantee approval." },
    sections: [
      s("checks", "What the bank wants to understand",
        table("What a bank asks, and what answers it", ["Question", "What shows it"],
          ["What does the company do?", "Licence, website, a one-page business summary"],
          ["Who are the customers and suppliers?", "Contracts, invoices, letters of intent"],
          ["How much money will move, and where?", "A simple 12-month forecast by country"],
          ["Where did the first money come from?", "Bank statements, salary slips, sale agreement, tax returns"],
          ["Who owns and controls it?", "Passports, ownership chart, papers of any parent company"],
          ["Is it really here?", "Lease or desk contract, Emirates ID, local phone number"])),
      s("steps", "The order of steps",
        ol("Choose the activity with the bank in mind. A vague activity raises questions.", "Get the licence, then your residence and Emirates ID if you will have them.", "Prepare the full file before you apply.", "Apply to a bank that suits the profile. Several weak applications at once do not help.", "Reply to questions the same day, with documents.")),
      s("mistakes", "Common reasons for delay",
        ul("The licence says one thing and the website says another", "No proof of where the first deposit came from", "A forecast far above anything the owners have done before", "Payments planned with countries the bank restricts", "A minimum balance the company cannot keep")),
      s("refused", "If the answer is no",
        p("Ask whether the refusal is about the activity, the documents or the bank's own policy. Banks often do not give a reason. Correct what you can, then apply to a bank with a different profile. Do not send the same file to every bank.")),
    ],
    faqs: [
      { q: "Can I open a UAE business account without residence?", a: "Some banks accept non-resident owners, often with a higher balance and more checks. Most accounts are easier once the signatory has an Emirates ID." },
      { q: "How long does it take?", a: "From days to several weeks. It depends on the bank, the activity, the owners' nationalities and residence, and how complete the file is." },
      { q: "Is there a minimum balance?", a: "Many business accounts have one, with a monthly fee if you go below it. It differs by bank and account, so we check it with you before you apply." },
    ],
  },

  "uae-visa-process-explained": {
    answer: { q: "How do I get a UAE residence visa through my company?", a: "The company first gets an establishment card. Then come the entry permit, or a change of status if you are already in the UAE, the medical test, the Emirates ID biometrics and health insurance. The residence is then issued electronically and linked to your Emirates ID. You must be in the UAE for the test and biometrics." },
    sections: [
      s("steps", "The steps in order",
        table("Residence visa steps", ["Step", "What happens", "Do you need to be in the UAE?"],
          ["1. Establishment card", "Opens the company's immigration file", "No"],
          ["2. Entry permit", "Lets you enter for residence, or change status from inside", "No, if you apply from abroad"],
          ["3. Medical test", "For applicants aged 18 and over, at an approved centre", "Yes"],
          ["4. Biometrics", "Fingerprints and photo for the Emirates ID", "Yes"],
          ["5. Health insurance", "Arranged before the residence is issued", "No"],
          ["6. Residence and Emirates ID", "Issued electronically, and the card is delivered", "Stay until your adviser confirms you can travel"])),
      s("inside", "Applying from inside the UAE",
        p(`If you are here on a visit visa, you usually change status and do not need to leave. That is why our [IFZA and Meydan prices](/pricing) are lower for people who apply from abroad: ${aed(ifza.oneAbroad!)} and not ${aed(ifza.one)} for one person with IFZA. Watch the end date of your visit, because overstay fines are charged by the day.`)),
      s("documents", "Documents", ul("Passport valid for at least six months", "Photo with a white background", "Entry stamp or current visa, if you are in the UAE", "Company licence and establishment card", "Attested degree, for some job titles")),
      s("types", "Which visa is it?",
        ul("[Investor or partner visa](/services/investor-visa): for owners named on the licence", "[Employment visa](/services/employment-visa): for staff, within the company's quota", "[Family visa](/insights/sponsor-family-uae-business-owner): for your spouse, children or parents, after your own", "[Golden Visa](/insights/uae-golden-visa-business-owners): ten years, with its own criteria")),
    ],
    faqs: [
      { q: "Is the visa still a sticker in the passport?", a: "No. Residence is issued electronically, and the Emirates ID is the everyday proof." },
      { q: "How long can I stay outside the UAE?", a: "An ordinary residence can lapse after more than six months abroad. Golden Visa holders are not held to that limit. Check your own visa type before a long trip." },
      { q: "Does a visa make me a tax resident?", a: "Not by itself. Tax residence depends on days spent here, your home and your main interests, and on the rules of any other country you are connected to." },
    ],
    sources: [SRC.medical],
  },

  "sponsor-family-uae-business-owner": {
    answer: { q: "Can a business owner sponsor family in the UAE?", a: "Yes. Once you hold your own residence, you can sponsor your spouse, unmarried daughters and sons under 25. The government portal gives a minimum income of AED 4,000 a month, or AED 3,000 with accommodation. You need a registered home, health insurance and attested marriage and birth certificates." },
    sections: [
      s("who", "Who you can sponsor",
        table("Family members and conditions", ["Family member", "Main condition"],
          ["Spouse", "Attested marriage certificate"],
          ["Daughters", "Unmarried"],
          ["Sons", "Under 25 years old"],
          ["Children with special needs", "No age limit"],
          ["Parents", "Higher income, commonly given as AED 20,000 a month in Dubai, proof that you support them, and medical insurance"])),
      s("steps", "The order of steps",
        ol("Attest the marriage and birth certificates in the country that issued them, then in the UAE. Start here, because it takes the longest.", "Get your own residence and Emirates ID.", "Register the lease for your home.", "Apply for the entry permits, or a change of status if the family is already here.", "Do the medical tests for everyone aged 18 and over, then biometrics and insurance.")),
      s("income", "How an owner proves income",
        p("An employee shows a salary certificate. An owner may be asked for other papers: the licence and share certificate, company bank statements, or a salary contract from the company. What is accepted differs by emirate, so we ask first and prepare the right set.")),
      s("timing", "Timing",
        p("Family members who enter on a residence entry permit have 60 days to complete the process. School registration can need the Emirates ID, so plan the visas before the school year.")),
    ],
    faqs: [
      { q: "Can a wife sponsor her husband and children?", a: "Yes. The rules allow a mother to sponsor family if she meets the income and housing conditions. Extra documents can be asked for." },
      { q: "What happens to family visas if I close the company?", a: "They depend on your own residence. If it is cancelled, theirs must be cancelled or moved to another sponsor." },
      { q: "Does the company pay for family visas?", a: "No, they are personal. They do not use your company's visa quota." },
    ],
    sources: [SRC.family],
  },

  "uae-golden-visa-business-owners": {
    answer: { q: "Can a business owner get a UAE Golden Visa?", a: "Yes, but not because of the licence alone. Owners usually qualify through property worth at least AED 2 million, through an approved entrepreneur project, or as skilled professionals with a degree and a high salary. The Golden Visa is long term, renewable and does not need the company as sponsor." },
    sections: [
      s("routes", "The routes compared",
        table("Golden Visa routes for owners", ["Route", "Main test", "Good to know"],
          ["Property investor", "Property worth at least AED 2 million", "Mortgaged and off-plan property are reported as accepted, with conditions"],
          ["Entrepreneur", "A project approved by an accredited incubator or a competent authority", "Commonly quoted project value from AED 500,000"],
          ["Skilled professional", "Degree, contract and a salary commonly given as AED 30,000 a month or more", "Your own company as employer gets closer checks"],
          ["Special talent, science, research", "Nomination or approval by the authority for the field", "No standard amount"]),
        p("The categories and amounts change. ICP and, in Dubai, GDRFA decide each case. We confirm the current test before you pay for anything.")),
      s("compare", "Golden Visa or investor visa",
        table("Golden Visa and ordinary investor visa", ["", "Investor visa through your company", "Golden Visa"],
          ["Length", "Short term, renewed with the company", "Ten years for most categories"],
          ["Sponsor", "Your company", "Yourself"],
          ["If the company closes", "The visa ends", "The visa can continue if you still meet its category"],
          ["Long stays abroad", "Can lapse after six months", "No six-month limit"],
          ["Main test", "Share in a licensed company", "The category's own criteria"])),
      s("sensible", "A sensible order",
        p("Many owners start with an ordinary visa, because it comes with the company and lets them open a bank account and rent a home. They apply for the Golden Visa when they buy property or the business has grown. You lose nothing by doing it in this order.")),
    ],
    faqs: [
      { q: "Does opening a company give me a Golden Visa?", a: "No. It can give you an ordinary investor or partner visa. The Golden Visa has separate criteria." },
      { q: "Can I include my family?", a: "Yes. Golden Visa holders can sponsor their spouse and children, and the family visas follow the length of the main one." },
      { q: "Can Soft Bridge guarantee a Golden Visa?", a: "No. The authority decides. We check whether you have a realistic route and prepare the file." },
    ],
    sources: [SRC.golden],
  },

  "why-european-founders-move-business-to-uae": {
    answer: { q: "Will I pay less tax if I move my business from Europe to the UAE?", a: "Possibly, but the licence alone does not do it. UAE corporate tax is 9% above AED 375,000 of taxable income, and there is no personal income tax. If you still live in Europe, or run the company from there, your home country can continue to tax you and the company." },
    sections: [
      s("rates", "Corporate tax rates",
        table("Main corporate tax rates", ["Country", "Rate on company profit"],
          ["Germany", "About 30%, including trade tax, depending on the city"],
          ["France", "25%"],
          ["Netherlands", "19% on the first €200,000, then 25.8%"],
          ["United Kingdom", "19% to 25%, depending on profit"],
          ["Sweden", "20.6%"],
          ["UAE", "0% up to AED 375,000, then 9%"]),
        p("These are headline rates. Dividend and personal taxes, social contributions and allowances change the real result, so compare your own numbers.")),
      s("zero", "Is the UAE rate 0% in a free zone?",
        p("Only for qualifying income. Consulting, agency and software work for European clients is generally not on the list, so the normal rules apply. A small company may use Small Business Relief until the end of 2029. The details are in [corporate tax for free zone companies](/insights/uae-corporate-tax-free-zone-companies).")),
      s("home", "Why your own residence matters more",
        ul("Where you live: if you stay tax resident at home, you usually pay tax there on dividends and salary.", "Where the company is managed: decisions taken in Berlin or Paris can make a UAE company taxable there.", "Controlled foreign company rules: these can tax a foreign company's profit in the hands of an owner at home.", "Exit tax: some countries tax the value of your shares when you leave.")),
      s("steps", "A safe order",
        ol("Speak to a tax adviser in your home country first.", "Decide whether you will really move, and when.", "Set up the company and your UAE residence.", "Move the management of the company with you: meetings, contracts and bank access.", "Keep records of your days, your home and your decisions.", "Apply for a UAE tax residency certificate when you meet the conditions.")),
    ],
    faqs: [
      { q: "Is it legal for a European to own a UAE company?", a: "Yes. You must report it at home where your country asks for it, and pay any tax due there." },
      { q: "How many days must I spend in the UAE?", a: "UAE rules treat a person as tax resident after 183 days in a 12-month period, or after 90 days with a residence permit and a home or work here. Your home country applies its own test as well." },
      { q: "Does Soft Bridge give tax advice for Germany or France?", a: "No. We handle the UAE side. For your home country you need a licensed adviser there, and we can work alongside them." },
    ],
    sources: [SRC.pwcCt, SRC.qualifying, SRC.sbr],
  },

  "us-llc-for-non-residents": {
    answer: { q: "Can a non-resident open a US LLC?", a: `Yes. Most states do not restrict who owns an LLC, and you do not need to visit the United States. You choose a state, appoint a registered agent, file the formation document, then apply for an EIN and a bank account. With Soft Bridge this costs ${US} in Wyoming or Delaware for the first year.` },
    sections: [
      s("steps", "The steps, in order",
        ol("Choose the state. With no US office, staff or stock you are free to choose. See [Wyoming or Delaware](/insights/wyoming-or-delaware-llc-non-residents).", "Choose a name and a registered agent. The agent has an address in that state and receives official papers.", "File the articles of organization with the state.", "Sign an operating agreement that records who owns what.", "Apply for the EIN, the federal tax number.", "Apply for a bank or payment account.")),
      s("time", "How long it takes",
        p("We file your LLC within one working day of having your payment and papers. We send the bank application within one working day of your company papers. The EIN usually takes about two weeks with us."),
        p("The IRS publishes about four business days by fax and four weeks by post for applicants in the United States. It gives no time for applicants abroad.")),
      s("ein", "Getting an EIN without a Social Security number",
        p("The online form needs a US taxpayer number and a main place of business in the United States. If your business is abroad, you apply with Form SS-4 by phone, fax or post. The EIN itself is free. You pay us for preparing and following the application, which is part of the package.")),
      s("documents", "What you send",
        ul("Passport copy of every owner", "Proof of home address", "Two or three company names", "A short description of the business and its customers", "Each owner's share")),
      s("tax", "Tax: what a foreign owner must know",
        p("A US LLC is not automatically tax free. The IRS normally ignores a one-owner LLC as a separate taxpayer and treats one with several owners as a partnership. What you owe depends on where the work is done and your connection to the United States."),
        h3("Form 5472"),
        p("If one foreign person or company owns the whole LLC, it files Form 5472 with a short Form 1120 for each year with reportable transactions between the LLC and its owner. Money you put in when you form the company counts. The penalty for not filing is $25,000."),
        h3("Ownership reports"),
        p("Companies formed in the United States no longer report their owners to FinCEN.")),
      s("bank", "The bank account",
        p("No one can promise it. Each bank or payment company checks the owners, the business and the countries involved. A clear business description, a working website and matching documents help. We prepare the file and help you apply.")),
    ],
    faqs: [
      { q: "Do I need a US address?", a: "You need a registered agent with an address in your state. That is included in our package for the first year. A bank can ask for more." },
      { q: "Does a US LLC give me a visa?", a: "No. Owning an LLC gives no right to live or work in the United States." },
      { q: "Can one person own an LLC?", a: "Yes. Most states allow an LLC with a single owner." },
    ],
    sources: official("sba", "ein", "llc", "f5472", "boi"),
  },

  "wyoming-or-delaware-llc-non-residents": {
    answer: { q: "Is Wyoming or Delaware better for a non-resident LLC?", a: `Choose Wyoming if you run a small online or service business from abroad and want simple yearly upkeep. Choose Delaware if you plan to raise money from US investors, who often know its law. If you will have an office, staff or stock in another state, start in that state instead.` },
    sections: [
      s("table", "Side by side",
        table("Wyoming and Delaware LLC compared", ["", "Wyoming", "Delaware"],
          ["Our price, first year", US, US],
          ["Often fits", "Online shops, software and services run from abroad", "Companies that plan to raise US investment"],
          ["Registered agent", "Required, in Wyoming", "Required, in Delaware"],
          ["Every year", "Annual report, with a tax based on assets in Wyoming and a minimum", "LLC tax due by 1 June, no annual report"],
          ["Federal rules", "The same", "The same"])),
      s("same", "What the state does not change",
        p("The EIN, federal tax and Form 5472 are the same in both states. So is the bank's decision. The state mostly changes your yearly filing and which law governs the company.")),
      s("neither", "When neither is right",
        p("If you open a shop, hire staff or keep stock in Texas, for example, an LLC from Wyoming would normally have to register in Texas as well. You then pay two states. In that case we quote the state where you work.")),
      s("investors", "A note on investors",
        p("Some US investors ask for a corporation, not an LLC. If you expect to raise money soon, tell us before we file, because changing later costs time.")),
    ],
    faqs: [
      { q: "Is Wyoming tax free?", a: "Do not plan on that. Federal rules apply in every state, Wyoming charges a yearly report tax, and your home country can tax you too." },
      { q: "Can I move my LLC to another state later?", a: "Sometimes, but it takes filings in both states. Choose carefully at the start." },
      { q: "Which one do banks prefer?", a: "Banks look mainly at the owners and the business. We know of no rule that favours one of the two." },
    ],
    sources: official("wyo", "de", "sba", "f5472"),
  },

  "uk-limited-company-non-residents": {
    answer: { q: "Can a non-resident register a UK limited company?", a: `Yes. Directors do not have to live in the UK, and one person can be the only director and shareholder. The company needs a registered office address in the UK, and every director must verify their identity. With Soft Bridge it takes about one week and costs ${UK} for the first year.` },
    sections: [
      s("need", "What you need",
        ul("One director who is at least 16 years old", "One shareholder, who can be the same person", "A registered office: a real UK address, not a PO box", "A company name that is available", "An activity code (SIC)", "Identity verification for directors and for people with more than 25% of the shares or votes")),
      s("identity", "Identity verification",
        p("This became a legal requirement on 18 November 2025. You verify online with GOV.UK One Login, or through an agent authorised by Companies House. You then receive a personal code, which belongs to you and is used in the company's filings. Do this first, because we cannot file without it.")),
      s("time", "How long it takes",
        p("Plan about one week with us, from your papers to the certificate. Companies House registers most online applications within 24 hours of filing. The rest of the week goes to documents and identity verification.")),
      s("after", "Dates after registration",
        table("What is due, and when", ["Task", "When"],
          ["Confirmation statement", "At least once every 12 months"],
          ["First accounts to Companies House", "Within 21 months of registration"],
          ["Later accounts", "Nine months after the financial year ends"],
          ["Corporation Tax payment", "Nine months and one day after the accounting period ends"],
          ["Company tax return", "12 months after the accounting period ends"],
          ["VAT registration", "When taxable turnover goes over £90,000 in 12 months"]),
        p("Corporation Tax is 19% on profits up to £50,000 and 25% over £250,000, with relief between the two. If your business is based outside the UK, VAT can apply earlier.")),
      s("bank", "The bank account",
        p("The bank or payment company decides, and it looks closely at owners who live abroad. We prepare the file and help you apply.")),
    ],
    faqs: [
      { q: "Is my name public?", a: "Yes. Directors' names and some details are on the public register." },
      { q: "Can I use my home address abroad?", a: "Not as the registered office. That must be a UK address, and it is included in our package for the first year." },
      { q: "Does a UK company give me a visa?", a: "No. Owning or directing a UK company gives no right to live or work in the UK." },
    ],
    sources: official("form", "idv", "cs", "accounts", "ct", "vat"),
  },

  "us-llc-or-uk-ltd-or-uae-company": {
    answer: { q: "Should I open a US LLC, a UK Ltd or a UAE company?", a: "Choose a US LLC if your customers or platforms are American. Choose a UK limited company if you sell to British customers or want a company anyone can look up. Choose a UAE company if you want to live in the UAE, because it is the only one of the three that can come with a residence visa." },
    sections: [
      s("table", "The three compared",
        table("US LLC, UK limited company and UAE company", ["", "US LLC", "UK limited company", "UAE company"],
          ["Our price", `${US}, first year`, `${UK}, first year`, `From ${aed(nuv.licence!)}, licence only`],
          ["Time with us", "1 working day, then about 2 weeks for the EIN", "About 1 week", "Depends on the authority"],
          ["Residence visa", "No", "No", "Yes, with a visa package"],
          ["Yearly filings", "State report and federal forms", "Confirmation statement, accounts, tax return", "Licence renewal and tax filings"],
          ["Company profit tax", "Depends on the owners and the work", "19% to 25%", "0% up to AED 375,000, then 9%"])),
      s("customers", "Start with your customers",
        ul("Mostly American: [US LLC](/usa-company-formation)", "Mostly British: [UK limited company](/uk-company-formation)", "In the UAE or the Gulf, or you want to live here: [UAE company](/insights/uae-mainland-vs-free-zone)")),
      s("home", "Your own country still counts",
        p("Where you live and where you do the work can create tax at home, whichever company you choose. Speak to a tax adviser in your country before you decide.")),
      s("two", "Do you need two companies?",
        p("Usually not at the start. Two companies mean two sets of filings and two banks. Begin with the one your customers need, and add another when there is a clear reason.")),
    ],
    faqs: [
      { q: "Which is the fastest?", a: "With us, a US LLC: we file within one working day of having your payment and papers. A UK company takes about one week." },
      { q: "Which is best for Stripe or PayPal?", a: "Each payment company sets its own rules on countries and owners, and decides for itself. No company type guarantees approval." },
      { q: "Can I own one from the UAE?", a: "Yes. You can live in the UAE and own a US LLC or a UK limited company. Tell your accountant, because it can affect your UAE tax position." },
    ],
    sources: [...official("llc", "ct", "cs"), SRC.pwcCt],
  },
};
