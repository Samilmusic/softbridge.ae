// The three ways to set up, then every confirmed price beside the place it belongs to.
import { ArrowRight } from "lucide-react";
import { FREE_ZONES } from "@/data";
import { MAINLAND_FROM, ZONE_PRICES, aed } from "@/data/packages";

const cheapest = <K extends "licence" | "licenceFromAbroad">(k: K) => ZONE_PRICES.filter((z) => z[k]).sort((a, b) => a[k]! - b[k]!)[0];
const licence = cheapest("licence"), abroad = cheapest("licenceFromAbroad");
const zones = FREE_ZONES.filter((z) => z.kind === "free_zone").length;

const OPTIONS = [
  { name: "Free zone company", text: "For clients abroad, online business and most services. Full foreign ownership, with workspace options in the zone.", price: aed(licence.licence!), note: `Licence only, ${licence.name}`, href: "/free-zones", link: `Compare ${zones} free zones` },
  { name: "Mainland company", text: "For a shop, restaurant, clinic or site work, and for customers anywhere in the UAE.", price: aed(MAINLAND_FROM), note: "Your activity sets the exact price", href: "/mainland", link: "See the seven emirates" },
  { name: "Set up from abroad", text: "For owners who live outside the UAE and want the company registered before they travel.", price: aed(abroad.licenceFromAbroad!), note: `Licence only, ${abroad.name}`, href: "/remote-company-setup", link: "How it works remotely" },
];

export function SetupOptions() {
  return (
    <section id="prices" className="pb-16 lg:pb-24">
      <div className="sb-container">
        <div className="sb-panel p-6 max-[359px]:px-4 sm:p-9 lg:p-14">
          <h2 className="sb-h2">Three ways to set up in the UAE</h2>
          <ul className="mt-8 grid lg:mt-12 lg:grid-cols-3">
            {OPTIONS.map((o) => (
              <li key={o.name} className="border-t border-foreground/10 py-7 lg:border-l lg:border-t-0 lg:px-9 lg:py-0 lg:first:border-l-0 lg:first:pl-0 lg:last:pr-0">
                <a href={o.href} className="group flex h-full flex-col">
                  <h3 className="text-[24px] leading-tight">{o.name}</h3>
                  <p className="mb-6 mt-2.5 text-[17px] leading-relaxed text-[#2F374E]">{o.text}</p>
                  <p className="mt-auto text-[15px] text-muted-foreground">from</p>
                  <p className="text-[38px] font-medium leading-none tracking-[-0.05em] tabular-nums lg:text-[42px]">{o.price}</p>
                  <p className="mt-2 text-[15px] text-muted-foreground">{o.note}</p>
                  <span className="mt-5 inline-flex min-h-[44px] items-center gap-2 text-[17px] font-medium text-primary">{o.link}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden /></span>
                </a>
              </li>
            ))}
          </ul>

          <div className="mt-6 border-t border-foreground/10 pt-8 lg:mt-14 lg:pt-10">
            <table className="w-full text-left text-[16px] max-[359px]:text-[14px] lg:text-[17px]">
              <caption className="mb-4 text-left text-[20px] font-medium tracking-[-0.02em]">Confirmed prices by free zone</caption>
              <thead className="text-[14px] text-muted-foreground lg:text-[15px]"><tr><th scope="col" className="pb-2 font-normal">Free zone</th><th scope="col" className="hidden pb-2 font-normal sm:table-cell">Emirate</th><th scope="col" className="pb-2 text-right font-normal">Licence only</th><th scope="col" className="pb-2 text-right font-normal">With your visa</th></tr></thead>
              <tbody>
                {ZONE_PRICES.map((z) => (
                  <tr key={z.slug} className="border-t border-foreground/10">
                    <th scope="row" className="py-3.5 pr-2 align-top font-medium"><a href={`/free-zones/${z.slug}`} className="hover:text-primary hover:underline hover:underline-offset-4">{z.name}</a><span className="block text-[14px] font-normal text-muted-foreground sm:hidden">{z.emirate}</span></th>
                    <td className="hidden py-3.5 align-top sm:table-cell">{z.emirate}</td>
                    <td className="py-3.5 text-right align-top tabular-nums">{z.licence ? <span className="whitespace-nowrap">{aed(z.licence)}</span> : z.licenceFromAbroad ? <><span className="whitespace-nowrap">{aed(z.licenceFromAbroad)}</span><span className="block text-[14px] text-muted-foreground">from abroad</span></> : "Quoted"}</td>
                    <td className="whitespace-nowrap py-3.5 pl-2 text-right align-top font-medium tabular-nums">{aed(z.one)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-5">
              <p className="max-w-[44em] text-[16px] leading-relaxed text-muted-foreground">For eligible activities, with a professional website. IFZA and Meydan with a visa cost less if you are outside the UAE. <a href="/pricing#packages" className="sb-link">What each price covers</a></p>
              <a href="/pricing#estimate" className="sb-btn">Work out my price</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
