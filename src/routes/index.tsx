import { createFileRoute } from "@tanstack/react-router";
import { PageShell, FaqList, faqJsonLd, seo } from "@/components/platform/ui";
import { WorldDesk } from "@/components/desk/WorldDesk";
import { QuoteSection } from "@/components/home/QuoteSection";
import { Trust } from "@/components/home/Trust";
import { Countries } from "@/components/home/Countries";
import { Steps } from "@/components/home/Steps";
import { PRICE } from "@/data/global";
import { LICENCE_FROM, aed } from "@/data/packages";
import { FAQ_GROUPS } from "@/data/faqs";

const ASKED = [
  "Should I open a UAE, US or UK company?",
  "Can I open a US LLC or a UK Ltd without living there?",
  "Can I open a Singapore company from the UAE?",
  "Can a foreigner own 100% of a UAE company?",
  "How long does each company take?",
  "What do I pay after the first year?",
  "Can you guarantee a bank account?",
];
const QUESTIONS = ASKED.map((q) => FAQ_GROUPS.flatMap((g) => g.items).find((x) => x.q === q)).filter((x) => !!x);

export const Route = createFileRoute("/")({
  head: () => seo({
    title: "Soft Bridge | Company formation in the UAE, USA, UK and Singapore",
    description: `Open a UAE, US, UK or Singapore company with one team. UAE licence from ${aed(LICENCE_FROM)}, US LLC ${PRICE.usa.text}, UK Ltd ${PRICE.uk.text}, Singapore quoted in writing. You see the price before you pay.`,
    path: "/",
    extraScripts: [faqJsonLd(QUESTIONS)],
  }),
  component: Home,
});

function Home() {
  return (
    <PageShell>
      <WorldDesk />

      <Countries />
      <Trust />
      <Steps />
      <QuoteSection choose />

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
