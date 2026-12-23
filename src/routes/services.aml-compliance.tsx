import { createFileRoute } from "@tanstack/react-router";
import { ServicePageLayout, type ServicePageConfig } from "@/components/site/ServicePageLayout";
import { faqJsonLd, seo } from "@/components/platform/ui";

const config: ServicePageConfig = {
  name: "Tax and compliance",
  title: "Know which rules apply to your company, and meet them",
  lead: "Not every company has the same duties. We work out which ones are yours, then prepare the registrations and records.",
  notice: "Tax and legal advice that needs a licence is given by a licensed partner. We tell you who does the work before you agree.",
  included: [
    {
      title: "Corporate tax",
      text: "Registration with the Federal Tax Authority and the dates that follow."
    },
    {
      title: "VAT",
      text: "A check of whether you must register, then registration and return support."
    },
    {
      title: "Beneficial owners",
      text: "The register of real owners, and updates when shareholders change."
    },
    {
      title: "goAML registration",
      text: "For businesses the anti-money-laundering rules name, such as real estate and precious metals."
    },
    {
      title: "Policies and checks",
      text: "A customer identification procedure your staff can follow."
    },
    {
      title: "Records",
      text: "What to keep, for how long and in what form."
    }
  ],
  steps: [
    "We review the activity, turnover and ownership.",
    "You get a list of the duties that apply and the dates.",
    "We prepare the registrations and the documents behind them.",
    "We explain the routine to whoever will keep it up."
  ],
  faqs: [
    {
      q: "Does every company register for corporate tax?",
      a: "In general every UAE company must register, including free zone companies, even when the rate on its income is 0%."
    },
    {
      q: "When is VAT registration mandatory?",
      a: "When taxable supplies and imports pass AED 375,000 over 12 months. Voluntary registration starts at AED 187,500."
    },
    {
      q: "Does goAML apply to me?",
      a: "Only to the sectors named in the rules, such as real estate brokers, precious metal dealers, auditors and corporate service providers."
    },
    {
      q: "Do free zone companies pay tax?",
      a: "A qualifying free zone company can have a 0% rate on qualifying income. The conditions are strict and need checking for your case."
    }
  ]
};

export const Route = createFileRoute("/services/aml-compliance")({
  head: () => seo({
    title: "UAE compliance: corporate tax, VAT, UBO and AML | Soft Bridge",
    description: "Which registrations your company needs, and help completing them: corporate tax, VAT, beneficial ownership and anti-money-laundering.",
    path: "/services/aml-compliance",
    extraScripts: [faqJsonLd(config.faqs)],
  }),
  component: () => <ServicePageLayout config={config} />,
});
