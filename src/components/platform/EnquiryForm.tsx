import * as React from "react";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Loader2 } from "lucide-react";
import { submitEnquiry } from "@/lib/enquiry.functions";
import { WA_LINK } from "@/lib/site";
import { useTold } from "@/lib/told";
import type { Place } from "@/lib/choose";

export function readUtm(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const out: Record<string, string> = {};
  const p = new URLSearchParams(window.location.search);
  for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid"]) {
    const v = p.get(k);
    if (v) out[k] = v.slice(0, 200);
  }
  try {
    const stored = JSON.parse(sessionStorage.getItem("sb-utm") || "{}");
    const merged = { ...stored, ...out };
    if (Object.keys(out).length) sessionStorage.setItem("sb-utm", JSON.stringify(merged));
    return merged;
  } catch { return out; }
}

/** Fire a conversion event to Google Analytics / Ads when the tag is present. */
export function track(event: string, params: Record<string, unknown> = {}) {
  try { (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag?.("event", event, params); } catch { /* noop */ }
}

interface Props {
  interest?: string;
  kind?: "contact" | "quote" | "demo_request" | "callback";
  title?: string;
  submitLabel?: string;
  messageLabel?: string;
  compact?: boolean;
  /** Background sent with the enquiry (for example the visitor's setup finder answers). */
  context?: string;
  /** On a country page, or once a country is chosen: attach only the answers given for that country. */
  country?: Place;
}

/** Short lead form: name + one contact method. Everything else is optional. */
export function EnquiryForm({ interest, kind = "quote", title = "Request a quotation", submitLabel = "Send request", messageLabel = "What do you need? (optional)", compact, context, country }: Props) {
  const send = useServerFn(submitEnquiry);
  const [state, setState] = React.useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = React.useState<{ field?: "n" | "e" | "p"; text: string } | null>(null);
  const [f, setF] = React.useState({ fullName: "", email: "", phone: "", message: "", website: "" });
  const id = React.useId();
  const stop = (field: "n" | "e" | "p", text: string) => { setError({ field, text }); document.getElementById(`${id}-${field}`)?.focus(); };
  const bad = (field: "n" | "e" | "p") => (error?.field === field ? { "aria-invalid": true, "aria-describedby": `${id}-x` } : {});
  // Whatever the visitor already told us elsewhere on the site goes with the request.
  const told = useTold(country);
  const sent = [context?.trim(), told?.text].filter(Boolean).join("\n\n");
  const about = [country && told ? null : interest, told?.topic].filter(Boolean).join(": ");

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const email = f.email.trim(), phone = f.phone.trim();
    if (f.fullName.trim().length < 2) return stop("n", "Please write your name.");
    if (!email && !phone) return stop("e", "Please give an email address or a phone number so we can reply.");
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return stop("e", "Please check the email address. It should look like name@example.com.");
    // The same rule as contactZ in src/lib/enquiry.functions.ts.
    if (phone && !/^[+\d][\d\s().-]{4,}$/.test(phone)) return stop("p", "Please check the phone number. Use digits, with the country code first.");
    setState("sending");
    try {
      await send({ data: { ...f, message: [f.message.trim(), sent].filter(Boolean).join("\n\n").slice(0, 4000), interest: about.slice(0, 160), kind, sourcePage: window.location.pathname, utm: readUtm() } });
      track("generate_lead", { lead_source: kind, interest });
      setState("done");
    } catch (err) {
      setState("idle");
      const m = err instanceof Error ? err.message : "";
      setError({ text: /valid|Too many|Please/.test(m) ? m.replace(/^\[.*?\]\s*/, "") : "We could not send your request. Please try again or message us on WhatsApp." });
    }
  };

  if (state === "done") {
    return (
      <div className="sb-card p-6" role="status">
        <CheckCircle2 className="h-6 w-6 text-primary" aria-hidden />
        <h3 className="sb-h3 mt-3">Request received</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">A consultant will reply within one working day (Monday to Friday, Dubai time). For anything urgent, message us on <a className="sb-link" href={WA_LINK} target="_blank" rel="noopener noreferrer">WhatsApp</a>.</p>
        <a href="/book-consultation" className="sb-btn-outline mt-5">Book a consultation now</a>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="sb-card p-6 md:p-7" noValidate>
      <h3 className="sb-h3">{title}</h3>
      {told ? (
        <div className="sb-soft mt-4 px-4 py-3.5">
          <p className="flex items-baseline justify-between gap-4 text-[15px] font-medium">We attach what you told us<button type="button" className="text-[14px] font-normal text-muted-foreground underline underline-offset-4" onClick={told.clear}>Remove</button></p>
          <dl className="mt-2 space-y-1 text-[14.5px] leading-snug">{told.lines.map(([k, v]) => <div key={k} className="grid grid-cols-[112px_1fr] gap-3"><dt className="text-muted-foreground">{k}</dt><dd className="min-w-0 break-words">{v}</dd></div>)}</dl>
        </div>
      ) : interest && <p className="mt-1 text-sm text-muted-foreground">Regarding: {interest}</p>}
      <div className={`mt-5 grid gap-4 ${compact ? "" : "sm:grid-cols-2"}`}>
        <div className={compact ? "" : "sm:col-span-2"}>
          <label className="sb-label" htmlFor={`${id}-n`}>Full name</label>
          <input id={`${id}-n`} {...bad("n")} className="sb-input" required minLength={2} maxLength={200} autoComplete="name" value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} />
        </div>
        <div>
          <label className="sb-label" htmlFor={`${id}-e`}>Email</label>
          <input id={`${id}-e`} {...bad("e")} type="email" className="sb-input" maxLength={320} autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        </div>
        <div>
          <label className="sb-label" htmlFor={`${id}-p`}>Phone / WhatsApp</label>
          <input id={`${id}-p`} {...bad("p")} type="tel" className="sb-input" maxLength={40} autoComplete="tel" placeholder="+971 50 000 0000" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
        </div>
        <div className={compact ? "" : "sm:col-span-2"}>
          <label className="sb-label" htmlFor={`${id}-m`}>{messageLabel}</label>
          <textarea id={`${id}-m`} className="sb-input min-h-[88px]" maxLength={4000} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
        </div>
        {/* Honeypot: hidden from people, filled by bots */}
        <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label>Website<input tabIndex={-1} autoComplete="off" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} /></label>
        </div>
      </div>
      {error && <p id={`${id}-x`} role="alert" className="mt-4 text-[15px] text-destructive">{error.text}</p>}
      <button type="submit" className="sb-btn mt-5 w-full sm:w-auto" disabled={state === "sending"}>
        {state === "sending" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{submitLabel}
      </button>
      <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground">An email or a phone number is enough. We use your details only to answer this enquiry. See our <a className="underline" href="/privacy-policy">privacy policy</a>.</p>
    </form>
  );
}
