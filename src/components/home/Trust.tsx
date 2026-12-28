// Who does the work and where to find them. People, address and record are the real ones; an office photograph
// appears here by itself once one is added to OFFICE_PHOTOS in src/data/proof.ts.
import { OFFICE_PHOTOS } from "@/data/proof";
import { CONSULTATION_LANGUAGES, TEAM } from "@/data/team";
import { OFFICE, SITE, TRACK_RECORD } from "@/lib/site";
import "./sections.css";

export function Trust() {
  const photo = OFFICE_PHOTOS[0];
  const last = TRACK_RECORD.most.length - 1;
  return (
    <section id="team" className="py-16 lg:py-28">
      <div className="sb-container">
        <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr] lg:items-end lg:gap-16">
          <h2 className="sb-h2 lg:!text-[56px] lg:!leading-none">The people who open your company</h2>
          <p className="text-[18px] leading-relaxed text-[#2F374E] lg:text-[19px]">
            {TRACK_RECORD.headline}, most often with {TRACK_RECORD.most.map((m, k) => <span key={m.name}>{k === 0 ? "" : k === last ? " and " : ", "}<a href={m.to} className="sb-link whitespace-nowrap">{m.name}</a></span>)}.
          </p>
        </div>
        <ul className="hs-team">
          {TEAM.map((p) => (
            <li key={p.name}>
              <div className="hs-window"><img src={p.portrait} alt={`${p.name}, ${p.role}`} loading="lazy" width={720} height={932} /></div>
              <h3>{p.name}</h3>
              <p className="hs-role">{p.role}</p>
              <p className="hs-does">{p.text}</p>
              {p.meets && <a href="/book-consultation" className="sb-link">Book a meeting<span className="sr-only"> with {p.name}</span></a>}
            </li>
          ))}
        </ul>
        <div className={`mt-12 overflow-hidden rounded-[28px] bg-[var(--night)] text-white lg:mt-20 lg:rounded-[36px] ${photo ? "lg:grid lg:grid-cols-2" : ""}`}>
          {photo && <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} loading="lazy" className="h-full max-h-[560px] w-full object-cover" />}
          <div className={`grid gap-8 p-6 sm:p-9 lg:p-14 ${photo ? "" : "lg:grid-cols-[1.25fr_1fr] lg:gap-16"}`}>
            <div className="flex flex-col justify-between gap-8">
              <h3 className="text-[34px] leading-[1.02] !text-white lg:text-[52px]">Meet us in {OFFICE.area}</h3>
              <div className="flex flex-wrap gap-2.5">
                <a href="/book-consultation?topic=Office%20visit" className="sb-btn-light !bg-white">Book a visit</a>
                <a href={OFFICE.directionsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[52px] items-center rounded-full border border-white/35 px-6 text-[16px] font-medium transition-colors hover:bg-white hover:text-foreground">Get directions</a>
              </div>
            </div>
            <dl className="text-[17px] leading-snug">
              {([["Office", `${OFFICE.line1}, ${OFFICE.area}, ${OFFICE.city}`], ["Hours", `${SITE.hours}, by appointment`], ["Languages", CONSULTATION_LANGUAGES.map(([l, who]) => `${l} with ${who}`).join(", ")], ["Not in Dubai?", "We meet by video too"]] as const).map(([k, v]) => (
                <div key={k} className="grid gap-1 border-t border-white/20 py-4 first:border-0 first:pt-0 last:pb-0 sm:grid-cols-[130px_1fr]"><dt className="text-white/70">{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
