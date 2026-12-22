import { SITE, OFFICE, WA_LINK, officeIsOpen } from "@/lib/site";
import { Mail, MapPin, Phone, MessageCircle } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { MAINLAND } from "@/data";
import { SERVICE_CATEGORIES } from "@/data/services";

const COLS = [
  { title: "Company formation", links: [
    { l: "Free zone directory", h: "/free-zones" },
    { l: "Mainland company formation", h: "/mainland" },
    ...MAINLAND.slice(0, 4).map((m) => ({ l: `${m.emirate} Mainland`, h: `/mainland/${m.slug}` })),
    { l: "Remote company setup", h: "/remote-company-setup" },
    { l: "Industries", h: "/industries" },
  ]},
  { title: "Services", links: [
    ...SERVICE_CATEGORIES.map((c) => ({ l: c.name, h: `/services#${c.slug}` })),
    { l: "Digital solutions", h: "/digital-solutions" },
  ]},
  { title: "Plan your setup", links: [
    { l: "Book a consultation", h: "/book-consultation" },
    { l: "Setup cost calculator", h: "/calculator" },
    { l: "Pricing & payment terms", h: "/pricing" },
    { l: "AI structure advisor", h: "/advisor" },
    { l: "Knowledge centre", h: "/insights" },
    { l: "FAQ", h: "/faq" },
  ]},
  { title: "Soft Bridge", links: [
    { l: "About us", h: "/about" },
    { l: "Dubai office", h: "/dubai-office" },
    { l: "Contact", h: "/contact" },
    { l: "Client portal", h: "/login" },
    { l: "Privacy policy", h: "/privacy-policy" },
    { l: "Terms & conditions", h: "/terms" },
  ]},
];

export function Footer() {
  const open = officeIsOpen();
  return (
    <footer className="sb-dark mt-0">
      <div className="mx-auto grid max-w-[1320px] gap-12 px-5 py-14 lg:grid-cols-[1.25fr_2.75fr] lg:px-8">
        <div className="max-w-sm">
          <div className="flex items-center gap-3">
            <Logo size={44} />
            <div className="leading-tight">
              <div className="font-display text-[15px] font-semibold text-white">Soft Bridge</div>
              <div className="text-[10px] uppercase tracking-[0.2em] text-white/60">{SITE.tagline}</div>
            </div>
          </div>
          <p className="sb-muted mt-5 text-sm leading-relaxed">
            Company formation, corporate services and business technology for founders and companies establishing or expanding in the UAE.
          </p>
          <address className="mt-6 space-y-3 text-sm not-italic text-white/85">
            <a href={OFFICE.mapsUrl} target="_blank" rel="noopener noreferrer" className="flex items-start gap-3 hover:text-white">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brass" aria-hidden />
              <span>
                <span className="block font-medium text-white">Dubai office{open ? "" : " — opening 25 December 2026"}</span>
                {OFFICE.line1}<br />{OFFICE.area}, {OFFICE.city}, {OFFICE.country}
              </span>
            </a>
            <a href={`tel:+${SITE.phoneRaw}`} className="flex items-center gap-3 hover:text-white"><Phone className="h-4 w-4 shrink-0 text-brass" aria-hidden />{SITE.phone}</a>
            <a href={WA_LINK} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 hover:text-white"><MessageCircle className="h-4 w-4 shrink-0 text-brass" aria-hidden />WhatsApp</a>
            <a href={`mailto:${SITE.email}`} className="flex items-center gap-3 hover:text-white"><Mail className="h-4 w-4 shrink-0 text-brass" aria-hidden />{SITE.email}</a>
          </address>
          <p className="sb-muted mt-4 text-xs">{SITE.hours} (Gulf Standard Time)</p>
        </div>

        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
          {COLS.map((c) => (
            <div key={c.title}>
              <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/60">{c.title}</div>
              <ul className="mt-4 space-y-2.5 text-sm">
                {c.links.map((l) => <li key={l.h + l.l}><a href={l.h} className="text-white/80 transition-colors hover:text-white">{l.l}</a></li>)}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto max-w-[1320px] space-y-2 px-5 py-6 text-xs leading-relaxed text-white/55 lg:px-8">
          <p>
            © {new Date().getFullYear()} {SITE.name}. Registration No. <span className="tabular-nums">{SITE.registrationNumber}</span>. Registered address: {SITE.registeredAddress}.
          </p>
          <p>
            Soft Bridge is an independent business setup consultancy. Free zone and government authority names are used for identification only and do not imply partnership, authorisation or endorsement.
            Licences, visas and bank accounts are granted at the sole discretion of the relevant authority or bank.
          </p>
        </div>
      </div>
    </footer>
  );
}
