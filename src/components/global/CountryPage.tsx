// Shared parts of the US and UK pages. Each route composes them in its own order with its own content.
import * as React from "react";
import { ArrowRight, Check } from "lucide-react";
import { PACKAGE, PRICE, SOURCES, type CountryId, type SourceId } from "@/data/global";
import { LICENCE_FROM, MAINLAND_FROM, aed } from "@/data/packages";
import { EnquiryForm } from "@/components/platform/EnquiryForm";
import { ORG_REF, jsonLd } from "@/lib/entity";
import { PATH } from "@/data/global";
import { SITE, waLink } from "@/lib/site";
import { PageTransition } from "./Destinations";
import { media } from "./Scenes";
import "./global.css";

export const Src = ({ id, children }: { id: SourceId; children?: React.ReactNode }) => <a className="sb-link" href={SOURCES[id].href} target="_blank" rel="noopener noreferrer">{children ?? SOURCES[id].label}</a>;

export function CountryHero({ country, title, lead, img, alt, points, position }: { country: CountryId; title: string; lead: string; img: string; alt: string; points: string[]; position: string }) {
  return (
    <section className="gb-hero" data-id={country}>
      <PageTransition />
      <picture className="gb-hero-photo">
        <source media="(max-width: 700px)" srcSet={media(`${img}-tall`)} />
        <img src={media(`${img}-hero`)} srcSet={`${media(`${img}-mid`)} 1280w, ${media(`${img}-hero`)} 2200w`} sizes="100vw" alt={alt} fetchPriority="high" style={{ objectPosition: position }} />
      </picture>
      <div className="sb-container gb-hero-in">
        <div><h1>{title}</h1><p className="gb-hero-lead">{lead}</p></div>
        <div className="gb-offer gb-glass">
          <p><b>{PRICE[country].text}</b><span>{PACKAGE[country].name}<br />First year, all inclusive{country === "usa" && <><br />Wyoming or Delaware</>}</span></p>
          <ul>{points.map((p) => <li key={p}><Check aria-hidden />{p}</li>)}</ul>
          <a href="#start" className="gb-cta">Start my company<ArrowRight aria-hidden /></a>
        </div>
      </div>
    </section>
  );
}

export function PackageDetail({ country }: { country: CountryId }) {
  const p = PACKAGE[country];
  return (
    <section id="package" className="scroll-mt-24 py-16 lg:py-24">
      <div className="sb-container grid gap-9 lg:grid-cols-[1.35fr_1fr] lg:gap-16">
        <div>
          <h2 className="sb-h2">What {PRICE[country].text} covers</h2>
          <ul className="gb-lines mt-7 lg:mt-10">{p.items.map((i) => <li key={i.t}><h3>{i.t}</h3><p>{i.d}</p></li>)}</ul>
        </div>
        <div className="sb-panel self-start p-7 lg:sticky lg:top-28 lg:p-9">
          <p className="text-[56px] font-medium leading-none tracking-[-0.06em] lg:text-[72px]">{PRICE[country].text}</p>
          <p className="mt-3 text-[17px] leading-relaxed text-[#434B62]">One price for the first year, in {country === "usa" ? "US dollars" : "British pounds"}. You get it in writing before you pay.</p>
          <h3 className="mt-7 text-[18px]">From the second year you pay</h3>
          <ul className="mt-2 space-y-1.5 text-[16.5px] leading-snug text-[#434B62]">{p.later.map((x) => <li key={x}>{x}</li>)}</ul>
          <h3 className="mt-6 text-[18px]">Quoted separately if you need it</h3>
          <ul className="mt-2 space-y-1.5 text-[16.5px] leading-snug text-[#434B62]">{p.apart.map((x) => <li key={x}>{x}</li>)}</ul>
          <a href="#start" className="sb-btn mt-8 w-full">Start my company</a>
        </div>
      </div>
    </section>
  );
}

/** The three countries in one table. Each price stays in its own currency. */
export function CompareCountries({ here }: { here: CountryId }) {
  const cols = [["uae", "UAE"], ["usa", "USA"], ["uk", "UK"]] as const;
  const rows: [string, Record<"uae" | "usa" | "uk", string>][] = [
    ["Price", { uae: `From ${aed(LICENCE_FROM)}, licence only. Mainland from ${aed(MAINLAND_FROM)}`, usa: `${PRICE.usa.text}, first year all inclusive, in Wyoming or Delaware`, uk: `${PRICE.uk.text}, first year all inclusive` }],
    ["Company", { uae: "Free zone or mainland company", usa: "Limited liability company (LLC)", uk: "Private limited company (Ltd)" }],
    ["Registered with", { uae: "A free zone or an emirate", usa: "One of the 50 states", uk: "Companies House" }],
    ["Often chosen for", { uae: "Living and working in the Gulf", usa: "American customers and platforms", uk: "British customers and suppliers" }],
    ["Residence visa", { uae: "Available with a visa package", usa: "None. A company gives no right to live there", uk: "None. A company gives no right to live there" }],
    ["Every year", { uae: "Licence renewal and tax filings", usa: "State report, registered agent, federal forms", uk: "Confirmation statement, accounts, tax return" }],
  ];
  return (
    <section className="pb-16 lg:pb-24">
      <div className="sb-container"><div className="sb-panel p-6 sm:p-9 lg:p-14">
        <h2 className="sb-h2">Compare the three countries</h2>
        <table className="gb-table mt-8 lg:mt-11">
          <thead><tr><td /><>{cols.map(([k, t]) => <th key={k} scope="col">{t}</th>)}</></tr></thead>
          <tbody>{rows.map(([t, v]) => <tr key={t}><th scope="row">{t}</th>{cols.map(([k, n]) => <td key={k} data-label={n} data-here={k === here ? "" : undefined}>{v[k]}</td>)}</tr>)}</tbody>
        </table>
        <p className="mt-6 text-[16px] text-muted-foreground">Prices are not converted: each country is charged in its own currency. {here === "usa" ? <a className="sb-link" href={PATH.uk}>See the UK company</a> : <a className="sb-link" href={PATH.usa}>See the US LLC</a>} or <a className="sb-link" href="/">the UAE</a>.</p>
      </div></div>
    </section>
  );
}

export interface Line { t: React.ReactNode; d: React.ReactNode }
export function Lines({ id, title, lead, items, className = "pb-16 lg:pb-24", children }: { id?: string; title: string; lead?: React.ReactNode; items: Line[]; className?: string; children?: React.ReactNode }) {
  return (
    <section id={id} className={`scroll-mt-24 ${className}`}>
      <div className="sb-container grid gap-7 lg:grid-cols-[0.75fr_1.6fr] lg:gap-16">
        <div><h2 className="sb-h2">{title}</h2>{lead && <p className="mt-4 text-[17.5px] leading-relaxed text-[#434B62]">{lead}</p>}{children}</div>
        <ul className="gb-lines">{items.map((x, i) => <li key={i}><h3>{x.t}</h3><p>{x.d}</p></li>)}</ul>
      </div>
    </section>
  );
}

export function Two({ left, right }: { left: { title: string; items: React.ReactNode[] }; right: { title: string; items: React.ReactNode[] } }) {
  return (
    <section className="pb-16 lg:pb-24"><div className="sb-container grid gap-4 lg:grid-cols-2">
      {[left, right].map((c) => (
        <div key={c.title} className="sb-panel p-7 lg:p-11">
          <h2 className="text-[27px] leading-tight lg:text-[32px]">{c.title}</h2>
          <ul className="mt-5 space-y-3">{c.items.map((x, i) => <li key={i} className="flex gap-3 text-[17px] leading-snug"><Check className="mt-1 h-[18px] w-[18px] shrink-0 text-primary" aria-hidden /><span>{x}</span></li>)}</ul>
        </div>
      ))}
    </div></section>
  );
}

export function QuoteBand({ country, title }: { country: CountryId; title: string }) {
  return (
    <section id="quote" className="scroll-mt-20 px-2 md:px-4">
      <div className="relative isolate overflow-hidden rounded-[32px] bg-[var(--night)] py-10 text-white md:rounded-[36px] lg:py-20">
        <div className="sb-container grid gap-9 lg:grid-cols-[1fr_minmax(0,540px)] lg:gap-14">
          <div>
            <h2 className="sb-h2 !text-white md:!text-[60px] md:!leading-none">{title}</h2>
            <p className="mt-5 max-w-[26em] text-[19px] leading-relaxed lg:text-[21px]">Leave your name and one way to reach you. A consultant checks your answers and replies within one working day.</p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              <a href={waLink(`Hello Soft Bridge, I would like to start a company in the ${country === "usa" ? "United States" : "United Kingdom"}.`)} target="_blank" rel="noopener noreferrer" className="sb-btn-light !bg-white">WhatsApp</a>
              <a href={`/book-consultation?mode=online&topic=${encodeURIComponent(`${country === "usa" ? "USA" : "UK"} company formation`)}`} className="sb-btn-light !bg-white">Book a consultation</a>
            </div>
          </div>
          <div className="text-foreground"><EnquiryForm country={country} interest={`${country === "usa" ? "USA" : "UK"} company formation, ${PRICE[country].text}${country === "usa" ? " in Wyoming or Delaware" : ""}`} title="Start my company" submitLabel="Send my request" messageLabel="Anything else we should know? (optional)" /></div>
        </div>
      </div>
    </section>
  );
}

export function SourceList({ ids }: { ids: SourceId[] }) {
  const read = (i: SourceId) => (SOURCES[i] as { checked?: string }).checked;
  const same = ids.every((i) => read(i) && read(i) === read(ids[0]));
  return (
    <section className="pb-16 lg:pb-24"><div className="sb-container">
      <h2 className="text-[24px] lg:text-[28px]">Official sources</h2>
      <p className="mt-2 max-w-[46em] text-[16px] leading-relaxed text-muted-foreground">Rules and government fees change. {same ? `We last checked every page below on ${read(ids[0])}. ` : ""}Soft Bridge is an independent consultancy, not a government body, law firm or tax adviser. This page is general guidance.</p>
      <ul className="mt-5 grid gap-x-10 sm:grid-cols-2">{ids.map((i) => <li key={i} className="border-t border-foreground/10 py-3 text-[16px]"><Src id={i} />{!same && read(i) && <span className="block text-[14px] text-muted-foreground">Last checked {read(i)}</span>}</li>)}</ul>
    </div></section>
  );
}

export function countryServiceJsonLd(country: CountryId, name: string) {
  return jsonLd({ "@type": "Service", name, serviceType: "Company formation", url: `${SITE.website}${PATH[country]}`, provider: ORG_REF, areaServed: { "@type": "Country", name: country === "usa" ? "United States" : "United Kingdom" }, offers: { "@type": "Offer", name: PACKAGE[country].name, price: PRICE[country].amount, priceCurrency: PRICE[country].currency } });
}
