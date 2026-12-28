// The homepage opening on its own, for review before it is merged. Nothing here sends anything.
import * as React from "react";
import { createRoot } from "react-dom/client";
import { Menu, Phone } from "lucide-react";
import { BusinessSimulator } from "@/components/simulator/BusinessSimulator";
import { briefLines, useBrief } from "@/lib/brief";
import "@/styles.css";

// Some hosts of this preview only serve text and pictures, so its models can lie beside it as <name>.json with base64 inside.
if (document.querySelector('meta[name="models"][content="json"]')) {
  const plain = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    if (!/\.(glb|bin)$/.test(url)) return plain(input, init);
    const r = await plain(`${url}.json`); if (!r.ok) return r;
    return new Response(Uint8Array.from(atob((await r.json()).data), (c) => c.charCodeAt(0)));
  };
}

const LIVE = "https://softbridge.ae";
/** Links of the site lead to the live site in a new tab; the answers travel in the address. */
function useLiveLinks() { React.useEffect(() => { const f = (e: MouseEvent) => { const a = (e.target as Element).closest?.("a"); const h = a?.getAttribute("href"); if (a && h?.startsWith("/")) { a.href = LIVE + h; a.target = "_blank"; a.rel = "noopener"; } }; document.addEventListener("click", f, true); return () => document.removeEventListener("click", f, true); }, []); }

function Preview() {
  useLiveLinks(); const b = useBrief(), nav = [["Global Company Formation", "/usa-company-formation"], ["Services", "/services"], ["Free zones", "/free-zones"], ["Mainland", "/mainland"], ["Pricing", "/pricing"]];
  return (
    <div className="sb-page" data-home="">
      <div className="absolute inset-x-0 top-0 z-50" data-over-map=""><header><div className="sb-container flex h-[68px] items-center justify-between gap-4 lg:h-[80px]">
        <span className="flex items-center gap-2.5"><img src={`${import.meta.env.BASE_URL}logo-sb.png`} alt="" width={46} height={46} style={{ filter: "brightness(0) invert(1)" }} /><span className="text-[23px] font-medium leading-none tracking-[-0.035em]">Soft Bridge</span></span>
        <nav className="hidden items-center lg:flex">{nav.map(([n, to]) => <a key={to} href={to} className="px-3.5 py-2.5 text-[16px]">{n}</a>)}</nav>
        <span className="flex gap-2"><a href="/contact" aria-label="Contact" className="sb-btn-light !min-h-[46px] !px-4"><Phone className="h-[18px] w-[18px]" /></a><a href="/book-consultation" className="sb-btn hidden !min-h-[46px] !px-5 sm:inline-flex">Speak to a consultant</a><span className="sb-btn-light !min-h-[46px] !px-3.5 lg:hidden"><Menu className="h-5 w-5" /></span></span>
      </div></header></div>
      <main><BusinessSimulator />
        <section id="quote" className="py-16"><div className="sb-container grid gap-8 lg:grid-cols-2"><div><h2 className="sb-h2">Get your price in writing</h2><p className="sb-lead mt-4">On the website, the existing quotation form is here, with these answers already attached. This preview does not send anything.</p></div>
          <div className="sb-card p-6"><p className="text-[17px] font-medium">What goes with the request</p><dl className="mt-3 space-y-1.5 text-[15.5px]">{b ? briefLines(b).map(([k, v]) => <div key={k} className="grid grid-cols-[130px_1fr] gap-3"><dt className="text-muted-foreground">{k}</dt><dd>{v}</dd></div>) : <div className="text-muted-foreground">Describe a business above first.</div>}</dl></div></div></section>
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<Preview />);
