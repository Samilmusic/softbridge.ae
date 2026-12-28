import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/platform/ui";
import { NEXT_STEPS, PACKAGE, PATH } from "@/data/global";
import { paymentStatus } from "@/lib/pay.functions";
import { WA_LINK } from "@/lib/site";

const NONE = { paid: false, country: null };
export const Route = createFileRoute("/payment-received")({
  validateSearch: (s: Record<string, unknown>): { session_id?: string } => ({ session_id: typeof s.session_id === "string" ? s.session_id : undefined }),
  loaderDeps: ({ search }) => ({ id: search.session_id }),
  loader: async ({ deps }) => (deps.id && /^cs_[A-Za-z0-9_]{10,200}$/.test(deps.id) ? paymentStatus({ data: { id: deps.id } }) : NONE),
  head: () => ({ meta: [{ title: "Your payment | Soft Bridge" }, { name: "robots", content: "noindex, nofollow" }, { name: "referrer", content: "no-referrer" }] }),
  component: Page,
});

function Page() {
  const { paid, country } = Route.useLoaderData();
  return (
    <PageShell>
      <section className="sb-container max-w-[860px] py-16 lg:py-24">
        {paid && country ? (
          <>
            <h1 className="sb-h1">Payment received. Thank you.</h1>
            <p className="mt-5 text-[19px] leading-relaxed text-[#434B62]">Your {PACKAGE[country].name} is confirmed. We have your answers, and a consultant writes to you within one working day.</p>
            <ol className="gb-lines mt-10">{NEXT_STEPS[country].map((s) => <li key={s.t}><h3>{s.t}</h3><p>{s.d}</p></li>)}</ol>
          </>
        ) : (
          <>
            <h1 className="sb-h1">We cannot confirm a payment yet</h1>
            <p className="mt-5 text-[19px] leading-relaxed text-[#434B62]">If you have just paid, wait a minute and refresh this page. If you closed the payment page, nothing was charged. Please do not pay twice: message us and we check it for you.</p>
          </>
        )}
        <div className="mt-9 flex flex-wrap gap-3">
          <a href={WA_LINK} target="_blank" rel="noopener noreferrer" className="sb-btn">Message us on WhatsApp</a>
          <a href={country ? PATH[country] : "/"} className="sb-btn-outline">{country ? "Back to the package" : "Go to the homepage"}</a>
        </div>
      </section>
    </PageShell>
  );
}
