import { createFileRoute } from "@tanstack/react-router";
import { PageShell, PageHero, Section, FactList, CtaBand, seo, breadcrumbJsonLd } from "@/components/platform/ui";
import { SITE, OFFICE, officeIsOpen } from "@/lib/site";
import { FREE_ZONES } from "@/data";
import { ACTIVITY_SOURCES, TOTAL_ACTIVITIES } from "@/lib/activities";
import { PHOTOS } from "@/components/platform/Photo";
import aliImg from "@/assets/team/ali.webp";
import samilImg from "@/assets/team/samil.webp";
import chaiImg from "@/assets/team/chai.webp";
import mahiImg from "@/assets/team/mahi.webp";

export const Route = createFileRoute("/about")({
  head: () => seo({
    title: "About Soft Bridge | UAE company formation consultancy, Business Bay",
    description: "Soft Bridge FZE LLC is an independent UAE company formation consultancy. Who we are, how we work, where to find us and what we will and will not promise.",
    path: "/about",
    extraScripts: [breadcrumbJsonLd([{ name: "About", path: "/about" }])],
  }),
  component: Page,
});

const TEAM = [
  { photo: chaiImg, name: "Chai", role: "Chief executive", text: "Leads the company, its operations and its growth." },
  { photo: samilImg, name: "Samil", role: "Manager", text: "Runs client experience, operations and project coordination." },
  { photo: aliImg, name: "Ali", role: "Sales", text: "Helps clients find the right structure and jurisdiction." },
  { photo: mahiImg, name: "Mahi", role: "Documents processing", text: "Manages documents, applications and processing." },
];

function Page() {
  const open = officeIsOpen();
  return (
    <PageShell>
      <PageHero crumbs={[{ label: "About" }]} title="An independent guide to setting up in the UAE"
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

      <Section className="sb-sand border-y border-foreground/10" title="The team">
        <ul className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
          {TEAM.map((p) => (
            <li key={p.name}>
              <img src={p.photo} alt={`${p.name}, ${p.role}`} loading="lazy" className="aspect-[4/5] w-full rounded-[4px] object-cover" />
              <p className="mt-3 font-display text-[24px] leading-tight">{p.name}</p>
              <p className="text-[14.5px] text-[var(--champagne-deep)]">{p.role}</p>
              <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">{p.text}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Company details">
        <div className="max-w-3xl">
          <FactList rows={[
            { label: "Legal name", value: SITE.name },
            { label: "Registration number", value: <span className="tabular-nums">{SITE.registrationNumber}</span> },
            { label: "Registered address", value: SITE.registeredAddress },
            { label: "Client office", value: <>{OFFICE.full}{open ? "" : ". Opens 25 December 2026."} <a className="sb-link" href="/dubai-office">Directions</a></> },
            { label: "Coverage", value: `All seven emirates: mainland licensing and ${FREE_ZONES.length} free zones and offshore registries` },
            { label: "Languages", value: "English, Arabic, Persian" },
            { label: "Contact", value: <><a className="sb-link" href={`tel:+${SITE.phoneRaw}`}>{SITE.phone}</a>, <a className="sb-link" href={`mailto:${SITE.email}`}>{SITE.email}</a></> },
          ]} />
          <p className="mt-6 text-[14.5px] leading-relaxed text-muted-foreground">Soft Bridge is an independent consultancy. We are not a government body and are not part of, or endorsed by, any authority or free zone named on this site.</p>
        </div>
      </Section>
      <CtaBand />
    </PageShell>
  );
}
