import { SITE, OFFICE, WA_LINK, officeIsOpen } from "@/lib/site";
import { Logo } from "@/components/site/Logo";

const COLS = [
  { title: "Plan", links: [
    { l: "Find the right setup", h: "/calculator" },
    { l: "Business Atlas", h: "/atlas" },
    { l: "Compare jurisdictions", h: "/compare" },
    { l: "Official activity search", h: "/activities" },
    { l: "Pricing and payment terms", h: "/pricing" },
  ]},
  { title: "Where", links: [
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

export function Footer() {
  const open = officeIsOpen();
  return (
    <footer className="sb-dark">
      <div className="sb-container grid gap-12 py-14 lg:grid-cols-[1.3fr_2fr] lg:py-20">
        <div className="max-w-md">
          <div className="flex items-center gap-3">
            <Logo size={40} />
            <span className="font-display text-[26px] leading-none text-white">Soft Bridge</span>
          </div>
          <p className="mt-6 font-display text-[22px] leading-[1.25] text-white/90">Company formation in the United Arab Emirates, from first idea to operating business.</p>
          <address className="mt-7 space-y-1 text-[15px] not-italic leading-relaxed text-white/75">
            <a href={OFFICE.mapsUrl} target="_blank" rel="noopener noreferrer" className="block hover:text-white">
              {OFFICE.line1}, {OFFICE.area}<br />{OFFICE.city}, {OFFICE.country}{open ? "" : " (opens 25 December 2026)"}
            </a>
            <a href={`tel:+${SITE.phoneRaw}`} className="block pt-2 hover:text-white">{SITE.phone}</a>
            <a href={`mailto:${SITE.email}`} className="block hover:text-white">{SITE.email}</a>
            <a href={WA_LINK} target="_blank" rel="noopener noreferrer" className="block hover:text-white">WhatsApp</a>
          </address>
          <p className="mt-3 text-[13px] text-white/50">{SITE.hours}, Gulf Standard Time</p>
        </div>

        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
          {COLS.map((c) => (
            <div key={c.title}>
              <div className="font-display text-[17px] italic text-[var(--gold-soft)]">{c.title}</div>
              <ul className="mt-4 space-y-2.5 text-[15px]">
                {c.links.map((l) => <li key={l.h}><a href={l.h} className="text-white/75 transition-colors hover:text-white">{l.l}</a></li>)}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="sb-hairline opacity-40" />
      <div className="sb-container space-y-2 py-6 text-[12.5px] leading-relaxed text-white/50">
        <p>
          © {new Date().getFullYear()} {SITE.name}. Registration No. <span className="tabular-nums">{SITE.registrationNumber}</span>. Registered address: {SITE.registeredAddress}.
        </p>
        <p>
          Soft Bridge is an independent business setup consultancy. Free zone and government authority names are used for identification only and do not imply partnership, authorisation or endorsement.
          Licences, visas and bank accounts are granted at the sole discretion of the relevant authority or bank.
        </p>
        <p>
          Map data: Natural Earth; terrain from Mapzen Terrain Tiles; buildings, roads and coastline © OpenStreetMap contributors, Overture Maps Foundation. Activity records come from each authority's published list, linked on the page where they appear.
          {" "}<a href="/privacy-policy" className="underline underline-offset-2 hover:text-white">Privacy</a>{" · "}<a href="/terms" className="underline underline-offset-2 hover:text-white">Terms</a>{" · "}<a href="/login" className="underline underline-offset-2 hover:text-white">Existing client sign-in</a>
        </p>
      </div>
    </footer>
  );
}
