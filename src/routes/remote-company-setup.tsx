import { GuideLinks } from "@/components/platform/GuideLinks";
import { ORG_REF } from "@/lib/entity";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { BookingDialog } from "@/components/site/BookingDialog";
import { OnboardingDialog } from "@/components/site/OnboardingDialog";
import { aed, zonePrice } from "@/data/packages";
import { CheckList, CtaBand, FaqList, Notice, PageHero, PageShell, Section, Steps } from "@/components/platform/ui";

const IFZA = zonePrice("ifza")!, MEYDAN = zonePrice("meydan-free-zone")!;
const CANONICAL = "https://softbridge.ae/remote-company-setup";
const TITLE = "Set up a UAE company remotely: IFZA and Meydan | Soft Bridge";
const DESC =
  `Open an IFZA or Meydan free zone company without travelling to incorporate it. From ${aed(IFZA.licenceFromAbroad!)}, with bank file preparation.`;

export const Route = createFileRoute("/remote-company-setup")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      {
        name: "keywords",
        content:
          "UAE company setup remotely, open UAE company online, Dubai company without visiting UAE, UAE corporate bank account, IFZA remote company setup, Meydan remote setup, UAE free zone company formation",
      },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: CANONICAL },
      { property: "twitter:title", content: TITLE },
      { property: "twitter:description", content: DESC },
    ],
    links: [{ rel: "canonical", href: CANONICAL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Service",
          name: "Remote UAE company setup",
          provider: ORG_REF,
          areaServed: "United Arab Emirates",
          description: DESC,
          offers: [
            {
              "@type": "Offer",
              name: "IFZA Remote Setup",
              price: String(IFZA.licenceFromAbroad),
              priceCurrency: "AED",
            },
            {
              "@type": "Offer",
              name: "Meydan Remote Setup",
              price: String(MEYDAN.licenceFromAbroad),
              priceCurrency: "AED",
            },
          ],
        }),
      },
    ],
  }),
  component: RemoteCompanySetup,
});

const INCLUDED = ["Company formation", "Trade licence", "Establishment card", "Remote signing and document handling", "Bank file preparation and introduction", "A business website", "Secure client portal"];

const OPTIONS = [
  { name: "IFZA", zone: IFZA, text: "A Dubai free zone used by consultancies, traders and online businesses.", to: "/free-zones/ifza" },
  { name: "Meydan Free Zone", zone: MEYDAN, text: "A Dubai free zone with a digital application process.", to: "/free-zones/meydan-free-zone" },
];

const FAQS = [
  { q: "Do I ever need to travel?", a: "Not to incorporate in most IFZA and Meydan cases. You do need to be in the UAE for visa biometrics and the medical test, and some banks ask to meet you." },
  { q: "Can you guarantee the bank account?", a: "No. We prepare the file and make the introduction. The bank alone decides." },
  { q: "What changes the price?", a: "The activity, the number of visas and shareholders, and any outside approval. The quotation shows each one on its own line." },
];

function RemoteCompanySetup() {
  const [onboarding, setOnboarding] = useState(false);
  const [booking, setBooking] = useState(false);
  return (
    <PageShell about={"UAE company setup from abroad"}>
      <OnboardingDialog open={onboarding} onOpenChange={setOnboarding} />
      <BookingDialog open={booking} onOpenChange={setBooking} />
      <PageHero still="dubai-interchange" title="Open your UAE company without flying in" lead="We incorporate it in IFZA or Meydan while you stay where you are. You sign online, and we file, follow up and send you the licence." crumbs={[{ label: "Remote setup" }]}>
        <button type="button" onClick={() => setOnboarding(true)} className="sb-btn">Start my remote setup</button>
        <button type="button" onClick={() => setBooking(true)} className="sb-btn-outline">Speak to a consultant</button>
      </PageHero>
      <Section title="Two free zones that accept it" className="!pt-6">
        <div className="grid gap-4 md:grid-cols-2">
          {OPTIONS.map((o) => (
            <div key={o.name} className="sb-card flex flex-col p-6 md:p-8">
              <h3 className="sb-h3">{o.name}</h3>
              <p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">{o.text}</p>
              <p className="mt-5 text-[15px] text-muted-foreground">Company, no visa, from</p>
              <p className="text-[32px] font-medium leading-tight tracking-tight">{aed(o.zone.licenceFromAbroad!)}</p>
              <dl className="mt-4 space-y-2 border-t border-foreground/10 pt-4 text-[16px]">
                <div className="flex justify-between gap-4"><dt>One person, with visa</dt><dd className="font-medium tabular-nums">{aed(o.zone.oneAbroad!)}</dd></div>
                <div className="flex justify-between gap-4"><dt>Two people, with visas</dt><dd className="font-medium tabular-nums">{aed(o.zone.twoAbroad!)}</dd></div>
              </dl>
              {o.zone.note && <p className="mt-3 text-[15px] text-muted-foreground">{o.zone.note}</p>}
              <div className="mt-6 flex flex-wrap gap-2">
                <button type="button" onClick={() => setOnboarding(true)} className="sb-btn">Start with {o.name.split(" ")[0]}</button>
                <a href={o.to} className="sb-btn-outline">About this free zone</a>
              </div>
            </div>
          ))}
        </div>
        <div className="sb-card mt-4 p-6 md:p-8">
          <h3 className="mb-4 text-[19px] font-medium">Included in both</h3>
          <div className="sm:columns-2"><CheckList items={INCLUDED} /></div>
        </div>
        <div className="mt-4"><Notice>These prices apply when you are outside the UAE. Extra visas, extra activities and optional services are quoted separately before you pay.</Notice></div>
      </Section>
      <Section title="How it goes" className="!pt-0">
        <Steps items={["You confirm your email and answer a few questions about the business.", "We check the activity and send you the itemised price.", "You upload passport copies and sign online.", "We file the application and send you the licence and company documents.", "We prepare the bank file and introduce you to suitable banks."]} />
      </Section>
      <Section title="Questions" className="!pt-0"><FaqList items={FAQS} /></Section>
      <GuideLinks />
      <CtaBand context="Remote company setup" />
    </PageShell>
  );
}
