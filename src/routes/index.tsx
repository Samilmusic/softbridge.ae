import { createFileRoute } from "@tanstack/react-router";
import * as React from "react";
import { ArrowRight } from "lucide-react";
import { PageShell, seo } from "@/components/platform/ui";
import { Atlas } from "@/components/atlas/Atlas";
import { EXAMPLES } from "@/components/finder/Finder";
import { FREE_ZONES, INDUSTRIES, zonesIn } from "@/data";
import { ACTIVITY_SOURCES, TOTAL_ACTIVITIES } from "@/lib/activities";
import { OFFICE, SITE, officeIsOpen } from "@/lib/site";
import { PHOTOS, Photo } from "@/components/platform/Photo";

export const Route = createFileRoute("/")({
  head: () => seo({
    title: "Soft Bridge | Start your business in the UAE",
    description: `Tell us your idea and see where it can legally operate: seven mainland authorities, ${FREE_ZONES.length} free zones, official activity lists and verified costs. Meet us in Business Bay, Dubai, or online.`,
    path: "/",
    extraScripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org", "@type": "ProfessionalService", name: SITE.name, url: SITE.website, telephone: SITE.phone, email: SITE.email,
        address: { "@type": "PostalAddress", streetAddress: OFFICE.line1, addressLocality: `${OFFICE.area}, ${OFFICE.city}`, addressCountry: "AE" },
        areaServed: "AE",
      }),
    }],
  }),
  component: Home,
});

const n = (e: string) => zonesIn(e).length;
const TOUR: { emirate: string | null; title: string; body: string }[] = [
  { emirate: "Dubai", title: "Dubai", body: `Mainland licences are issued by the Department of Economy and Tourism. Around the city sit ${n("Dubai")} free zones, from the port at Jebel Ali to the financial centre at DIFC.` },
  { emirate: "Abu Dhabi", title: "Abu Dhabi", body: `The capital licenses mainland companies through its Department of Economic Development. Its ${n("Abu Dhabi")} free zones include the ADGM financial centre on Al Maryah Island and the KEZAD industrial zones.` },
  { emirate: "Ras Al Khaimah", title: "The northern and eastern emirates", body: `Sharjah, Ajman, Umm Al Quwain, Ras Al Khaimah and Fujairah hold ${n("Sharjah") + n("Ajman") + n("Umm Al Quwain") + n("Ras Al Khaimah") + n("Fujairah")} more free zones between the Hajar mountains and two coasts, often at lower cost than the two big cities.` },
];

function Home() {
  const [emirate, setEmirate] = React.useState<string | null>(null);
  const [sel, setSel] = React.useState<string | null>(null);
  const steps = React.useRef<(HTMLElement | null)[]>([]);
  React.useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { const i = Number((e.target as HTMLElement).dataset.i); setSel(null); setEmirate(i === 0 ? null : TOUR[i - 1].emirate); }
    }, { rootMargin: "-48% 0px -48% 0px" });
    steps.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);
  const [idea, setIdea] = React.useState("");
  // Keep the map clear of the text laid over it: to the right on wide screens, in the upper part on phones.
  const [focus, setFocus] = React.useState<{ x: number; y: number } | undefined>(undefined);
  React.useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const set = () => setFocus(mq.matches ? { x: 0.73, y: 0.5 } : { x: 0.5, y: 0.3 });
    set(); mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);
  const open = officeIsOpen();

  return (
    <PageShell>
      {/* The atlas stays in place while the story scrolls over it. The page scrolls normally throughout. */}
      <section className="sb-dark relative" aria-label="The UAE, emirate by emirate">
        <Atlas className="!sticky top-[64px] h-[calc(100svh-64px)] min-h-[560px] lg:top-[72px] lg:h-[calc(100svh-72px)]" emirate={emirate} onEmirate={setEmirate} selectedKey={sel} onSelect={setSel} showList={false} focus={focus} />
        <div className={`pointer-events-none relative z-10 -mt-[max(560px,calc(100svh-64px))] transition-opacity duration-300 lg:-mt-[max(560px,calc(100svh-72px))] ${sel ? "opacity-0" : ""}`}>
          <div ref={(el) => { steps.current[0] = el; }} data-i={0} className="flex min-h-[max(560px,calc(100svh-64px))] items-end lg:min-h-[max(560px,calc(100svh-72px))] lg:items-center">
            <div className="sb-hero-scrim w-full">
              <div className="sb-container pb-7 pt-24 lg:py-0">
                <div className={`max-w-[640px] ${sel ? "" : "pointer-events-auto"}`}>
                  <h1 className="sb-display text-white">Start your business in the UAE.</h1>
                  <p className="mt-5 max-w-[27em] text-[17px] leading-relaxed text-white/80 md:text-[19px]">Seven emirates, seven mainland authorities and {FREE_ZONES.length} free zones. Tell us the idea and we show you where it can legally operate, and what it takes.</p>
                  <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                    <a href="/calculator" className="sb-btn-champagne">Find the right setup for me <ArrowRight className="h-4 w-4" aria-hidden /></a>
                    <a href="/book-consultation" className="inline-flex min-h-[48px] items-center justify-center rounded-[3px] border border-white/35 px-5 text-[15px] font-semibold text-white hover:bg-white/10">Speak to a consultant</a>
                  </div>
                </div>
              </div>
            </div>
          </div>
          {TOUR.map((t, i) => (
            <div key={t.title} ref={(el) => { steps.current[i + 1] = el; }} data-i={i + 1} className="flex min-h-[100svh] items-end pb-20 lg:min-h-[80svh] lg:items-center lg:pb-0">
              <div className="sb-container w-full">
                <div className={`sb-glass-dark max-w-[430px] p-5 lg:p-7 ${sel ? "" : "pointer-events-auto"}`}>
                  <h2 className="font-display text-[30px] leading-[1.05] lg:text-[38px]">{t.title}</h2>
                  <p className="mt-3 text-[15.5px] leading-relaxed text-white/80 lg:text-[16.5px]">{t.body}</p>
                  <p className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[14.5px]">
                    <a className="sb-link" href={`/calculator?emirate=${encodeURIComponent(t.emirate!)}`}>Find my setup in {t.emirate}</a>
                    <a className="sb-link" href="/free-zones">Browse the free zones</a>
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* The idea: the one question that starts everything */}
      <section className="py-16 lg:py-28">
        <div className="sb-container grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-end lg:gap-20">
          <div>
            <p className="sb-eyebrow">Start with the idea</p>
            <h2 className="sb-h1 mt-3"><label htmlFor="home-idea">What kind of business do you want to start?</label></h2>
            <form className="mt-8 flex flex-col gap-3 sm:flex-row" action="/calculator" method="get" onSubmit={(e) => { if (idea.trim().length < 2) { e.preventDefault(); window.location.href = "/calculator"; } }}>
              <input id="home-idea" name="q" className="sb-input !h-[58px] flex-1 !text-[19px]" maxLength={200} autoComplete="off" placeholder="A barbershop in Dubai" value={idea} onChange={(e) => setIdea(e.target.value)} />
              <button type="submit" className="sb-btn !h-[58px] !px-7">Show me <ArrowRight className="h-4 w-4" aria-hidden /></button>
            </form>
            <div className="mt-5 flex flex-wrap gap-2">
              {EXAMPLES.map((x) => <a key={x} className="sb-chip" href={`/calculator?q=${encodeURIComponent(x)}`}>{x}</a>)}
            </div>
          </div>
          <ol className="border-t border-foreground/15">
            {[
              ["Your idea", "In your own words. No form to fill in first."],
              ["Your ideal location", "Mainland or free zone, and which one, with the reasons."],
              ["Your licence", "The matching activity from the authority's published list, with its code where one exists."],
              ["Your setup cost", "Only fees we have verified. Otherwise a written quotation."],
              ["Your next step", "A meeting in Business Bay or online, with your answers already on the table."],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-5 border-b border-foreground/15 py-4">
                <span className="sb-num w-6 shrink-0 text-[22px] leading-none text-[var(--champagne-deep)]">{i + 1}</span>
                <span><span className="block font-display text-[22px] leading-tight">{t}</span><span className="mt-1 block text-[15px] text-muted-foreground">{d}</span></span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Official data, stated plainly */}
      <section className="sb-sand border-y border-foreground/10 py-16 lg:py-24">
        <div className="sb-container grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
          <div>
            <p className="sb-eyebrow">The licence is an activity, not a company type</p>
            <h2 className="sb-h2 mt-3">{TOTAL_ACTIVITIES.toLocaleString("en")} official activities, searchable</h2>
            <p className="sb-lead mt-4">Every UAE licence names one or more activities from the authority's own list. We read those lists directly from {ACTIVITY_SOURCES.length} published sources, kept each code and name as written, and linked every record back to its file.</p>
            <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">Where an authority does not publish a list we could load, we say so and confirm the activity with the authority for you. Dubai's mainland list is one of those today.</p>
            <a className="sb-btn mt-7" href="/activities">Search the activity lists</a>
          </div>
          <ul className="divide-y divide-foreground/15 border-y border-foreground/15 self-start">
            {ACTIVITY_SOURCES.map((s) => (
              <li key={s.key} className="flex items-baseline justify-between gap-6 py-3.5">
                <a className="text-[16px] hover:underline" href={`/activities?list=${s.key}`}>{s.authority}</a>
                <span className="sb-num shrink-0 text-[20px] tabular-nums">{s.count.toLocaleString("en")}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* The office */}
      <section className="py-16 lg:py-28">
        <div className="sb-container grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-20">
          {PHOTOS.businessBay ? <Photo photo={PHOTOS.businessBay} className="aspect-[4/5] w-full lg:aspect-[5/6]" sizes="(min-width:1024px) 50vw, 100vw" /> : null}
          <div className={PHOTOS.businessBay ? "" : "lg:col-span-2 lg:max-w-3xl"}>
            <p className="sb-eyebrow">{open ? "Our office" : "Opening 25 December 2026"}</p>
            <h2 className="sb-h1 mt-3">Talk it through in Business Bay</h2>
            <p className="sb-lead mt-5">{OFFICE.line1}, a few minutes from Downtown Dubai. Bring the idea, leave with the route, the activity and a written, itemised quotation: authority fees and our charge shown separately.</p>
            <div className="mt-8 grid gap-px overflow-hidden rounded-[4px] border border-foreground/15 bg-foreground/15 sm:grid-cols-2">
              <a href="/book-consultation?mode=in_person" className="group bg-[var(--paper)] p-6 transition-colors hover:bg-white">
                <span className="font-display text-[26px] leading-tight">Meet us in Business Bay</span>
                <span className="mt-2 block text-[15px] text-muted-foreground">{OFFICE.line1}</span>
              </a>
              <a href="/book-consultation?mode=online" className="group bg-[var(--paper)] p-6 transition-colors hover:bg-white">
                <span className="font-display text-[26px] leading-tight">Meet us online</span>
                <span className="mt-2 block text-[15px] text-muted-foreground">A video call in English, Arabic or Persian</span>
              </a>
            </div>
            <p className="mt-5 text-[15px] text-muted-foreground">Or call <a className="sb-link" href={`tel:+${SITE.phoneRaw}`}>{SITE.phone}</a>. {SITE.hours.replace("Mon–Fri: ", "Monday to Friday, ")}.</p>
          </div>
        </div>
      </section>

      {/* Directories live on their own pages */}
      <section className="sb-dark py-16 lg:py-24">
        <div className="sb-container">
          <h2 className="sb-h2 max-w-2xl">Prefer to browse?</h2>
          <div className="mt-10 grid gap-x-12 gap-y-0 border-t border-white/15 md:grid-cols-2">
            {[
              ["/free-zones", `${FREE_ZONES.length} free zones`, "Profiles of every zone and offshore registry, by emirate"],
              ["/mainland", "Seven mainland authorities", "Who licenses what in each emirate, and the steps"],
              ["/industries", `${INDUSTRIES.length} industry guides`, "Approvals, premises and licence type by kind of business"],
              ["/compare", "Compare jurisdictions", "Up to four, side by side"],
              ["/services", "After the licence", "Visas, banking preparation, accounting, tax registration, renewals"],
              ["/pricing", "Pricing and payment terms", "What is verified, what is quoted, and how you pay"],
            ].map(([h, t, d]) => (
              <a key={h} href={h} className="group flex items-baseline justify-between gap-6 border-b border-white/15 py-5">
                <span><span className="block font-display text-[26px] leading-tight text-white">{t}</span><span className="mt-1 block text-[15px] text-white/60">{d}</span></span>
                <ArrowRight className="h-5 w-5 shrink-0 translate-y-1 text-white/40 transition-transform group-hover:translate-x-1 group-hover:text-white" aria-hidden />
              </a>
            ))}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
