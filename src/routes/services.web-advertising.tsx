import { createFileRoute } from "@tanstack/react-router";
import { ServicePageLayout, type ServicePageConfig } from "@/components/site/ServicePageLayout";
import { faqJsonLd, seo } from "@/components/platform/ui";

const config: ServicePageConfig = {
  name: "Website and advertising",
  title: "A website and adverts for your new company",
  lead: "Once the licence is issued, customers need to find you. We design the brand, build the website and run the campaigns.",
  included: [
    { title: "Website", text: "Design, writing and build, on a domain you own." },
    { title: "Brand identity", text: "Logo, colours, typefaces and the files your printers and staff need." },
    { title: "Advertising", text: "Google, Meta and LinkedIn campaigns, with the spend paid from your own account." },
    { title: "Business software", text: "Customer portals and internal tools, built to a written scope." },
    { title: "Automation", text: "Enquiries, documents and follow-ups connected to the tools you already use." },
    { title: "Hosting and email", text: "Domain, business email, hosting and security set up in your company's name." },
  ],
  steps: ["You tell us who the customers are and what they should do on the site.", "You get a written scope, price and delivery dates.", "We design it, you comment, and we build the version you approve.", "The site goes live and we hand over every account and file."],
  faqs: [
    { q: "Do I have to set up my company with you first?", a: "No. You can use this service on its own." },
    { q: "Who owns the website?", a: "You do. The domain, content and accounts are in your company's name." },
    { q: "How do I know if the adverts work?", a: "We measure enquiries and cost per enquiry, and you have access to the advertising account at all times." },
    { q: "Can you change an existing website?", a: "Yes. We look at how it was built and tell you whether changing it or replacing it costs less." },
  ],
};

export const Route = createFileRoute("/services/web-advertising")({
  head: () => seo({
    title: "Website, branding and advertising for UAE companies | Soft Bridge",
    description: "Brand identity, website, business email and advertising campaigns for new and existing UAE companies.",
    path: "/services/web-advertising",
    extraScripts: [faqJsonLd(config.faqs)],
  }),
  component: () => <ServicePageLayout config={config} />,
});
