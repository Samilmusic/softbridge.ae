import { useEffect, useRef, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { Menu, X, ChevronDown, Phone } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { NAV_MAIN, NAV_MORE } from "@/components/site/nav";
import { WA_LINK, SITE } from "@/lib/site";

/** `overMap`: white on the homepage map until the page is scrolled. */
export function Header({ overMap = false }: { overMap?: boolean }) {
  const [more, setMore] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const path = useRouterState({ select: (s) => s.location.pathname });
  const isOn = (h: string) => path === h || path.startsWith(`${h}/`);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setMore(false); setMobile((m) => { if (m) opener.current?.focus(); return false; }); } };
    const onClick = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setMore(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onClick); };
  }, []);
  useEffect(() => {
    document.body.style.overflow = mobile ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobile]);

  const link = "relative whitespace-nowrap px-3.5 py-2.5 text-[16px] transition-colors";
  return (
    <div ref={ref} className="fixed inset-x-0 top-0 z-50" data-over-map={(overMap && !scrolled) || undefined}>
      <header className={`transition-[background,box-shadow] duration-300 ${scrolled ? "bg-white/95 shadow-[0_1px_0_rgb(16_22_43/0.08)]" : ""}`}>
        <div className="sb-container flex h-[68px] items-center justify-between gap-4 lg:h-[80px]">
          <a href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Soft Bridge, home">
            <Logo size={46} />
            <span className="text-[23px] font-medium leading-none tracking-[-0.035em]">Soft Bridge</span>
          </a>
          <nav aria-label="Main" className="hidden items-center lg:flex">
            {NAV_MAIN.map((l) => (
              <a key={l.href} href={l.href} aria-current={isOn(l.href) ? "page" : undefined} className={`${link} ${isOn(l.href) ? "text-foreground after:absolute after:inset-x-3.5 after:bottom-0.5 after:h-0.5 after:rounded-full after:bg-foreground" : "text-foreground/70 hover:text-foreground"}`}>{l.label}</a>
            ))}
            <div className="relative">
              <button type="button" aria-expanded={more} aria-haspopup="true" onClick={() => setMore((v) => !v)} className={`${link} inline-flex items-center gap-1 text-foreground/70 hover:text-foreground`}>
                More <ChevronDown className={`h-4 w-4 transition-transform ${more ? "rotate-180" : ""}`} aria-hidden />
              </button>
              {more && (
                <ul className="sb-card absolute right-0 top-full mt-2 w-60 !rounded-[24px] p-2">
                  {NAV_MORE.map((l) => <li key={l.href}><a href={l.href} className="block rounded-[16px] px-4 py-2.5 text-[16px] hover:bg-[#F1F3F8]">{l.label}</a></li>)}
                </ul>
              )}
            </div>
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            <a href={`tel:+${SITE.phoneRaw}`} aria-label={`Call ${SITE.phone}`} className="sb-btn-light !min-h-[46px] !px-4"><Phone className="h-[18px] w-[18px]" aria-hidden /><span className="hidden xl:inline">{SITE.phone}</span></a>
            <a href="/book-consultation" className="sb-btn hidden !min-h-[46px] !px-5 sm:inline-flex">Speak to a consultant</a>
            <button ref={opener} type="button" className="sb-btn-light !min-h-[46px] !px-3.5 lg:hidden" onClick={() => setMobile(true)} aria-label="Open menu"><Menu className="h-5 w-5" aria-hidden /></button>
          </div>
        </div>
      </header>

      {mobile && (
        <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-[rgb(16_22_43/0.45)]" onClick={() => setMobile(false)} />
          <aside className="sb-sheet absolute inset-2 left-auto flex w-[calc(100%-1rem)] max-w-[420px] flex-col overflow-hidden rounded-[32px] bg-white">
            <div className="flex h-[68px] shrink-0 items-center justify-between pl-6 pr-3">
              <span className="text-[22px] font-medium tracking-[-0.035em]">Soft Bridge</span>
              <button type="button" autoFocus onClick={() => setMobile(false)} aria-label="Close menu" className="sb-btn-outline !min-h-[46px] !px-3.5"><X className="h-5 w-5" aria-hidden /></button>
            </div>
            <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-6 pb-4">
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
