// Everything we do for a company. On wide screens the window beside the list shows the job being pointed at.
import * as React from "react";
import { ArrowRight } from "lucide-react";
import "./sections.css";

const JOBS: { id: string; name: string; text: string; href: string }[] = [
  { id: "licence", name: "Trade licence", text: "Mainland or free zone. We file it and collect it.", href: "/services#company-formation" },
  { id: "visas", name: "Residence visas", text: "Permit, medical test and Emirates ID.", href: "/services/residency-relocation" },
  { id: "bank", name: "Bank account file", text: "We prepare it. The bank decides.", href: "/services/banking-preparation" },
  { id: "tax", name: "Tax registration", text: "Registration, bookkeeping and filing dates.", href: "/services/aml-compliance" },
  { id: "office", name: "Office or desk", text: "The size your licence needs.", href: "/services#business-infrastructure" },
  { id: "renewals", name: "Yearly renewals", text: "Renewed before anything expires.", href: "/services/operational-support" },
];

export function CareList() {
  const [on, setOn] = React.useState(JOBS[0].id);
  return (
    <section id="work" className="py-16 lg:py-28">
      <div className="sb-container hs-care">
        <h2 className="sb-h2 lg:!text-[56px] lg:!leading-none">What we take care of</h2>
        <div className="hs-window hs-view" aria-hidden>
          {JOBS.map((j) => <img key={j.id} src={`/media/care/${j.id}.webp`} alt="" width={880} height={1050} loading="lazy" decoding="async" data-on={j.id === on || undefined} />)}
        </div>
        <ul className="hs-jobs">
          {JOBS.map((j) => (
            <li key={j.id} data-on={j.id === on || undefined}>
              <a href={j.href} onPointerEnter={() => setOn(j.id)} onFocus={() => setOn(j.id)}>
                <img src={`/media/care/${j.id}-s.webp`} alt="" width={240} height={240} loading="lazy" decoding="async" />
                <div><h3>{j.name}</h3><p>{j.text}</p></div>
                <i aria-hidden><ArrowRight /></i>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
