// United States and United Kingdom company formation: prices, package contents, official rules and their sources.
// Prices and inclusions were confirmed by the owner on 28 December 2026: all-inclusive (government fees, registered
// agent or address, banking support) for the FIRST YEAR only. Never add an inclusion, fee or delivery time that is not
// confirmed by the owner or published by the authority. Dollars, pounds and dirhams are never converted into each other.
export type CountryId = "usa" | "uk";
/** Every country with its own guided setup. Singapore has no confirmed price, so it is not a CountryId: nothing that charges a card accepts it. */
export type TripId = CountryId | "singapore";
export interface Source { label: string; href: string; /** Date a person or Claude last read the page itself. */ checked?: string }

export const PATH: Record<TripId, string> = { usa: "/usa-company-formation", uk: "/uk-company-formation", singapore: "/singapore-company-formation" };
export const PRICE: Record<CountryId, { amount: number; currency: "USD" | "GBP"; text: string }> = {
  usa: { amount: 699, currency: "USD", text: "$699" },
  uk: { amount: 799, currency: "GBP", text: "£799" },
};

/** The owner confirmed on 28 December 2026 that the US price covers these states only. Filing fees differ, so others are quoted. */
export const US_COVERED = ["Wyoming", "Delaware"];

/** The day each dated page was opened and compared with our wording. Undated pages could not be opened. */
const READ = "28 December 2026";
export const SOURCES = {
  sba: { label: "SBA: register your business", href: "https://www.sba.gov/business-guide/launch-your-business/register-your-business", checked: READ },
  wyo: { label: "Wyoming Secretary of State: business questions", href: "https://sos.wyo.gov/FAQs.aspx?root=BUS" },
  de: { label: "Delaware Division of Corporations: questions", href: "https://corp.delaware.gov/faqs/" },
  ein: { label: "IRS: employer identification number", href: "https://www.irs.gov/businesses/employer-identification-number", checked: READ },
  llc: { label: "IRS: limited liability company", href: "https://www.irs.gov/businesses/small-businesses-self-employed/limited-liability-company-llc", checked: READ },
  f5472: { label: "IRS: instructions for Form 5472", href: "https://www.irs.gov/instructions/i5472", checked: READ },
  ss4: { label: "IRS: instructions for Form SS-4", href: "https://www.irs.gov/instructions/iss4", checked: READ },
  treaties: { label: "IRS: income tax treaties", href: "https://www.irs.gov/businesses/international-businesses/united-states-income-tax-treaties-a-to-z", checked: READ },
  detax: { label: "Delaware Division of Corporations: yearly LLC tax", href: "https://corp.delaware.gov/alt-entitytaxinstructions" },
  boi: { label: "FinCEN: beneficial ownership information", href: "https://www.fincen.gov/boi", checked: READ },
  form: { label: "GOV.UK: set up a private limited company", href: "https://www.gov.uk/limited-company-formation", checked: READ },
  idv: { label: "GOV.UK: verify your identity for Companies House", href: "https://www.gov.uk/guidance/verifying-your-identity-for-companies-house", checked: READ },
  ct: { label: "GOV.UK: Corporation Tax rates", href: "https://www.gov.uk/government/publications/rates-and-allowances-corporation-tax/rates-and-allowances-corporation-tax", checked: READ },
  ctreg: { label: "GOV.UK: Corporation Tax", href: "https://www.gov.uk/corporation-tax", checked: READ },
  accounts: { label: "GOV.UK: accounts and tax returns", href: "https://www.gov.uk/prepare-file-annual-accounts-for-limited-company", checked: READ },
  cs: { label: "GOV.UK: confirmation statement", href: "https://www.gov.uk/running-a-limited-company/confirmation-statement", checked: READ },
  chfees: { label: "GOV.UK: Companies House fees", href: "https://www.gov.uk/government/publications/companies-house-fees/companies-house-fees", checked: READ },
  uktreaty: { label: "GOV.UK: tax treaties between the UK and the UAE", href: "https://www.gov.uk/government/publications/united-arab-emirates-tax-treaties", checked: READ },
  vat: { label: "GOV.UK: when to register for VAT", href: "https://www.gov.uk/register-for-vat", checked: READ },
  sic: { label: "GOV.UK: SIC codes", href: "https://www.gov.uk/government/publications/standard-industrial-classification-of-economic-activities-sic", checked: READ },
  acrareq: { label: "ACRA: requirements and rules for foreigners", href: "https://www.acra.gov.sg/register/business/requirements-eligibility/", checked: READ },
  acradir: { label: "ACRA: directors and company secretary", href: "https://www.acra.gov.sg/register/business/registering-different-business-structures/local-company/appointing-company-directors-other-key-officers/", checked: READ },
  acracap: { label: "ACRA: share capital", href: "https://www.acra.gov.sg/register/business/registering-different-business-structures/local-company/deciding-on-share-capital-share-types/", checked: READ },
  acrabiz: { label: "ACRA: registering a local company", href: "https://www.acra.gov.sg/register/business/registering-different-business-structures/local-company/registering-via-bizfile/", checked: READ },
  acrafee: { label: "ACRA: company fees", href: "https://www.acra.gov.sg/manage/companies/service-transaction-fees/", checked: READ },
  acraar: { label: "ACRA: annual return deadlines", href: "https://www.acra.gov.sg/manage/companies/legal-requirements-common-offences/filing-annual-returns-companies/deadline-requirements/", checked: READ },
  irasrate: { label: "IRAS: corporate tax rate and exemptions", href: "https://www.iras.gov.sg/taxes/corporate-income-tax/basics-of-corporate-income-tax/corporate-income-tax-rate-rebates-and-tax-exemption-schemes", checked: READ },
  irasres: { label: "IRAS: tax residency of a company", href: "https://www.iras.gov.sg/taxes/corporate-income-tax/basics-of-corporate-income-tax/tax-residency-of-a-company-certificate-of-residence", checked: READ },
  irasfile: { label: "IRAS: corporate tax returns", href: "https://www.iras.gov.sg/taxes/corporate-income-tax/basics-of-corporate-income-tax/basic-guide-to-corporate-income-tax-for-companies", checked: READ },
  iraseci: { label: "IRAS: estimated chargeable income", href: "https://www.iras.gov.sg/taxes/corporate-income-tax/estimated-chargeable-income-(eci)-filing", checked: READ },
  irasgst: { label: "IRAS: who registers for GST", href: "https://www.iras.gov.sg/taxes/goods-services-tax-(gst)/gst-registration-deregistration/do-i-need-to-register-for-gst", checked: READ },
  irasgstrate: { label: "IRAS: current GST rate", href: "https://www.iras.gov.sg/taxes/goods-services-tax-(gst)/basics-of-gst/current-gst-rates", checked: READ },
  mom: { label: "MOM: Employment Pass eligibility", href: "https://www.mom.gov.sg/passes-and-permits/employment-pass/eligibility", checked: READ },
  det: { label: "Dubai Department of Economy and Tourism: business licensing", href: "https://www.dubaidet.gov.ae/en/licences-and-permits/business-licensing" },
  uaeown: { label: "U.ae: foreign ownership of companies", href: "https://u.ae/en/information-and-services/business/Doing-business/doing-business-on-the-mainland/full-foreign-ownership-of-commercial-companies", checked: READ },
  uaevisa: { label: "U.ae: residence visa", href: "https://u.ae/en/information-and-services/visa-and-emirates-id/Visa-information/general-provisions-for-the-residence-visa", checked: READ },
  uaetax: { label: "U.ae: corporate tax", href: "https://u.ae/en/information-and-services/finance-and-investment/taxation/corporate-tax", checked: READ },
} satisfies Record<string, Source>;
export type SourceId = keyof typeof SOURCES;

export interface Included { t: string; d: string }
export const PACKAGE: Record<CountryId, { name: string; items: Included[]; later: string[]; apart: string[] }> = {
  usa: {
    name: "US LLC package",
    items: [
      { t: "US LLC formation", d: "We prepare and file the formation document with the state." },
      { t: "State filing fee", d: "Paid for you, inside the price, for an LLC in Wyoming or Delaware. Other states are quoted separately." },
      { t: "Registered agent", d: "The address in the state that every LLC must have. First year." },
      { t: "Federal EIN application", d: "We prepare Form SS-4 and apply to the IRS." },
      { t: "Bank account opening assistance", d: "We prepare your file and help you apply. The bank decides." },
    ],
    later: ["Registered agent renewal", "The state's yearly report or tax"],
    apart: ["An LLC in any other state", "US tax returns and Form 5472", "Bookkeeping", "Sales tax registration", "Licences for regulated work"],
  },
  uk: {
    name: "Full Company Formation Package",
    items: [
      { t: "UK limited company registration", d: "We prepare and file your application with Companies House." },
      { t: "Companies House fee", d: "Paid for you, inside the price." },
      { t: "Registered office address", d: "The UK address every company must have. First year." },
      { t: "SIC activity code and share structure", d: "Chosen with you and entered in the application." },
      { t: "UK banking support", d: "We prepare your file and help you apply. The provider decides." },
    ],
    later: ["Registered office renewal", "The yearly confirmation statement fee"],
    apart: ["Annual accounts and Corporation Tax returns", "Bookkeeping and payroll", "VAT registration and returns", "Licences for regulated work"],
  },
};

/** Our own working times, given by the owner on 28 December 2026. The clock starts when we have the payment and the papers. */
export const DELIVERY: Record<CountryId, { time: string; t: string; d: string }[]> = {
  usa: [
    { time: "1 working day", t: "US LLC", d: "We file your company with Wyoming or Delaware. The day starts once we have your payment and papers." },
    { time: "1 working day", t: "Bank application", d: "We send your application within one working day of your company papers. If the bank asks for the EIN first, we send it when the EIN arrives. The bank decides." },
    { time: "About 2 weeks", t: "EIN", d: "The federal tax number. This is our usual time. The IRS issues it and publishes no time for owners abroad." },
  ],
  uk: [
    { time: "About 1 week", t: "UK limited company", d: "From your papers to your certificate, with identity verification. Companies House registers most online applications within 24 hours of filing." },
    { time: "By post", t: "Tax reference (UTR)", d: "HMRC sends it to the registered office. If it has not come 15 working days after registration, we help you request it online." },
    { time: "Provider decides", t: "Bank account", d: "We prepare your file and help you apply. The bank or payment company sets its own review time." },
  ],
};
/** What happens after somebody orders. */
export const NEXT_STEPS: Record<CountryId, { t: string; d: string }[]> = {
  usa: [
    { t: "Send your papers", d: "A consultant asks for your passport copy, proof of address and company names." },
    { t: "We file your LLC", d: "One working day after we have everything." },
    { t: "Bank and EIN", d: "We apply for both. The EIN usually takes about two weeks." },
  ],
  uk: [
    { t: "Send your papers", d: "A consultant asks for your passport copy, proof of address and company name, and helps you verify your identity." },
    { t: "We register your company", d: "Usually about one week in total." },
    { t: "Bank and tax", d: "You receive your certificate, and we help with the bank application." },
  ],
};

/** Codes from the condensed SIC list that Companies House accepts. Always a suggestion until a consultant confirms it. */
export type KindId = "software" | "agency" | "consulting" | "ecommerce" | "trade" | "design" | "content" | "education" | "travel" | "restaurant" | "shop" | "beauty" | "property" | "construction" | "health" | "transport" | "finance";
export const SIC: Partial<Record<KindId, [code: string, name: string]>> = {
  software: ["62012", "Business and domestic software development"],
  agency: ["73110", "Advertising agencies"],
  consulting: ["70229", "Management consultancy activities other than financial management"],
  ecommerce: ["47910", "Retail sale via mail order houses or via Internet"],
  trade: ["46900", "Non-specialised wholesale trade"],
  design: ["74100", "Specialised design activities"],
  restaurant: ["56101", "Licensed restaurants"],
  beauty: ["96020", "Hairdressing and other beauty treatment"],
  construction: ["41202", "Construction of domestic buildings"],
};

export const US_STATES = "Alabama,Alaska,Arizona,Arkansas,California,Colorado,Connecticut,Delaware,Florida,Georgia,Hawaii,Idaho,Illinois,Indiana,Iowa,Kansas,Kentucky,Louisiana,Maine,Maryland,Massachusetts,Michigan,Minnesota,Mississippi,Missouri,Montana,Nebraska,Nevada,New Hampshire,New Jersey,New Mexico,New York,North Carolina,North Dakota,Ohio,Oklahoma,Oregon,Pennsylvania,Rhode Island,South Carolina,South Dakota,Tennessee,Texas,Utah,Vermont,Virginia,Washington,West Virginia,Wisconsin,Wyoming".split(",");
export const COUNTRIES = "Afghanistan,Albania,Algeria,Argentina,Armenia,Australia,Austria,Azerbaijan,Bahrain,Bangladesh,Belarus,Belgium,Bosnia and Herzegovina,Brazil,Bulgaria,Cambodia,Cameroon,Canada,Chile,China,Colombia,Croatia,Cuba,Cyprus,Czech Republic,Denmark,Egypt,Estonia,Ethiopia,Finland,France,Georgia,Germany,Ghana,Greece,Hong Kong,Hungary,Iceland,India,Indonesia,Iran,Iraq,Ireland,Israel,Italy,Japan,Jordan,Kazakhstan,Kenya,Kuwait,Kyrgyzstan,Latvia,Lebanon,Libya,Lithuania,Luxembourg,Malaysia,Malta,Mauritius,Mexico,Morocco,Myanmar,Nepal,Netherlands,New Zealand,Nigeria,North Korea,Norway,Oman,Pakistan,Palestine,Peru,Philippines,Poland,Portugal,Qatar,Romania,Russia,Rwanda,Saudi Arabia,Senegal,Serbia,Singapore,Slovakia,Slovenia,South Africa,South Korea,Spain,Sri Lanka,Sudan,Sweden,Switzerland,Syria,Tajikistan,Tanzania,Thailand,Tunisia,Turkey,Turkmenistan,Uganda,Ukraine,United Arab Emirates,United Kingdom,United States,Uruguay,Uzbekistan,Venezuela,Vietnam,Yemen,Zambia,Zimbabwe".split(",");
