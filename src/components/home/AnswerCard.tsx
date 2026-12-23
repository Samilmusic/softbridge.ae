// The working part of the homepage: pick or type a business and see, straight away, where it is licensed.
// Every line comes from the same rules and official lists as the full setup finder. Nothing is illustrative.
import * as React from "react";
import { ArrowRight, Building2, MapPin, Search } from "lucide-react";
import { detectBusiness } from "@/lib/activities";
import { recommend, type CalcInput } from "@/lib/calculator";
import { industryBySlug, isMainlandFirst } from "@/data";

const PICKS: { slug: string; label: string; abroad: boolean }[] = [
  { slug: "general-trading", label: "Trading", abroad: false },
  { slug: "restaurant", label: "Restaurant", abroad: false },
  { slug: "consultancy", label: "Consultancy", abroad: true },
  { slug: "e-commerce", label: "Online shop", abroad: true },
  { slug: "beauty-salon", label: "Beauty salon", abroad: false },
  { slug: "artificial-intelligence-company", label: "AI company", abroad: true },
];
const TINTS: [string, string][] = [["#A9B6FB", "#F2C6D2"], ["#F7B6A3", "#F9DFA8"], ["#9FD0F8", "#C9C2F8"], ["#A8E0DA", "#B9C6FF"], ["#F3AFD0", "#F9D3C4"], ["#B4A8F8", "#A8DDF5"]];
const an = (s: string) => (/^[aeiou]/i.test(s) ? "An" : "A");
const lower = (s: string) => (/^(AI|IT)\b/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));

export interface Answer { label: string; summary: string }

export function AnswerCard({ onQuote }: { onQuote: (a: Answer) => void }) {
  const [pick, setPick] = React.useState({ slug: PICKS[0].slug, label: "Trading business" });
  const [abroad, setAbroad] = React.useState(false);
  const [text, setText] = React.useState("");
  const [miss, setMiss] = React.useState("");

  const ind = industryBySlug(pick.slug)!;
  const walkIn = isMainlandFirst(ind);
  const input: CalcInput = {
    activity: pick.slug, activityText: "", emirate: "any", structure: "not_sure", shareholders: 1, visas: 1, banking: false,
    office: walkIn ? "retail" : "flexi", market: walkIn ? "uae_public" : abroad ? "international" : "uae_b2b",
  };
  const r = recommend(input);
  const route = r.route === "mainland" ? "needs a mainland licence" : r.route === "free_zone" ? "fits a free zone" : "can use the mainland or a free zone";
  const title = `${an(pick.label)} ${lower(pick.label)} ${route}`;
  const options = r.shortlist.slice(0, 3);
  const bodies = ind.approvalBodies.filter((b) => !/equivalent|other emirates|^abu dhabi|trade licence|\(licence\)|free zone authority|^sector regulators/i.test(b)).slice(0, 3).map((b) => b.replace(/\s*\(.*\)\s*$/, "").replace(/ - .*$/, ""));
  const tint = TINTS[[...pick.slug].reduce((a, c) => a + c.charCodeAt(0), 0) % TINTS.length];

  const choose = (slug: string, label: string, out: boolean) => { setPick({ slug, label }); setAbroad(out); setMiss(""); };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = text.trim(); if (t.length < 2) return;
    const f = detectBusiness(t);
    if (!f || !industryBySlug(f.slug)) { setMiss(t); return; }
    choose(f.slug, f.label, false);
  };
  const summary = `${title}. ${walkIn ? "" : `Customers: ${abroad ? "abroad or online" : "in the UAE"}. `}Options shown: ${options.map((o) => o.name).join(", ")}.`;

  return (
    <div className="min-w-0 sb-panel p-4 sm:p-6">
      <form onSubmit={submit} className="relative">
        <label htmlFor="home-idea" className="sb-label !text-[17px]">What do you want to open?</label>
        <input id="home-idea" className="sb-input !min-h-[58px] !rounded-full !pl-5 !pr-[66px] !text-[17px]" maxLength={200} autoComplete="off" enterKeyHint="go" placeholder="Type your business" value={text} onChange={(e) => { setText(e.target.value); setMiss(""); }} />
        <button type="submit" aria-label="Show the answer" className="sb-btn absolute bottom-[6px] right-[6px] !h-[46px] !min-h-0 !w-[46px] !p-0"><Search className="h-5 w-5" aria-hidden /></button>
      </form>
      <div className="sb-scroll-x -mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Common businesses">
        {PICKS.map((p) => <button key={p.slug} type="button" aria-pressed={pick.slug === p.slug && !miss} className="sb-chip shrink-0 !px-3.5" onClick={() => { setText(""); choose(p.slug, p.slug === "general-trading" ? "Trading business" : p.label, p.abroad); }}>{p.label}</button>)}
      </div>

      <div className="sb-soft mt-4 p-4 sm:p-5" aria-live="polite">
        {miss ? (
          <div className="sb-answer py-3">
            <p className="text-[22px] font-medium leading-tight tracking-[-0.03em]">We need a little more about “{miss.slice(0, 60)}”</p>
            <p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">Our finder asks four or five short questions, or a consultant can place it for you.</p>
          </div>
        ) : (
          <div key={pick.slug + abroad} className="sb-answer">
            <div className="flex items-center gap-4">
              <span aria-hidden className="sb-orb h-14 w-14 shrink-0" style={{ "--o1": tint[0], "--o2": tint[1] } as React.CSSProperties} />
              <p className="text-[22px] font-medium leading-[1.12] tracking-[-0.03em] sm:text-[25px]">{title}</p>
            </div>
            {!walkIn && (
              <div className="mt-4 grid grid-cols-2 rounded-full bg-[#E4E9F3] p-1 text-[14.5px] sm:text-[15px]" role="group" aria-label="Where are your clients?">
                {([[false, "Clients in the UAE"], [true, "Abroad or online"]] as [boolean, string][]).map(([v, t]) => (
                  <button key={t} type="button" aria-pressed={abroad === v} onClick={() => setAbroad(v)} className={`min-h-[40px] rounded-full px-2 transition-colors ${abroad === v ? "bg-white font-medium shadow-sm" : "text-foreground/70"}`}>{t}</button>
                ))}
              </div>
            )}
            <ul className="mt-4 space-y-1.5">
              {options.map((o) => {
                const listed = /^On its official activity list: (.*)$/.exec(o.reasons[0]);
                return (
                  <li key={o.key}>
                    <a href={o.href} className="group flex items-center gap-3 rounded-[18px] bg-white px-3 py-2.5">
                      <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#E6EBFA] text-[#2E3F94]">{o.type === "mainland" ? <Building2 className="h-[18px] w-[18px]" /> : <MapPin className="h-[18px] w-[18px]" />}</span>
                      <span className="min-w-0 flex-1"><span className="block text-[16px] font-medium leading-tight">{o.name}</span><span className="mt-0.5 block text-[14px] leading-snug text-muted-foreground">{listed ? `On its official list: ${listed[1]}` : o.type === "mainland" ? "Trade anywhere in the UAE" : `Free zone in ${o.emirate}`}</span></span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-foreground/35 transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </a>
                  </li>
                );
              })}
            </ul>
            {ind.regulated && bodies.length > 0 && <p className="mt-3 px-1 text-[15px] leading-relaxed text-muted-foreground"><span className="font-medium text-foreground">Also needs approval from:</span> {bodies.join(", ")}.</p>}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <a href="#quote" onClick={() => onQuote(miss ? { label: miss.slice(0, 80), summary: `Business described as: ${miss}` } : { label: pick.label, summary })} className="sb-btn flex-1">Get my price</a>
        <a href={`/calculator?${miss ? `q=${encodeURIComponent(miss)}` : `activity=${pick.slug}`}`} className="sb-btn-outline flex-1">{miss ? "Answer a few questions" : "Narrow it down"}</a>
      </div>
    </div>
  );
}
