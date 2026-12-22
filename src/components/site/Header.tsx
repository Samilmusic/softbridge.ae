import { useEffect, useRef, useState } from "react";
import { Menu, X, ChevronDown, ArrowRight, LayoutDashboard } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { useAuth } from "@/lib/auth-context";
import { NAV, NAV_SIMPLE, NAV_COMPANY, type NavGroup } from "@/components/site/nav";
import { WA_LINK } from "@/lib/site";

export function Header() {
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const [mobileGroup, setMobileGroup] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const { isAuthenticated } = useAuth();
  const ref = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(null); setMobile(false); } };
    const onClick = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(null); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onClick); };
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobile ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobile]);

  const hoverOpen = (label: string) => { if (closeTimer.current) clearTimeout(closeTimer.current); setOpen(label); };
  const hoverClose = () => { closeTimer.current = setTimeout(() => setOpen(null), 160); };
  const company: NavGroup = { label: "Company", href: "/about", columns: [{ title: "Soft Bridge", links: NAV_COMPANY }] };
  const groups = [...NAV];
  const active = groups.find((g) => g.label === open) ?? (open === "Company" ? company : null);

  return (
    <div ref={ref} className="fixed inset-x-0 top-0 z-50">
      <header className={`border-b bg-background/95 backdrop-blur transition-shadow ${scrolled || open ? "border-border shadow-[0_8px_30px_-20px_rgba(15,23,42,0.35)]" : "border-transparent"}`}>
        <div className="mx-auto flex h-[72px] max-w-[1320px] items-center gap-6 px-5 lg:h-[84px] lg:px-8">
          <a href="/" className="flex shrink-0 items-center gap-3" aria-label="Soft Bridge — home">
            <Logo size={38} />
            <span className="leading-tight">
              <span className="block font-display text-[15px] font-semibold tracking-tight text-foreground">Soft Bridge</span>
              <span className="block text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Business Setup · UAE</span>
            </span>
          </a>

          <nav aria-label="Main" className="hidden flex-1 items-center justify-center gap-1 xl:flex">
            {groups.map((g) => (
              <button
                key={g.label}
                type="button"
                aria-expanded={open === g.label}
                aria-haspopup="true"
                onMouseEnter={() => hoverOpen(g.label)}
                onMouseLeave={hoverClose}
                onClick={() => setOpen(open === g.label ? null : g.label)}
                className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-2 text-[14px] font-medium transition-colors ${open === g.label ? "text-primary" : "text-foreground/80 hover:text-foreground"}`}
              >
                {g.label}
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open === g.label ? "rotate-180" : ""}`} aria-hidden />
              </button>
            ))}
            {NAV_SIMPLE.map((l) => (
              <a key={l.href} href={l.href} className="whitespace-nowrap rounded-md px-2.5 py-2 text-[14px] font-medium text-foreground/80 transition-colors hover:text-foreground">{l.label}</a>
            ))}
            <button
              type="button"
              aria-expanded={open === "Company"}
              aria-haspopup="true"
              onMouseEnter={() => hoverOpen("Company")}
              onMouseLeave={hoverClose}
              onClick={() => setOpen(open === "Company" ? null : "Company")}
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-2 text-[14px] font-medium transition-colors ${open === "Company" ? "text-primary" : "text-foreground/80 hover:text-foreground"}`}
            >
              Company
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open === "Company" ? "rotate-180" : ""}`} aria-hidden />
            </button>
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-2 xl:ml-0">
            <a href={isAuthenticated ? "/portal" : "/login"} className="hidden items-center gap-1.5 rounded-md px-3 py-2 text-[13px] font-medium text-foreground/70 hover:text-foreground md:inline-flex">
              <LayoutDashboard className="h-4 w-4" aria-hidden />{isAuthenticated ? "Client portal" : "Sign in"}
            </a>
            <span className="hidden md:block"><ThemeToggle /></span>
            <a href="/book-consultation" className="sb-btn hidden !py-2.5 sm:inline-flex">Book a consultation</a>
            <button type="button" className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border text-foreground xl:hidden" onClick={() => setMobile(true)} aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Mega panel */}
        {active && (
          <div className="hidden border-t border-border bg-background xl:block" onMouseEnter={() => hoverOpen(active.label)} onMouseLeave={hoverClose}>
            <div className="mx-auto max-w-[1320px] px-8 py-8">
              <div className="grid gap-8" style={{ gridTemplateColumns: `repeat(${Math.min(Math.max(active.columns.length, 3), 6)}, minmax(0, 1fr))` }}>
                {active.columns.map((c) => (
                  <div key={c.title}>
                    {c.href ? (
                      <a href={c.href} className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground hover:text-primary">{c.title}</a>
                    ) : (
                      <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{c.title}</div>
                    )}
                    <ul className="mt-3 space-y-0.5">
                      {c.links.map((l, i) =>
                        l.label.startsWith("— ") ? (
                          <li key={i} className="pb-1 pt-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{l.label.slice(2)}</li>
                        ) : (
                          <li key={l.href + i}>
                            <a href={l.href} className="block rounded py-1.5 text-[14px] text-foreground/85 hover:text-primary">{l.label}</a>
                          </li>
                        ),
                      )}
                    </ul>
                  </div>
                ))}
              </div>
              {active.footer && (
                <div className="mt-7 flex flex-wrap gap-x-8 gap-y-2 border-t border-border pt-5">
                  {active.footer.map((l) => (
                    <a key={l.href} href={l.href} className="group inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary">
                      {l.label}<ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Mobile / tablet drawer */}
      {mobile && (
        <div className="fixed inset-0 z-[60] xl:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setMobile(false)} />
          <aside className="absolute inset-y-0 right-0 flex w-full max-w-[420px] flex-col bg-background shadow-2xl">
            <div className="flex h-[72px] items-center justify-between border-b border-border px-5">
              <span className="font-display text-[15px] font-semibold">Menu</span>
              <button type="button" onClick={() => setMobile(false)} aria-label="Close menu" className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border"><X className="h-5 w-5" /></button>
            </div>
            <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-5 py-3">
              {[...groups, company].map((g) => (
                <div key={g.label} className="border-b border-border">
                  <button type="button" className="flex w-full items-center justify-between py-4 text-left text-[16px] font-semibold" aria-expanded={mobileGroup === g.label} onClick={() => setMobileGroup(mobileGroup === g.label ? null : g.label)}>
                    {g.label}
                    <ChevronDown className={`h-4 w-4 transition-transform ${mobileGroup === g.label ? "rotate-180" : ""}`} aria-hidden />
                  </button>
                  {mobileGroup === g.label && (
                    <div className="space-y-5 pb-5">
                      {g.columns.map((c) => (
                        <div key={c.title}>
                          <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{c.title}</div>
                          <ul className="mt-1.5 grid grid-cols-2 gap-x-4">
                            {c.links.filter((l) => !l.label.startsWith("— ")).map((l, i) => (
                              <li key={l.href + i}><a href={l.href} className="block py-2 text-[14px] text-foreground/85">{l.label}</a></li>
                            ))}
                          </ul>
                        </div>
                      ))}
                      {g.footer?.map((l) => <a key={l.href} href={l.href} className="block text-[14px] font-semibold text-primary">{l.label} →</a>)}
                    </div>
                  )}
                </div>
              ))}
              {NAV_SIMPLE.map((l) => <a key={l.href} href={l.href} className="block border-b border-border py-4 text-[16px] font-semibold">{l.label}</a>)}
              <a href={isAuthenticated ? "/portal" : "/login"} className="block border-b border-border py-4 text-[16px] font-semibold">{isAuthenticated ? "Client portal" : "Sign in"}</a>
              <div className="flex items-center justify-between py-4 text-sm text-muted-foreground">Theme <ThemeToggle /></div>
            </nav>
            <div className="grid gap-2 border-t border-border p-5">
              <a href="/book-consultation" className="sb-btn">Book a consultation</a>
              <a href={WA_LINK} target="_blank" rel="noopener noreferrer" className="sb-btn-outline">Chat on WhatsApp</a>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
