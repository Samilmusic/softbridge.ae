import { createFileRoute } from "@tanstack/react-router";
import { PageShell, PageHero, Section, FactList, CtaBand, seo, breadcrumbJsonLd } from "@/components/platform/ui";
import { SITE, OFFICE, TRACK_RECORD } from "@/lib/site";
import { CONSULTATION_LANGUAGES, TEAM } from "@/data/team";
import { OfficePhotos, Partnerships, Reviews, Stories } from "@/components/platform/Proof";
import { FREE_ZONES } from "@/data";
import { ACTIVITY_SOURCES, TOTAL_ACTIVITIES } from "@/lib/activities";
import { PHOTOS } from "@/components/platform/Photo";

export const Route = createFileRoute("/about")({
  head: () => seo({
    title: "About Soft Bridge | UAE company formation consultancy, Business Bay",
    description: "Soft Bridge FZE LLC is an independent UAE company formation consultancy. Who we are, how we work, where to find us and what we will and will not promise.",
    path: "/about",
    extraScripts: [breadcrumbJsonLd([{ name: "About", path: "/about" }])],
  }),
  component: Page,
});


function Page() {
  return (
    <PageShell>
      <PageHero still="dubai-towers" crumbs={[{ label: "About" }]} title="An independent guide to setting up in the UAE"
        lead="Soft Bridge helps founders and companies choose where and how to incorporate in the United Arab Emirates, then handles the licence, visas and the paperwork that follows." photo={PHOTOS.downtown} />

      <Section title="How we work">
        <div className="grid gap-x-16 gap-y-0 border-t border-foreground/12 md:grid-cols-2">
          {[
            ["The answer before the form", "You can find your route, activity and options on this site without giving us a phone number. We ask for contact details when you want a quotation or a meeting."],
            ["Official sources, named", `Our activity search holds ${TOTAL_ACTIVITIES.toLocaleString("en")} records read from ${ACTIVITY_SOURCES.length} lists published by the authorities themselves. Where we hold no list, we say so.`],
            ["Fees we can stand behind", "We publish a fee only after checking it against the authority's schedule and dating the check. Everything else is quoted in writing, authority fees and our charge on separate lines."],
            ["No promises that are not ours to make", "Licences, visas and bank accounts are decided by the authority or the bank. We prepare the strongest application we can and tell you plainly where the risk is."],
          ].map(([t, d]) => (
            <div key={t} className="border-b border-foreground/12 py-6">
              <h3 className="font-display text-[26px] leading-tight">{t}</h3>
              <p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">{d}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section className="sb-tint border-y border-foreground/10" title="The team">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TEAM.map((p) => (
            <li key={p.name} className="sb-card flex flex-col p-3">
              <img src={p.photo} alt={`${p.name}, ${p.role}`} loading="lazy" width={800} height={800} className="mx-auto mt-3 aspect-square h-auto w-[82%] rounded-full object-cover" />
              <div className="flex flex-1 flex-col px-2.5 pb-3 pt-4">
                <h3 className="text-[24px] font-medium leading-tight tracking-[-0.035em]">{p.name}</h3>
                <p className="mt-0.5 text-[16px] text-primary">{p.role}</p>
                <p className="mt-2.5 text-[16px] leading-relaxed text-muted-foreground">{p.text}</p>
                <dl className="mt-4 space-y-2 border-t border-foreground/10 pt-4 text-[15px]">
                  <div><dt className="text-muted-foreground">Responsible for</dt><dd>{p.does.join(", ")}</dd></div>
                  {p.languages && <div><dt className="text-muted-foreground">Consults in</dt><dd>{p.languages.join(", ")}</dd></div>}
                </dl>
                {p.meets && <a href="/book-consultation" className="sb-link mt-4 text-[15px]">Book a meeting</a>}
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-[17px] leading-relaxed">You can meet us in {CONSULTATION_LANGUAGES.map(([l, who], i) => <span key={l}>{i ? (i === CONSULTATION_LANGUAGES.length - 1 ? " or " : ", ") : ""}<span className="font-medium">{l}</span> with {who}</span>)}, in Business Bay or online.</p>
      </Section>
      <OfficePhotos />
      <Stories />
      <Reviews />
      <Partnerships />

      <Section id="company" title="Check who you are dealing with" lead="Compare these details with your invoice before you pay.">
        <div className="max-w-3xl">
          <FactList rows={[
            { label: "Legal name", value: SITE.name },
            { label: "Registration number", value: <span className="tabular-nums">{SITE.registrationNumber}</span> },
            { label: "Registered address", value: SITE.registeredAddress },
            { label: "Client office", value: <>{OFFICE.full}. <a className="sb-link" href="/dubai-office">Directions</a></> },
            { label: "Coverage", value: `All seven emirates: mainland licensing and ${FREE_ZONES.length} free zones and offshore registries` },
            { label: "Experience", value: `${TRACK_RECORD.headline}, most often in ${TRACK_RECORD.most.map((m) => m.name).join(", ")}` },
            { label: "Languages", value: "English, Filipino, Urdu" },
            { label: "Invoices", value: <>Issued by {SITE.name}, with authority fees and our own charge on separate lines</> },
            { label: "How you pay", value: "By card on a Stripe payment link we send you, or by transfer to the company bank account written on the invoice. We never ask for card details on this website, by phone or on WhatsApp." },
            { label: "Before you pay", value: <>If payment details reach you from another number or address, call <a className="sb-link" href={`tel:+${SITE.phoneRaw}`}>{SITE.phone}</a> first</> },
            { label: "Contact", value: <><a className="sb-link" href={`tel:+${SITE.phoneRaw}`}>{SITE.phone}</a>, <a className="sb-link" href={`mailto:${SITE.email}`}>{SITE.email}</a></> },
          ]} />
          <p className="mt-6 text-[14.5px] leading-relaxed text-muted-foreground">Soft Bridge is an independent consultancy. We are not a government body and are not part of, or endorsed by, any authority or free zone named on this site.</p>
        </div>
      </Section>
      <CtaBand />
    </PageShell>
  );
}
