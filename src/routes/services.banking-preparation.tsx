import { createFileRoute } from "@tanstack/react-router";
import { ServicePageLayout, type ServicePageConfig } from "@/components/site/ServicePageLayout";
import { faqJsonLd, seo } from "@/components/platform/ui";

const config: ServicePageConfig = {
  name: "Bank account file",
  title: "A bank file that answers the questions before they are asked",
  lead: "Banks look at what you do, who you trade with and where the money comes from. We prepare that file with you and introduce you to banks that suit it.",
  notice: "No consultant can guarantee an account. We prepare and present the application; the bank alone decides.",
  included: [
    {
      title: "Business profile",
      text: "What the company does, for whom, and the payments the bank should expect."
    },
    {
      title: "Owner documents",
      text: "Passports, residence, address and the ownership structure in one clean set."
    },
    {
      title: "Source of funds",
      text: "Statements and contracts that show where the money comes from."
    },
    {
      title: "Suitable banks",
      text: "We suggest banks whose published requirements fit your activity and residency."
    },
    {
      title: "The interview",
      text: "We go through the questions the compliance team is likely to ask."
    },
    {
      title: "After approval",
      text: "Help with signatures, online access and the first documents the bank requests."
    }
  ],
  steps: [
    "We review the licence, the activity and the owners' background.",
    "You send the documents on one checklist. We point out what is missing.",
    "We write the profile and assemble the file.",
    "You choose the bank. We introduce you and submit the application.",
    "The bank reviews it. We help you answer its follow-up questions."
  ],
  faqs: [
    {
      q: "Can you guarantee an account?",
      a: "No, and be careful with anyone who does. The bank decides alone. We make sure the file is complete and consistent."
    },
    {
      q: "How long does it take?",
      a: "It varies by bank and by case. Complex ownership and some activities take longer."
    },
    {
      q: "What do banks ask for?",
      a: "Usually the licence and company documents, owners' identification and residence, a business profile, contracts or invoices, and proof of the source of funds."
    },
    {
      q: "What if a bank refuses?",
      a: "We look at what can be improved and whether another bank is a better fit. Banks do not always give a reason."
    }
  ]
};

export const Route = createFileRoute("/services/banking-preparation")({
  head: () => seo({
    title: "UAE business bank account: preparing your file | Soft Bridge",
    description: "We prepare the business profile, ownership and source-of-funds documents UAE banks ask for. The bank alone decides.",
    path: "/services/banking-preparation",
    extraScripts: [faqJsonLd(config.faqs)],
  }),
  component: () => <ServicePageLayout config={config} />,
});
