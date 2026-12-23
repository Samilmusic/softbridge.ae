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
/** The stops of the scroll-driven flight, west coast to east coast. */
const TOUR: { emirate: string; body: string }[] = [
  { emirate: "Abu Dhabi", body: `Mainland licences come from the capital's own economic department. ${n("Abu Dhabi")} free zones, from the ADGM financial centre to the KEZAD industrial zones.` },
  { emirate: "Dubai", body: `Mainland licences come from the Department of Economy and Tourism. ${n("Dubai")} free zones, from the port at Jebel Ali to the financial centre at DIFC.` },
  { emirate: "Sharjah", body: `Mainland licensing and ${n("Sharjah")} free zones, including media, publishing, healthcare and research.` },
  { emirate: "Ajman", body: `Mainland licensing and ${n("Ajman")} free zones, minutes from Sharjah and Dubai.` },
  { emirate: "Umm Al Quwain", body: `Mainland licensing and one free zone on a quiet stretch of the Gulf coast.` },
  { emirate: "Ras Al Khaimah", body: `Mainland licensing and ${n("Ras Al Khaimah")} free zones and registries at the foot of the Hajar mountains.` },
  { emirate: "Fujairah", body: `Mainland licensing and ${n("Fujairah")} free zones on the Indian Ocean side of the country.` },
];
const SKYLINE = ["Abu Dhabi", "Dubai", "Sharjah"];
const SCENE_NAMES = ["UAE", ...TOUR.map((t) => (SKYLINE.includes(t.emirate) ? `${t.emirate} skyline` : t.emirate))];
const STEP_VH = 0.4; // how far to scroll between two stops, in screen heights

function Home() {
  const [t, setT] = React.useState(0);
  const [sel, setSel] = React.useState<string | null>(null);
  const [idea, setIdea] = React.useState("");
  const [wide, setWide] = React.useState(true);
  const section = React.useRef<HTMLElement>(null);
  const stop = Math.round(t);
  const emirate = stop === 0 ? null : TOUR[stop - 1].emirate;

  React.useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)"), onMq = () => setWide(mq.matches);
    onMq(); mq.addEventListener("change", onMq);
    let raf = 0;
    const read = () => {
      raf = 0;
      const el = section.current; if (!el) return;
      const top = el.getBoundingClientRect().top - (mq.matches ? 72 : 64);
      const next = Math.max(0, Math.min(TOUR.length, -top / (window.innerHeight * STEP_VH) - 0.35));
      setT((v) => (Math.abs(v - next) < 0.004 ? v : next));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(read); };
    read();
    window.addEventListener("scroll", onScroll, { passive: true }); window.addEventListener("resize", onScroll);
    return () => { cancelAnimationFrame(raf); mq.removeEventListener("change", onMq); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); };
  }, []);
  React.useEffect(() => { setSel(null); }, [stop]);

  // Choosing an emirate on the map moves the page to its stop, so scrolling and clicking never disagree.
  const goTo = (e: string | null) => {
    const el = section.current; if (!el) return;
    const i = e ? TOUR.findIndex((x) => x.emirate === e) + 1 : 0;
    const top = el.getBoundingClientRect().top + window.scrollY - (wide ? 72 : 64);
    window.scrollTo({ top: i ? top + (i + 0.35) * window.innerHeight * STEP_VH : 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const travel = React.useMemo(() => ({ scenes: SCENE_NAMES, t }), [t]);
  const inHero = t < 0.5;
  const focus = React.useMemo(() => (wide ? { x: 0.72 - Math.min(1, t) * 0.12, y: 0.54 } : { x: 0.5, y: inHero ? 0.8 : 0.44 }), [wide, inHero, wide ? Math.min(1, Math.round(t * 20) / 20) : 0]); // eslint-disable-line react-hooks/exhaustive-deps
  const open = officeIsOpen();
  const place = stop ? TOUR[stop - 1] : null;

  return (
    <PageShell>
      {/* First screen: the question and the button, over the aerial view. Scrolling on flies the camera from emirate
          to emirate; the page itself scrolls normally throughout and the flight can be skipped. */}
      <section ref={section} className="sb-dark relative" style={{ height: `calc(100svh + ${(TOUR.length + 0.7) * STEP_VH * 100}vh)` }} aria-label="Start here">
        <div className="sticky top-[64px] h-[calc(100svh-64px)] min-h-[520px] lg:top-[72px] lg:h-[calc(100svh-72px)]">
          <Atlas className="h-full" emirate={emirate} onEmirate={goTo} selectedKey={sel} onSelect={setSel} showList={false} focus={focus} travel={travel} bare={inHero} />
          {place && !sel && (
            <div key={place.emirate} className="sb-sheet pointer-events-none absolute inset-x-0 bottom-[76px] z-20 lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2">
              <div className="sb-container">
                <div className="sb-glass-dark pointer-events-auto max-w-[400px] p-4 sm:p-6">
                  <p className="text-[13px] text-white/65">{stop} of {TOUR.length}</p>
                  <h2 className="mt-1 text-[24px] font-semibold leading-tight sm:text-[32px]">{place.emirate}</h2>
                  <p className="mt-2 text-[15px] leading-relaxed text-white/85 sm:text-[16px]">{place.body}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-[15px]">
                    <a className="sb-link py-2" href={`/calculator?emirate=${encodeURIComponent(place.emirate)}`}>Find my setup here</a>
                    <a className="sb-link py-2" href="#after-map">Skip the map</a>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[calc(100svh-64px)] min-h-[520px] lg:h-[calc(100svh-72px)]" style={{ opacity: Math.max(0, 1 - t * 2.4), visibility: t > 0.42 ? "hidden" : "visible" }}>
          <div className="sb-hero-scrim flex h-full items-start lg:items-center">
            <div className="sb-container w-full pt-5 lg:pt-0">
              <div className="pointer-events-auto max-w-[600px]">
                <h1 className="sb-display text-white">Start your business in the UAE.</h1>
                <form className="sb-glass-dark mt-5 p-4 sm:mt-7 sm:p-6" action="/calculator" method="get" onSubmit={(e) => { if (idea.trim().length < 2) { e.preventDefault(); document.getElementById("home-idea")?.focus(); } }}>
                  <label htmlFor="home-idea" className="block text-[16px] font-medium text-white sm:text-[18px]">What kind of business do you want to start?</label>
                  <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                    <input id="home-idea" name="q" className="sb-input !min-h-[54px] flex-1 !bg-white !text-[17px] !text-[oklch(0.2_0.03_268)]" maxLength={200} autoComplete="off" enterKeyHint="go" placeholder="A barbershop in Dubai" value={idea} onChange={(e) => setIdea(e.target.value)} />
                    <button type="submit" className="sb-btn-glow !min-h-[54px] shrink-0">Find my setup <ArrowRight className="h-4 w-4" aria-hidden /></button>
                  </div>
                  <div className="sb-scroll-x -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Examples">
                    {EXAMPLES.map((x) => <a key={x} className="sb-chip !min-h-[44px] shrink-0 whitespace-nowrap" href={`/calculator?q=${encodeURIComponent(x)}`}>{x}</a>)}
                  </div>
                </form>
                <p className="mt-4 hidden text-[15px] text-white/80 sm:block">Seven mainland authorities, {FREE_ZONES.length} free zones and registries. Prefer to talk? <a className="sb-link" href="/book-consultation">Speak to a consultant</a></p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="after-map" className="scroll-mt-20 py-14 lg:py-24">
        <div className="sb-container">
          <h2 className="sb-h2">From idea to licence</h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-5">
            {[
              ["Your idea", "In your own words. No contact details needed."],
              ["Your location", "Mainland or free zone, and which one, with the reasons."],
              ["Your licence", "The matching activity from the authority's own list, with its code where one exists."],
              ["Your setup cost", "Only fees we have verified. Otherwise a written quotation."],
              ["Your next step", "Business Bay or online, with your answers already on the table."],
            ].map(([h, d], i) => (
              <li key={h} className="sb-card flex gap-4 p-5 md:block">
                <span className="sb-num text-[22px] leading-none text-primary">{i + 1}</span>
                <span className="block md:mt-4"><span className="block font-display text-[18px] font-semibold leading-tight">{h}</span><span className="mt-1.5 block text-[15px] leading-relaxed text-muted-foreground">{d}</span></span>
              </li>
            ))}
          </ol>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a href="/calculator" className="sb-btn">Find my setup <ArrowRight className="h-4 w-4" aria-hidden /></a>
            <a href="/book-consultation" className="sb-btn-outline">Speak to a consultant</a>
          </div>
        </div>
      </section>

      {/* Official data, stated plainly */}
      <section className="sb-tint border-y border-foreground/10 py-16 lg:py-24">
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
      <section className="py-14 lg:py-24">
        <div className="sb-container grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-20">
          {PHOTOS.businessBay ? <Photo photo={PHOTOS.businessBay} className="aspect-[4/5] w-full lg:aspect-[5/6]" sizes="(min-width:1024px) 50vw, 100vw" /> : null}
          <div className={PHOTOS.businessBay ? "" : "lg:col-span-2 lg:max-w-3xl"}>
            <p className="sb-eyebrow">{open ? "Our office" : "Opening 25 December 2026"}</p>
            <h2 className="sb-h2 mt-3">Talk it through in Business Bay</h2>
            <p className="sb-lead mt-5">{OFFICE.line1}, a few minutes from Downtown Dubai. Bring the idea, leave with the route, the activity and a written, itemised quotation: authority fees and our charge shown separately.</p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <a href="/book-consultation?mode=in_person" className="sb-card group p-6 transition-shadow hover:border-primary/50">
                <span className="font-display text-[20px] font-semibold leading-tight">Meet us in Business Bay</span>
                <span className="mt-2 block text-[15px] text-muted-foreground">{OFFICE.line1}</span>
              </a>
              <a href="/book-consultation?mode=online" className="sb-card group p-6 transition-shadow hover:border-primary/50">
                <span className="font-display text-[20px] font-semibold leading-tight">Meet us online</span>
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
                <span><span className="block font-display text-[20px] font-semibold leading-tight text-white">{t}</span><span className="mt-1 block text-[15px] text-white/60">{d}</span></span>
                <ArrowRight className="h-5 w-5 shrink-0 translate-y-1 text-white/40 transition-transform group-hover:translate-x-1 group-hover:text-white" aria-hidden />
              </a>
            ))}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
