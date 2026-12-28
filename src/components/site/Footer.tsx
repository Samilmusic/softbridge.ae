import { Landmark, Link2, Lock, ReceiptText } from "lucide-react";
import { SITE, OFFICE, WA_LINK } from "@/lib/site";
import { Logo } from "@/components/site/Logo";
import { PaymentMarks } from "@/components/site/PaymentMarks";

const COLS = [
  { title: "Plan", links: [
    { l: "Find the right setup", h: "/calculator" },
    { l: "Business Atlas", h: "/atlas" },
    { l: "Compare jurisdictions", h: "/compare" },
    { l: "Official activity search", h: "/activities" },
    { l: "Pricing and payment terms", h: "/pricing" },
  ]},
  { title: "Where", links: [
    { l: "USA company", h: "/usa-company-formation" },
    { l: "UK company", h: "/uk-company-formation" },
    { l: "Singapore company", h: "/singapore-company-formation" },
    { l: "Free zones", h: "/free-zones" },
    { l: "Mainland", h: "/mainland" },
    { l: "Industries", h: "/industries" },
    { l: "Remote company setup", h: "/remote-company-setup" },
    { l: "Corporate services", h: "/services" },
  ]},
  { title: "Soft Bridge", links: [
    { l: "About us", h: "/about" },
    { l: "Dubai office", h: "/dubai-office" },
    { l: "Guides", h: "/insights" },
    { l: "Questions", h: "/faq" },
    { l: "Contact", h: "/contact" },
  ]},
];

/** Methods stated by the owner on 23 December 2026: Stripe payment link or bank transfer, against a Soft Bridge invoice. */
const PAYMENT = [
  { icon: ReceiptText, t: "Invoice first", d: `Issued by ${SITE.name}, with each charge listed.` },
  { icon: Link2, t: "Secure card payment", d: "On Stripe's protected page, by a link we send or when you order a US or UK package." },
  { icon: Landmark, t: "Bank transfer", d: "To the company account written on your invoice." },
  { icon: Lock, t: "No card details here", d: "This website never asks for a card number." },
];

export function Footer() {
  return (
    <footer className="mt-4 px-2 pb-2 md:px-4 md:pb-4">
      <div className="rounded-[36px] bg-white">
        <div className="sb-container grid gap-12 py-14 lg:grid-cols-[1.2fr_2fr] lg:py-20">
          <div className="max-w-md">
            <div className="flex items-center gap-2.5"><Logo size={40} /><span className="text-[24px] font-medium leading-none tracking-[-0.035em]">Soft Bridge</span></div>
            <address className="mt-7 space-y-1 text-[16px] not-italic leading-relaxed text-muted-foreground">
              <a href={OFFICE.mapsUrl} target="_blank" rel="noopener noreferrer" className="block hover:text-foreground">{OFFICE.line1}, {OFFICE.area}<br />{OFFICE.city}, {OFFICE.country}</a>
              <a href={`tel:+${SITE.phoneRaw}`} className="block py-2 lg:pb-0 hover:text-foreground">{SITE.phone}</a>
              <a href={`mailto:${SITE.email}`} className="block py-2 lg:py-0 hover:text-foreground">{SITE.email}</a>
              <a href={WA_LINK} target="_blank" rel="noopener noreferrer" className="block py-2 lg:py-0 hover:text-foreground">WhatsApp</a>
            </address>
            <p className="mt-3 text-[14px] text-muted-foreground">{SITE.hours}, Gulf Standard Time</p>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
            {COLS.map((c) => (
              <div key={c.title}>
                <div className="text-[16px] font-medium">{c.title}</div>
                <ul className="mt-2.5 text-[16px] lg:mt-4 lg:space-y-2.5">
                  {c.links.map((l) => <li key={l.h}><a href={l.h} className="block py-2.5 leading-snug lg:py-0 lg:leading-normal text-muted-foreground transition-colors hover:text-foreground">{l.l}</a></li>)}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="sb-container pb-10 lg:pb-14">
          <section aria-label="Secure payment" className="rounded-[28px] bg-[#F1F4FA] p-6 lg:p-8">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h2 className="text-[20px] font-medium tracking-[-0.03em]">Secure payment</h2>
              <a href="/pricing#payment" className="text-[15px] underline underline-offset-4 hover:text-primary">Payment terms</a>
            </div>
            <ul className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
              {PAYMENT.map(({ icon: I, t, d }) => (
                <li key={t} className="flex gap-3.5">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-primary"><I className="h-5 w-5" aria-hidden /></span>
                  <span><span className="block text-[16px] font-medium leading-snug">{t}</span><span className="mt-0.5 block text-[14.5px] leading-snug text-muted-foreground">{d}</span></span>
                </li>
              ))}
            </ul>
            <div className="mt-6 border-t border-[#DCE3F1] pt-5"><PaymentMarks /></div>
          </section>
        </div>
        <div className="sb-container"><div className="space-y-2 border-t border-border py-7 text-[13px] leading-relaxed text-muted-foreground">        <p>
          © {new Date().getFullYear()} {SITE.name}. Registration No. <span className="tabular-nums">{SITE.registrationNumber}</span>. Registered address: {SITE.registeredAddress}.
        </p>
        <p>
          Soft Bridge is an independent business setup consultancy. Free zone and government authority names and logos belong to their owners, are used for identification only and do not imply partnership, authorisation or endorsement.
          Licences, visas and bank accounts are granted at the sole discretion of the relevant authority or bank.
        </p>
        <p>
          Map: contains modified Copernicus Sentinel data 2026; Natural Earth; terrain from Mapzen Terrain Tiles; buildings, roads and coastline © OpenStreetMap contributors, Overture Maps Foundation. Activity records come from each authority's published list, linked on the page where they appear.
          {" "}<a href="/privacy-policy" className="underline underline-offset-2 hover:text-foreground">Privacy</a>{" · "}<a href="/terms" className="underline underline-offset-2 hover:text-foreground">Terms</a>{" · "}<a href="/login" className="underline underline-offset-2 hover:text-foreground">Existing client sign-in</a>
        </p>
        </div></div>
      </div>
    </footer>
  );
}
