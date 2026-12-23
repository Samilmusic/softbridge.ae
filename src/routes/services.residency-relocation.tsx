import { createFileRoute } from "@tanstack/react-router";
import { ServicePageLayout, type ServicePageConfig } from "@/components/site/ServicePageLayout";
import { faqJsonLd, seo } from "@/components/platform/ui";

const config: ServicePageConfig = {
  name: "Residence visas",
  title: "Your visa, your family's and your staff's, as one process",
  lead: "We book each step, tell you what to bring and follow the file until the Emirates ID arrives.",
  notice: "Visas are granted by the immigration authorities. Eligibility and the number of visas depend on your licence and premises.",
  included: [
    {
      title: "Investor and partner visas",
      text: "Residence for owners, tied to the licence and establishment card."
    },
    {
      title: "Employee visas",
      text: "Work permit, contract and residence for each member of staff."
    },
    {
      title: "Family visas",
      text: "Spouse, children and, where the income rules are met, parents."
    },
    {
      title: "Golden Visa",
      text: "We check the published categories and prepare the nomination or application."
    },
    {
      title: "Medical and Emirates ID",
      text: "Appointments, biometrics and follow-up."
    },
    {
      title: "Renewals and cancellations",
      text: "Handled before the date, including staff who leave."
    }
  ],
  steps: [
    "We confirm which visa applies and how many your licence allows.",
    "We file the entry permit or the change of status.",
    "You attend the medical test and biometrics.",
    "The residence is issued and the Emirates ID is delivered.",
    "Family visas follow once your own residence is active."
  ],
  faqs: [
    {
      q: "How long does it take?",
      a: "It depends on the permit type, the medical appointment and security checks. We give you a realistic range before we file."
    },
    {
      q: "Can I bring my family?",
      a: "Yes, once your own residence is active and you meet the income and housing conditions."
    },
    {
      q: "Do I qualify for a Golden Visa?",
      a: "It depends on the category: property, investment, profession, talent and others. We check the published conditions before you apply."
    },
    {
      q: "Do I have to live in the UAE?",
      a: "Standard residence normally lapses after more than 180 days in a row outside the country. Some categories, including the Golden Visa, are exempt."
    }
  ]
};

export const Route = createFileRoute("/services/residency-relocation")({
  head: () => seo({
    title: "UAE residence visas for owners, staff and family | Soft Bridge",
    description: "Investor, employee and family visas: entry permit, medical test, Emirates ID and stamping, coordinated as one process.",
    path: "/services/residency-relocation",
    extraScripts: [faqJsonLd(config.faqs)],
  }),
  component: () => <ServicePageLayout config={config} />,
});
