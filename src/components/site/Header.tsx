import { useEffect, useRef, useState } from "react";
import { Menu, X, ChevronDown } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { NAV_MAIN, NAV_MORE } from "@/components/site/nav";
import { WA_LINK, SITE } from "@/lib/site";

export function Header({ film = false }: { film?: boolean }) {
  const [past, setPast] = useState(false); // scrolled beyond the film
  const [more, setMore] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => { setScrolled(window.scrollY > 8); const f = document.getElementById("film"); setPast(!!f && f.getBoundingClientRect().bottom < 60); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setMore(false); setMobile(false); } };
    const onClick = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setMore(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onClick); };
  }, []);
  useEffect(() => {
    document.body.style.overflow = mobile ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobile]);

  return (
    <div ref={ref} className="fixed inset-x-0 top-0 z-50">
      {film ? (
        <header className="pointer-events-none">
          <div className="sb-container flex h-[64px] items-center justify-between lg:h-[84px]">
            <a href="/" className={`flex items-center gap-2.5 text-white transition-opacity duration-300 ${past ? "opacity-0" : "pointer-events-auto opacity-100"}`} aria-label="Soft Bridge, home" tabIndex={past ? -1 : undefined}>
              <Logo size={38} />
              <span className="font-display text-[21px] leading-none tracking-[-0.01em]">Soft Bridge</span>
            </a>
            <button type="button" onClick={() => setMobile(true)} aria-label="Open menu" className={`pointer-events-auto inline-flex h-12 w-12 items-center justify-center !rounded-full transition-colors ${past ? "sb-glass text-foreground" : "sb-film-btn text-white"}`}>
              <Menu className="h-5 w-5" aria-hidden />
            </button>
          </div>
        </header>
      ) : (
      <header className={`border-b bg-[linear-gradient(180deg,oklch(1_0_0/0.97),oklch(0.98_0.014_290/0.95))] backdrop-blur-xl backdrop-saturate-150 shadow-[inset_0_1px_0_oklch(1_0_0/0.9)] transition-[border-color,box-shadow] ${scrolled ? "border-border shadow-[0_10px_30px_-24px_oklch(0.44_0.19_287/0.45)]" : "border-transparent"}`}>
        <div className="sb-container flex h-[64px] items-center gap-4 lg:h-[72px] xl:gap-6">
          <a href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Soft Bridge, home">
            <Logo size={36} />
            <span className="font-display text-[21px] leading-none tracking-[-0.01em] text-foreground">Soft Bridge</span>
          </a>

          <nav aria-label="Main" className="hidden flex-1 items-center justify-center gap-0.5 lg:flex">
            {NAV_MAIN.map((l) => (
              <a key={l.href} href={l.href} className="whitespace-nowrap rounded-xl px-1.5 py-2 text-[14px] text-foreground/80 transition-colors hover:text-foreground xl:px-2 xl:text-[14.5px] min-[1360px]:px-3">{l.label}</a>
            ))}
            <div className="relative">
              <button type="button" aria-expanded={more} aria-haspopup="true" onClick={() => setMore((v) => !v)} className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-[14.5px] text-foreground/80 hover:text-foreground">
                About <ChevronDown className={`h-3.5 w-3.5 transition-transform ${more ? "rotate-180" : ""}`} aria-hidden />
              </button>
              {more && (
                <ul className="sb-glass absolute right-0 top-full mt-2 w-56 p-2">
                  {NAV_MORE.map((l) => <li key={l.href}><a href={l.href} className="block rounded-xl px-3 py-2 text-[14.5px] text-foreground/85 hover:bg-foreground/5">{l.label}</a></li>)}
                </ul>
              )}
            </div>
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-2 lg:ml-0">
            <a href="/book-consultation" className="hidden rounded-xl px-3 py-2 text-[14.5px] text-foreground/80 hover:text-foreground md:inline-flex lg:hidden min-[1360px]:inline-flex">Speak to a consultant</a>
            <a href="/calculator" className="sb-btn hidden !min-h-[42px] !px-4 sm:inline-flex">Find my setup</a>
            <button type="button" className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-foreground lg:hidden" onClick={() => setMobile(true)} aria-label="Open menu">
              <Menu className="h-6 w-6" />
            </button>
          </div>
        </div>
      </header>
      )}

      {mobile && (
        <div className={`fixed inset-0 z-[60] ${film ? "" : "lg:hidden"}`} role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-[oklch(0.44_0.19_287/0.45)]" onClick={() => setMobile(false)} />
          <aside className="absolute inset-y-0 right-0 flex w-full max-w-[400px] flex-col bg-[var(--card)] shadow-2xl">
            <div className="flex h-[64px] items-center justify-between border-b border-border px-5">
              <span className="font-display text-[21px]">Soft Bridge</span>
              <button type="button" onClick={() => setMobile(false)} aria-label="Close menu" className="inline-flex h-11 w-11 items-center justify-center"><X className="h-6 w-6" /></button>
            </div>
            <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-5 py-2">
              {[...NAV_MAIN, ...NAV_MORE].map((l) => <a key={l.href} href={l.href} className="block border-b border-border py-4 font-display text-[22px] leading-none">{l.label}</a>)}
              <a href={`tel:+${SITE.phoneRaw}`} className="block py-4 text-[15px] text-muted-foreground">Call {SITE.phone}</a>
            </nav>
            <div className="grid gap-2 border-t border-border p-5">
              <a href="/calculator" className="sb-btn">Find the right setup for me</a>
              <a href="/book-consultation" className="sb-btn-outline">Speak to a consultant</a>
              <a href={WA_LINK} target="_blank" rel="noopener noreferrer" className="py-2 text-center text-[14px] text-muted-foreground underline underline-offset-4">Message us on WhatsApp</a>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
