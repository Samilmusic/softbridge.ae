import { createFileRoute } from "@tanstack/react-router";
import { PageShell, FaqList, breadcrumbJsonLd, faqJsonLd, seo } from "@/components/platform/ui";
import { CompareCountries, CountryHero, Lines, PackageDetail, QuoteBand, SourceList, Src, Two, countryServiceJsonLd } from "@/components/global/CountryPage";
import { Journey } from "@/components/global/Journey";
import { PATH } from "@/data/global";

const FAQS = [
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
    const h = seo({ title: "UK limited company formation from abroad, £799 | Soft Bridge", description: "Start your British business: Companies House registration, registered office and UK banking support for £799, first year all inclusive. Directors can live abroad.", path: PATH.uk, extraScripts: [breadcrumbJsonLd([{ name: "UK company formation", path: PATH.uk }]), countryServiceJsonLd("uk", "UK limited company formation"), faqJsonLd(FAQS)] });
    return { ...h, meta: [...h.meta, { property: "og:image", content: "https://softbridge.ae/media/global/uk-shard-mid.webp" }, { name: "twitter:image", content: "https://softbridge.ae/media/global/uk-shard-mid.webp" }] };
  },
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
  return (
    <PageShell home>
      <CountryHero country="uk" title="Start your British business" lead="A UK limited company with its own number, address and certificate. You can own and direct it from abroad." img="uk-shard" alt="The Shard and Tower Bridge in London at dusk" position="50% 6%" points={["Companies House registration and fee", "Registered office address", "UK banking support"]} />
      <Journey country="uk" title="Plan your UK company" lead="From the idea to the certificate, and what comes after it. Answer in your own words." />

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

      <PackageDetail country="uk" />

      <Lines id="identity" title="Verify your identity first" lead={<>This became compulsory for new directors and owners on 18 November 2025. <Src id="idv">GOV.UK</Src></>} items={[
        { t: "Who", d: "Every director, and every person with significant control." },
        { t: "How", d: "Online with GOV.UK One Login and an identity document such as a passport, or through an agent authorised by Companies House." },
        { t: "What you receive", d: "A personal code. It belongs to you, not to the company, and you use it in Companies House filings." },
      ]} />

      <Lines id="timeline" title="How long it takes" lead="We only give times that an authority publishes. The rest depends on your papers and the bank." items={[
        { t: "Your quotation", d: "Within one working day after we have your answers." },
        { t: "Identity verification", d: "Depends on your documents. It has to be done before we file." },
        { t: "Incorporation", d: <>Online applications are usually registered within 24 hours of filing. <Src id="form">GOV.UK</Src></> },
        { t: "Tax reference (UTR)", d: <>HMRC sends it to the registered office. If it has not arrived 15 working days after registration, it can be requested online. <Src id="form">GOV.UK</Src></> },
        { t: "Bank account", d: "No fixed time. The bank or payment company reviews your file and may ask for more." },
      ]} />

      <Lines id="after" title="After registration" lead="Dates for a normal small company. We put yours in writing once it is registered." items={[
        { t: "Corporation Tax registration", d: <>Usually set up with HMRC when the company is registered, unless it is dormant. <Src id="ctreg">GOV.UK</Src> The rate is 19% on profits up to £50,000 and 25% over £250,000, with relief between the two. <Src id="ct">GOV.UK</Src></> },
        { t: "Confirmation statement", d: <>At least once every 12 months, to confirm the register is right. <Src id="cs">GOV.UK</Src></> },
        { t: "First accounts", d: <>With Companies House within 21 months of registration. Later accounts are due nine months after the financial year ends. <Src id="accounts">GOV.UK</Src></> },
        { t: "Corporation Tax payment and return", d: "Pay within nine months and one day of the end of the accounting period. Send the return within 12 months." },
        { t: "VAT, if it applies", d: <>Required when taxable turnover goes over £90,000 in 12 months. Businesses based outside the UK can have to register earlier. <Src id="vat">GOV.UK</Src></> },
      ]} />

      <Two left={{ title: "Who it suits", items: ["Directors aged 16 or over who can verify their identity", "People living in the UK or abroad", "Single owners, partners and companies as shareholders", "Legal activities. Regulated work needs its own licence first", "Not available to disqualified directors, or where sanctions rules prevent it"] }}
        right={{ title: "What we ask you for", items: ["Passport copy of each director and owner", "Proof of home address", "The company name you want, and a second choice", "A short description of the business and its customers", "Each person's share", "The personal code from identity verification, once you have it"] }} />

      <CompareCountries here="uk" />
      <QuoteBand country="uk" title="Start your British company" />
      <section className="py-16 lg:py-24"><div className="sb-container grid gap-8 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16"><h2 className="sb-h2">Questions about UK companies</h2><FaqList items={FAQS} /></div></section>
      <SourceList ids={["form", "idv", "sic", "ctreg", "ct", "accounts", "cs", "vat"]} />
    </PageShell>
  );
}
