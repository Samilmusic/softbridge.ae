import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Check } from "lucide-react";
import { EnquiryForm } from "@/components/platform/EnquiryForm";
import { PageShell, FaqList, breadcrumbJsonLd, faqJsonLd, seo } from "@/components/platform/ui";
import { CompareCountries, HeroFrame, Lines, Points, SourceList, Src, Two, singaporeServiceJsonLd } from "@/components/global/CountryPage";
import { Journey } from "@/components/global/Journey";
import { media } from "@/components/global/Scenes";
import { PATH } from "@/data/global";
import { ACRA_FEE, ACRA_RETURN_FEE, SG_QUOTE, SG_ROAD, SG_SERVICES } from "@/data/singapore";
import { waLink } from "@/lib/site";
import { toldWhatsApp, useTold } from "@/lib/told";

const FAQS = [
  { q: "Can I open a Singapore company from the UAE?", a: "Yes. You can live in the UAE or another Gulf country and own a Singapore private limited company. A corporate service provider registered with ACRA has to file the registration for founders abroad, and at least one director must live in Singapore." },
  { q: "Can a foreigner own all of a Singapore company?", a: "Up to 100% foreign ownership is possible, subject to the requirements that apply. Some regulated activities need approval from another authority, and the registered provider has to complete its checks on every owner." },
  { q: "Who can be the resident director?", a: "A Singapore citizen, a permanent resident, or a holder of an eligible pass such as an Employment Pass, who is at least 18 and lives in Singapore. A pass holder may need permission from the Ministry of Manpower first. If you have nobody, we can quote resident director support through a local provider." },
  { q: "How much does it cost to register a company in Singapore?", a: `ACRA charges ${ACRA_FEE}: SGD 15 for the name and SGD 300 for the registration. The registered provider, resident director, secretary and address cost extra. We quote all of it in writing for your case before you decide.` },
  { q: "How long does the registration take?", a: "ACRA approves most applications soon after the fee is paid. A complex one can take up to 15 working days, and one that goes to another authority can take 14 to 60 days. The identity checks before filing depend on your documents." },
  { q: "Will I get a Singapore bank account?", a: "We prepare the application and help you with it, but we cannot promise the result. The bank checks the owners, the business and the countries involved, and makes its own decision." },
  { q: "Does a Singapore company give me a visa?", a: "No. An Employment Pass is a separate application. From 1 January 2027 the qualifying salary for a new application starts at SGD 6,000 a month, or SGD 6,600 in financial services. It rises with age, and most applicants also need to pass the COMPASS points test." },
  { q: "How much tax does a Singapore company pay?", a: "Corporate income tax is 17% of chargeable income. An eligible new company that is tax resident in Singapore can have part of its income exempted in its first three years of assessment. A company managed from the UAE may not be tax resident in Singapore, so check this before you rely on the exemption." },
  { q: "Do I have to register for GST?", a: "Registration is compulsory when taxable turnover goes over SGD 1 million in a calendar year, or is expected to in the next 12 months. The rate is 9%." },
  { q: "Do I need to travel to Singapore?", a: "ACRA registration is filed online by the registered provider, and you sign electronically. A bank or the provider may still ask for a video call or a visit." },
];

const TITLE = "Singapore Company Formation from UAE for Non-Residents | Soft Bridge";
const IMAGE = "https://softbridge.ae/media/global/sg-marina-mid.webp";
export const Route = createFileRoute("/singapore-company-formation")({
  head: () => {
    const h = seo({ title: TITLE, description: "Singapore company registration for non-residents in the UAE and GCC. Pte. Ltd. requirements, ACRA fees, resident director, tax and Employment Pass, with a written quote.", path: PATH.singapore, extraScripts: [breadcrumbJsonLd([{ name: "Singapore company formation", path: PATH.singapore }]), singaporeServiceJsonLd(), faqJsonLd(FAQS)] });
    return { ...h, meta: [...h.meta, { property: "og:image", content: IMAGE }, { name: "twitter:image", content: IMAGE }] };
  },
  component: Page,
});

/** What the law asks of every Pte. Ltd. Checked against ACRA's pages in SOURCES. */
const RULES: [string, React.ReactNode][] = [
  ["Structure", "Singapore Private Limited Company (Pte. Ltd.), separate from its owners"],
  ["Ownership", "Up to 100% foreign ownership, subject to applicable requirements"],
  ["Shareholders", "At least one. A person or a company"],
  ["Resident director", <>At least one director who lives in Singapore, aged 18 or over. <Src id="acradir">ACRA</Src></>],
  ["Registered office", "A Singapore address, open to the public at least 3 hours each business day"],
  ["Company secretary", "A person who lives in Singapore. A sole director cannot also be the secretary"],
  ["Who files", <>A corporate service provider registered with ACRA must file for founders abroad. <Src id="acrareq">ACRA</Src></>],
  ["Your activity", "Some activities need approval from another authority first"],
];

function Quote({ service, setService }: { service: string; setService: (s: string) => void }) {
  const told = useTold("singapore"), about = service ? `Singapore company, ${service}` : "Singapore company (Pte. Ltd.)";
  const wa = told ? toldWhatsApp(told, about) : waLink(`Hello Soft Bridge, I am in the UAE or GCC and would like a written quotation for a Singapore company (Pte. Ltd.).${service ? ` Service: ${service}.` : ""}`);
  return (
    <section id="quote" className="scroll-mt-20 px-2 md:px-4">
      <div className="relative isolate overflow-hidden rounded-[32px] bg-[var(--night)] py-10 text-white md:rounded-[36px] lg:py-20">
        <div className="sb-container grid gap-9 lg:grid-cols-[1fr_minmax(0,540px)] lg:gap-14">
          <div>
            <h2 className="sb-h2 !text-white md:!text-[60px] md:!leading-none">Get your Singapore quote</h2>
            <p className="mt-5 max-w-[26em] text-[19px] leading-relaxed lg:text-[21px]">Leave your name and one way to reach you. A consultant checks your case and replies within one working day. You pay nothing here.</p>
            <fieldset className="mt-8">
              <legend className="text-[17px]">Which service do you have in mind?</legend>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {[...SG_SERVICES.map((s) => s.name), "Not sure yet"].map((s) => (
                  <label key={s} className="inline-flex min-h-[48px] cursor-pointer items-center rounded-full border border-white/35 px-5 text-[16px] font-medium transition-colors hover:bg-white/15 has-[:checked]:border-white has-[:checked]:bg-white has-[:checked]:text-foreground has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-white">
                    <input type="radio" name="sg-service" value={s} checked={s === "Not sure yet" ? service === "" : service === s} onChange={() => setService(s === "Not sure yet" ? "" : s)} className="sr-only" />{s}
                  </label>
                ))}
              </div>
            </fieldset>
            <p className="mt-7 max-w-[32em] text-[16.5px] leading-relaxed text-white/90">Please do not send a passport or bank papers in this form or on WhatsApp. We ask for them after you accept the quotation, through a secure upload link.</p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <a data-own="" href={wa} target="_blank" rel="noopener noreferrer" className="sb-btn-light !bg-white">WhatsApp</a>
              <a href={`/book-consultation?mode=online&topic=${encodeURIComponent(service ? `Singapore company formation: ${service}` : "Singapore company formation")}`} className="sb-btn-light !bg-white">Book a consultation</a>
            </div>
          </div>
          <div className="text-foreground"><EnquiryForm key="singapore" country="singapore" interest="Singapore company formation, written quotation" context={service ? `Service chosen: ${service}` : undefined} title="Your Singapore setup" submitLabel="Get my Singapore setup quote" messageLabel="Anything else we should know? (optional)" /></div>
        </div>
      </div>
    </section>
  );
}

function Page() {
  const [service, setService] = React.useState("");
  return (
    <PageShell home>
      <HeroFrame country="singapore" title="Your gateway to Asia." lead="Establish your Singapore company from the UAE and grow your business across Asian markets." img="sg-marina" alt="Marina Bay Sands and the ArtScience Museum in Singapore at sunset" position="50% 40%">
        <p className="gb-offer-quote"><b>Priced in writing for your case</b><span>Singapore Private Limited Company (Pte. Ltd.)</span></p>
        <Points items={["For owners in the UAE and the GCC", "Resident director, secretary and address", "Filed by a provider registered with ACRA"]} />
        <div className="gb-offer-go">
          <a href="#quote" className="gb-cta">Get my Singapore setup quote<ArrowRight aria-hidden /></a>
          <a href="#start" className="gb-cta gb-cta-2">Plan it first</a>
        </div>
      </HeroFrame>

      <Lines id="why" className="py-16 lg:py-24" title="Why companies in the Gulf choose Singapore" lead="One company in the middle of Southeast Asia, in a legal and banking system that partners across the region already know." items={[
        { t: "Software", d: "Sign customers in several Asian countries from one company, and hold your code and contracts there." },
        { t: "Artificial intelligence", d: "Work close to regional technology buyers, research teams and investors. Data and sector rules still apply to your product." },
        { t: "E-commerce", d: "Contract with marketplaces, suppliers and payment companies as a Singapore business." },
        { t: "International trade", d: "Buy and sell between the Gulf and Asia through one of the world's busiest ports. Some goods need a licence." },
        { t: "Regional expansion", d: "Use it as the parent for later companies in other Asian markets, each under its own local rules." },
      ]}><p className="mt-5 text-[17px] leading-relaxed text-[#434B62]">Most of your customers in the Gulf? Compare it with a <a className="sb-link" href="/uae-company-formation">UAE company</a>.</p></Lines>

      <Journey pay={false} country="singapore" title="Plan your Singapore company" lead="Describe the business, the owners and your markets. You get a clear plan to send us for a quote." />

      <section id="services" className="scroll-mt-24 py-16 lg:py-24"><div className="sb-container">
        <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr] lg:items-end lg:gap-16">
          <h2 className="sb-h2">Three ways to start</h2>
          <p className="text-[18px] leading-relaxed text-[#434B62]">Each one is quoted for your case. The quotation names the registered provider in Singapore, lists every official fee and says what you pay from the second year.</p>
        </div>
        <ul className="gb-plans">{SG_SERVICES.map((s) => (
          <li key={s.id}>
            <h3>{s.name}</h3><p>{s.fit}</p><p className="gb-plan-tag">{SG_QUOTE}</p>
            <ul>{s.items.map((i) => <li key={i}><Check aria-hidden />{i}</li>)}</ul>
            <p className="gb-plan-note">{s.note}</p>
            <a href="#quote" onClick={() => setService(s.name)} className="sb-btn">Get a quote<span className="sr-only"> for {s.name}</span><ArrowRight className="h-4 w-4" aria-hidden /></a>
          </li>
        ))}</ul>
      </div></section>

      <section id="requirements" className="scroll-mt-24 pb-16 lg:pb-24"><div className="sb-container">
        <h2 className="sb-h2">What Singapore requires</h2>
        <ol className="gb-when">
          <li><b>{ACRA_FEE}</b><h3>Official registration fees</h3><p>SGD 15 to reserve the name and SGD 300 to register, paid to ACRA. <Src id="acrafee">ACRA</Src></p></li>
          <li><b>SGD 1</b><h3>Minimum share capital</h3><p>Many owners put in more, so the company can pay its first costs. <Src id="acracap">ACRA</Src></p></li>
          <li><b>6 months</b><h3>To appoint a secretary</h3><p>Counted from the day of registration. <Src id="acradir">ACRA</Src></p></li>
        </ol>
        <div className="gb-record mt-10 lg:mt-14"><dl>{RULES.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl></div>
      </div></section>

      <section id="steps" className="scroll-mt-24 pb-16 lg:pb-24"><div className="sb-container grid gap-7 lg:grid-cols-[0.75fr_1.6fr] lg:gap-16">
        <div>
          <h2 className="sb-h2">From first check to running company</h2>
          <p className="mt-4 text-[17.5px] leading-relaxed text-[#434B62]">ACRA approves most applications soon after payment. A complex one can take up to 15 working days, and one that goes to another authority 14 to 60 days. <Src id="acrabiz">ACRA</Src></p>
        </div>
        <ol className="gb-road">{SG_ROAD.map((s) => <li key={s.t}><h3>{s.t}</h3><p>{s.d}</p></li>)}</ol>
      </div></section>

      <Two left={{ title: "What we ask you for", items: ["Passport of every owner and director", "Proof of home address", "The company name you want, and two others", "Who really owns and controls the company, up to the last person", "What the company will do, and in which countries", "The share capital and each person's share"] }}
        right={{ title: "How your documents stay safe", items: ["We ask for documents only after you accept the quotation", "You send them through a secure upload link, for this purpose only", "Please keep them out of our forms, WhatsApp and email", "The registered provider and the bank run their own checks"] }} />

      <Lines id="from-uae" title="Singapore company formation from the UAE" lead="You can own the company from Dubai, Riyadh or Doha. These points are different when you run it from here." items={[
        { t: "You need someone in Singapore", d: "At least one director must live there for as long as the company exists. A nominee carries the full legal duties of a director, so the provider will want to know your business well." },
        { t: "Where decisions are made matters", d: <>A company is tax resident in Singapore when it is controlled and managed there, usually where the board decides. Registration alone is not enough. <Src id="irasres">IRAS</Src></> },
        { t: "Tax in both countries", d: <>Singapore and the UAE have a tax agreement. To use it, a company normally needs a certificate of residence, and IRAS gives one only to tax residents. Running a foreign company from here can also affect your UAE corporate tax, so ask an accountant first. <Src id="uaetax">UAE government portal</Src></> },
        { t: "A Gulf company can be the owner", d: "Your UAE or GCC company can hold the shares. The checks then cover that company and the people behind it." },
      ]}><p className="mt-5 text-[17px] leading-relaxed">No UAE company yet? <a className="sb-link" href="/uae-company-formation">Business setup in Dubai and the UAE</a></p></Lines>

      <Lines id="tax" title="Tax in plain words" lead="Your accountant confirms what applies to you. We can quote for the accounting and the tax returns." items={[
        { t: "17% corporate income tax", d: <>Charged on chargeable income, which is profit after the deductions the law allows. <Src id="irasrate">IRAS</Src></> },
        { t: "Relief for new companies", d: "An eligible start-up can have 75% of its first SGD 100,000 of chargeable income exempted, and 50% of the next SGD 100,000, in each of its first three years of assessment. It must be tax resident in Singapore and meet the shareholder rules. Investment holding and property development companies do not qualify." },
        { t: "If you do not qualify", d: "A partial exemption for other companies covers 75% of the first SGD 10,000 and 50% of the next SGD 190,000." },
        { t: "GST at 9%", d: <>You must register when taxable turnover goes over SGD 1 million. Exports of goods and international services can be charged at 0%, but still count towards that limit. <Src id="irasgst">IRAS</Src></> },
      ]} />

      <Lines id="yearly" title="What you file every year" lead="We write down the dates for your company once it is registered." items={[
        { t: "Accounts", d: "Financial statements for every financial year. An auditor has to be appointed within 3 months of registration, unless the company is exempt from audit." },
        { t: "Annual return to ACRA", d: <>Within 7 months of the end of the financial year for a private company. The fee is {ACRA_RETURN_FEE}. A dormant company files one too. <Src id="acraar">ACRA</Src></> },
        { t: "Estimated chargeable income", d: <>Sent to IRAS within 3 months of the end of the financial year. It is not needed when revenue is SGD 5 million or less and the estimate is zero. <Src id="iraseci">IRAS</Src></> },
        { t: "Corporate tax return", d: <>Form C-S, C-S (Lite) or C, by 30 November each year. <Src id="irasfile">IRAS</Src></> },
        { t: "GST returns", d: "Only if the company is registered for GST." },
      ]} />

      <section id="employment-pass" className="scroll-mt-24 px-2 pb-16 md:px-4 lg:pb-24"><div className="gb-photo mx-auto max-w-[1408px]">
        <img src={media("sg-gardens")} alt="The Supertrees at Gardens by the Bay in Singapore" width={1100} height={982} loading="lazy" decoding="async" />
        <div>
          <h2 className="sb-h2">Moving to Singapore is a separate step</h2>
          <p className="gb-photo-lead !mt-4">Owning a company gives no right to live there. The Ministry of Manpower decides each Employment Pass on its own. <Src id="mom">Ministry of Manpower</Src></p>
          <ul className="mt-6">
            <li><h3>From SGD 6,000 a month</h3><p>The lowest qualifying salary for new applications from 1 January 2027. In financial services it is SGD 6,600.</p></li>
            <li><h3>More with age</h3><p>It rises to SGD 11,500 at 45 and over, or SGD 12,700 in financial services.</p></li>
            <li><h3>COMPASS, 40 points</h3><p>A points test on salary, qualifications and the employer. A few applicants are exempt.</p></li>
            <li><h3>Keep a resident director meanwhile</h3><p>The company needs one until your pass is approved and you may act as director yourself.</p></li>
          </ul>
        </div>
      </div></section>

      <CompareCountries here="singapore" />
      <Quote service={service} setService={setService} />
      <section className="py-16 lg:py-24"><div className="sb-container grid gap-8 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16"><h2 className="sb-h2">Questions about Singapore companies</h2><FaqList items={FAQS} /></div></section>
      <SourceList ids={["acrareq", "acradir", "acracap", "acrabiz", "acrafee", "acraar", "irasrate", "irasres", "irasfile", "iraseci", "irasgst", "irasgstrate", "mom", "uaetax"]} />
    </PageShell>
  );
}
