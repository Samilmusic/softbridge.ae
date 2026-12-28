import { createFileRoute } from "@tanstack/react-router";
import { PageShell, FaqList, breadcrumbJsonLd, faqJsonLd, seo } from "@/components/platform/ui";
import { CompareCountries, CountryHero, Lines, PackageDetail, QuoteBand, SourceList, Src, Two, countryServiceJsonLd } from "@/components/global/CountryPage";
import { Journey } from "@/components/global/Journey";
import { PATH } from "@/data/global";

const FAQS = [
  { q: "Which states does the $699 price cover?", a: "Wyoming and Delaware. State filing fees differ, so an LLC in any other state is quoted separately. You get that price in writing before you pay." },
  { q: "Can I own a US LLC if I live outside the United States?", a: "Yes, in most cases. A US LLC does not need an owner who is a US citizen or resident, and the formation can be done without travelling. Sanctions rules and bank policies can limit some countries and people, so we check your case first." },
  { q: "Is a US LLC tax free?", a: "No. What you owe depends on where the work is done, who owns the company, where your customers are and where you live. Even an LLC with no US tax to pay can have forms to file every year." },
  { q: "Do I have to report the owners to FinCEN?", a: "Not for a company formed in the United States. FinCEN has removed beneficial ownership reporting for companies formed in the US and for US persons. Companies formed abroad and registered to do business in a US state can still have to report." },
  { q: "Will I get a US bank account?", a: "We prepare the application and help you with it, but we cannot promise the result. Each bank or payment company checks the owners, the business and the countries involved, and makes its own decision." },
  { q: "Will Stripe accept my company?", a: "Stripe decides that itself. A US LLC, an EIN and a bank account are commonly asked for, but having them does not guarantee approval." },
  { q: "Does a US company give me a visa?", a: "No. Owning an LLC gives no right to live or work in the United States." },
  { q: "What do I pay in the second year?", a: "The $699 price covers the first year only. After that you pay for the registered agent and the yearly report or tax of your state, plus any tax filings you need. We send you those costs in writing." },
];

export const Route = createFileRoute("/usa-company-formation")({
  head: () => {
    const h = seo({ title: "US LLC formation for non-residents, $699 | Soft Bridge", description: "Start your American business from abroad: US LLC formation, federal EIN application and bank account assistance for $699 in Wyoming or Delaware, first year included.", path: PATH.usa, extraScripts: [breadcrumbJsonLd([{ name: "USA company formation", path: PATH.usa }]), countryServiceJsonLd("usa", "US LLC formation"), faqJsonLd(FAQS)] });
    return { ...h, meta: [...h.meta, { property: "og:image", content: "https://softbridge.ae/media/global/us-bridge-mid.webp" }, { name: "twitter:image", content: "https://softbridge.ae/media/global/us-bridge-mid.webp" }] };
  },
  component: Page,
});

function Page() {
  return (
    <PageShell home>
      <CountryHero country="usa" title="Start your American business" lead="A US company in your name, set up while you stay where you are. For online sellers, software companies, agencies and anyone with American customers." img="us-bridge" alt="Lower Manhattan seen from the Brooklyn Bridge at sunset" position="62% 50%" points={["US LLC formation", "Federal EIN application", "Business bank account opening assistance"]} />
      <Journey country="usa" title="Plan your US company" lead="Describe the business in your own words. You see the state, the steps and what still has to be confirmed." />
      <PackageDetail country="usa" />

      <Lines title="Why entrepreneurs choose a US LLC" items={[
        { t: "Invoice clients worldwide", d: "Send invoices from a US company, in dollars, to clients who prefer an American supplier." },
        { t: "Sell online", d: "Many marketplaces and payment companies accept US companies. Each one still checks you and decides for itself." },
        { t: "Run software or an agency", d: "Sign contracts, hold subscriptions and work with American customers through one company." },
        { t: "Protect what you own", d: "The company is separate from you. Its debts are normally its own, as long as you keep its money and papers separate from yours." },
        { t: "Own it your way", d: "One owner or several, people or companies. An operating agreement records who owns what." },
        { t: "Form it from abroad", d: "Most non-residents can form an LLC without visiting the United States." },
      ]} />

      <section id="states" className="scroll-mt-24 pb-16 lg:pb-24"><div className="sb-container"><div className="sb-panel p-6 sm:p-9 lg:p-14">
        <h2 className="sb-h2">Which state?</h2>
        <p className="mt-4 max-w-[44em] text-[18px] leading-relaxed text-[#434B62]">An LLC is formed in one state, under that state's rules. If you have an office, staff or stock in a state, start there. If you have none, you can choose.</p>
        <table className="gb-table mt-8">
          <thead><tr><td /><th scope="col">Wyoming</th><th scope="col">Delaware</th><th scope="col">The state you work in</th></tr></thead>
          <tbody>
            <tr><th scope="row">Often fits</th><td data-label="Wyoming">Owners abroad with no US office, staff or stock</td><td data-label="Delaware">Companies planning to raise US investment</td><td data-label="Your state">Shops, warehouses, offices and local services</td></tr>
            <tr><th scope="row">Our price</th><td data-label="Wyoming">$699, first year</td><td data-label="Delaware">$699, first year</td><td data-label="Your state">Quoted separately in writing</td></tr>
            <tr><th scope="row">Registered agent</th><td data-label="Wyoming">Required, with a physical Wyoming address</td><td data-label="Delaware">Required, in Delaware</td><td data-label="Your state">Required in that state</td></tr>
            <tr><th scope="row">Every year</th><td data-label="Wyoming">Annual report, due on the first day of the month you formed. The tax is based on assets in Wyoming, with a minimum</td><td data-label="Delaware">Yearly LLC tax due by 1 June. No annual report for LLCs</td><td data-label="Your state">Set by the state. Some charge more than others</td></tr>
            <tr><th scope="row">Official page</th><td data-label="Wyoming"><Src id="wyo">Secretary of State</Src></td><td data-label="Delaware"><Src id="de">Division of Corporations</Src></td><td data-label="Your state"><Src id="sba">SBA guide</Src></td></tr>
          </tbody>
        </table>
      </div></div></section>

      <Lines id="timeline" title="How long it takes" lead="We only give times that an authority publishes. The rest depends on the state, the bank and how fast papers arrive." items={[
        { t: "Your quotation", d: "Within one working day after we have your answers." },
        { t: "State registration", d: "Each state sets its own processing time. We tell you the current one for your state before you pay." },
        { t: "EIN from the IRS", d: <>A company whose main place of business is outside the US cannot use the online form. It applies by phone, fax or post. The IRS gives about four business days by fax and four weeks by post for applicants in the US, and publishes no time for applicants abroad. <Src id="ein">IRS</Src></> },
        { t: "Bank account", d: "No fixed time. The bank or payment company reviews your file and may ask for more." },
      ]} />

      <Two left={{ title: "Who it suits", items: ["Adults who can prove their identity and address", "Owners living in the US or abroad", "Single owners, partners and companies as owners", "Legal activities. Regulated work needs its own licence first", "Not available where sanctions rules prevent it. We check this at the start"] }}
        right={{ title: "What we ask you for", items: ["Passport copy of each owner", "Proof of home address", "Two or three company names", "A short description of the business and its customers", "Each owner's share", "For an owner that is a company: its registration papers"] }} />

      <Lines id="tax" title="Tax and yearly filings" lead="A US LLC is not automatically tax free, and small companies have duties too. This is the short version." items={[
        { t: "Federal tax", d: <>The IRS normally ignores a one-owner LLC as a separate taxpayer and treats one with several owners as a partnership. An LLC can also choose to be taxed as a corporation. What you owe depends on your income and your connection to the US. <Src id="llc">IRS</Src></> },
        { t: "Form 5472 with Form 1120", d: <>If one foreign person or company owns the whole LLC, it must file Form 5472 with a short "pro forma" Form 1120 for each year with reportable transactions between the LLC and its owner or related parties. Missing or incomplete forms can bring a $25,000 penalty. <Src id="f5472">IRS</Src></> },
        { t: "State tax", d: <>States set their own rules on income tax, sales tax and yearly fees. <Src id="sba">SBA</Src> Stock, staff or high sales in a state can create duties there.</> },
        { t: "Ownership reports (BOI)", d: <>Companies formed in the US are exempt from reporting their owners to FinCEN, and so are US persons. Companies formed abroad that register in a US state can still have to report. <Src id="boi">FinCEN</Src></> },
      ]}><p className="mt-4 text-[16px] leading-relaxed text-muted-foreground">We tell you which of these apply. Tax returns are prepared by a US tax professional and quoted separately.</p></Lines>

      <CompareCountries here="usa" />
      <QuoteBand country="usa" title="Start your American company" />
      <section className="py-16 lg:py-24"><div className="sb-container grid gap-8 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16"><h2 className="sb-h2">Questions about US companies</h2><FaqList items={FAQS} /></div></section>
      <SourceList ids={["sba", "wyo", "de", "ein", "llc", "f5472", "boi"]} />
    </PageShell>
  );
}
