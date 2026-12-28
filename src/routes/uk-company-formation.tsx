import { createFileRoute } from "@tanstack/react-router";
import { PageShell, FaqList, breadcrumbJsonLd, faqJsonLd, seo } from "@/components/platform/ui";
import { CompareCountries, CountryHero, Guides, Lines, PackageDetail, QuoteBand, SourceList, Src, Two, When, countryServiceJsonLd } from "@/components/global/CountryPage";
import { Journey } from "@/components/global/Journey";
import { PATH } from "@/data/global";
import { cardPayments } from "@/lib/pay.functions";

const FAQS = [
  { q: "How long does it take to register a UK company?", a: "About one week with us, from your papers to your certificate. That includes your identity verification. Companies House itself registers most online applications within 24 hours of filing." },
  { q: "Can I be a director if I do not live in the UK?", a: "Yes. Directors do not have to live in the UK, but the company must have a registered office address in the UK. Every director must be at least 16 and must verify their identity for Companies House." },
  { q: "Can I own the company alone?", a: "Yes. One person can be the only director and the only shareholder." },
  { q: "What is identity verification?", a: "Companies House checks that directors and people with significant control are who they say they are. You can verify online with GOV.UK One Login or through an authorised agent, and you receive a personal code to use in filings." },
  { q: "How much Corporation Tax will I pay?", a: "The main rate is 25% for profits over £250,000. The small profits rate is 19% for profits up to £50,000. Between the two, marginal relief reduces the main rate." },
  { q: "Do I have to register for VAT?", a: "A UK business must register when its taxable turnover goes over £90,000 in any 12 months. Businesses run from outside the UK can have to register from the first UK sale. We check which rule applies to you." },
  { q: "Will I get a UK bank account?", a: "We prepare the application and help you with it, but we cannot promise the result. Each provider checks the owners, the business and the countries involved, and makes its own decision." },
  { q: "Does a UK company give me a visa?", a: "No. Owning or directing a UK company gives no right to live or work in the UK." },
  { q: "What do I pay in the second year?", a: "The £799 price covers the first year only. After that you pay for the registered office address and the yearly confirmation statement, plus accounts and tax returns. We send you those costs in writing." },
];

export const Route = createFileRoute("/uk-company-formation")({
  head: () => {
    const h = seo({ title: "UK Company Formation from UAE for Non-Residents, £799 | Soft Bridge", description: "Register a UK limited company from the UAE or abroad in about 1 week. £799 all inclusive for the first year: Companies House fee, UK address and banking support.", path: PATH.uk, extraScripts: [breadcrumbJsonLd([{ name: "UK company formation", path: PATH.uk }]), countryServiceJsonLd("uk", "UK limited company formation"), faqJsonLd(FAQS)] });
    return { ...h, meta: [...h.meta, { property: "og:image", content: "https://softbridge.ae/media/global/uk-shard-mid.webp" }, { name: "twitter:image", content: "https://softbridge.ae/media/global/uk-shard-mid.webp" }] };
  },
  loader: () => cardPayments(),
  component: Page,
});

const RECORD: [string, string][] = [
  ["Company number", "Given by Companies House. It never changes, even if the name does."],
  ["Certificate of incorporation", "The proof that the company exists, with its number and date."],
  ["Registered office", "A real UK address where official post is received. It is public."],
  ["SIC code", "One to four codes that say what the company does."],
  ["Directors", "At least one real person, aged 16 or over. They run the company and answer for its filings."],
  ["Shareholders", "The owners. One person can hold all the shares and also be the director."],
  ["People with significant control", "Usually anyone with more than 25% of the shares or votes."],
];

function Page() {
  const pay = Route.useLoaderData();
  return (
    <PageShell home>
      <CountryHero pay={pay} country="uk" title="Start your British business" lead="UK company formation from the UAE and abroad. A limited company with its own number, address and certificate." img="uk-shard" alt="The Shard and Tower Bridge in London at dusk" position="50% 6%" points={["UK Ltd in about 1 week", "Companies House fee and UK address included", "UK banking support"]} />
      <When country="uk">The week starts when we have your payment and papers. <Src id="form">GOV.UK page about registration</Src></When>
      <div className="h-14 lg:h-20" />
      <Journey pay={pay} country="uk" title="Plan your UK company" lead="From the idea to the certificate, and what comes after it. Answer in your own words." />

      <section id="record" className="scroll-mt-24 py-16 lg:py-24"><div className="sb-container grid gap-8 lg:grid-cols-[0.8fr_1.5fr] lg:gap-16">
        <div>
          <h2 className="sb-h2">What the public register shows</h2>
          <p className="mt-4 text-[18px] leading-relaxed text-[#434B62]">Anyone can look up a UK company for free. That openness is a large part of why customers and suppliers trust one.</p>
          <p className="mt-4 text-[16.5px]"><Src id="form">GOV.UK: set up a private limited company</Src></p>
        </div>
        <div className="gb-record"><p className="text-[27px] font-medium leading-tight tracking-[-0.04em] lg:text-[34px]">Your Company Ltd</p><p className="mb-5 mt-1 text-[16px] text-muted-foreground">Private limited company</p><dl>{RECORD.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl></div>
      </div></section>

      <Lines title="Why a UK company" items={[
        { t: "Known around the world", d: "Customers, suppliers and platforms know what a UK limited company is and can check it themselves." },
        { t: "Limited liability", d: "The company is separate from you. Shareholders normally risk only what they put into their shares." },
        { t: "The British market", d: "Contract, invoice and sell in pounds as a local company." },
        { t: "Direct it from abroad", d: "You do not have to live in the UK to be a director or a shareholder." },
      ]} />

      <PackageDetail pay={pay} country="uk" />

      <Lines id="from-uae" title="UK company formation from the UAE" lead="You can own and direct the company from Dubai or any other emirate. These points are different when you are here." items={[
        { t: "Directors can live in the UAE", d: "The company needs a registered office in the UK, and the first year of it is in the price. You do not need a UK home address." },
        { t: "Verify your identity from here", d: <>GOV.UK One Login decides which online route it offers you. If none of them works from the UAE, an agent authorised by Companies House can verify you from any country. <Src id="idv">GOV.UK</Src></> },
        { t: "VAT can start with the first sale", d: <>The £90,000 threshold is for businesses based in the UK. If you and the business are based outside it, you must register once you supply goods or services to the UK. <Src id="vat">GOV.UK</Src></> },
        { t: "Tax in both countries", d: <>The UK and the UAE have a double taxation agreement. <Src id="uktreaty">GOV.UK</Src> Running a foreign company from here can still affect your UAE corporate tax position, so ask an accountant before you start. <Src id="uaetax">UAE government portal</Src></> },
      ]}><p className="mt-5 text-[17px] leading-relaxed">No UAE company yet? <a className="sb-link" href="/uae-company-formation">Business setup in Dubai and the UAE</a></p></Lines>

      <Lines id="identity" title="Verify your identity first" lead={<>This became compulsory for new directors and owners on 18 November 2025. <Src id="idv">GOV.UK</Src></>} items={[
        { t: "Who", d: "Every director, and every person with significant control." },
        { t: "How", d: "Online with GOV.UK One Login and an identity document such as a passport, or through an agent authorised by Companies House." },
        { t: "What you receive", d: "A personal code. It belongs to you, not to the company, and you use it in Companies House filings." },
      ]} />


      <Lines id="after" title="After registration" lead="Dates for a normal small company. We put yours in writing once it is registered." items={[
        { t: "Corporation Tax registration", d: <>Usually set up with HMRC when the company is registered, unless it is dormant. <Src id="ctreg">GOV.UK</Src> The rate is 19% on profits up to £50,000 and 25% over £250,000, with relief between the two. <Src id="ct">GOV.UK</Src></> },
        { t: "Confirmation statement", d: <>At least once every 12 months, to confirm the register is right. <Src id="cs">GOV.UK</Src> Companies House charges £50 a year when it is filed online. <Src id="chfees">Fees</Src></> },
        { t: "First accounts", d: <>With Companies House within 21 months of registration. Later accounts are due nine months after the financial year ends. <Src id="accounts">GOV.UK</Src></> },
        { t: "Corporation Tax payment and return", d: "Pay within nine months and one day of the end of the accounting period. Send the return within 12 months." },
        { t: "VAT, if it applies", d: <>Required when taxable turnover goes over £90,000 in 12 months. Businesses based outside the UK can have to register earlier. <Src id="vat">GOV.UK</Src></> },
      ]} />

      <Two left={{ title: "Who it suits", items: ["Directors aged 16 or over who can verify their identity", "People living in the UK or abroad", "Single owners, partners and companies as shareholders", "Legal activities. Regulated work needs its own licence first", "Not available to disqualified directors, or where sanctions rules prevent it"] }}
        right={{ title: "What we ask you for", items: ["Passport copy of each director and owner", "Proof of home address", "The company name you want, and a second choice", "A short description of the business and its customers", "Each person's share", "The personal code from identity verification, once you have it"] }} />

      <CompareCountries here="uk" />
      <QuoteBand pay={pay} country="uk" title="Start your British company" />
      <Guides path={PATH.uk} />
      <section className="py-16 lg:py-24"><div className="sb-container grid gap-8 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16"><h2 className="sb-h2">Questions about UK companies</h2><FaqList items={FAQS} /></div></section>
      <SourceList ids={["form", "idv", "sic", "ctreg", "ct", "accounts", "cs", "chfees", "vat", "uktreaty", "uaetax"]} />
    </PageShell>
  );
}
