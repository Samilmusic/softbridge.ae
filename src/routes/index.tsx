import { createFileRoute } from "@tanstack/react-router";
import { PageShell, FaqList, faqJsonLd, seo } from "@/components/platform/ui";
import { Launchpad } from "@/components/launch/Launchpad";
import { QuoteSection } from "@/components/home/QuoteSection";
import { Trust } from "@/components/home/Trust";
import { SetupOptions } from "@/components/home/SetupOptions";
import { AuthorityStrip } from "@/components/home/AuthorityStrip";
import { CareList } from "@/components/home/CareList";
import { PRICE } from "@/data/global";
import { LICENCE_FROM, aed } from "@/data/packages";
import { FAQ_GROUPS } from "@/data/faqs";

const ASKED = [
  "Can a foreigner own 100% of a UAE company?",
  "Can I set up a company without travelling to the UAE?",
  "How long does it take?",
  "Can you guarantee a bank account?",
];
const QUESTIONS = ASKED.map((q) => FAQ_GROUPS.flatMap((g) => g.items).find((x) => x.q === q)).filter((x) => !!x);

export const Route = createFileRoute("/")({
  head: () => seo({
    title: "Soft Bridge | Company formation in the UAE, USA and UK",
    description: `Launch your company in the UAE, USA or UK. UAE licence from ${aed(LICENCE_FROM)}, US LLC ${PRICE.usa.text}, UK limited company ${PRICE.uk.text}, with the price in writing before you pay.`,
    path: "/",
    extraScripts: [faqJsonLd(QUESTIONS)],
  }),
  component: Home,
});

const STEPS: [string, string][] = [
  ["Tell us the business", "You get the licence, the authority and the price in writing."],
  ["Send your passport copy", "We prepare the papers. You sign."],
  ["Get your licence", "We file, follow every approval and collect it."],
  ["Start working", "Visas, tax, bank file and renewals stay with us."],
];

function Home() {
  return (
    <PageShell>
      <Launchpad />

      <Trust />
      <SetupOptions />
      <AuthorityStrip />
      <CareList />

      <section className="pb-16 lg:pb-28" id="steps">
        <div className="sb-container">
          <h2 className="sb-h2">Four steps. Your part is small.</h2>
          <ol className="mt-9 grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:mt-14 lg:grid-cols-4">
            {STEPS.map(([t, d], i) => (
              <li key={t}>
                <span aria-hidden className="block text-[68px] font-medium leading-none tracking-[-0.06em] text-primary lg:text-[88px]">{i + 1}</span>
                <h3 className="mt-4 text-[22px] font-medium leading-tight tracking-[-0.03em]">{t}</h3>
                <p className="mt-2 text-[17px] leading-relaxed text-muted-foreground">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <QuoteSection />

      <section className="py-16 lg:py-28">
        <div className="sb-container grid gap-8 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
          <div>
            <h2 className="sb-h2">Questions we hear most</h2>
            <div className="mt-6 flex flex-wrap gap-2.5"><a href="/faq" className="sb-btn-outline">All questions</a><a href="/insights" className="sb-btn-outline">Guides</a></div>
          </div>
          <FaqList items={QUESTIONS} />
        </div>
      </section>
    </PageShell>
  );
}
