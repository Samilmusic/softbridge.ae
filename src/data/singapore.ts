// Singapore company formation: what the official pages say and the three services we propose.
// There is no price here on purpose. The owner has not yet approved the local provider or our prices (28 December 2026), so
// every service is quoted in writing and nothing on the site can take a payment for Singapore. Only ACRA's own fees are named.
// Never add a delivery time of ours, a provider's name or a price before the owner confirms it.

/** ACRA's fees for a new company: 15 for the name and 300 for the registration. */
export const ACRA_FEE = "SGD 315";
export const ACRA_RETURN_FEE = "SGD 60";
export const SG_QUOTE = "Written quote";

export type SgServiceId = "formation" | "year" | "relocation";
export interface SgService { id: SgServiceId; name: string; fit: string; items: string[]; note: string }
export const SG_SERVICES: SgService[] = [
  {
    id: "formation", name: "Formation", fit: "You want the company registered and will arrange the rest later.",
    items: ["Company name reservation", "Registration with ACRA", "Company constitution", "Corporate documents", "Registered office address", "Company secretary", "Resident director support for 3 months"],
    note: "The company needs a resident director for as long as it exists. We agree with you who takes over after month 3.",
  },
  {
    id: "year", name: "Full-year business setup", fit: "You will run the company from the UAE or the Gulf and want the first year covered.",
    items: ["Everything needed to register the company", "Resident director for 12 months", "Company secretary for 12 months", "Registered office address for 12 months", "Annual statutory filings", "Financial statements", "Tax and accounting support, within the limits written in your quotation"],
    note: "Your quotation states how many transactions are covered, and what GST work and renewal cost.",
  },
  {
    id: "relocation", name: "Formation and relocation", fit: "You or a colleague plan to move to Singapore and work for the company.",
    items: ["Everything needed to register the company", "Resident director support for 6 months", "Employment Pass eligibility assessment", "Help with the Employment Pass application"],
    note: "If the pass takes longer than 6 months or is refused, you need further director cover. We quote that separately.",
  },
];

/** The road from the first answers to a running company. */
export const SG_ROAD: { t: string; d: string }[] = [
  { t: "Eligibility review", d: "A consultant checks your activity, owners and countries, and whether another authority has to approve the work." },
  { t: "Written quotation", d: "You see every service, official fee and renewal in Singapore dollars, and which registered provider will file for you." },
  { t: "Identity and address checks", d: "Each owner and director shows a passport and proof of address through a secure link." },
  { t: "Documents and signatures", d: "You receive the constitution and appointment papers and sign them electronically." },
  { t: "ACRA registration", d: "The provider files your company. ACRA issues its registration number, called the UEN." },
  { t: "Bank application", d: "We prepare the file and help you apply. The bank makes its own decision." },
  { t: "Yearly compliance", d: "Accounts, annual return and tax returns, with the dates written down for you." },
];
