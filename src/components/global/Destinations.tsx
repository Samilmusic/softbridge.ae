// "Start your business anywhere": three countries side by side on the homepage. Opening the US or the UK carries its picture
// into that page (a browser view transition; browsers without it simply open the page).
import * as React from "react";
import { ArrowRight } from "lucide-react";
import { PATH, PRICE } from "@/data/global";
import { LICENCE_FROM, aed } from "@/data/packages";
import { media } from "./Scenes";
import "./global.css";

const PLACES = [
  { id: "uae", name: "United Arab Emirates", line: "Free zone or mainland, with residence visas", price: aed(LICENCE_FROM), from: true, note: "licence only", href: "#main", cta: "Build it in the UAE", img: "ae-dubai-pane", alt: "Downtown Dubai and the Burj Khalifa at sunrise" },
  { id: "usa", name: "United States", line: "An American LLC, with its EIN and help with the bank", price: PRICE.usa.text, from: false, note: "first year, in Wyoming or Delaware", href: PATH.usa, cta: "Start in the USA", img: "us-bridge-tall", alt: "Lower Manhattan seen from the Brooklyn Bridge at sunset" },
  { id: "uk", name: "United Kingdom", line: "A British limited company, registered at Companies House", price: PRICE.uk.text, from: false, note: "first year, all inclusive", href: PATH.uk, cta: "Start in the UK", img: "uk-shard-tall", alt: "The Shard and Tower Bridge at dusk" },
];
export const PageTransition = () => <style>{"@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }"}</style>;

export function Destinations() {
  const move = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const b = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--x", ((e.clientX - b.left) / b.width - 0.5).toFixed(3)); e.currentTarget.style.setProperty("--y", ((e.clientY - b.top) / b.height - 0.5).toFixed(3));
  };
  return (
    <section id="anywhere" className="gb-any scroll-mt-20 pt-16 lg:pt-24" aria-labelledby="anywhere-title">
      <PageTransition />
      <div className="sb-container grid gap-4 lg:grid-cols-[1.45fr_1fr] lg:items-end lg:gap-16">
        <h2 id="anywhere-title" className="sb-h2 lg:!text-[56px] lg:!leading-none">Start your business anywhere</h2>
        <p className="text-[18px] leading-relaxed text-[#2F374E] lg:text-[19px]">Choose the country that fits your customers. One team in Dubai prepares the company, the papers and the bank file.</p>
      </div>
      <ul className="gb-panes">
        {PLACES.map((p) => (
          <li key={p.id} className="gb-pane" data-id={p.id} onPointerMove={move}>
            <a href={p.href}>
              <span className="gb-pane-photo"><img src={media(p.img)} alt={p.alt} loading="lazy" decoding="async" width={900} height={1250} /></span>
              <span className="gb-pane-words">
                <strong>{p.name}</strong>
                <span className="gb-pane-line">{p.line}</span>
                <span className="gb-glass gb-pane-price"><span>{p.from && <small>from </small>}<b>{p.price}</b><small className="gb-note">{p.note}</small></span><span className="gb-pane-go">{p.cta}<ArrowRight aria-hidden /></span></span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
