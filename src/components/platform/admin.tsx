// Shared chrome and small helpers for the staff back office.
import * as React from "react";
import { Loader2, ShieldAlert } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatInZone } from "@/lib/slots";

const TABS = [
  { href: "/admin", label: "Cases" },
  { href: "/admin/dashboard", label: "Dashboard" },
  { href: "/admin/consultations", label: "Consultations" },
  { href: "/admin/crm", label: "CRM" },
  { href: "/admin/config", label: "Pricing & config" },
];

export function AdminShell({ active, title, actions, children }: { active: string; title: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-muted/40 text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 md:px-6">
          <a href="/" className="font-display text-base font-semibold">Soft Bridge <span className="font-normal text-muted-foreground">back office</span></a>
          <nav aria-label="Back office" className="flex flex-1 flex-wrap gap-1">
            {TABS.map((t) => <a key={t.href} href={t.href} aria-current={active === t.href ? "page" : undefined} className={`rounded-md px-3 py-1.5 text-sm ${active === t.href ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>{t.label}</a>)}
          </nav>
          <button type="button" className="text-sm text-muted-foreground hover:text-foreground" onClick={async () => { await supabase.auth.signOut(); window.location.href = "/login"; }}>Sign out</button>
        </div>
      </header>
      <main className="mx-auto max-w-[1400px] px-4 py-6 md:px-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h1 className="font-display text-2xl font-semibold">{title}</h1><div className="flex flex-wrap gap-2">{actions}</div></div>
        {children}
      </main>
    </div>
  );
}

/** Loads data with a server function and renders loading / forbidden / error states. */
export function useLoad<T>(fn: () => Promise<T>, deps: React.DependencyList = []) {
  const [data, setData] = React.useState<T | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const reload = React.useCallback(async () => {
    setLoading(true);
    try { setData(await fn()); setError(null); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not load"); }
    finally { setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  React.useEffect(() => { reload(); }, [reload]);
  return { data, error, loading, reload };
}

export function LoadState({ loading, error, hasData }: { loading: boolean; error: string | null; hasData: boolean }) {
  if (error && /forbidden/i.test(error)) return <div className="sb-card flex items-start gap-3 p-6" role="alert"><ShieldAlert className="h-5 w-5 text-destructive" aria-hidden /><div><strong className="block">You do not have access to this area.</strong><span className="text-sm text-muted-foreground">Ask an administrator to grant your account the required role.</span></div></div>;
  if (error) return <div className="sb-card p-6 text-sm text-destructive" role="alert">{error}</div>;
  if (loading && !hasData) return <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-label="Loading" /></div>;
  return null;
}

export const errMsg = (e: unknown) => (e instanceof Error ? e.message.replace(/^\[.*?\]\s*/, "") : "Something went wrong");
export const dTime = (iso: string) => formatInZone(iso, "Asia/Dubai", { hour: "2-digit", minute: "2-digit", hour12: false });
export const dDate = (iso: string) => formatInZone(iso, "Asia/Dubai", { weekday: "short", day: "numeric", month: "short" });
export const dDateTime = (iso: string) => `${dDate(iso)}, ${dTime(iso)}`;
export const aed = (n: number | null | undefined) => (n == null ? "—" : `AED ${Number(n).toLocaleString("en-AE", { maximumFractionDigits: 0 })}`);
export const pct = (n: number | null | undefined) => (n == null ? "—" : `${Math.round(n * 100)}%`);

export function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return <label className={`block ${className}`}><span className="sb-label">{label}</span>{children}</label>;
}
export function Stat({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return <div className="sb-card p-4"><div className="text-[12px] font-medium uppercase tracking-wide text-muted-foreground">{label}</div><div className="mt-1 font-display text-2xl font-semibold tabular-nums">{value}</div>{hint && <div className="mt-0.5 text-[12px] text-muted-foreground">{hint}</div>}</div>;
}
export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  React.useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 md:p-10" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`w-full ${wide ? "max-w-3xl" : "max-w-xl"} rounded-xl border border-border bg-card shadow-xl`}>
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5"><h2 className="font-display text-lg font-semibold">{title}</h2><button type="button" onClick={onClose} aria-label="Close" className="rounded-md px-2 py-1 text-xl leading-none text-muted-foreground hover:bg-muted">×</button></div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
export const STATUS_TONE: Record<string, string> = {
  confirmed: "bg-primary/10 text-primary", completed: "bg-emerald-600/10 text-emerald-700", cancelled: "bg-muted text-muted-foreground line-through", no_show: "bg-destructive/10 text-destructive",
  new: "bg-primary/10 text-primary", won: "bg-emerald-600/10 text-emerald-700", lost: "bg-muted text-muted-foreground",
};
export const Pill = ({ s }: { s: string }) => <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_TONE[s] ?? "bg-muted text-foreground/70"}`}>{s.replace(/_/g, " ")}</span>;
