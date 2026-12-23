import { createFileRoute } from "@tanstack/react-router";
import { ServicePageLayout, type ServicePageConfig } from "@/components/site/ServicePageLayout";
import { faqJsonLd, seo } from "@/components/platform/ui";

const config: ServicePageConfig = {
  name: "Renewals and support",
  title: "After the licence, we keep the company in order",
  lead: "Renewals, new visas, changes to the licence and tax dates. The same team handles them, and you approve the price of each job first.",
  included: [
    {
      title: "Licence renewal",
      text: "Tenancy, establishment card and licence renewed before the date."
    },
    {
      title: "Changes to the company",
      text: "Activities, trade name, address, manager and shareholders."
    },
    {
      title: "Visas",
      text: "New staff, family, renewals and cancellations."
    },
    {
      title: "Tax dates",
      text: "Corporate tax and VAT registration and filing with licensed partners where required."
    },
    {
      title: "New branches",
      text: "Another emirate, another free zone or a mainland branch."
    },
    {
      title: "Documents",
      text: "Attestation, translation, certificates and letters from the authorities."
    }
  ],
  steps: [
    "You send us the current licence, visas and tenancy, even if someone else set them up.",
    "We list every expiry date and anything that is already late.",
    "We tell you what is due and what it will cost before each date.",
    "You approve, we file, and you receive the new document."
  ],
  faqs: [
    {
      q: "Can you take over from another consultant?",
      a: "Yes. We review the documents first and tell you if anything is late or missing."
    },
    {
      q: "Is there a monthly fee?",
      a: "Each job is quoted separately. If you prefer a yearly arrangement, we put the scope and price in writing."
    },
    {
      q: "What if a date is already missed?",
      a: "We check the fine with the authority and tell you the amount before we do anything."
    },
    {
      q: "Which working hours?",
      a: "Monday to Friday, 9:00am to 7:00pm Gulf time."
    }
  ]
};

export const Route = createFileRoute("/services/operational-support")({
  head: () => seo({
    title: "UAE company support: renewals, changes and filings | Soft Bridge",
    description: "Licence and visa renewals, amendments, establishment card and tax dates, handled by the team that set up your company.",
    path: "/services/operational-support",
    extraScripts: [faqJsonLd(config.faqs)],
  }),
  component: () => <ServicePageLayout config={config} />,
});
