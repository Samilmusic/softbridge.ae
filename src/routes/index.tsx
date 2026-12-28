import { createFileRoute } from "@tanstack/react-router";
import { PageShell, FaqList, faqJsonLd, seo } from "@/components/platform/ui";
import { WorldDesk } from "@/components/desk/WorldDesk";
import { QuoteSection } from "@/components/home/QuoteSection";
import { Trust } from "@/components/home/Trust";
import { SetupOptions } from "@/components/home/SetupOptions";
import { AuthorityStrip } from "@/components/home/AuthorityStrip";
import { CareList } from "@/components/home/CareList";
import { Steps } from "@/components/home/Steps";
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
    description: `Start your company in the UAE or expand your business to the US and UK. UAE licence from ${aed(LICENCE_FROM)}, US LLC ${PRICE.usa.text}, UK limited company ${PRICE.uk.text}, with the price in writing before you pay.`,
    path: "/",
    extraScripts: [faqJsonLd(QUESTIONS)],
  }),
  component: Home,
});

function Home() {
  return (
    <PageShell desk>
      <WorldDesk />

      <Trust />
      <SetupOptions />
      <AuthorityStrip />
      <CareList />
      <Steps />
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
