import { createFileRoute } from "@tanstack/react-router";
import { PageShell, FaqList, breadcrumbJsonLd, faqJsonLd, seo } from "@/components/platform/ui";
import { CompareCountries, CountryHero, Guides, Lines, PackageDetail, QuoteBand, SourceList, Src, Two, When, countryServiceJsonLd } from "@/components/global/CountryPage";
import { Journey } from "@/components/global/Journey";
import { PATH } from "@/data/global";
import { cardPayments } from "@/lib/pay.functions";

const FAQS = [
  { q: "Which states does the $699 price cover?", a: "Wyoming and Delaware. State filing fees differ, so an LLC in any other state is quoted separately. You get that price in writing before you pay." },
  { q: "How long does it take to form a US LLC?", a: "We file your LLC within one working day of having your payment and papers. The EIN usually takes about two weeks more, because the IRS issues it." },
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
    const h = seo({ title: "US LLC Formation from UAE for Non-Residents, $699 | Soft Bridge", description: "Open a US LLC from the UAE or abroad in 1 working day. $699 all inclusive for the first year: Wyoming or Delaware, state fee, registered agent, EIN and bank help.", path: PATH.usa, extraScripts: [breadcrumbJsonLd([{ name: "USA company formation", path: PATH.usa }]), countryServiceJsonLd("usa", "US LLC formation"), faqJsonLd(FAQS)] });
    return { ...h, meta: [...h.meta, { property: "og:image", content: "https://softbridge.ae/media/global/us-bridge-mid.webp" }, { name: "twitter:image", content: "https://softbridge.ae/media/global/us-bridge-mid.webp" }] };
  },
  loader: () => cardPayments(),
  component: Page,
});

function Page() {
  const pay = Route.useLoaderData();
  return (
    <PageShell home>
      <CountryHero pay={pay} country="usa" title="Start your American business" lead="US LLC formation from the UAE and abroad. For online sellers, software companies, agencies and anyone with American customers." img="us-bridge" alt="Lower Manhattan seen from the Brooklyn Bridge at sunset" position="62% 50%" points={["US LLC in 1 working day", "Bank application in 1 working day", "EIN in about 2 weeks"]} />
      <When country="usa">The first two times start when we have your payment and papers. <Src id="ein">IRS page about the EIN</Src></When>
      <div className="h-14 lg:h-20" />
      <Journey pay={pay} country="usa" title="Plan your US company" lead="Describe the business in your own words. You see the state, the steps and what still has to be confirmed." />
      <PackageDetail pay={pay} country="usa" />

      <Lines id="from-uae" title="US LLC formation from the UAE" lead="You can form and run the company from Dubai or any other emirate. These points are different when the owner is here." items={[
        { t: "No trip to the United States", d: <>We collect your papers in <a className="sb-link" href="/dubai-office">our Business Bay office</a> or online, and file for you.</> },
        { t: "The EIN takes longer than the LLC", d: <>The IRS online form is only for companies whose main place of business is in the US. From the UAE we send Form SS-4 by fax or post. <Src id="ss4">IRS</Src></> },
        { t: "Your UAE company can be the owner", d: "Useful when you already trade here and want one group. We need its licence and registration papers, and the people behind it. Form 5472 applies to a foreign company that owns the whole LLC as well." },
        { t: "Tax in both countries", d: <>The IRS list of income tax treaties has no entry for the UAE. <Src id="treaties">IRS</Src> Running a foreign company from here can also affect your UAE corporate tax position, so ask an accountant before you start. <Src id="uaetax">UAE government portal</Src></> },
      ]}><p className="mt-5 text-[17px] leading-relaxed">No UAE company yet? <a className="sb-link" href="/uae-company-formation">Business setup in Dubai and the UAE</a></p></Lines>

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
            <tr><th scope="row">Every year</th><td data-label="Wyoming">Annual report, due on the first day of the month you formed. The tax is based on assets in Wyoming, with a minimum</td><td data-label="Delaware">Yearly LLC tax of $300, due by 1 June. No annual report for LLCs. <Src id="detax">Official page</Src></td><td data-label="Your state">Set by the state. Some charge more than others</td></tr>
            <tr><th scope="row">Official page</th><td data-label="Wyoming"><Src id="wyo">Secretary of State</Src></td><td data-label="Delaware"><Src id="de">Division of Corporations</Src></td><td data-label="Your state"><Src id="sba">SBA guide</Src></td></tr>
          </tbody>
        </table>
      </div></div></section>


      <Two left={{ title: "Who it suits", items: ["Adults who can prove their identity and address", "Owners living in the US or abroad", "Single owners, partners and companies as owners", "Legal activities. Regulated work needs its own licence first", "Not available where sanctions rules prevent it. We check this at the start"] }}
        right={{ title: "What we ask you for", items: ["Passport copy of each owner", "Proof of home address", "Two or three company names", "A short description of the business and its customers", "Each owner's share", "For an owner that is a company: its registration papers"] }} />

      <Lines id="tax" title="Tax and yearly filings" lead="A US LLC is not automatically tax free, and small companies have duties too. This is the short version." items={[
        { t: "Federal tax", d: <>The IRS normally ignores a one-owner LLC as a separate taxpayer and treats one with several owners as a partnership. An LLC can also choose to be taxed as a corporation. What you owe depends on your income and your connection to the US. <Src id="llc">IRS</Src></> },
        { t: "Form 5472 with Form 1120", d: <>If one foreign person or company owns the whole LLC, it must file Form 5472 with a short "pro forma" Form 1120 for each year with reportable transactions between the LLC and its owner or related parties. Missing or incomplete forms can bring a $25,000 penalty. <Src id="f5472">IRS</Src></> },
        { t: "State tax", d: <>States set their own rules on income tax, sales tax and yearly fees. <Src id="sba">SBA</Src> Stock, staff or high sales in a state can create duties there.</> },
        { t: "Ownership reports (BOI)", d: <>Companies formed in the US are exempt from reporting their owners to FinCEN, and so are US persons. Companies formed abroad that register in a US state can still have to report. <Src id="boi">FinCEN</Src></> },
      ]}><p className="mt-4 text-[16px] leading-relaxed text-muted-foreground">We tell you which of these apply. Tax returns are prepared by a US tax professional and quoted separately.</p></Lines>

      <CompareCountries here="usa" />
      <QuoteBand pay={pay} country="usa" title="Start your American company" />
      <Guides path={PATH.usa} />
      <section className="py-16 lg:py-24"><div className="sb-container grid gap-8 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16"><h2 className="sb-h2">Questions about US companies</h2><FaqList items={FAQS} /></div></section>
      <SourceList ids={["sba", "wyo", "de", "detax", "ein", "ss4", "llc", "f5472", "treaties", "boi", "uaetax"]} />
    </PageShell>
  );
}
