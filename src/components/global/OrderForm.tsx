// Order and pay for a US or UK package. Filled in from the guided setup when the visitor used it. Payment happens on Stripe.
import * as React from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Lock } from "lucide-react";
import { COUNTRIES, PACKAGE, PRICE, US_COVERED, type CountryId } from "@/data/global";
import { readUtm, track } from "@/components/platform/EnquiryForm";
import { PaymentMarks } from "@/components/site/PaymentMarks";
import { adviseState, asks, label, orderCheck, planPrice } from "@/lib/global";
import { startPayment } from "@/lib/pay.functions";
import { loadTrip, toldTrip, useTold } from "@/lib/told";

const EMPTY = { fullName: "", email: "", phone: "", business: "", home: "", state: "", company: "", website: "" };
/** What the guided setup already answered. */
function known(country: CountryId): Partial<typeof EMPTY> {
  const t = loadTrip(country);
  if (!t) return {};
  const r = t.replies, state = country === "usa" && !asks(country, r).length ? adviseState(r).state : null;
  return { business: r.idea?.text ?? label(r), home: r.home?.key ?? "", company: r.name?.key ?? "", state: state && US_COVERED.includes(state) ? state : "" };
}

export function OrderForm({ country, onAsk }: { country: CountryId; onAsk: () => void }) {
  const pay = useServerFn(startPayment), id = React.useId(), told = useTold(country);
  const [f, setF] = React.useState(EMPTY), [agreed, setAgreed] = React.useState(false), [busy, setBusy] = React.useState(false), [error, setError] = React.useState<string | null>(null);
  React.useEffect(() => { const k = known(country); setF((o) => ({ ...o, ...Object.fromEntries(Object.entries(k).filter(([, v]) => v)) })); }, [country, told]);
  // Coming back from Stripe with the browser's Back button must not leave the button spinning.
  React.useEffect(() => { const f = (e: PageTransitionEvent) => { if (e.persisted) setBusy(false); }; window.addEventListener("pageshow", f); return () => window.removeEventListener("pageshow", f); }, []);
  const field = (k: keyof typeof EMPTY) => ({ id: `${id}-${k}`, value: f[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { setError(null); setF({ ...f, [k]: e.target.value }); } });
  const trip = told ? loadTrip(country) : null, elsewhere = trip && !asks(country, trip.replies).length && planPrice(country, trip.replies).text !== PRICE[country].text ? adviseState(trip.replies).state : null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(null);
    const missing = f.fullName.trim().length < 2 ? "Please enter your full name." : !/^\S+@\S+\.\S+$/.test(f.email.trim()) ? "Please enter your email address." : f.business.trim().length < 2 ? "Please say what the company will do." : !f.home ? "Please choose the country you live in." : null;
    const stop = missing ?? orderCheck({ country, home: f.home, state: f.state, business: f.business }) ?? (agreed ? null : "Please accept the terms to continue.");
    if (stop) { setError(stop); return; }
    setBusy(true);
    try {
      const { url } = await pay({ data: { ...f, country, agreed: true, told: trip ? toldTrip(trip).text.slice(0, 3000) : "", utm: readUtm() } });
      track("begin_checkout", { currency: PRICE[country].currency, value: PRICE[country].amount, items: [{ item_name: PACKAGE[country].name }] });
      window.location.assign(url);
    } catch (err) {
      setBusy(false);
      const m = err instanceof Error ? err.message : "";
      setError(/^Please|Too many|did not open/.test(m) ? m : "The payment page did not open. Nothing was charged. Please try again or message us on WhatsApp.");
    }
  };
  return (
    <form onSubmit={submit} className="sb-card p-6 md:p-7" noValidate>
      <div className="flex items-end justify-between gap-4"><h3 className="sb-h3">{PACKAGE[country].name}</h3><p className="text-[34px] font-medium leading-none tracking-[-0.05em]">{PRICE[country].text}</p></div>
      <p className="mt-2 text-[15.5px] text-muted-foreground">One payment. First year, all inclusive.</p>
      {elsewhere && <p className="sb-soft mt-4 px-4 py-3 text-[15.5px] leading-snug">Your answers point to {elsewhere}, and this price covers {US_COVERED.join(" and ")}. <button type="button" className="sb-link" onClick={onAsk}>Ask for the {elsewhere} price</button></p>}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {country === "usa" && (
          <fieldset className="sm:col-span-2"><legend className="sb-label">State</legend>
            <div className="grid grid-cols-2 gap-2">{US_COVERED.map((s) => <label key={s} className="flex min-h-[52px] cursor-pointer items-center gap-2.5 rounded-[16px] px-4 text-[16.5px] ring-1 ring-foreground/15 has-[:checked]:bg-[#E9EEFF] has-[:checked]:ring-2 has-[:checked]:ring-primary has-[:focus-visible]:outline has-[:focus-visible]:outline-2"><input type="radio" name={`${id}-state`} className="h-[18px] w-[18px] accent-[var(--primary)]" checked={f.state === s} onChange={() => { setError(null); setF({ ...f, state: s }); }} />{s}</label>)}</div>
            <p className="mt-2 text-[14.5px] text-muted-foreground">Not sure? <a className="sb-link" href="#states">Compare the two</a></p>
          </fieldset>
        )}
        <div className="sm:col-span-2"><label className="sb-label" htmlFor={`${id}-business`}>What will the company do?</label><input {...field("business")} className="sb-input" maxLength={400} autoComplete="off" placeholder="For example: online clothing store" /></div>
        <div><label className="sb-label" htmlFor={`${id}-company`}>Company name (optional)</label><input {...field("company")} className="sb-input" maxLength={120} autoComplete="off" /></div>
        <div><label className="sb-label" htmlFor={`${id}-home`}>Country you live in</label><select {...field("home")} className="sb-input" autoComplete="country-name"><option value="">Choose</option>{COUNTRIES.map((c) => <option key={c}>{c}</option>)}<option value="Another country">Another country</option></select></div>
        <div className="sm:col-span-2"><label className="sb-label" htmlFor={`${id}-fullName`}>Full name, as in your passport</label><input {...field("fullName")} className="sb-input" maxLength={200} autoComplete="name" /></div>
        <div><label className="sb-label" htmlFor={`${id}-email`}>Email</label><input {...field("email")} type="email" className="sb-input" maxLength={320} autoComplete="email" /></div>
        <div><label className="sb-label" htmlFor={`${id}-phone`}>WhatsApp (optional)</label><input {...field("phone")} type="tel" className="sb-input" maxLength={40} autoComplete="tel" placeholder="+971 50 000 0000" /></div>
        <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden"><label>Website<input tabIndex={-1} autoComplete="off" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} /></label></div>
      </div>
      <label className="mt-5 flex items-start gap-3 text-[15.5px] leading-snug"><input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--primary)]" checked={agreed} onChange={(e) => { setError(null); setAgreed(e.target.checked); }} /><span>I accept the <a className="sb-link" href="/terms#payments" target="_blank" rel="noopener">terms, including refunds</a>, and I understand that the bank makes its own decision.</span></label>
      {error && <p role="alert" className="mt-4 text-[15.5px] text-destructive">{error}</p>}
      <button type="submit" className="sb-btn mt-5 w-full" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Lock className="h-4 w-4" aria-hidden />}Pay {PRICE[country].text} securely</button>
      <p className="mt-3 text-[14.5px] leading-relaxed text-muted-foreground">You pay on Stripe's protected page. We never see your card number.</p>
      <div className="mt-3"><PaymentMarks /></div>
      <button type="button" onClick={onAsk} className="sb-link mt-4 min-h-[44px] text-[16px]">I have a question before I pay</button>
    </form>
  );
}
