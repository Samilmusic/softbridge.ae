import { useEffect, useRef, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { Equal, Menu, X, ChevronDown, Phone } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { NAV_DESK, NAV_GLOBAL, NAV_MAIN, NAV_MORE } from "@/components/site/nav";
import { WA_LINK, SITE } from "@/lib/site";

/** `overMap`: white on a dark picture until the page is scrolled. `desk`: the homepage, where the countries come first. */
export function Header({ overMap = false, desk = false }: { overMap?: boolean; desk?: boolean }) {
  const [open, setOpen] = useState<"" | "global" | "more">("");
  const [mobile, setMobile] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLElement>(null);
  const path = useRouterState({ select: (s) => s.location.pathname });
  const isOn = (h: string) => path === h || path.startsWith(`${h}/`);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(""); setMobile((m) => { if (m) opener.current?.focus(); return false; }); } };
    const onClick = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(""); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onClick); };
  }, []);
  /** Tab stays inside the open phone menu instead of walking through the page behind it. */
  const keepFocus = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab" || !sheet.current) return;
    const all = sheet.current.querySelectorAll<HTMLElement>("a[href], button"), first = all[0], last = all[all.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  useEffect(() => {
    document.body.style.overflow = mobile ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobile]);

  const link = "relative whitespace-nowrap px-2.5 py-2.5 xl:px-3.5 text-[16px] transition-colors";
  return (
    <div ref={ref} className="fixed inset-x-0 top-0 z-50" data-over-map={(overMap && !scrolled) || undefined}>
      <header className={scrolled ? `${desk ? "bg-white" : "bg-white/95"} shadow-[0_1px_0_rgb(16_22_43/0.08)]` : ""}>
        <div className={`${desk ? "hd-desk" : "sb-container"} flex h-[68px] items-center justify-between gap-4 lg:h-[80px]`}>
          <a href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Soft Bridge, home">
            <Logo size={46} />
            <span className="text-[23px] font-medium leading-none tracking-[-0.035em]">Soft Bridge</span>
          </a>
          {desk && (
            <nav aria-label="Main" className="hidden items-center gap-1 lg:flex xl:gap-5">
              <div className="relative">
                <button type="button" aria-expanded={open === "global"} aria-haspopup="true" onClick={() => setOpen(open === "global" ? "" : "global")} className={`${link} inline-flex items-center gap-1.5 text-foreground/85 hover:text-foreground`}>Company Formation<ChevronDown className={`h-4 w-4 transition-transform ${open === "global" ? "rotate-180" : ""}`} aria-hidden /></button>
                {open === "global" && (
                  <div className="sb-card absolute left-0 top-full mt-2 grid w-[720px] grid-cols-[1.25fr_1fr_1fr] gap-2 !rounded-[24px] p-3">
                    {([["Countries", NAV_GLOBAL], ["In the UAE", NAV_MAIN], ["Soft Bridge", NAV_MORE]] as const).map(([t, all]) => <div key={t}><p className="px-3.5 pb-1 pt-2 text-[14.5px] text-muted-foreground">{t}</p><ul>{all.map((l) => <li key={l.href}><a href={l.href} onClick={() => setOpen("")} className="block rounded-[14px] px-3.5 py-2 text-[16px] leading-snug hover:bg-[#F1EFFB]">{l.label}{l.hint && <span className="block text-[14px] text-muted-foreground">{l.hint}</span>}</a></li>)}</ul></div>)}
                  </div>
                )}
              </div>
              {NAV_DESK.map((l) => <a key={l.href} href={l.href} className={`${link} text-foreground/85 hover:text-foreground`}>{l.label}</a>)}
            </nav>
          )}
          {!desk && <nav aria-label="Main" className="hidden items-center lg:flex">
            <div className="relative">
              <button type="button" aria-expanded={open === "global"} aria-haspopup="true" onClick={() => setOpen(open === "global" ? "" : "global")} className={`${link} inline-flex items-center gap-1 ${NAV_GLOBAL.some((l) => isOn(l.href)) ? "text-foreground" : "text-foreground/70 hover:text-foreground"}`}>
                Global <span className="hidden xl:inline">Company Formation</span><ChevronDown className={`h-4 w-4 transition-transform ${open === "global" ? "rotate-180" : ""}`} aria-hidden />
              </button>
              {open === "global" && (
                <ul className="sb-card absolute left-0 top-full mt-2 w-72 !rounded-[24px] p-2">
                  {NAV_GLOBAL.map((l) => <li key={l.href}><a href={l.href} onClick={() => setOpen("")} className="block rounded-[16px] px-4 py-2.5 text-[17px] leading-snug hover:bg-[#F1F3F8]">{l.label}<span className="block text-[14.5px] text-muted-foreground">{l.hint}</span></a></li>)}
                </ul>
              )}
            </div>
            {NAV_MAIN.map((l) => (
              <a key={l.href} href={l.href} aria-current={isOn(l.href) ? "page" : undefined} className={`${link} ${isOn(l.href) ? "text-foreground after:absolute after:inset-x-2.5 xl:after:inset-x-3.5 after:bottom-0.5 after:h-0.5 after:rounded-full after:bg-foreground" : "text-foreground/70 hover:text-foreground"}`}>{l.label}</a>
            ))}
            <div className="relative">
              <button type="button" aria-expanded={open === "more"} aria-haspopup="true" onClick={() => setOpen(open === "more" ? "" : "more")} className={`${link} inline-flex items-center gap-1 text-foreground/70 hover:text-foreground`}>
                More <ChevronDown className={`h-4 w-4 transition-transform ${open === "more" ? "rotate-180" : ""}`} aria-hidden />
              </button>
              {open === "more" && (
                <ul className="sb-card absolute right-0 top-full mt-2 w-60 !rounded-[24px] p-2">
                  {NAV_MORE.map((l) => <li key={l.href}><a href={l.href} className="block rounded-[16px] px-4 py-2.5 text-[16px] hover:bg-[#F1F3F8]">{l.label}</a></li>)}
                </ul>
              )}
            </div>
          </nav>}
          <div className="flex shrink-0 items-center gap-2">
            <a href={`tel:+${SITE.phoneRaw}`} aria-label={`Call ${SITE.phone}`} title={SITE.phone} className={`sb-btn-light !min-h-[46px] !px-4 ${desk ? "!hidden" : ""}`}><Phone className="h-[18px] w-[18px]" aria-hidden /></a>
            {desk ? <a href="#desk" className="hd-start hidden sm:inline-flex">Start Your Company</a> : <a href="/book-consultation" className="sb-btn hidden !min-h-[46px] !px-5 sm:inline-flex">Speak to a consultant</a>}
            <button ref={opener} type="button" className={desk ? "hd-menu lg:hidden" : "sb-btn-light !min-h-[46px] !px-3.5 lg:hidden"} onClick={() => setMobile(true)} aria-label="Open menu">{desk ? <Equal className="h-6 w-6" strokeWidth={1.7} aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}</button>
          </div>
        </div>
      </header>

      {mobile && (
        <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true" aria-label="Menu" onKeyDown={keepFocus}>
          <div className="absolute inset-0 bg-[rgb(16_22_43/0.45)]" onClick={() => setMobile(false)} />
          <aside ref={sheet} className="sb-sheet absolute inset-2 left-auto flex w-[calc(100%-1rem)] max-w-[420px] flex-col overflow-hidden rounded-[32px] bg-white">
            <div className="flex h-[68px] shrink-0 items-center justify-between pl-6 pr-3">
              <span className="text-[22px] font-medium tracking-[-0.035em]">Soft Bridge</span>
              <button type="button" autoFocus onClick={() => setMobile(false)} aria-label="Close menu" className="sb-btn-outline !min-h-[46px] !px-3.5"><X className="h-5 w-5" aria-hidden /></button>
            </div>
            <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-6 pb-4">
              <p className="pt-1 text-[15px] text-muted-foreground">Global Company Formation</p>
              {NAV_GLOBAL.map((l) => <a key={l.href} href={l.href} onClick={() => setMobile(false)} className="flex items-baseline justify-between gap-3 py-2 text-[21px] font-medium leading-tight tracking-[-0.03em]">{l.label}</a>)}
              <div className="my-3 border-t border-border" />
              {NAV_MAIN.map((l) => <a key={l.href} href={l.href} className="block py-2.5 text-[28px] font-medium leading-tight tracking-[-0.035em]">{l.label}</a>)}
              <div className="mt-4 grid grid-cols-2 gap-x-4 border-t border-border pt-3">
                {NAV_MORE.map((l) => <a key={l.href} href={l.href} className="py-2.5 text-[16px] text-foreground/75">{l.label}</a>)}
              </div>
            </nav>
            <div className="grid shrink-0 gap-2 p-4">
              <a href="/book-consultation" className="sb-btn">Speak to a consultant</a>
              <a href={WA_LINK} target="_blank" rel="noopener noreferrer" className="sb-btn-outline">WhatsApp</a>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
