import { createFileRoute } from "@tanstack/react-router";
import { PageShell, FaqList, breadcrumbJsonLd, faqJsonLd, seo } from "@/components/platform/ui";
import { BusinessSimulator } from "@/components/simulator/BusinessSimulator";
import { QuoteSection } from "@/components/home/QuoteSection";
import { FREE_ZONES } from "@/data";
import { FAQ_GROUPS } from "@/data/faqs";

const PATH = "/uae-company-formation";
const ASKED = ["Can a foreigner own 100% of a UAE company?", "Which free zone is best?", "Can I set up a company without travelling to the UAE?", "Is there corporate tax in the UAE?"];
const QUESTIONS = ASKED.map((q) => FAQ_GROUPS.flatMap((g) => g.items).find((x) => x.q === q)).filter((x) => !!x);

/** The UAE journey: the simulator that used to open the homepage, with the quotation form its plan leads to. */
export const Route = createFileRoute("/uae-company-formation")({
  head: () => seo({
    title: "UAE Company Formation: Licence, Visa and Cost | Soft Bridge",
    description: `Describe your business and see the activity, jurisdiction, licence, visas and cost of your UAE company. Mainland or ${FREE_ZONES.length} free zones and registries, with a written price before you pay.`,
    path: PATH,
    extraScripts: [breadcrumbJsonLd([{ name: "UAE company formation", path: PATH }]), faqJsonLd(QUESTIONS)],
  }),
  component: Page,
});

function Page() {
  return (
    <PageShell home>
      <BusinessSimulator />
      <div className="h-16 lg:h-24" />
      <QuoteSection />
      <section className="py-16 lg:py-28">
        <div className="sb-container grid gap-8 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
          <div>
            <h2 className="sb-h2">Questions about the UAE</h2>
            <div className="mt-6 flex flex-wrap gap-2.5"><a href="/pricing" className="sb-btn-outline">UAE prices</a><a href="/free-zones" className="sb-btn-outline">Free zones</a><a href="/mainland" className="sb-btn-outline">Mainland</a></div>
          </div>
          <FaqList items={QUESTIONS} />
        </div>
      </section>
    </PageShell>
  );
}
