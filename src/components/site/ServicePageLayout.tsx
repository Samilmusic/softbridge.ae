import { GuideLinks } from "@/components/platform/GuideLinks";
import { EnquiryForm } from "@/components/platform/EnquiryForm";
import { FaqList, Notice, PageHero, PageShell, Section, Steps } from "@/components/platform/ui";

export type ServicePageConfig = {
  name: string;
  title: string;
  lead: string;
  notice?: string;
  included: { title: string; text: string }[];
  steps: string[];
  faqs: { q: string; a: string }[];
};

export function ServicePageLayout({ config }: { config: ServicePageConfig }) {
  return (
    <PageShell>
      <PageHero title={config.title} lead={config.lead} crumbs={[{ label: "Services", to: "/services" }, { label: config.name }]}>
        <a href="#quote" className="sb-btn">Get my price</a>
        <a href={`/book-consultation?topic=${encodeURIComponent(config.name)}`} className="sb-btn-outline">Speak to a consultant</a>
      </PageHero>
      <Section title="What we do for you" className="!pt-6">
        <div className="sb-panel grid gap-x-12 gap-y-7 p-6 sm:grid-cols-2 md:p-10 lg:grid-cols-3">
          {config.included.map((s) => (
            <div key={s.title}>
              <h3 className="text-[19px] font-medium tracking-tight">{s.title}</h3>
              <p className="mt-1.5 text-[16px] leading-relaxed text-muted-foreground">{s.text}</p>
            </div>
          ))}
        </div>
        {config.notice && <div className="mt-4"><Notice>{config.notice}</Notice></div>}
      </Section>
      <Section title="How it goes" className="!pt-0"><Steps items={config.steps} /></Section>
      <section id="quote" className="sb-container scroll-mt-24 pb-14 md:pb-20">
        <div className="sb-dark grid gap-8 rounded-[36px] p-5 sm:p-8 md:p-14 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
          <div>
            <h2 className="sb-h2">Get your price in writing</h2>
            <p className="sb-lead mt-4">A consultant replies within one working day with the authority's fees and our own charge on separate lines.</p>
          </div>
          <EnquiryForm interest={config.name} title="Your quotation" submitLabel="Send me the price" />
        </div>
      </section>
      <Section title="Questions" className="!pt-0"><FaqList items={config.faqs} /></Section>
      <GuideLinks />
    </PageShell>
  );
}
