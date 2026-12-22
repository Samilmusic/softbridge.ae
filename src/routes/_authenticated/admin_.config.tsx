import { createFileRoute } from "@tanstack/react-router";
import * as React from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { listConfig, saveConfig, deleteConfig, getAuditLog } from "@/lib/backoffice.functions";
import { AdminShell, useLoad, LoadState, Modal, Field, errMsg, dDateTime, aed } from "@/components/platform/admin";
import { FREE_ZONES, MAINLAND } from "@/data";

export const Route = createFileRoute("/_authenticated/admin_/config")({ component: Page });

type Kind = "text" | "long" | "number" | "int" | "bool" | "date" | "select" | "list" | "url";
interface F { key: string; label: string; kind: Kind; options?: [string, string][]; def?: unknown; help?: string; wide?: boolean }
type Table = "pricing_items" | "service_packages" | "payment_plans" | "promo_codes" | "revenue_entries";
const o = (...v: string[]): [string, string][] => v.map((x) => [x, x.replace(/_/g, " ")]);
const JURIS: [string, string][] = [...MAINLAND.map((m): [string, string] => [`mainland-${m.slug}`, `${m.emirate} mainland`]), ...FREE_ZONES.map((z): [string, string] => [z.slug, z.shortName || z.name])];

const SPEC: Record<Table, { title: string; intro: string; cols: string[]; fields: F[] }> = {
  pricing_items: {
    title: "Verified fees", intro: "A fee is shown on the public pricing page and in the calculator only when it is active AND has a verification date with a source URL. Internal cost and minimum price are never shown publicly.",
    cols: ["jurisdiction_slug", "label", "category", "amount_aed", "verified_on", "active"],
    fields: [
      { key: "jurisdiction_slug", label: "Jurisdiction", kind: "select", options: JURIS, def: "ifza" }, { key: "label", label: "Fee name", kind: "text", def: "" },
      { key: "category", label: "Category", kind: "select", options: [["government_fee", "Government fee"], ["free_zone_fee", "Free zone authority fee"], ["third_party_fee", "Third-party fee"], ["service_charge", "Soft Bridge service charge"]], def: "free_zone_fee" },
      { key: "amount_aed", label: "Amount (AED, excl. VAT)", kind: "number", def: 0 }, { key: "unit", label: "Charged", kind: "select", options: [["fixed", "Once"], ["per_visa", "Per visa"], ["per_shareholder", "Per shareholder"]], def: "fixed" },
      { key: "applies_when", label: "Applies when", kind: "select", options: [["always", "Always"], ["visas_0", "No visas"], ["visas_1_plus", "One or more visas"], ["office_flexi", "Flexi desk"], ["office_physical", "Physical office"], ["banking", "Bank account wanted"], ["tax", "Tax registration"]], def: "always" },
      { key: "vat_applicable", label: "VAT applies", kind: "bool", def: false }, { key: "recurring_annually", label: "Recurs annually", kind: "bool", def: false },
      { key: "source_url", label: "Official source URL", kind: "url", def: "", wide: true, help: "The authority page or document where this amount was checked." },
      { key: "verified_on", label: "Verified on", kind: "date", def: null }, { key: "valid_until", label: "Valid until", kind: "date", def: null },
      { key: "internal_cost_aed", label: "Internal cost (private)", kind: "number", def: null }, { key: "min_price_aed", label: "Minimum price (private)", kind: "number", def: null },
      { key: "notes", label: "Internal notes", kind: "long", def: "", wide: true }, { key: "sort", label: "Sort order", kind: "int", def: 0 }, { key: "active", label: "Active", kind: "bool", def: true },
    ],
  },
  service_packages: {
    title: "Packages", intro: "Active packages replace the default three on the public pricing page. List exclusions so the starting price is not misleading.",
    cols: ["name", "audience", "price_aed", "billing", "active"],
    fields: [
      { key: "name", label: "Name", kind: "text", def: "" }, { key: "slug", label: "Slug (lowercase-with-dashes)", kind: "text", def: "" },
      { key: "audience", label: "Type", kind: "select", options: o("startup", "standard", "premium", "industry", "family", "multi_company", "annual_bundle", "subscription"), def: "startup" },
      { key: "price_aed", label: "Price (AED)", kind: "number", def: null }, { key: "price_prefix", label: "Price prefix", kind: "select", options: [["From", "From"], ["", "(exact price)"]], def: "From" },
      { key: "billing", label: "Billing", kind: "select", options: [["one_time", "One time"], ["monthly", "Monthly"], ["annual", "Annual"]], def: "one_time" },
      { key: "summary", label: "Summary", kind: "long", def: "", wide: true }, { key: "inclusions", label: "Included (one per line)", kind: "list", def: [], wide: true }, { key: "exclusions", label: "Not included (one per line)", kind: "list", def: [], wide: true },
      { key: "internal_cost_aed", label: "Internal cost (private)", kind: "number", def: null }, { key: "min_price_aed", label: "Minimum price (private)", kind: "number", def: null },
      { key: "sort", label: "Sort order", kind: "int", def: 0 }, { key: "active", label: "Published", kind: "bool", def: false },
    ],
  },
  payment_plans: {
    title: "Payment plans", intro: "A plan appears publicly only when it is both approved and active. Approve a plan only after management has signed it off and operations can actually collect it. Third-party financing must not be listed until the provider agreement is in place.",
    cols: ["name", "deposit_percent", "installments", "approved", "active"],
    fields: [
      { key: "name", label: "Name", kind: "text", def: "" }, { key: "description", label: "Description", kind: "long", def: "", wide: true },
      { key: "deposit_percent", label: "Deposit %", kind: "number", def: 50 }, { key: "installments", label: "Instalments after deposit", kind: "int", def: 1 }, { key: "interval_days", label: "Days between instalments", kind: "int", def: 30 },
      { key: "min_order_aed", label: "Minimum order (AED)", kind: "number", def: 0 }, { key: "applies_to", label: "Applies to", kind: "select", options: [["service_charge", "Service charge only"], ["total", "Whole invoice"]], def: "service_charge" },
      { key: "eligibility", label: "Eligibility wording (public)", kind: "long", def: "", wide: true }, { key: "sort", label: "Sort order", kind: "int", def: 0 },
      { key: "approved", label: "Approved by management", kind: "bool", def: false }, { key: "active", label: "Active (public)", kind: "bool", def: false },
    ],
  },
  promo_codes: {
    title: "Promotions", intro: "Promo codes are recorded here for consultants to apply on quotations. They are not redeemable on the public site.",
    cols: ["code", "discount_type", "discount_value", "valid_until", "active"],
    fields: [
      { key: "code", label: "Code (CAPITALS)", kind: "text", def: "" }, { key: "description", label: "Description", kind: "text", def: "" },
      { key: "discount_type", label: "Type", kind: "select", options: [["percent", "Percent"], ["fixed", "Fixed AED"]], def: "percent" }, { key: "discount_value", label: "Value", kind: "number", def: 5 },
      { key: "valid_from", label: "Valid from", kind: "date", def: null }, { key: "valid_until", label: "Valid until", kind: "date", def: null }, { key: "max_uses", label: "Maximum uses", kind: "int", def: null }, { key: "active", label: "Active", kind: "bool", def: false },
    ],
  },
  revenue_entries: {
    title: "Revenue", intro: "Record Soft Bridge's own revenue (not pass-through authority fees) so the dashboard can report revenue, margin, receivables and recurring income.",
    cols: ["description", "service_category", "amount_aed", "cost_aed", "recurring", "status", "due_date"],
    fields: [
      { key: "description", label: "Description", kind: "text", def: "", wide: true },
      { key: "service_category", label: "Service", kind: "select", options: o("formation", "visa", "pro", "banking", "accounting_tax", "infrastructure", "digital", "other"), def: "formation" },
      { key: "amount_aed", label: "Revenue (AED)", kind: "number", def: 0 }, { key: "cost_aed", label: "Direct cost (AED)", kind: "number", def: 0 },
      { key: "recurring", label: "Recurring", kind: "select", options: [["none", "One-off"], ["monthly", "Monthly"], ["annual", "Annual"]], def: "none" },
      { key: "status", label: "Status", kind: "select", options: [["due", "Due"], ["paid", "Paid"], ["void", "Void"]], def: "due" }, { key: "due_date", label: "Due date", kind: "date", def: null },
    ],
  },
};
const TABLES = Object.keys(SPEC) as Table[];

function show(v: unknown, key: string) {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (/amount|price|cost|min_order/.test(key)) return aed(Number(v));
  if (key === "jurisdiction_slug") return JURIS.find((j) => j[0] === v)?.[1] ?? String(v);
  return String(v).replace(/_/g, " ");
}

function RowModal({ table, row, onClose, onChanged }: { table: Table; row: any | null; onClose: () => void; onChanged: () => void }) {
  const save = useServerFn(saveConfig), del = useServerFn(deleteConfig);
  const spec = SPEC[table];
  const [v, setV] = React.useState<Record<string, any>>(() => Object.fromEntries(spec.fields.map((f) => [f.key, row ? (f.kind === "list" ? (row[f.key] ?? []).join("\n") : row[f.key] ?? (f.kind === "bool" ? false : "")) : (f.kind === "list" ? "" : f.def ?? "")])));
  const [busy, setBusy] = React.useState(false);
  const submit = async () => {
    const out: Record<string, unknown> = {};
    for (const f of spec.fields) {
      const x = v[f.key];
      if (f.kind === "number" || f.kind === "int") out[f.key] = x === "" || x === null ? null : Number(x);
      else if (f.kind === "list") out[f.key] = String(x).split("\n").map((s) => s.trim()).filter(Boolean);
      else if (f.kind === "date") out[f.key] = x || null;
      else if (f.kind === "bool") out[f.key] = !!x;
      else out[f.key] = x ?? "";
    }
    setBusy(true);
    try { await save({ data: { table, id: row?.id, row: out } }); toast.success("Saved"); onChanged(); onClose(); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <Modal title={`${row ? "Edit" : "Add"} · ${spec.title}`} onClose={onClose} wide>
      <div className="grid gap-3 sm:grid-cols-2">
        {spec.fields.map((f) => f.kind === "bool" ? (
          <label key={f.key} className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={!!v[f.key]} onChange={(e) => setV({ ...v, [f.key]: e.target.checked })} />{f.label}</label>
        ) : (
          <Field key={f.key} label={f.label} className={f.wide ? "sm:col-span-2" : ""}>
            {f.kind === "select" ? <select className="sb-input" value={v[f.key] ?? ""} onChange={(e) => setV({ ...v, [f.key]: e.target.value })}>{f.options!.map(([val, l]) => <option key={val} value={val}>{l}</option>)}</select>
              : f.kind === "long" || f.kind === "list" ? <textarea className="sb-input min-h-[80px]" value={v[f.key] ?? ""} onChange={(e) => setV({ ...v, [f.key]: e.target.value })} />
              : <input className="sb-input" type={f.kind === "date" ? "date" : f.kind === "number" || f.kind === "int" ? "number" : f.kind === "url" ? "url" : "text"} step={f.kind === "number" ? "0.01" : undefined} value={v[f.key] ?? ""} onChange={(e) => setV({ ...v, [f.key]: e.target.value })} />}
            {f.help && <span className="mt-1 block text-[12px] text-muted-foreground">{f.help}</span>}
          </Field>
        ))}
      </div>
      <div className="mt-5 flex items-center justify-between">
        <button type="button" className="sb-btn" disabled={busy} onClick={submit}>Save</button>
        {row && <button type="button" className="text-sm text-destructive hover:underline" disabled={busy} onClick={async () => { if (!window.confirm("Delete this record? This cannot be undone.")) return; setBusy(true); try { await del({ data: { table, id: row.id } }); toast.success("Deleted"); onChanged(); onClose(); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); } }}>Delete</button>}
      </div>
    </Modal>
  );
}

function Page() {
  const list = useServerFn(listConfig), audit = useServerFn(getAuditLog);
  const [tab, setTab] = React.useState<Table | "audit">("pricing_items");
  const { data, error, loading, reload } = useLoad<{ rows: any[] }>(() => (tab === "audit" ? audit() : list({ data: { table: tab } })), [tab]);
  const [edit, setEdit] = React.useState<any | null | "new">(null);
  const spec = tab === "audit" ? null : SPEC[tab];
  return (
    <AdminShell active="/admin/config" title="Pricing & configuration" actions={spec && <button type="button" className="sb-btn" onClick={() => setEdit("new")}><Plus className="h-4 w-4" aria-hidden />Add</button>}>
      <div className="mb-4 flex flex-wrap gap-1 border-b border-border" role="tablist">
        {[...TABLES, "audit" as const].map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`-mb-px border-b-2 px-4 py-2 text-sm ${tab === t ? "border-primary font-semibold" : "border-transparent text-muted-foreground"}`}>{t === "audit" ? "Audit log" : SPEC[t].title}</button>)}
      </div>
      {spec && <p className="mb-4 max-w-3xl text-sm leading-relaxed text-muted-foreground">{spec.intro}</p>}
      <LoadState loading={loading} error={error} hasData={!!data} />
      {data && spec && (data.rows.length === 0 ? <div className="sb-card p-8 text-center text-sm text-muted-foreground">Nothing recorded yet.</div> : (
        <div className="sb-card overflow-x-auto"><table className="w-full min-w-[720px] text-sm">
          <thead><tr className="border-b border-border text-left text-[12px] uppercase tracking-wide text-muted-foreground">{spec.cols.map((c) => <th key={c} scope="col" className="px-3 py-2 font-semibold">{spec.fields.find((f) => f.key === c)?.label ?? c}</th>)}<th className="px-3 py-2"><span className="sr-only">Edit</span></th></tr></thead>
          <tbody className="divide-y divide-border">{data.rows.map((r) => (
            <tr key={r.id} className="hover:bg-muted/50">{spec.cols.map((c) => <td key={c} className="px-3 py-2">{show(r[c], c)}{c === "verified_on" && !r.verified_on && <span className="ml-1 text-[11px] font-semibold uppercase text-destructive">not public</span>}</td>)}<td className="px-3 py-2 text-right"><button type="button" className="sb-link" onClick={() => setEdit(r)}>Edit</button></td></tr>
          ))}</tbody>
        </table></div>
      ))}
      {data && tab === "audit" && (
        <div className="sb-card overflow-x-auto"><table className="w-full min-w-[720px] text-sm">
          <thead><tr className="border-b border-border text-left text-[12px] uppercase tracking-wide text-muted-foreground"><th scope="col" className="px-3 py-2 font-semibold">When</th><th scope="col" className="px-3 py-2 font-semibold">Action</th><th scope="col" className="px-3 py-2 font-semibold">Record</th><th scope="col" className="px-3 py-2 font-semibold">User</th></tr></thead>
          <tbody className="divide-y divide-border">{data.rows.length === 0 && <tr><td colSpan={4} className="px-3 py-6 text-center text-muted-foreground">No actions recorded yet.</td></tr>}{data.rows.map((r) => <tr key={r.id}><td className="px-3 py-2 text-muted-foreground">{dDateTime(r.created_at)}</td><td className="px-3 py-2">{r.action}</td><td className="px-3 py-2 text-muted-foreground">{r.entity}{r.entity_id ? ` · ${String(r.entity_id).slice(0, 8)}` : ""}</td><td className="px-3 py-2 text-muted-foreground">{String(r.actor_id ?? "system").slice(0, 8)}</td></tr>)}</tbody>
        </table></div>
      )}
      {edit && spec && tab !== "audit" && <RowModal table={tab} row={edit === "new" ? null : edit} onClose={() => setEdit(null)} onChanged={reload} />}
    </AdminShell>
  );
}
