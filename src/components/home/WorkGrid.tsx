import type * as React from "react";
import type { ReactNode } from "react";
import { useEntrance } from "./useReveal";
import { ArrowRight, Building2, Check, Laptop, Store, UserRound, Warehouse } from "lucide-react";

/**
 * What a client receives, drawn as simple objects. The drawings are generic on
 * purpose: no emblems, numbers or names that could pass for an official document.
 */
export function WorkGrid() {
  return (
    <ul className="mt-9 grid gap-3 sm:grid-cols-2 lg:mt-12 lg:grid-cols-12 lg:gap-4">
      <Job className="lg:col-span-7" href="/services#company-formation" tint="linear-gradient(135deg,#A9D6F7 0%,#8FA4E6 70%,#C9B9EA 100%)" title="Trade licence" text="We reserve the name, match the activity, file the application and collect the licence, on the mainland or in a free zone.">
        <div className="absolute left-1/2 top-7 w-[270px] -translate-x-1/2 rotate-[-3deg] rounded-[18px] bg-white/60 p-5 pb-16 lg:top-9 lg:w-[330px]" />
        <div className="absolute left-1/2 top-6 w-[270px] -translate-x-1/2 sb-rise rounded-[18px] bg-white px-5 pb-14 pt-4 shadow-[0_18px_40px_-18px_rgb(16_22_43/0.4)] lg:top-8 lg:w-[330px] lg:px-6 lg:pt-5">
          <p className="text-[17px] font-medium tracking-tight lg:text-[19px]">Your licence</p>
          {["Company name", "Business activity", "Owners"].map((x, i) => (
            <p key={x} className="mt-2.5 flex items-center justify-between text-[14px] text-muted-foreground lg:mt-3.5 lg:text-[15px]">{x}<span className="sb-grow h-2 rounded-full bg-[#C3CEEF]" style={{ width: [96, 74, 110][i], "--i": i + 2 } as React.CSSProperties} /></p>
          ))}
        </div>
      </Job>

      <Job className="lg:col-span-5" href="/services/residency-relocation" tint="linear-gradient(140deg,#C8C0F0 0%,#E6C9E4 60%,#F6DDE6 100%)" title="Residence visas" text="For you, your family and your staff: permit, medical test and Emirates ID.">
        <div className="flex h-full items-center justify-center gap-2.5 px-4 lg:gap-3">
          {["You", "Family", "Staff"].map((x, i) => (
            <div key={x} style={{ "--i": i } as React.CSSProperties} className={`w-[92px] rounded-[18px] bg-white p-3 text-center shadow-[0_16px_34px_-18px_rgb(16_22_43/0.4)] lg:w-[112px] lg:p-4 ${i === 1 ? "-translate-y-2" : "translate-y-1"}`}>
              <span className="sb-pop mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#ECE9FA] text-[#5A4FB0] lg:h-14 lg:w-14"><UserRound className="h-6 w-6" /></span>
              <p className="mt-2 text-[15px] font-medium">{x}</p>
            </div>
          ))}
        </div>
      </Job>

      <Job className="lg:col-span-4" href="/services/banking-preparation" tint="linear-gradient(150deg,#BFE0F5 0%,#CBD4F6 100%)" title="Bank account file" text="The documents banks ask for, and an introduction to suitable banks. The bank decides.">
        <div className="flex h-full flex-col justify-center gap-2 px-6">
          {["Business profile", "Owner documents", "Source of funds"].map((x, i) => (
            <p key={x} style={{ "--i": i } as React.CSSProperties} className="sb-slide flex items-center gap-3 rounded-full bg-white py-2 pl-2 pr-4 text-[15px] font-medium"><span className="sb-pop grid h-6 w-6 place-items-center rounded-full bg-[var(--primary)] text-white"><Check className="h-3.5 w-3.5" strokeWidth={3} /></span>{x}</p>
          ))}
        </div>
      </Job>

      <Job className="lg:col-span-4" href="/services/aml-compliance" tint="linear-gradient(150deg,#1D2A66 0%,#3D57C8 70%,#8C9BE6 100%)" title="Tax registration" text="Corporate tax and VAT, then bookkeeping and filing dates.">
        <div className="flex h-full flex-col justify-center gap-3 px-6 text-white">
          <p className="sb-slide flex items-end justify-between border-b border-white/25 pb-3"><span className="text-[15px] leading-snug">Corporate tax<br />above AED 375,000 profit</span><span className="text-[36px] font-medium leading-none tracking-tight">9%</span></p>
          <p style={{ "--i": 2 } as React.CSSProperties} className="sb-slide flex items-end justify-between"><span className="text-[15px]">VAT, standard rate</span><span className="text-[36px] font-medium leading-none tracking-tight">5%</span></p>
        </div>
      </Job>

      <Job className="lg:col-span-4" href="/services#business-infrastructure" tint="linear-gradient(150deg,#F5DDE5 0%,#D9D3F5 100%)" title="Office or desk" text="A place that satisfies your licence, at the size you need.">
        <div className="grid h-full grid-cols-2 content-center gap-2 px-6">
          {([[Laptop, "Flexi desk"], [Building2, "Office"], [Store, "Shop"], [Warehouse, "Warehouse"]] as const).map(([I, x], i) => (
            <p key={x} style={{ "--i": i } as React.CSSProperties} className="sb-pop flex items-center gap-2.5 rounded-[18px] bg-white px-3 py-3 text-[15px] font-medium lg:py-3.5"><I className="h-5 w-5 shrink-0 text-[#7A4F8E]" />{x}</p>
          ))}
        </div>
      </Job>

      <li className="lg:col-span-12"><Renewals /></li>
    </ul>
  );
}

function Label({ title, text }: { title: string; text: string }) {
  return (
    <>
      <span className="flex items-center justify-between gap-4 text-[22px] font-medium tracking-[-0.03em] lg:text-[24px]">{title}
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white transition-colors group-hover:bg-foreground group-hover:text-white"><ArrowRight className="h-[18px] w-[18px]" aria-hidden /></span>
      </span>
      <span className="mt-1 block max-w-[32em] text-[16px] leading-relaxed text-muted-foreground lg:text-[17px]">{text}</span>
    </>
  );
}

function Job({ href, title, text, tint, className, children }: { href: string; title: string; text: string; tint: string; className: string; children: ReactNode }) {
  const ref = useEntrance<HTMLLIElement>();
  return (
    <li ref={ref} className={`sb-enter ${className}`}>
      <a href={href} className="group flex h-full flex-col rounded-[28px] bg-[#F1F4FA] p-2">
        <div aria-hidden className="relative h-[172px] overflow-hidden rounded-[22px] lg:h-[212px]" style={{ background: tint }}>{children}</div>
        <span className="block px-4 pb-4 pt-4 lg:px-5 lg:pb-5">
          <Label title={title} text={text} />
        </span>
      </a>
    </li>
  );
}

function Renewals() {
  const ref = useEntrance<HTMLAnchorElement>();
  return (
    <a ref={ref} href="/services/operational-support" className="sb-enter group grid h-full gap-5 rounded-[28px] bg-[#F1F4FA] p-6 lg:grid-cols-[1fr_1.25fr] lg:items-center lg:gap-14 lg:p-7">
      <span className="block"><Label title="Yearly renewals" text="Licence, visas and establishment card, renewed before they expire." /></span>
      <span aria-hidden className="order-first block lg:order-none">
        <span className="flex gap-1.5">
          {Array.from({ length: 12 }, (_, i) => <span key={i} className="sb-pop h-11 flex-1 rounded-full lg:h-14" style={{ background: i > 9 ? "#10162B" : `rgb(61 87 200 / ${0.12 + i * 0.055})`, "--i": i } as React.CSSProperties} />)}
        </span>
        <span className="mt-2.5 flex justify-between text-[14.5px] text-muted-foreground"><span>Licence issued</span><span className="font-medium text-foreground">We renew it here</span></span>
      </span>
    </a>
  );
}
