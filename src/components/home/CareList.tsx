import { ArrowRight } from "lucide-react";

const JOBS: [string, string, string][] = [
  ["Trade licence", "Mainland or free zone. We file it and collect it.", "/services#company-formation"],
  ["Residence visas", "Permit, medical test and Emirates ID.", "/services/residency-relocation"],
  ["Bank account file", "We prepare it. The bank decides.", "/services/banking-preparation"],
  ["Tax registration", "Registration, bookkeeping and filing dates.", "/services/aml-compliance"],
  ["Office or desk", "The size your licence needs.", "/services#business-infrastructure"],
  ["Yearly renewals", "Renewed before anything expires.", "/services/operational-support"],
];

export function CareList() {
  return (
    <section id="work" className="py-16 lg:py-28">
      <div className="sb-container grid gap-8 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
        <h2 className="sb-h2">What we take care of</h2>
        <ul>
          {JOBS.map(([t, d, href]) => (
            <li key={t} className="border-t border-foreground/12 last:border-b">
              <a href={href} className="group grid grid-cols-[1fr_auto] items-center gap-x-5 py-4 sm:grid-cols-[1fr_1.3fr_auto] lg:py-5">
                <h3 className="col-start-1 row-start-1 text-[21px] leading-tight transition-colors group-hover:text-primary lg:text-[24px]">{t}</h3>
                <p className="col-start-1 row-start-2 mt-1 text-[16.5px] leading-snug text-muted-foreground sm:col-start-2 sm:row-start-1 sm:mt-0 lg:text-[17.5px]">{d}</p>
                <ArrowRight className="col-start-2 row-start-1 h-5 w-5 text-foreground/40 sm:col-start-3 transition-transform group-hover:translate-x-1 group-hover:text-primary" aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
