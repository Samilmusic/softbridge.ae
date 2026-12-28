// The new homepage opening and the three journeys behind it, on their own, for review before anything is merged.
// No server is behind this page: it cannot send an enquiry, book a meeting or open a payment.
import * as React from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { ArrowRight, ChevronDown, Menu, Phone } from "lucide-react";
import { WorldDesk } from "@/components/desk/WorldDesk";
import { BusinessSimulator } from "@/components/simulator/BusinessSimulator";
import { CountryHero, PackageDetail } from "@/components/global/CountryPage";
import { Journey } from "@/components/global/Journey";
import { useTold } from "@/lib/told";
import earth from "../../public/media/desk/earth.webp?inline";
import "@/styles.css";

// The Earth's map travels inside the page: a sandboxed page may show a picture file but not hand it to WebGL.
if (!import.meta.env.DEV) { const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src")!; Object.defineProperty(HTMLImageElement.prototype, "src", { ...src, set(v: string) { src.set!.call(this, /desk\/earth\.webp$/.test(v) ? earth : v); } }); }

// The host of this preview serves text and pictures only, so the simulator's models lie beside it as <name>.json.
const plain = window.fetch.bind(window);
if (!import.meta.env.DEV) window.fetch = async (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  if (!/\.(glb|bin)$/.test(url)) return plain(input, init);
  const r = await plain(`${url}.json`); if (!r.ok) return r;
  return new Response(Uint8Array.from(atob((await r.json()).data), (c) => c.charCodeAt(0)));
};

type View = "home" | "uae" | "usa" | "uk";
const viewOf = (href: string): View | null => (href === "/" ? "home" : ((/^\/(uae|usa|uk)-company-formation/.exec(href)?.[1] ?? null) as View | null));

function App() {
  const [view, setView] = React.useState<View>("home");
  const go = (href: string) => { const v = viewOf(href); if (!v) return; flushSync(() => setView(v)); const id = href.split("#")[1]; if (id) document.getElementById(id)?.scrollIntoView(); else scrollTo(0, 0); };
  React.useEffect(() => {
    const f = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.("a"), h = a?.getAttribute("href"); if (!a || !h?.startsWith("/") || e.defaultPrevented) return;
      e.preventDefault(); if (viewOf(h)) go(h); else { a.target = "_blank"; a.rel = "noopener"; a.href = `https://softbridge.ae${h}`; }
    };
    document.addEventListener("click", f); return () => document.removeEventListener("click", f);
  }, []);
  const light = view === "home", nav = [["UAE", "/uae-company-formation"], ["USA", "/usa-company-formation"], ["UK", "/uk-company-formation"], ["Support", "/contact"]];
  return (
    <div className="sb-page" data-home={light ? undefined : ""}>
      <div className="absolute inset-x-0 top-0 z-50" data-over-map={light ? undefined : ""}><header><div className="hd-desk flex h-[68px] items-center justify-between gap-4 lg:h-[80px]">
        <a href="/" className="flex items-center gap-2.5"><img src={`${import.meta.env.BASE_URL}logo-sb.png`} alt="" width={46} height={46} /><span className="text-[23px] font-medium leading-none tracking-[-0.035em]">Soft Bridge</span></a>
        <nav className="hidden items-center gap-1 lg:flex xl:gap-5"><a href="/services" className="flex items-center gap-1.5 px-3.5 py-2.5 text-[16px]">Company Formation<ChevronDown className="h-4 w-4" /></a>{nav.map(([n, to]) => <a key={to} href={to} className="px-3.5 py-2.5 text-[16px]">{n}</a>)}</nav>
        <span className="flex gap-2"><a href="/contact" aria-label="Contact" className="sb-btn-light !min-h-[46px] !px-4 lg:hidden"><Phone className="h-[18px] w-[18px]" /></a><a href={light ? "#desk" : "/"} className="hd-start hidden sm:inline-flex">Start Your Company<ArrowRight className="h-[18px] w-[18px]" /></a><span className="sb-btn-light !min-h-[46px] !px-3.5 lg:hidden"><Menu className="h-5 w-5" /></span></span>
      </div></header></div>
      <main id="main" className={light ? "pt-[68px] lg:pt-[80px]" : ""}>
        {view === "home" && <><WorldDesk onGo={go} /><Rest title="The rest of the homepage follows here, unchanged." /></>}
        {view === "uae" && <><BusinessSimulator /><Quote /></>}
        {view === "usa" && <><CountryHero pay={false} country="usa" title="Start your American business" lead="US LLC formation for owners who live abroad. For online sellers, software companies, agencies and anyone with American customers." img="us-bridge" alt="Lower Manhattan seen from the Brooklyn Bridge at sunset" position="62% 50%" points={["US LLC in 1 working day", "Bank application in 1 working day", "EIN in about 2 weeks"]} /><div className="h-14" /><Journey pay={false} country="usa" title="Plan your US company" lead="Describe the business in your own words. You see the state, the steps and what still has to be confirmed." /><PackageDetail pay={false} country="usa" /><Quote country="usa" /></>}
        {view === "uk" && <><CountryHero pay={false} country="uk" title="Start your British business" lead="UK company formation for owners who live abroad. A limited company with its own number, address and certificate." img="uk-shard" alt="The Shard and Tower Bridge in London at dusk" position="50% 6%" points={["UK Ltd in about 1 week", "Companies House fee and UK address included", "UK banking support"]} /><div className="h-14" /><Journey pay={false} country="uk" title="Plan your UK company" lead="From the idea to the certificate, and what comes after it. Answer in your own words." /><PackageDetail pay={false} country="uk" /><Quote country="uk" /></>}
      </main>
    </div>
  );
}
const Rest = ({ title }: { title: string }) => <section className="py-20"><div className="sb-container"><p className="text-[18px] text-muted-foreground">{title}</p></div></section>;
function Quote({ country }: { country?: "usa" | "uk" }) {
  const told = useTold(country);
  return (
    <section id="quote" className="py-16"><div className="sb-container grid gap-8 lg:grid-cols-2"><div><h2 className="sb-h2">Your quotation</h2><p className="sb-lead mt-4">On the website, the existing form or Stripe order is here with these answers attached. This preview sends and charges nothing.</p></div>
      <dl className="sb-card space-y-1.5 p-6 text-[16px]">{told ? told.lines.map(([k, v]) => <div key={k} className="grid grid-cols-[130px_1fr] gap-3"><dt className="text-muted-foreground">{k}</dt><dd>{v}</dd></div>) : <div className="text-muted-foreground">Describe a business above first.</div>}</dl></div></section>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
