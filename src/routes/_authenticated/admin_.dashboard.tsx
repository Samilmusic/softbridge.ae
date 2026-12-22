import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { getManagementDashboard } from "@/lib/backoffice.functions";
import { AdminShell, useLoad, LoadState, Stat, aed, pct, dDateTime } from "@/components/platform/admin";

export const Route = createFileRoute("/_authenticated/admin_/dashboard")({ component: Page });

function Bars({ data, label }: { data: Record<string, number>; label: string }) {
  const rows = Object.entries(data).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...rows.map((r) => r[1]));
  if (!rows.length) return <p className="text-sm text-muted-foreground">No data yet.</p>;
  return (
    <table className="w-full text-sm"><caption className="sr-only">{label}</caption><tbody>
      {rows.map(([k, v]) => (
        <tr key={k}><th scope="row" className="w-40 py-1 pr-3 text-left font-normal capitalize text-muted-foreground">{k.replace(/_/g, " ")}</th><td className="py-1"><div className="flex items-center gap-2"><div className="h-2 rounded-sm bg-primary" style={{ width: `${(v / max) * 100}%`, minWidth: 2 }} /><span className="tabular-nums">{v}</span></div></td></tr>
      ))}
    </tbody></table>
  );
}

function Page() {
  const fetch = useServerFn(getManagementDashboard);
  const { data: d, error, loading } = useLoad(() => fetch(), []);
  return (
    <AdminShell active="/admin/dashboard" title="Management dashboard">
      <LoadState loading={loading} error={error} hasData={!!d} />
      {d && (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="New leads (30 days)" value={d.leads.new30} hint={`${d.leads.total90} in 90 days`} />
            <Stat label="Win rate (closed leads)" value={pct(d.leads.winRate)} hint="won ÷ (won + lost), 90 days" />
            <Stat label="Consultation → sale" value={pct(d.consultations.consultationToSale)} hint={`${d.consultations.held90} held · ${d.consultations.noShow90} no-shows (90 days)`} />
            <Stat label="Pending proposals" value={d.leads.pendingProposals} hint={`${d.leads.followUpsDue.length} follow-ups due`} />
          </div>
          {d.finance && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <Stat label="Revenue collected" value={aed(d.finance.revenuePaid)} />
              <Stat label="Gross margin" value={pct(d.finance.margin)} hint={`cost ${aed(d.finance.costPaid)}`} />
              <Stat label="Outstanding" value={aed(d.finance.outstanding)} />
              <Stat label="Overdue" value={aed(d.finance.overdue)} />
              <Stat label="Recurring / month" value={aed(d.finance.mrr)} hint="monthly + annual ÷ 12" />
            </div>
          )}
          {d.finance && d.finance.entries === 0 && <p className="text-sm text-muted-foreground">Finance figures are calculated from entries recorded under Pricing &amp; config → Revenue. None have been recorded yet.</p>}
          <div className="grid gap-4 lg:grid-cols-3">
            <section className="sb-card p-5"><h2 className="mb-3 font-semibold">Pipeline by stage</h2><Bars data={d.leads.byStatus} label="Leads by stage" /></section>
            <section className="sb-card p-5"><h2 className="mb-3 font-semibold">Lead sources</h2><Bars data={d.leads.bySource} label="Leads by source" /></section>
            <section className="sb-card p-5"><h2 className="mb-3 font-semibold">Lost reasons</h2><Bars data={d.leads.lostReasons} label="Lost reasons" /></section>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <section className="sb-card p-5">
              <h2 className="mb-3 font-semibold">Upcoming consultations</h2>
              {d.consultations.upcoming.length === 0 ? <p className="text-sm text-muted-foreground">Nothing booked.</p> : (
                <ul className="divide-y divide-border text-sm">{d.consultations.upcoming.map((a: any) => <li key={a.id} className="flex justify-between gap-3 py-2"><span><strong>{a.full_name}</strong> <span className="text-muted-foreground">· {a.mode === "online" ? "online" : "office"}{a.consultant ? ` · ${a.consultant}` : ""}</span></span><span className="shrink-0 tabular-nums text-muted-foreground">{dDateTime(a.starts_at)}</span></li>)}</ul>
              )}
              <a className="sb-link mt-3 inline-block text-sm" href="/admin/consultations">Open calendar</a>
            </section>
            <section className="sb-card p-5">
              <h2 className="mb-3 font-semibold">Consultant performance (90 days)</h2>
              {d.consultations.perConsultant.length === 0 ? <p className="text-sm text-muted-foreground">No past consultations yet.</p> : (
                <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-border text-left text-[12px] uppercase tracking-wide text-muted-foreground"><th scope="col" className="py-1.5 font-semibold">Consultant</th><th scope="col" className="py-1.5 text-right font-semibold">Booked</th><th scope="col" className="py-1.5 text-right font-semibold">Held</th><th scope="col" className="py-1.5 text-right font-semibold">No-show</th><th scope="col" className="py-1.5 text-right font-semibold">Sales</th><th scope="col" className="py-1.5 text-right font-semibold">Value</th></tr></thead>
                  <tbody className="divide-y divide-border">{d.consultations.perConsultant.map((c: any) => <tr key={c.name}><th scope="row" className="py-1.5 text-left font-medium">{c.name}</th><td className="py-1.5 text-right tabular-nums">{c.consultations}</td><td className="py-1.5 text-right tabular-nums">{c.completed}</td><td className="py-1.5 text-right tabular-nums">{c.noShows}</td><td className="py-1.5 text-right tabular-nums">{c.converted}</td><td className="py-1.5 text-right tabular-nums">{aed(c.convertedValue)}</td></tr>)}</tbody></table></div>
              )}
            </section>
          </div>
          {d.finance && Object.keys(d.finance.byService).length > 0 && (
            <section className="sb-card p-5"><h2 className="mb-3 font-semibold">Revenue and margin by service</h2>
              <table className="w-full text-sm"><thead><tr className="border-b border-border text-left text-[12px] uppercase tracking-wide text-muted-foreground"><th scope="col" className="py-1.5 font-semibold">Service</th><th scope="col" className="py-1.5 text-right font-semibold">Revenue</th><th scope="col" className="py-1.5 text-right font-semibold">Cost</th><th scope="col" className="py-1.5 text-right font-semibold">Margin</th></tr></thead>
                <tbody className="divide-y divide-border">{Object.entries(d.finance.byService as Record<string, { revenue: number; cost: number }>).map(([k, v]) => <tr key={k}><th scope="row" className="py-1.5 text-left font-medium capitalize">{k.replace(/_/g, " ")}</th><td className="py-1.5 text-right tabular-nums">{aed(v.revenue)}</td><td className="py-1.5 text-right tabular-nums">{aed(v.cost)}</td><td className="py-1.5 text-right tabular-nums">{pct(v.revenue ? (v.revenue - v.cost) / v.revenue : null)}</td></tr>)}</tbody></table>
            </section>
          )}
          {d.leads.followUpsDue.length > 0 && (
            <section className="sb-card p-5"><h2 className="mb-3 font-semibold">Follow-ups due</h2><ul className="divide-y divide-border text-sm">{d.leads.followUpsDue.map((f: any) => <li key={f.id} className="flex justify-between py-2"><a className="sb-link" href={`/admin/crm?lead=${f.id}`}>{f.name}</a><span className="text-muted-foreground">{dDateTime(f.due)}</span></li>)}</ul></section>
          )}
        </div>
      )}
    </AdminShell>
  );
}
