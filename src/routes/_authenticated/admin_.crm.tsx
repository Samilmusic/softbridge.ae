import { createFileRoute } from "@tanstack/react-router";
import * as React from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { listLeads, getLead, updateLead, addLeadActivity, createLead } from "@/lib/backoffice.functions";
import { AdminShell, useLoad, LoadState, Modal, Field, Pill, errMsg, dDateTime, aed } from "@/components/platform/admin";

export const Route = createFileRoute("/_authenticated/admin_/crm")({
  validateSearch: (s: Record<string, unknown>) => ({ lead: typeof s.lead === "string" ? s.lead : undefined }),
  component: Page,
});

const STATUSES = ["new", "contacted", "qualified", "consultation_booked", "proposal_sent", "negotiation", "won", "lost"] as const;
const label = (s: string) => s.replace(/_/g, " ");
const toLocalInput = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() + 4 * 3600_000).toISOString().slice(0, 16) : "");
const fromLocalInput = (v: string) => (v ? new Date(`${v}:00+04:00`).toISOString() : null);

function LeadModal({ id, consultants, onClose, onChanged }: { id: string; consultants: any[]; onClose: () => void; onChanged: () => void }) {
  const fetch = useServerFn(getLead), update = useServerFn(updateLead), addAct = useServerFn(addLeadActivity);
  const { data, error, loading, reload } = useLoad(() => fetch({ data: { id } }), [id]);
  const [kind, setKind] = React.useState("note");
  const [body, setBody] = React.useState("");
  const [lost, setLost] = React.useState("");
  const l = data?.lead;
  const patch = async (p: Record<string, unknown>, ok = "Saved") => { try { await update({ data: { id, ...p } as any }); toast.success(ok); reload(); onChanged(); } catch (e) { toast.error(errMsg(e)); } };
  return (
    <Modal title={l ? l.full_name : "Lead"} onClose={onClose} wide>
      <LoadState loading={loading} error={error} hasData={!!data} />
      {l && data && (
        <div className="grid gap-6 md:grid-cols-[1fr_1.1fr]">
          <div className="space-y-3 text-sm">
            <div className="flex flex-wrap items-center gap-2"><Pill s={l.status} /><span className="text-muted-foreground">via {label(l.source)}{l.source_page ? ` (${l.source_page})` : ""} · {dDateTime(l.created_at)}</span></div>
            <p>{l.email && <a className="sb-link" href={`mailto:${l.email}`}>{l.email}</a>}{l.email && l.phone && " · "}{l.phone && <a className="sb-link" href={`tel:${l.phone}`}>{l.phone}</a>}{l.phone && <> · <a className="sb-link" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${String(l.phone).replace(/\D/g, "")}`}>WhatsApp</a></>}</p>
            {l.service_interest && <p><span className="text-muted-foreground">Interest:</span> {l.service_interest}</p>}
            {l.utm && Object.keys(l.utm).length > 0 && <p className="text-[13px] text-muted-foreground">Campaign: {Object.entries(l.utm).map(([k, v]) => `${k}=${v}`).join(", ")}</p>}
            <Field label="Stage"><select className="sb-input" value={l.status} onChange={(e) => { const s = e.target.value; if (s === "lost" && !lost.trim()) { toast.error("Record the lost reason first."); return; } patch({ status: s, ...(s === "lost" ? { lostReason: lost } : {}) }, "Stage updated"); }}>{STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}</select></Field>
            <Field label="Lost reason (required to mark lost)"><input className="sb-input" value={lost || l.lost_reason || ""} onChange={(e) => setLost(e.target.value)} placeholder="Price, chose competitor, not eligible…" /></Field>
            <Field label="Assigned consultant"><select className="sb-input" value={l.assigned_consultant_id ?? ""} onChange={(e) => patch({ assignedConsultantId: e.target.value || null })}><option value="">Unassigned</option>{consultants.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}</select></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Estimated value (AED)"><input className="sb-input" inputMode="numeric" defaultValue={l.estimated_value_aed ?? ""} onBlur={(e) => { const v = e.target.value.replace(/[^\d.]/g, ""); if (String(l.estimated_value_aed ?? "") !== v) patch({ estimatedValueAed: v ? Number(v) : null }); }} /></Field>
              <Field label="Next follow-up (Dubai)"><input type="datetime-local" className="sb-input" defaultValue={toLocalInput(l.next_follow_up_at)} onBlur={(e) => { if (toLocalInput(l.next_follow_up_at) !== e.target.value) patch({ nextFollowUpAt: fromLocalInput(e.target.value) }, "Follow-up set"); }} /></Field>
            </div>
            {data.appointments.length > 0 && <div><h3 className="mb-1 font-semibold">Consultations</h3><ul className="space-y-1 text-[13px]">{data.appointments.map((a: any) => <li key={a.id}>{a.reference} · {dDateTime(a.starts_at)} · <Pill s={a.status} />{a.converted && " · converted"}</li>)}</ul></div>}
            {data.calculations.length > 0 && <div><h3 className="mb-1 font-semibold">Calculator estimates</h3><ul className="space-y-1 text-[13px]">{data.calculations.map((c: any) => <li key={c.reference}>{c.reference} · {c.input?.activity} · {c.input?.visas} visa(s) · {c.input?.office} · {dDateTime(c.created_at)}</li>)}</ul></div>}
            {data.revenue.length > 0 && <div><h3 className="mb-1 font-semibold">Revenue</h3><ul className="space-y-1 text-[13px]">{data.revenue.map((r: any) => <li key={r.id}>{r.description} · {aed(r.amount_aed)} · {r.status}</li>)}</ul></div>}
          </div>
          <div>
            <h3 className="mb-2 text-sm font-semibold">Log activity</h3>
            <div className="flex gap-2"><select aria-label="Activity type" className="sb-input w-36" value={kind} onChange={(e) => setKind(e.target.value)}>{["note", "call", "email", "whatsapp", "meeting"].map((k) => <option key={k} value={k}>{k}</option>)}</select>
              <button type="button" className="sb-btn" disabled={!body.trim()} onClick={async () => { try { await addAct({ data: { leadId: id, kind: kind as any, body } }); setBody(""); reload(); onChanged(); } catch (e) { toast.error(errMsg(e)); } }}>Add</button></div>
            <textarea aria-label="Activity details" className="sb-input mt-2 min-h-[80px]" value={body} onChange={(e) => setBody(e.target.value)} placeholder="What happened, what was agreed, next step…" />
            <h3 className="mb-2 mt-5 text-sm font-semibold">Timeline</h3>
            <ol className="max-h-[360px] space-y-3 overflow-y-auto border-l border-border pl-4 text-sm">
              {data.activities.length === 0 && <li className="text-muted-foreground">No activity yet.</li>}
              {data.activities.map((a: any) => <li key={a.id}><span className="text-[12px] uppercase tracking-wide text-muted-foreground">{label(a.kind)} · {dDateTime(a.created_at)}</span><p className="whitespace-pre-wrap">{a.body}</p></li>)}
            </ol>
          </div>
        </div>
      )}
    </Modal>
  );
}

function Page() {
  const search = Route.useSearch();
  const fetch = useServerFn(listLeads), create = useServerFn(createLead);
  const [status, setStatus] = React.useState<string>("");
  const [q, setQ] = React.useState("");
  const [term, setTerm] = React.useState("");
  const [mode, setMode] = React.useState<"board" | "table">("board");
  const { data, error, loading, reload } = useLoad(() => fetch({ data: { status: (status || undefined) as any, q: term || undefined } }), [status, term]);
  const [open, setOpen] = React.useState<string | null>(search.lead ?? null);
  const [adding, setAdding] = React.useState(false);
  const [n, setN] = React.useState({ fullName: "", email: "", phone: "", interest: "", source: "manual" });
  const leads: any[] = data?.leads ?? [];
  const cName = (id: string | null) => data?.consultants.find((c: any) => c.id === id)?.full_name ?? "";
  const now = new Date().toISOString();
  const Card = ({ l }: { l: any }) => (
    <button type="button" onClick={() => setOpen(l.id)} className="block w-full rounded-lg border border-border bg-card p-3 text-left text-sm hover:border-foreground/40">
      <strong className="block">{l.full_name}</strong>
      <span className="block text-[13px] text-muted-foreground">{l.service_interest || label(l.source)}</span>
      <span className="mt-1 flex flex-wrap gap-x-2 text-[12px] text-muted-foreground">{l.estimated_value_aed != null && <span>{aed(l.estimated_value_aed)}</span>}{cName(l.assigned_consultant_id) && <span>{cName(l.assigned_consultant_id)}</span>}{l.next_follow_up_at && <span className={l.next_follow_up_at <= now && !["won", "lost"].includes(l.status) ? "font-semibold text-destructive" : ""}>follow-up {dDateTime(l.next_follow_up_at)}</span>}</span>
    </button>
  );
  return (
    <AdminShell active="/admin/crm" title="Sales CRM" actions={<button type="button" className="sb-btn" onClick={() => setAdding(true)}><Plus className="h-4 w-4" aria-hidden />Add lead</button>}>
      <form className="mb-4 flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); setTerm(q); }}>
        <input aria-label="Search leads" className="sb-input w-64" placeholder="Search name, email, phone" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="sb-btn-outline" type="submit">Search</button>
        <select aria-label="Filter by stage" className="sb-input w-auto" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All stages</option>{STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}</select>
        <div className="ml-auto inline-flex overflow-hidden rounded-md border border-border">{(["board", "table"] as const).map((m) => <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className={`px-3 py-1.5 text-sm capitalize ${mode === m ? "bg-primary text-primary-foreground" : "bg-card"}`}>{m}</button>)}</div>
      </form>
      <LoadState loading={loading} error={error} hasData={!!data} />
      {data && leads.length === 0 && <div className="sb-card p-8 text-center text-sm text-muted-foreground">No leads match. Leads arrive here from the booking page, calculator, quotation and contact forms.</div>}
      {data && leads.length > 0 && mode === "board" && (
        <div className="overflow-x-auto pb-2"><div className="flex min-w-max gap-3">
          {STATUSES.filter((s) => !status || s === status).map((s) => { const col = leads.filter((l) => l.status === s); return (
            <section key={s} className="w-64 shrink-0 rounded-xl bg-muted p-2" aria-label={label(s)}>
              <h2 className="flex items-center justify-between px-1.5 py-1 text-[12px] font-semibold uppercase tracking-wide text-muted-foreground"><span>{label(s)}</span><span className="tabular-nums">{col.length}</span></h2>
              <div className="mt-1 space-y-2">{col.map((l) => <Card key={l.id} l={l} />)}</div>
            </section>
          ); })}
        </div></div>
      )}
      {data && leads.length > 0 && mode === "table" && (
        <div className="sb-card overflow-x-auto"><table className="w-full min-w-[820px] text-sm">
          <thead><tr className="border-b border-border text-left text-[12px] uppercase tracking-wide text-muted-foreground">{["Lead", "Contact", "Interest", "Source", "Stage", "Owner", "Value", "Created"].map((h) => <th key={h} scope="col" className="px-3 py-2 font-semibold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-border">{leads.map((l) => (
            <tr key={l.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setOpen(l.id)}>
              <th scope="row" className="px-3 py-2 text-left font-medium"><button type="button" className="text-left hover:underline" onClick={() => setOpen(l.id)}>{l.full_name}</button></th>
              <td className="px-3 py-2 text-muted-foreground">{l.email || l.phone}</td><td className="px-3 py-2">{l.service_interest || "—"}</td><td className="px-3 py-2">{label(l.source)}</td><td className="px-3 py-2"><Pill s={l.status} /></td><td className="px-3 py-2">{cName(l.assigned_consultant_id) || "—"}</td><td className="px-3 py-2 tabular-nums">{aed(l.estimated_value_aed)}</td><td className="px-3 py-2 text-muted-foreground">{dDateTime(l.created_at)}</td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      {open && data && <LeadModal id={open} consultants={data.consultants} onClose={() => setOpen(null)} onChanged={reload} />}
      {adding && (
        <Modal title="Add lead" onClose={() => setAdding(false)}>
          <div className="grid gap-3">
            <Field label="Full name"><input className="sb-input" value={n.fullName} onChange={(e) => setN({ ...n, fullName: e.target.value })} /></Field>
            <Field label="Email"><input type="email" className="sb-input" value={n.email} onChange={(e) => setN({ ...n, email: e.target.value })} /></Field>
            <Field label="Phone"><input className="sb-input" value={n.phone} onChange={(e) => setN({ ...n, phone: e.target.value })} /></Field>
            <Field label="Service interest"><input className="sb-input" value={n.interest} onChange={(e) => setN({ ...n, interest: e.target.value })} /></Field>
            <Field label="Source"><select className="sb-input" value={n.source} onChange={(e) => setN({ ...n, source: e.target.value })}>{["manual", "referral", "walk_in", "phone", "whatsapp", "event", "partner"].map((s) => <option key={s} value={s}>{label(s)}</option>)}</select></Field>
            <button type="button" className="sb-btn" disabled={n.fullName.trim().length < 2 || (!n.email && !n.phone)} onClick={async () => { try { const r = await create({ data: n }); toast.success("Lead added"); setAdding(false); setN({ fullName: "", email: "", phone: "", interest: "", source: "manual" }); reload(); setOpen(r.id); } catch (e) { toast.error(errMsg(e)); } }}>Add lead</button>
          </div>
        </Modal>
      )}
    </AdminShell>
  );
}
