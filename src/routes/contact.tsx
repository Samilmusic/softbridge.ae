import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { MapPin, Phone, Mail, Clock, MessageCircle, CalendarDays } from "lucide-react";
import { PageShell, PageHero, Section, seo, breadcrumbJsonLd } from "@/components/platform/ui";
import { EnquiryForm } from "@/components/platform/EnquiryForm";
import { OFFICE, SITE, WA_LINK, officeIsOpen } from "@/lib/site";

export const Route = createFileRoute("/contact")({
  validateSearch: z.object({ topic: z.string().max(160).optional() }),
  head: () => seo({
    title: "Contact Soft Bridge — Business Bay, Dubai",
    description: "Contact Soft Bridge about UAE company setup, visas, banking preparation, compliance or digital solutions. Phone, WhatsApp, email, or visit our Business Bay office.",
    path: "/contact",
    extraScripts: [breadcrumbJsonLd([{ name: "Contact", path: "/contact" }])],
  }),
  component: Page,
});

function Page() {
  const { topic } = Route.useSearch();
  const open = officeIsOpen();
  return (
    <PageShell>
      <PageHero eyebrow="Contact" crumbs={[{ label: "Contact" }]} title="Tell us what you are setting up" lead="A consultant replies within one working day. If you already know what you need, book a time directly." />
      <Section>
        <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr]">
          <EnquiryForm kind="contact" interest={topic} title="Send us a message" submitLabel="Send message" messageLabel="How can we help?" />
          <div className="space-y-8">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              <a href="/book-consultation" className="sb-card flex items-start gap-3 p-4 transition-colors hover:border-foreground/40"><CalendarDays className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden /><span><strong className="block text-[15px]">Book a consultation</strong><span className="text-sm text-muted-foreground">Pick a time, in person or online</span></span></a>
              <a href={WA_LINK} target="_blank" rel="noopener noreferrer" className="sb-card flex items-start gap-3 p-4 transition-colors hover:border-foreground/40"><MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden /><span><strong className="block text-[15px]">WhatsApp</strong><span className="text-sm text-muted-foreground">{SITE.phone}</span></span></a>
            </div>
            <address className="not-italic">
              <ul className="space-y-4 text-[15px]">
                <li className="flex gap-3"><Phone className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden /><a className="sb-link" href={`tel:+${SITE.phoneRaw}`}>{SITE.phone}</a></li>
                <li className="flex gap-3"><Mail className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden /><a className="sb-link" href={`mailto:${SITE.email}`}>{SITE.email}</a></li>
                <li className="flex gap-3"><Clock className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden /><span>Monday to Friday, 9:00am – 7:00pm (Dubai time)</span></li>
                <li className="flex gap-3"><MapPin className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden /><span>{OFFICE.line1}<br />{OFFICE.area}, {OFFICE.city}, {OFFICE.country}{!open && <span className="block text-sm text-muted-foreground">Opening 25 December 2026</span>}<a className="sb-link mt-1 block text-sm" href="/dubai-office">Office details and directions</a></span></li>
              </ul>
            </address>
          </div>
        </div>
      </Section>
    </PageShell>
  );
}
