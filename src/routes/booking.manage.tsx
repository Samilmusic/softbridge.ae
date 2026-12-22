import { createFileRoute } from "@tanstack/react-router";
import * as React from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { PageShell, Section, Notice } from "@/components/platform/ui";
import { SlotPicker, type SlotOption } from "@/components/platform/SlotPicker";
import { getBookingOptions, getAvailability, getManagedBooking, rescheduleBooking, cancelBooking } from "@/lib/consult.functions";
import { formatDubaiLong } from "@/lib/slots";
import { OFFICE, WA_LINK } from "@/lib/site";

export const Route = createFileRoute("/booking/manage")({
  validateSearch: (s: Record<string, unknown>) => ({ token: typeof s.token === "string" ? s.token.slice(0, 80) : "" }),
  head: () => ({ meta: [{ title: "Manage your consultation | Soft Bridge" }, { name: "robots", content: "noindex, nofollow" }, { name: "referrer", content: "no-referrer" }] }),
  component: Page,
});

type Booking = NonNullable<Awaited<ReturnType<typeof getManagedBooking>>["booking"]>;
type Options = Awaited<ReturnType<typeof getBookingOptions>>;

function Page() {
  const { token } = Route.useSearch();
  const get = useServerFn(getManagedBooking);
  const loadOptions = useServerFn(getBookingOptions);
  const loadAvail = useServerFn(getAvailability);
  const resched = useServerFn(rescheduleBooking);
  const cancel = useServerFn(cancelBooking);
  const [b, setB] = React.useState<Booking | null | undefined>(undefined);
  const [opts, setOpts] = React.useState<Options | null>(null);
  const [view, setView] = React.useState<"summary" | "reschedule" | "cancel">("summary");
  const [slot, setSlot] = React.useState<SlotOption | null>(null);
  const [reason, setReason] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState<{ ok: boolean; text: string } | null>(null);

  React.useEffect(() => {
    if (!token) { setB(null); return; }
    get({ data: { token } }).then((r) => setB(r.booking)).catch(() => setB(null));
    loadOptions().then(setOpts).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const load = React.useCallback(
    async (from: string, days: number) => (b ? (await loadAvail({ data: { from, days, mode: b.mode, language: b.language, token } })).days : {}),
    [loadAvail, b, token],
  );
  const run = async (fn: () => Promise<{ booking: Booking }>, okText: string) => {
    setBusy(true); setMsg(null);
    try { const r = await fn(); setB(r.booking); setView("summary"); setSlot(null); setMsg({ ok: true, text: okText }); }
    catch (e) { setMsg({ ok: false, text: e instanceof Error && /available|taken|longer|closed|valid/i.test(e.message) ? e.message : "That did not work. Please try again or contact us." }); }
    finally { setBusy(false); }
  };

  return (
    <PageShell>
      <Section>
        <div className="mx-auto max-w-2xl">
          {b === undefined && <p className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />Loading your booking…</p>}
          {b === null && (
            <>
              <h1 className="sb-h1">We could not find that booking</h1>
              <p className="sb-lead mt-3">The link may be incomplete. Open it again from your confirmation email, or contact us on <a className="sb-link" href={WA_LINK} target="_blank" rel="noopener noreferrer">WhatsApp</a>.</p>
              <a href="/book-consultation" className="sb-btn mt-6">Book a new consultation</a>
            </>
          )}
          {b && (
            <>
              <div className="sb-eyebrow">Consultation {b.reference}</div>
              <h1 className="sb-h1 mt-4">{b.status === "confirmed" ? `Hello ${b.firstName}, here is your booking` : b.status === "cancelled" ? "This consultation is cancelled" : "This consultation has taken place"}</h1>
              {msg && <p role={msg.ok ? "status" : "alert"} className={`mt-5 rounded-lg border p-3 text-sm ${msg.ok ? "border-primary/30 bg-primary/5 text-foreground" : "border-destructive/30 bg-destructive/5 text-destructive"}`}>{msg.text}</p>}
              <dl className="mt-8 divide-y divide-border border-y border-border text-[15px]">
                <div className="grid gap-1 py-4 sm:grid-cols-[160px_1fr]"><dt className="text-muted-foreground">When</dt><dd className={`font-medium ${b.status === "cancelled" ? "line-through opacity-60" : ""}`}>{formatDubaiLong(b.start)}</dd></div>
                <div className="grid gap-1 py-4 sm:grid-cols-[160px_1fr]"><dt className="text-muted-foreground">Where</dt><dd className="font-medium">{b.mode === "in_person" ? OFFICE.full : `Online${b.provider ? ` — ${b.provider}` : ""}`}{b.mode === "online" && b.status === "confirmed" && (b.meetingUrl ? <a className="sb-link mt-1 block text-sm" href={b.meetingUrl} target="_blank" rel="noopener noreferrer">Join the meeting</a> : <span className="mt-1 block text-sm font-normal text-muted-foreground">Your consultant will email the meeting link.</span>)}</dd></div>
                {b.consultantName && <div className="grid gap-1 py-4 sm:grid-cols-[160px_1fr]"><dt className="text-muted-foreground">Consultant</dt><dd className="font-medium">{b.consultantName}</dd></div>}
                <div className="grid gap-1 py-4 sm:grid-cols-[160px_1fr]"><dt className="text-muted-foreground">Language</dt><dd className="font-medium">{b.languageLabel}</dd></div>
                {b.service && <div className="grid gap-1 py-4 sm:grid-cols-[160px_1fr]"><dt className="text-muted-foreground">Topic</dt><dd className="font-medium">{b.service}</dd></div>}
              </dl>

              {b.status === "confirmed" && view === "summary" && (
                <div className="mt-8 flex flex-wrap gap-3">
                  <button type="button" className="sb-btn" onClick={() => { setView("reschedule"); setMsg(null); }}>Choose a new time</button>
                  <button type="button" className="sb-btn-outline" onClick={() => { setView("cancel"); setMsg(null); }}>Cancel consultation</button>
                </div>
              )}
              {b.status !== "confirmed" && <a href="/book-consultation" className="sb-btn mt-8">Book a new consultation</a>}

              {b.status === "confirmed" && view === "reschedule" && opts && (
                <div className="mt-8 sb-card p-6">
                  <h2 className="sb-h3 mb-4">Choose a new time</h2>
                  <SlotPicker today={b.mode === "in_person" && opts.inPersonFrom > opts.today ? opts.inPersonFrom : opts.today} maxDaysAhead={opts.maxDaysAhead} load={load} depsKey={b.reference} value={slot} onChange={setSlot} />
                  <div className="mt-5 flex flex-wrap gap-3">
                    <button type="button" className="sb-btn" disabled={!slot || busy || slot.start === b.start} onClick={() => slot && run(() => resched({ data: { token, start: slot.start } }) as Promise<{ booking: Booking }>, "Your consultation has been moved. A new confirmation is on its way.")}>{busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}Confirm new time</button>
                    <button type="button" className="sb-btn-outline" onClick={() => setView("summary")}>Keep current time</button>
                  </div>
                </div>
              )}
              {b.status === "confirmed" && view === "cancel" && (
                <div className="mt-8 sb-card p-6">
                  <h2 className="sb-h3">Cancel this consultation?</h2>
                  <label className="sb-label mt-4" htmlFor="cr">Reason (optional)</label>
                  <textarea id="cr" className="sb-input" maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
                  <div className="mt-5 flex flex-wrap gap-3">
                    <button type="button" className="sb-btn !bg-destructive" disabled={busy} onClick={() => run(() => cancel({ data: { token, reason } }) as Promise<{ booking: Booking }>, "Your consultation has been cancelled.")}>{busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}Yes, cancel it</button>
                    <button type="button" className="sb-btn-outline" onClick={() => setView("summary")}>Keep my booking</button>
                  </div>
                </div>
              )}
              <div className="mt-10"><Notice>This page is private to you. Do not share its address.</Notice></div>
            </>
          )}
        </div>
      </Section>
    </PageShell>
  );
}
