import { createFileRoute } from "@tanstack/react-router";
import { MapPin, Phone, Mail, Clock } from "lucide-react";
import { PageShell, PageHero, Section, Notice, CheckList, CtaBand, seo, breadcrumbJsonLd } from "@/components/platform/ui";
import { OFFICE, SITE, WA_LINK, officeIsOpen } from "@/lib/site";

const localBusiness = {
  type: "application/ld+json",
  children: JSON.stringify({
    "@context": "https://schema.org", "@type": "ProfessionalService",
    "@id": `${SITE.website}/dubai-office#office`,
    name: `${SITE.shortName} — Business Bay office`, url: `${SITE.website}/dubai-office`,
    telephone: `+${SITE.phoneRaw}`, email: SITE.email, parentOrganization: { "@id": `${SITE.website}/#organization` },
    address: { "@type": "PostalAddress", streetAddress: OFFICE.line1, addressLocality: `${OFFICE.area}, ${OFFICE.city}`, addressRegion: "Dubai", addressCountry: "AE" },
    openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "09:00", closes: "19:00", validFrom: OFFICE.openingDate }],
    hasMap: OFFICE.mapsUrl,
  }),
};

export const Route = createFileRoute("/dubai-office")({
  head: () => seo({
    title: "Dubai Office — Park Lane Tower, Business Bay | Soft Bridge",
    description: "Visit Soft Bridge at Office 1017, Park Lane Tower, Business Bay, Dubai. Opening 25 December 2026 for consultations, client onboarding and document signing.",
    path: "/dubai-office",
    extraScripts: [breadcrumbJsonLd([{ name: "Dubai office", path: "/dubai-office" }]), localBusiness],
  }),
  component: Page,
});

function Page() {
  const open = officeIsOpen();
  return (
    <PageShell>
      <PageHero eyebrow="Dubai office" crumbs={[{ label: "Dubai office" }]} title="Park Lane Tower, Business Bay" lead={open ? "Our Dubai office is open for consultations, client onboarding, document signing and partner meetings." : "Our new Dubai office opens on 25 December 2026. In-person consultations can be booked now for dates from opening day; online consultations are available today."}>
        <a href="/book-consultation?topic=Office%20visit" className="sb-btn">Book a visit</a>
        <a href={OFFICE.directionsUrl} target="_blank" rel="noopener noreferrer" className="sb-btn-outline">Get directions</a>
      </PageHero>

      <Section>
        <div className="grid gap-10 lg:grid-cols-[1fr_1.3fr]">
          <div>
            {!open && <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-[13px] font-medium"><span className="h-1.5 w-1.5 rounded-full bg-brass" aria-hidden />Opening 25 December 2026</p>}
            <address className="not-italic">
              <ul className="space-y-5 text-[15px]">
                <li className="flex gap-3"><MapPin className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden /><span><strong className="block">Soft Bridge</strong>{OFFICE.line1}<br />{OFFICE.area}, {OFFICE.city}<br />{OFFICE.country}</span></li>
                <li className="flex gap-3"><Clock className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden /><span><strong className="block">Hours</strong>Monday to Friday, 9:00am – 7:00pm (Dubai time)<br /><span className="text-muted-foreground">Visits by appointment</span></span></li>
                <li className="flex gap-3"><Phone className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden /><span><a className="sb-link" href={`tel:+${SITE.phoneRaw}`}>{SITE.phone}</a> · <a className="sb-link" href={WA_LINK} target="_blank" rel="noopener noreferrer">WhatsApp</a></span></li>
                <li className="flex gap-3"><Mail className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden /><a className="sb-link" href={`mailto:${SITE.email}`}>{SITE.email}</a></li>
              </ul>
            </address>
            <h2 className="sb-h3 mt-10 mb-4">What happens here</h2>
            <CheckList items={["Setup consultations in English, Arabic or Persian", "Client onboarding and KYC document review", "Signing of incorporation and banking documents", "Partner and investor meetings", "Handover of licences, visas and company documents"]} />
          </div>
          <div>
            <div className="overflow-hidden rounded-xl border border-border bg-muted">
              <iframe title="Map: Park Lane Tower, Business Bay, Dubai" src={OFFICE.mapsEmbedUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="block h-[380px] w-full border-0 md:h-[460px]" />
            </div>
            <p className="mt-3 text-[13px] text-muted-foreground">Map not loading? <a className="sb-link" href={OFFICE.mapsUrl} target="_blank" rel="noopener noreferrer">Open Park Lane Tower in Google Maps</a>.</p>
          </div>
        </div>
      </Section>

      <Section className="border-t border-border bg-muted/40" eyebrow="Getting here" title="Directions">
        <div className="grid gap-6 md:grid-cols-3">
          {[
            ["By car or taxi", "Ask for Park Lane Tower, Business Bay. Use the directions link above for live routing. Tell us when you book if you need parking guidance and we will send the current arrangements for visitors."],
            ["By metro", "Business Bay is served by the Dubai Metro Red Line at Business Bay station; continue by taxi or on foot depending on the weather. Check the RTA journey planner for the current route."],
            ["On arrival", "Give your name and “Soft Bridge, Office 1017” at reception. Bring your passport or Emirates ID; building security may ask for it."],
          ].map(([t, b]) => (
            <div key={t}><h3 className="sb-h3">{t}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{b}</p></div>
          ))}
        </div>
        <div className="mt-8"><Notice>This is our customer-facing office. The company's registered details are unchanged: {SITE.name}, registration no. {SITE.registrationNumber}, {SITE.registeredAddress}.</Notice></div>
      </Section>
      <CtaBand title="Meet us in Business Bay or online" context="Office visit" />
    </PageShell>
  );
}
