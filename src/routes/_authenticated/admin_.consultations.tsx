import { createFileRoute } from "@tanstack/react-router";
import * as React from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import {
  getConsultationAdmin, getAppointmentHistory, adminSlots, adminCreateAppointment, adminUpdateAppointment, adminReschedule, adminCancel,
  saveConsultant, saveBlockedPeriod, deleteBlockedPeriod, saveBookingSettings,
} from "@/lib/backoffice.functions";
import { AdminShell, useLoad, LoadState, Modal, Field, Pill, errMsg, dTime, dDate, dDateTime } from "@/components/platform/admin";
import { addDays, dubaiDateOf, weekdayOf } from "@/lib/slots";

export const Route = createFileRoute("/_authenticated/admin_/consultations")({ component: Page });

type View = "day" | "week" | "month";
type Tab = "calendar" | "availability" | "settings";
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const LANGS = [["en", "English"], ["fil", "Filipino"], ["ur", "Urdu"], ["ar", "Arabic"], ["fa", "Persian"]] as const;
const MODES = [["in_person", "In person"], ["online", "Online"]] as const;
const PROVIDERS = [["google_meet", "Google Meet"], ["zoom", "Zoom"], ["teams", "Microsoft Teams"]] as const;
const prettyDate = (d: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date(`${d}T00:00:00Z`));
const mondayOf = (d: string) => addDays(d, -((weekdayOf(d) + 6) % 7));

function rangeFor(view: View, anchor: string): [string, string] {
  if (view === "day") return [anchor, anchor];
  if (view === "week") { const m = mondayOf(anchor); return [m, addDays(m, 6)]; }
  const first = `${anchor.slice(0, 8)}01`; const start = mondayOf(first);
  return [start, addDays(start, 41)];
}

/** Date + slot chooser backed by the same availability engine the public page uses. */
function SlotChooser({ mode, language, consultantId, ignoreId, initialDate, value, onChange }: { mode: string; language: string; consultantId?: string; ignoreId?: string; initialDate?: string; value: string; onChange: (iso: string) => void }) {
  const fetchSlots = useServerFn(adminSlots);
  const today = dubaiDateOf(new Date());
  const [date, setDate] = React.useState(initialDate && initialDate >= today ? initialDate : today);
  const [slots, setSlots] = React.useState<{ start: string; free: number }[] | null>(null);
  React.useEffect(() => {
    let live = true; setSlots(null);
    fetchSlots({ data: { date, mode: mode as any, language: language as any, consultantId: consultantId || undefined, ignoreId } })
      .then((r) => live && setSlots(r.slots)).catch(() => live && setSlots([]));
    return () => { live = false; };
  }, [date, mode, language, consultantId, ignoreId, fetchSlots]);
  return (
    <div>
      <Field label="Date (Dubai)"><input type="date" className="sb-input" value={date} min={dubaiDateOf(new Date())} onChange={(e) => e.target.value && setDate(e.target.value)} /></Field>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Available times">
        {slots === null ? <span className="text-sm text-muted-foreground">Loading times…</span> : slots.length === 0 ? <span className="text-sm text-muted-foreground">No free time on this date for the selected mode, language and consultant.</span> :
          slots.map((s) => <button key={s.start} type="button" aria-pressed={value === s.start} onClick={() => onChange(s.start)} className={`rounded-md border px-3 py-1.5 text-sm tabular-nums ${value === s.start ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-foreground/40"}`}>{dTime(s.start)}</button>)}
      </div>
    </div>
  );
}

function AppointmentModal({ a, consultants, onClose, onChanged }: { a: any; consultants: any[]; onClose: () => void; onChanged: () => void }) {
  const update = useServerFn(adminUpdateAppointment), resched = useServerFn(adminReschedule), cancel = useServerFn(adminCancel), history = useServerFn(getAppointmentHistory);
  const [notes, setNotes] = React.useState(a.internal_notes ?? "");
  const [url, setUrl] = React.useState(a.meeting_url ?? "");
  const [converted, setConverted] = React.useState(!!a.converted);
  const [value, setValue] = React.useState(a.converted_value_aed != null ? String(a.converted_value_aed) : "");
  const [panel, setPanel] = React.useState<"" | "reschedule" | "cancel">("");
  const [newStart, setNewStart] = React.useState("");
  const [reason, setReason] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const { data: h } = useLoad(() => history({ data: { id: a.id } }), [a.id]);
  const run = async (fn: () => Promise<unknown>, ok: string) => { setBusy(true); try { await fn(); toast.success(ok); onChanged(); onClose(); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); } };
  const live = a.status === "confirmed";
  const past = new Date(a.starts_at) < new Date();
  return (
    <Modal title={`${a.reference} · ${a.full_name}`} onClose={onClose} wide>
      <div className="grid gap-5 md:grid-cols-2">
        <dl className="space-y-1.5 text-sm">
          <div><Pill s={a.status} /></div>
          <div><dt className="inline text-muted-foreground">When: </dt><dd className="inline font-medium">{dDateTime(a.starts_at)} – {dTime(a.ends_at)} (Dubai)</dd></div>
          <div><dt className="inline text-muted-foreground">Consultant: </dt><dd className="inline">{consultants.find((c) => c.id === a.consultant_id)?.full_name ?? "—"}</dd></div>
          <div><dt className="inline text-muted-foreground">Format: </dt><dd className="inline">{a.mode === "online" ? `Online (${a.provider ?? "link to be sent"})` : "In person, Business Bay office"} · {a.language?.toUpperCase()}</dd></div>
          <div><dt className="inline text-muted-foreground">Contact: </dt><dd className="inline"><a className="sb-link" href={`mailto:${a.email}`}>{a.email}</a> · <a className="sb-link" href={`tel:${a.phone}`}>{a.phone}</a></dd></div>
          {a.customer_timezone && <div><dt className="inline text-muted-foreground">Customer time zone: </dt><dd className="inline">{a.customer_timezone}</dd></div>}
          {a.service && <div><dt className="inline text-muted-foreground">Topic: </dt><dd className="inline">{a.service}</dd></div>}
          {a.requirements && <div><dt className="text-muted-foreground">Requirements</dt><dd className="whitespace-pre-wrap">{a.requirements}</dd></div>}
          {a.cancel_reason && <div><dt className="inline text-muted-foreground">Cancel reason: </dt><dd className="inline">{a.cancel_reason}</dd></div>}
          {a.lead_id && <div><a className="sb-link" href={`/admin/crm?lead=${a.lead_id}`}>Open lead in CRM</a></div>}
        </dl>
        <div className="space-y-3">
          <Field label="Meeting link (https)"><input className="sb-input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" /></Field>
          <Field label="Internal notes"><textarea className="sb-input min-h-[90px]" value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={converted} onChange={(e) => setConverted(e.target.checked)} />Converted to a sale</label>
            {converted && <Field label="Sale value (AED)"><input className="sb-input w-36" inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value.replace(/[^\d.]/g, ""))} /></Field>}
          </div>
          <button type="button" className="sb-btn" disabled={busy} onClick={() => run(() => update({ data: { id: a.id, internalNotes: notes, meetingUrl: url, converted, convertedValueAed: converted && value ? Number(value) : null } }), "Saved")}>Save</button>
        </div>
      </div>
      {live && (
        <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
          {past && <button type="button" className="sb-btn-outline" disabled={busy} onClick={() => run(() => update({ data: { id: a.id, status: "completed" } }), "Marked completed")}>Mark completed</button>}
          {past && <button type="button" className="sb-btn-outline" disabled={busy} onClick={() => run(() => update({ data: { id: a.id, status: "no_show" } }), "Marked no-show")}>Mark no-show</button>}
          <button type="button" className="sb-btn-outline" onClick={() => setPanel(panel === "reschedule" ? "" : "reschedule")}>Reschedule</button>
          <button type="button" className="sb-btn-outline" onClick={() => setPanel(panel === "cancel" ? "" : "cancel")}>Cancel appointment</button>
        </div>
      )}
      {panel === "reschedule" && (
        <div className="mt-4 rounded-lg border border-border p-4">
          <SlotChooser mode={a.mode} language={a.language} consultantId={a.consultant_id} ignoreId={a.id} initialDate={dubaiDateOf(new Date(a.starts_at))} value={newStart} onChange={setNewStart} />
          <button type="button" className="sb-btn mt-4" disabled={!newStart || busy} onClick={() => run(() => resched({ data: { id: a.id, start: newStart } }), "Rescheduled; customer emailed")}>Confirm new time</button>
        </div>
      )}
      {panel === "cancel" && (
        <div className="mt-4 rounded-lg border border-border p-4">
          <Field label="Reason (shared with the customer)"><input className="sb-input" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} /></Field>
          <button type="button" className="sb-btn mt-4" disabled={busy} onClick={() => run(() => cancel({ data: { id: a.id, reason: reason || undefined } }), "Cancelled; customer emailed")}>Cancel this appointment</button>
        </div>
      )}
      <div className="mt-5 border-t border-border pt-4"><h3 className="mb-2 text-sm font-semibold">History</h3>
        <ul className="space-y-1 text-[13px] text-muted-foreground">{(h?.events ?? []).map((e: any) => <li key={e.id}>{dDateTime(e.created_at)} — {String(e.kind).replace(/_/g, " ")} ({e.actor})</li>)}{h && h.events.length === 0 && <li>No events recorded.</li>}</ul>
      </div>
    </Modal>
  );
}

function NewAppointmentModal({ consultants, providers, onClose, onChanged }: { consultants: any[]; providers: string[]; onClose: () => void; onChanged: () => void }) {
  const create = useServerFn(adminCreateAppointment);
  const [f, setF] = React.useState({ fullName: "", email: "", phone: "", service: "", requirements: "", mode: "in_person", provider: providers[0] ?? "google_meet", language: "en", consultantId: "" });
  const [start, setStart] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const set = (k: string, v: string) => { setF((p) => ({ ...p, [k]: v })); if (["mode", "language", "consultantId"].includes(k)) setStart(""); };
  const ok = f.fullName.trim().length >= 2 && /^\S+@\S+\.\S+$/.test(f.email) && f.phone.trim().length >= 5 && !!start;
  const submit = async () => {
    setBusy(true);
    try {
      const r = await create({ data: { start, mode: f.mode as any, provider: f.mode === "online" ? (f.provider as any) : undefined, language: f.language as any, consultantId: f.consultantId || undefined, service: f.service || undefined, fullName: f.fullName, email: f.email, phone: f.phone, requirements: f.requirements || undefined } });
      toast.success(`Booked ${r.reference}; confirmation emailed`); onChanged(); onClose();
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <Modal title="New appointment" onClose={onClose} wide>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Customer name"><input className="sb-input" value={f.fullName} onChange={(e) => set("fullName", e.target.value)} /></Field>
        <Field label="Email"><input type="email" className="sb-input" value={f.email} onChange={(e) => set("email", e.target.value)} /></Field>
        <Field label="Phone / WhatsApp"><input className="sb-input" value={f.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
        <Field label="Topic"><input className="sb-input" value={f.service} onChange={(e) => set("service", e.target.value)} /></Field>
        <Field label="Format"><select className="sb-input" value={f.mode} onChange={(e) => set("mode", e.target.value)}>{MODES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
        {f.mode === "online" && <Field label="Platform"><select className="sb-input" value={f.provider} onChange={(e) => set("provider", e.target.value)}>{PROVIDERS.filter(([v]) => providers.includes(v)).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>}
        <Field label="Language"><select className="sb-input" value={f.language} onChange={(e) => set("language", e.target.value)}>{LANGS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
        <Field label="Consultant"><select className="sb-input" value={f.consultantId} onChange={(e) => set("consultantId", e.target.value)}><option value="">Any available</option>{consultants.filter((c) => c.active).map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}</select></Field>
        <Field label="Requirements" className="sm:col-span-2"><textarea className="sb-input min-h-[70px]" value={f.requirements} onChange={(e) => set("requirements", e.target.value)} /></Field>
      </div>
      <div className="mt-4"><SlotChooser mode={f.mode} language={f.language} consultantId={f.consultantId} value={start} onChange={setStart} /></div>
      <button type="button" className="sb-btn mt-5" disabled={!ok || busy} onClick={submit}>Book appointment</button>
    </Modal>
  );
}

function ConsultantModal({ c, hours, onClose, onChanged }: { c: any | null; hours: any[]; onClose: () => void; onChanged: () => void }) {
  const save = useServerFn(saveConsultant);
  const [f, setF] = React.useState({ fullName: c?.full_name ?? "", email: c?.email ?? "", title: c?.title ?? "", languages: (c?.languages ?? ["en"]) as string[], modes: (c?.modes ?? ["in_person", "online"]) as string[], active: c?.active ?? true });
  const [rows, setRows] = React.useState<{ weekday: number; start: string; end: string }[]>(
    c ? hours.filter((h) => h.consultant_id === c.id).map((h) => ({ weekday: h.weekday, start: h.start_time.slice(0, 5), end: h.end_time.slice(0, 5) }))
      : [1, 2, 3, 4, 5].flatMap((d) => [{ weekday: d, start: "09:00", end: "13:00" }, { weekday: d, start: "14:00", end: "19:00" }]));
  const [busy, setBusy] = React.useState(false);
  const toggle = (k: "languages" | "modes", v: string) => setF((p) => ({ ...p, [k]: p[k].includes(v) ? p[k].filter((x) => x !== v) : [...p[k], v] }));
  const submit = async () => {
    setBusy(true);
    try { await save({ data: { id: c?.id, fullName: f.fullName, email: f.email, title: f.title, languages: f.languages as any, modes: f.modes as any, active: f.active, hours: rows } }); toast.success("Consultant saved"); onChanged(); onClose(); }
    catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <Modal title={c ? `Edit ${c.full_name}` : "Add consultant"} onClose={onClose} wide>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Full name"><input className="sb-input" value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} /></Field>
        <Field label="Email (receives booking notices)"><input type="email" className="sb-input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Title (shown to customers)"><input className="sb-input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} />Bookable</label>
        <fieldset><legend className="sb-label">Languages</legend><div className="flex gap-4 text-sm">{LANGS.map(([v, l]) => <label key={v} className="flex items-center gap-1.5"><input type="checkbox" checked={f.languages.includes(v)} onChange={() => toggle("languages", v)} />{l}</label>)}</div></fieldset>
        <fieldset><legend className="sb-label">Formats</legend><div className="flex gap-4 text-sm">{MODES.map(([v, l]) => <label key={v} className="flex items-center gap-1.5"><input type="checkbox" checked={f.modes.includes(v)} onChange={() => toggle("modes", v)} />{l}</label>)}</div></fieldset>
      </div>
      <h3 className="mb-1 mt-5 text-sm font-semibold">Working hours (Dubai time)</h3>
      <p className="mb-3 text-[13px] text-muted-foreground">Add two periods on the same day to leave a break between them.</p>
      <div className="space-y-2">
        {[1, 2, 3, 4, 5, 6, 0].map((d) => (
          <div key={d} className="flex flex-wrap items-center gap-2 text-sm">
            <span className="w-24 shrink-0 font-medium">{WEEKDAYS[d]}</span>
            {rows.map((r, i) => r.weekday !== d ? null : (
              <span key={i} className="inline-flex items-center gap-1 rounded-md border border-border px-1.5 py-1">
                <input type="time" aria-label={`${WEEKDAYS[d]} start`} className="bg-transparent text-sm" value={r.start} onChange={(e) => setRows(rows.map((x, j) => j === i ? { ...x, start: e.target.value } : x))} />–
                <input type="time" aria-label={`${WEEKDAYS[d]} end`} className="bg-transparent text-sm" value={r.end} onChange={(e) => setRows(rows.map((x, j) => j === i ? { ...x, end: e.target.value } : x))} />
                <button type="button" aria-label="Remove period" className="text-muted-foreground hover:text-destructive" onClick={() => setRows(rows.filter((_, j) => j !== i))}><Trash2 className="h-3.5 w-3.5" /></button>
              </span>
            ))}
            {!rows.some((r) => r.weekday === d) && <span className="text-muted-foreground">Off</span>}
            <button type="button" className="text-[13px] font-medium text-primary" onClick={() => setRows([...rows, { weekday: d, start: "09:00", end: "13:00" }])}>+ period</button>
          </div>
        ))}
      </div>
      <button type="button" className="sb-btn mt-5" disabled={busy || f.fullName.trim().length < 2 || !f.languages.length || !f.modes.length} onClick={submit}>Save consultant</button>
    </Modal>
  );
}

function Page() {
  const fetch = useServerFn(getConsultationAdmin);
  const addBlock = useServerFn(saveBlockedPeriod), delBlock = useServerFn(deleteBlockedPeriod), saveSettings = useServerFn(saveBookingSettings);
  const today = dubaiDateOf(new Date());
  const [tab, setTab] = React.useState<Tab>("calendar");
  const [view, setView] = React.useState<View>("week");
  const [anchor, setAnchor] = React.useState(today);
  const [filter, setFilter] = React.useState("");
  const [from, to] = rangeFor(view, anchor);
  const { data, error, loading, reload } = useLoad(() => fetch({ data: { from, to } }), [from, to]);
  const [open, setOpen] = React.useState<any | null>(null);
  const [creating, setCreating] = React.useState(false);
  const [editing, setEditing] = React.useState<any | null | "new">(null);
  const [block, setBlock] = React.useState({ consultantId: "", from: today, to: today, reason: "" });
  const [settings, setSettings] = React.useState<any | null>(null);
  React.useEffect(() => { if (data?.settings && !settings) setSettings(data.settings); }, [data, settings]);

  const step = (n: number) => setAnchor(view === "day" ? addDays(anchor, n) : view === "week" ? addDays(anchor, 7 * n) : (() => { const d = new Date(`${anchor.slice(0, 8)}01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 10); })());
  const appts = (data?.appointments ?? []).filter((a: any) => !filter || a.consultant_id === filter);
  const byDay = (d: string) => appts.filter((a: any) => dubaiDateOf(new Date(a.starts_at)) === d);
  const name = (id: string) => data?.consultants.find((c: any) => c.id === id)?.full_name ?? "";
  const days: string[] = []; for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);

  const Chip = ({ a, compact }: { a: any; compact?: boolean }) => (
    <button type="button" onClick={() => setOpen(a)} className={`block w-full rounded-md border-l-2 px-2 py-1 text-left text-[12.5px] leading-snug hover:bg-muted ${a.status === "confirmed" ? "border-primary bg-primary/5" : a.status === "completed" ? "border-emerald-600 bg-emerald-600/5" : a.status === "no_show" ? "border-destructive bg-destructive/5" : "border-border bg-muted/50 text-muted-foreground line-through"}`}>
      <span className="font-semibold tabular-nums">{dTime(a.starts_at)}</span> {a.full_name}{!compact && <span className="block text-muted-foreground">{a.mode === "online" ? "Online" : "Office"} · {name(a.consultant_id)}</span>}
    </button>
  );

  return (
    <AdminShell active="/admin/consultations" title="Consultations" actions={<button type="button" className="sb-btn" onClick={() => setCreating(true)}><Plus className="h-4 w-4" aria-hidden />New appointment</button>}>
      <div className="mb-4 flex flex-wrap gap-1 border-b border-border" role="tablist">
        {(["calendar", "availability", "settings"] as Tab[]).map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`-mb-px border-b-2 px-4 py-2 text-sm capitalize ${tab === t ? "border-primary font-semibold" : "border-transparent text-muted-foreground"}`}>{t}</button>)}
      </div>
      <LoadState loading={loading} error={error} hasData={!!data} />
      {data && tab === "calendar" && (
        <>
          {data.consultants.filter((c: any) => c.active).length === 0 && <div className="sb-card mb-4 p-4 text-sm" role="status"><strong>No bookable consultants yet.</strong> The public booking page shows a call-back form until you add a consultant with working hours under Availability.</div>}
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <div className="inline-flex overflow-hidden rounded-md border border-border">{(["day", "week", "month"] as View[]).map((v) => <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={`px-3 py-1.5 text-sm capitalize ${view === v ? "bg-primary text-primary-foreground" : "bg-card hover:bg-muted"}`}>{v}</button>)}</div>
            <button type="button" aria-label="Previous" className="rounded-md border border-border bg-card p-1.5" onClick={() => step(-1)}><ChevronLeft className="h-4 w-4" /></button>
            <button type="button" className="rounded-md border border-border bg-card px-3 py-1.5 text-sm" onClick={() => setAnchor(today)}>Today</button>
            <button type="button" aria-label="Next" className="rounded-md border border-border bg-card p-1.5" onClick={() => step(1)}><ChevronRight className="h-4 w-4" /></button>
            <span className="text-sm font-medium">{view === "month" ? new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "long", year: "numeric" }).format(new Date(`${anchor}T00:00:00Z`)) : view === "day" ? prettyDate(anchor) : `${prettyDate(from)} – ${prettyDate(to)}`}</span>
            <select aria-label="Filter by consultant" className="sb-input ml-auto w-auto" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="">All consultants</option>{data.consultants.map((c: any) => <option key={c.id} value={c.id}>{c.full_name}</option>)}</select>
          </div>
          {view === "day" && (
            <div className="sb-card divide-y divide-border">
              {byDay(anchor).length === 0 ? <p className="p-6 text-sm text-muted-foreground">No appointments on this day.</p> : byDay(anchor).map((a: any) => (
                <button key={a.id} type="button" onClick={() => setOpen(a)} className="grid w-full grid-cols-[90px_1fr_auto] items-center gap-4 p-4 text-left text-sm hover:bg-muted/50">
                  <span className="font-semibold tabular-nums">{dTime(a.starts_at)}–{dTime(a.ends_at)}</span>
                  <span><strong>{a.full_name}</strong> <span className="text-muted-foreground">· {a.service || "General consultation"} · {a.mode === "online" ? "Online" : "Office"} · {name(a.consultant_id)}</span></span>
                  <Pill s={a.status} />
                </button>
              ))}
            </div>
          )}
          {view === "week" && (
            <div className="overflow-x-auto"><div className="grid min-w-[900px] grid-cols-7 gap-px overflow-hidden rounded-xl border border-border bg-border">
              {days.map((d) => (
                <div key={d} className={`min-h-[260px] bg-card p-2 ${d === today ? "ring-1 ring-inset ring-primary" : ""}`}>
                  <button type="button" className="mb-2 block text-[12px] font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground" onClick={() => { setAnchor(d); setView("day"); }}>{prettyDate(d).split(" ").slice(0, 3).join(" ")}</button>
                  <div className="space-y-1">{byDay(d).map((a: any) => <Chip key={a.id} a={a} />)}</div>
                </div>
              ))}
            </div></div>
          )}
          {view === "month" && (
            <div className="overflow-x-auto"><div className="grid min-w-[760px] grid-cols-7 gap-px overflow-hidden rounded-xl border border-border bg-border">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((w) => <div key={w} className="bg-muted px-2 py-1.5 text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">{w}</div>)}
              {days.map((d) => { const list = byDay(d); const inMonth = d.slice(0, 7) === anchor.slice(0, 7); return (
                <div key={d} className={`min-h-[104px] p-1.5 ${inMonth ? "bg-card" : "bg-muted/60"} ${d === today ? "ring-1 ring-inset ring-primary" : ""}`}>
                  <button type="button" className="mb-1 text-[12px] tabular-nums text-muted-foreground hover:text-foreground" onClick={() => { setAnchor(d); setView("day"); }}>{Number(d.slice(8))}</button>
                  <div className="space-y-0.5">{list.slice(0, 3).map((a: any) => <Chip key={a.id} a={a} compact />)}{list.length > 3 && <button type="button" className="text-[12px] font-medium text-primary" onClick={() => { setAnchor(d); setView("day"); }}>+{list.length - 3} more</button>}</div>
                </div>
              ); })}
            </div></div>
          )}
        </>
      )}
      {data && tab === "availability" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="sb-card p-5">
            <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Consultants</h2><button type="button" className="sb-btn-outline" onClick={() => setEditing("new")}><Plus className="h-4 w-4" aria-hidden />Add</button></div>
            {data.consultants.length === 0 ? <p className="text-sm text-muted-foreground">No consultants yet.</p> : (
              <ul className="divide-y divide-border">{data.consultants.map((c: any) => { const hs = data.hours.filter((h: any) => h.consultant_id === c.id); return (
                <li key={c.id} className="flex items-start justify-between gap-4 py-3 text-sm">
                  <span><strong>{c.full_name}</strong>{!c.active && <span className="ml-2 text-muted-foreground">(not bookable)</span>}<span className="block text-muted-foreground">{c.email} · {(c.languages ?? []).join(", ").toUpperCase()} · {(c.modes ?? []).map((m: string) => m === "online" ? "online" : "office").join(" + ")}</span><span className="block text-[13px] text-muted-foreground">{hs.length ? [1, 2, 3, 4, 5, 6, 0].filter((d) => hs.some((h: any) => h.weekday === d)).map((d) => `${WEEKDAYS[d].slice(0, 3)} ${hs.filter((h: any) => h.weekday === d).map((h: any) => `${h.start_time.slice(0, 5)}–${h.end_time.slice(0, 5)}`).join(", ")}`).join(" · ") : "No working hours set"}</span></span>
                  <button type="button" className="sb-link shrink-0" onClick={() => setEditing(c)}>Edit</button>
                </li>
              ); })}</ul>
            )}
            <p className="mt-3 text-[13px] text-muted-foreground">Only administrators can add or edit consultants.</p>
          </section>
          <section className="sb-card p-5">
            <h2 className="mb-3 font-semibold">Blocked dates</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Applies to"><select className="sb-input" value={block.consultantId} onChange={(e) => setBlock({ ...block, consultantId: e.target.value })}><option value="">Whole office</option>{data.consultants.map((c: any) => <option key={c.id} value={c.id}>{c.full_name}</option>)}</select></Field>
              <Field label="Reason"><input className="sb-input" value={block.reason} onChange={(e) => setBlock({ ...block, reason: e.target.value })} placeholder="Public holiday, leave…" /></Field>
              <Field label="From"><input type="date" className="sb-input" value={block.from} onChange={(e) => setBlock({ ...block, from: e.target.value, to: e.target.value > block.to ? e.target.value : block.to })} /></Field>
              <Field label="To (inclusive)"><input type="date" className="sb-input" value={block.to} min={block.from} onChange={(e) => setBlock({ ...block, to: e.target.value })} /></Field>
            </div>
            <button type="button" className="sb-btn mt-3" onClick={async () => { try { await addBlock({ data: { consultantId: block.consultantId || null, from: block.from, to: block.to, reason: block.reason || undefined } }); toast.success("Dates blocked"); reload(); } catch (e) { toast.error(errMsg(e)); } }}>Block dates</button>
            <ul className="mt-5 divide-y divide-border text-sm">{data.blocked.length === 0 && <li className="py-2 text-muted-foreground">Nothing blocked.</li>}{data.blocked.map((b: any) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-2"><span>{dDate(b.starts_at)} – {dDate(new Date(new Date(b.ends_at).getTime() - 1000).toISOString())} · {b.consultant_id ? name(b.consultant_id) : "Whole office"}{b.reason ? ` · ${b.reason}` : ""}</span><button type="button" aria-label="Remove block" className="text-muted-foreground hover:text-destructive" onClick={async () => { try { await delBlock({ data: { id: b.id } }); reload(); } catch (e) { toast.error(errMsg(e)); } }}><Trash2 className="h-4 w-4" /></button></li>
            ))}</ul>
            <p className="mt-3 text-[13px] text-muted-foreground">Blocking dates does not cancel appointments already booked on them.</p>
          </section>
        </div>
      )}
      {data && tab === "settings" && settings && (
        <section className="sb-card max-w-2xl p-5">
          <h2 className="mb-3 font-semibold">Booking rules</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {([["slot_minutes", "Consultation length (minutes)"], ["buffer_minutes", "Gap between consultations (minutes)"], ["min_notice_hours", "Minimum notice (hours)"], ["max_days_ahead", "Bookable up to (days ahead)"]] as const).map(([k, l]) => <Field key={k} label={l}><input type="number" className="sb-input" value={settings[k]} onChange={(e) => setSettings({ ...settings, [k]: Number(e.target.value) })} /></Field>)}
            <Field label="In-person bookings from"><input type="date" className="sb-input" value={settings.in_person_from} onChange={(e) => setSettings({ ...settings, in_person_from: e.target.value })} /></Field>
            <fieldset><legend className="sb-label">Online platforms offered</legend><div className="space-y-1 text-sm">{PROVIDERS.map(([v, l]) => <label key={v} className="flex items-center gap-2"><input type="checkbox" checked={settings.online_providers.includes(v)} onChange={() => setSettings({ ...settings, online_providers: settings.online_providers.includes(v) ? settings.online_providers.filter((x: string) => x !== v) : [...settings.online_providers, v] })} />{l}</label>)}</div></fieldset>
          </div>
          <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">Google Meet links are created automatically only when Google Calendar credentials are configured on the server. For any other platform, or without credentials, paste the meeting link into the appointment; the customer is told the link will follow.</p>
          <button type="button" className="sb-btn mt-4" onClick={async () => { try { const { slot_minutes, buffer_minutes, min_notice_hours, max_days_ahead, in_person_from, online_providers } = settings; await saveSettings({ data: { slot_minutes, buffer_minutes, min_notice_hours, max_days_ahead, in_person_from, online_providers } }); toast.success("Settings saved"); reload(); } catch (e) { toast.error(errMsg(e)); } }}>Save settings</button>
          <p className="mt-2 text-[13px] text-muted-foreground">Only administrators can change booking rules.</p>
        </section>
      )}
      {open && data && <AppointmentModal a={open} consultants={data.consultants} onClose={() => setOpen(null)} onChanged={reload} />}
      {creating && data && <NewAppointmentModal consultants={data.consultants} providers={data.settings.online_providers} onClose={() => setCreating(false)} onChanged={reload} />}
      {editing && data && <ConsultantModal c={editing === "new" ? null : editing} hours={data.hours} onClose={() => setEditing(null)} onChanged={reload} />}
    </AdminShell>
  );
}
