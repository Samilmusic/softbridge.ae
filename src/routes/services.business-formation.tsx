import { createFileRoute } from "@tanstack/react-router";
import { ServicePageLayout, type ServicePageConfig } from "@/components/site/ServicePageLayout";
import { faqJsonLd, seo } from "@/components/platform/ui";

const config: ServicePageConfig = {
  name: "Business formation",
  title: "We set up your company, from the name to the licence",
  lead: "You tell us what the business does. We tell you where it can be licensed, then file and follow everything until the licence is in your hands.",
  included: [
    {
      title: "Choosing the place",
      text: "Mainland or free zone, compared on activity, customers, visas and yearly cost."
    },
    {
      title: "Trade name",
      text: "We check the rules, propose alternatives and reserve it."
    },
    {
      title: "Activity and approvals",
      text: "We match your work to the authority's own activity list and file any outside approval."
    },
    {
      title: "Licence application",
      text: "Forms, shareholder documents and the memorandum, prepared and submitted."
    },
    {
      title: "Office or desk",
      text: "A flexi desk, office, shop or warehouse that satisfies the licence, with the tenancy registered."
    },
    {
      title: "Establishment card",
      text: "The file you need before the first visa."
    }
  ],
  steps: [
    "We talk through the business, the owners and the visas you need.",
    "You get the recommended licence and an itemised price in writing.",
    "You send passport copies and three name choices. We prepare the forms.",
    "We file the application and follow each approval.",
    "The licence is issued and we move on to visas, tax and the bank file."
  ],
  faqs: [
    {
      q: "Mainland or free zone?",
      a: "Mainland if you sell to the public or to companies inside the UAE. A free zone usually suits consulting, online and international business. Your exact activity can change the answer, so we check it first."
    },
    {
      q: "How long does it take?",
      a: "It depends on the authority, the activity and outside approvals. We give you the expected time for your case with the quotation."
    },
    {
      q: "Do I have to be in the UAE?",
      a: "Not always. Several free zones accept remote applications. You do need to be here for visa biometrics and the medical test."
    },
    {
      q: "Which documents do you need?",
      a: "A passport copy and photo for each owner to start. Some activities and corporate shareholders need more, and you get the full list before you pay."
    },
    {
      q: "Can I add an activity later?",
      a: "Yes, through the licensing authority. We handle the amendment."
    }
  ]
};

export const Route = createFileRoute("/services/business-formation")({
  head: () => seo({
    title: "UAE company formation: mainland and free zone | Soft Bridge",
    description: "We choose the jurisdiction with you, reserve the name, file the application and collect the licence. Mainland and free zone.",
    path: "/services/business-formation",
    extraScripts: [faqJsonLd(config.faqs)],
  }),
  component: () => <ServicePageLayout config={config} />,
});
