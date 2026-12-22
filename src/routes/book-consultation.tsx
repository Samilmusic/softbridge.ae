import { createFileRoute } from "@tanstack/react-router";
import * as React from "react";
import { useServerFn } from "@tanstack/react-start";
import { Building2, Video, CalendarPlus, CheckCircle2, Loader2, MapPin } from "lucide-react";
import { PageShell, PageHero, Section, Notice, seo, breadcrumbJsonLd } from "@/components/platform/ui";
import { EnquiryForm, readUtm, track } from "@/components/platform/EnquiryForm";
import { SlotPicker, localZone, zoneDiffers, type SlotOption } from "@/components/platform/SlotPicker";
import { getBookingOptions, getAvailability, bookConsultation } from "@/lib/consult.functions";
import { formatDubaiLong, formatInZone } from "@/lib/slots";
import { OFFICE, SITE, WA_LINK } from "@/lib/site";
import { SERVICE_CATEGORIES } from "@/data/services";

type Mode = "in_person" | "online";
type Lang = "en" | "ar" | "fa";
const LANGS: { id: Lang; label: string; native: string }[] = [
  { id: "en", label: "English", native: "English" },
  { id: "ar", label: "Arabic", native: "العربية" },
  { id: "fa", label: "Persian", native: "فارسی" },
];
const TOPICS = ["Not sure yet, I need guidance", ...SERVICE_CATEGORIES.map((c) => c.name), "Existing client: renewal or change"];

export const Route = createFileRoute("/book-consultation")({
  validateSearch: (s: Record<string, unknown>) => ({
    topic: typeof s.topic === "string" ? s.topic.slice(0, 160) : undefined,
    mode: s.mode === "in_person" || s.mode === "online" ? (s.mode as Mode) : undefined,
    details: typeof s.details === "string" ? s.details.slice(0, 900) : undefined,
  }),
  head: () => seo({
    title: "Book a Consultation — Business Bay Office or Online | Soft Bridge",
    description: "Book a business setup consultation with Soft Bridge: in person at Office 1017, Park Lane Tower, Business Bay, Dubai, or online. Choose your language, consultant, date and time.",
    path: "/book-consultation",
    extraScripts: [breadcrumbJsonLd([{ name: "Book a consultation", path: "/book-consultation" }])],
  }),
  component: Page,
});

type Options = Awaited<ReturnType<typeof getBookingOptions>>;
type Booked = Awaited<ReturnType<typeof bookConsultation>>;

function icsFor(b: Booked) {
  const f = (iso: string) => iso.replace(/[-:]|\.\d{3}/g, "");
  const loc = b.mode === "in_person" ? OFFICE.full : b.meetingUrl || "Online";
  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Soft Bridge//Consultation//EN", "BEGIN:VEVENT", `UID:${b.reference}@softbridge.ae`, `DTSTAMP:${f(new Date().toISOString())}`, `DTSTART:${f(b.start)}`, `DTEND:${f(b.end)}`, `SUMMARY:Soft Bridge consultation (${b.reference})`, `LOCATION:${loc.replace(/,/g, "\\,")}`, `DESCRIPTION:Reference ${b.reference}. ${SITE.phone}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(body)}`;
}

function Choice({ selected, onClick, children, disabled }: { selected: boolean; onClick: () => void; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button type="button" aria-pressed={selected} disabled={disabled} onClick={onClick}
      className={`rounded-[4px] border p-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${selected ? "border-primary bg-primary/[0.06] ring-1 ring-primary" : "border-border hover:border-foreground/40"}`}>
      {children}
    </button>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-t border-border py-8 first:border-t-0 first:pt-0">
      <legend className="float-left mb-4 flex w-full items-baseline gap-3">
        <span className="font-display text-sm font-semibold tabular-nums text-brass">{String(n).padStart(2, "0")}</span>
        <span className="sb-h3">{title}</span>
      </legend>
      <div className="clear-both">{children}</div>
    </fieldset>
  );
}

function Page() {
  const search = Route.useSearch();
  const loadOptions = useServerFn(getBookingOptions);
  const loadAvail = useServerFn(getAvailability);
  const book = useServerFn(bookConsultation);

  const [opts, setOpts] = React.useState<Options | null>(null);
  const [optsError, setOptsError] = React.useState(false);
  const [topic, setTopic] = React.useState(search.topic && !TOPICS.includes(search.topic) ? search.topic : search.topic ?? TOPICS[0]);
  const [mode, setMode] = React.useState<Mode>(search.mode ?? "online");
  const [provider, setProvider] = React.useState<string>("");
  const [lang, setLang] = React.useState<Lang>("en");
  const [consultant, setConsultant] = React.useState<string>("");
  const [slot, setSlot] = React.useState<SlotOption | null>(null);
  const [f, setF] = React.useState({ fullName: "", email: "", phone: "", requirements: search.details ?? "", website: "" });
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [done, setDone] = React.useState<Booked | null>(null);
  const tz = React.useMemo(localZone, []);

  React.useEffect(() => {
    loadOptions().then((o) => {
      setOpts(o); setProvider(o.onlineProviders[0]?.id ?? "");
      // If the meeting type asked for has no consultant yet, fall back to the one that does.
      const has = (m: Mode) => o.consultants.some((c) => c.modes.includes(m));
      setMode((m) => (has(m) ? m : has("online") ? "online" : has("in_person") ? "in_person" : m));
    }).catch(() => setOptsError(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pool = (opts?.consultants ?? []).filter((c) => c.modes.includes(mode) && c.languages.includes(lang));
  React.useEffect(() => { if (consultant && !pool.some((c) => c.id === consultant)) setConsultant(""); }, [pool, consultant]);
  const hasMode = (m: Mode) => (opts?.consultants ?? []).some((c) => c.modes.includes(m));
  const hasLang = (l: Lang) => (opts?.consultants ?? []).some((c) => c.modes.includes(mode) && c.languages.includes(l));
  const inPersonLater = !!opts && opts.inPersonFrom > opts.today;

  const load = React.useCallback(
    async (from: string, days: number) => (await loadAvail({ data: { from, days, mode, language: lang, consultantId: consultant || undefined } })).days,
    [loadAvail, mode, lang, consultant],
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slot) { setError("Please choose a date and time."); return; }
    setBusy(true); setError(null);
    try {
      const res = await book({ data: {
        start: slot.start, mode, provider: mode === "online" && provider ? (provider as "google_meet" | "zoom" | "teams") : undefined, language: lang,
        consultantId: consultant || undefined, service: topic, fullName: f.fullName, email: f.email, phone: f.phone,
        requirements: f.requirements, timezone: tz, sourcePage: window.location.pathname, utm: readUtm(), website: f.website,
      } });
      track("book_consultation", { mode, language: lang });
      setDone(res);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const m = err instanceof Error ? err.message : "";
      setError(/available|taken|already|Too many|valid/i.test(m) ? m : "We could not complete the booking. Please try again, or contact us on WhatsApp.");
      if (/available|taken/i.test(m)) setSlot(null);
    } finally { setBusy(false); }
  };

  if (done) {
    return (
      <PageShell>
        <Section>
          <div className="mx-auto max-w-2xl" role="status">
            <CheckCircle2 className="h-9 w-9 text-primary" aria-hidden />
            <h1 className="sb-h1 mt-4">Your consultation is booked</h1>
            <p className="sb-lead mt-3">Reference <strong className="text-foreground">{done.reference}</strong>. A confirmation has been sent to {f.email}.</p>
            <dl className="mt-8 divide-y divide-border border-y border-border text-[15px]">
              <div className="grid gap-1 py-4 sm:grid-cols-[160px_1fr]"><dt className="text-muted-foreground">When</dt><dd className="font-medium">{formatDubaiLong(done.start)}{zoneDiffers(tz, done.start) && <span className="block text-sm font-normal text-muted-foreground">{formatInZone(done.start, tz, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hour12: false })} your time ({tz.replace(/_/g, " ")})</span>}</dd></div>
              <div className="grid gap-1 py-4 sm:grid-cols-[160px_1fr]"><dt className="text-muted-foreground">Where</dt><dd className="font-medium">
                {done.mode === "in_person" ? <>{OFFICE.full}<a className="sb-link mt-1 block text-sm" href={OFFICE.directionsUrl} target="_blank" rel="noopener noreferrer">Get directions</a></> : (
                  <>Online{done.provider ? ` — ${done.provider}` : ""}{done.meetingUrl ? <a className="sb-link mt-1 block text-sm" href={done.meetingUrl} target="_blank" rel="noopener noreferrer">{done.meetingUrl}</a> : <span className="mt-1 block text-sm font-normal text-muted-foreground">Your consultant will email the meeting link before the consultation.</span>}</>
                )}
              </dd></div>
              {done.consultantName && <div className="grid gap-1 py-4 sm:grid-cols-[160px_1fr]"><dt className="text-muted-foreground">Consultant</dt><dd className="font-medium">{done.consultantName}</dd></div>}
              <div className="grid gap-1 py-4 sm:grid-cols-[160px_1fr]"><dt className="text-muted-foreground">Language</dt><dd className="font-medium">{done.language}</dd></div>
            </dl>
            <div className="mt-8 flex flex-wrap gap-3">
              <a className="sb-btn" href={icsFor(done)} download={`soft-bridge-${done.reference}.ics`}><CalendarPlus className="h-4 w-4" aria-hidden />Add to calendar</a>
              <a className="sb-btn-outline" href={done.manageUrl}>Reschedule or cancel</a>
            </div>
            <div className="mt-8"><Notice>Keep the link in your confirmation email private: anyone who has it can change this booking. If the email does not arrive within a few minutes, check your spam folder or message us on <a className="sb-link" href={WA_LINK} target="_blank" rel="noopener noreferrer">WhatsApp</a>.</Notice></div>
          </div>
        </Section>
      </PageShell>
    );
  }

  const noConsultants = !!opts && opts.consultants.length === 0;

  return (
    <PageShell>
      <PageHero crumbs={[{ label: "Speak to a consultant" }]} title="Speak to a consultant" lead="Bring the idea. You leave with the route, the activity and a written, itemised quotation." />
      {(search.topic || search.details) && (
        <div className="sb-sand border-b border-foreground/10">
          <div className="sb-container py-5">
            <p className="text-[14px] text-muted-foreground">Carried over from your search</p>
            {search.topic && <p className="mt-1 font-display text-[22px] leading-tight">{search.topic}</p>}
            {search.details && <p className="mt-1.5 max-w-3xl text-[14.5px] leading-relaxed text-muted-foreground">{search.details}</p>}
          </div>
        </div>
      )}
      <Section>
        {optsError && <Notice title="Booking is temporarily unavailable">Please contact us on <a className="sb-link" href={WA_LINK} target="_blank" rel="noopener noreferrer">WhatsApp</a> or at <a className="sb-link" href={`mailto:${SITE.email}`}>{SITE.email}</a> and we will arrange a time with you.</Notice>}
        {!opts && !optsError && <p className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />Loading the calendar</p>}

        {noConsultants && (
          <div className="grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
            <div>
              <h2 className="sb-h2">How would you like to meet?</h2>
              <p className="sb-lead mt-4">Our online calendar is not open yet, so we arrange the time with you directly. Choose how you want to meet, leave a number or an email, and a consultant calls you back, usually within one working day.</p>
              <div className="mt-8 grid gap-px overflow-hidden rounded-[4px] border border-foreground/15 bg-foreground/15 sm:grid-cols-2" role="group" aria-label="Meeting type">
                {([["in_person", "Meet us in Business Bay", OFFICE.line1 + (inPersonLater ? ". Opens 25 December 2026." : "")], ["online", "Meet us online", "A video call from wherever you are"]] as [Mode, string, string][]).map(([m, t, d]) => (
                  <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className={`p-6 text-left transition-colors ${mode === m ? "bg-[var(--midnight)] text-white" : "bg-[var(--paper)] hover:bg-white"}`}>
                    <span className="font-display text-[26px] leading-tight">{t}</span>
                    <span className={`mt-2 block text-[15px] ${mode === m ? "text-white/70" : "text-muted-foreground"}`}>{d}</span>
                  </button>
                ))}
              </div>
              <p className="mt-6 text-[15px] text-muted-foreground">Prefer to talk now? Call <a className="sb-link" href={`tel:+${SITE.phoneRaw}`}>{SITE.phone}</a> or message us on <a className="sb-link" href={WA_LINK} target="_blank" rel="noopener noreferrer">WhatsApp</a>. {SITE.hours.replace("Mon–Fri: ", "Monday to Friday, ")}, Dubai time.</p>
            </div>
            <EnquiryForm key={mode} kind="callback" interest={`${mode === "in_person" ? "Business Bay meeting" : "Online meeting"}: ${topic}`.slice(0, 200)} context={search.details} title="Ask for a call back" submitLabel="Ask for a call back" messageLabel="Good days or times to reach you (optional)" compact />
          </div>
        )}

        {opts && !noConsultants && (
          <form onSubmit={submit} className="grid gap-12 lg:grid-cols-[1.5fr_1fr]" noValidate>
            <div>
              <Step n={1} title="What would you like to discuss?">
                <label className="sr-only" htmlFor="topic">Service</label>
                <select id="topic" className="sb-input" value={topic} onChange={(e) => setTopic(e.target.value)}>
                  {!TOPICS.includes(topic) && <option value={topic}>{topic}</option>}
                  {TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </Step>

              <Step n={2} title="How would you like to meet?">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Choice selected={mode === "in_person"} disabled={!hasMode("in_person")} onClick={() => { setMode("in_person"); setSlot(null); }}>
                    <Building2 className="h-5 w-5 text-primary" aria-hidden />
                    <span className="mt-2 block font-semibold">Meet us in Business Bay</span>
                    <span className="mt-1 block text-sm text-muted-foreground">{OFFICE.short}</span>
                    {inPersonLater && <span className="mt-2 block text-[13px] font-medium text-brass">Office opens 25 December 2026; in-person times start from that date.</span>}
                  </Choice>
                  <Choice selected={mode === "online"} disabled={!hasMode("online")} onClick={() => { setMode("online"); setSlot(null); }}>
                    <Video className="h-5 w-5 text-primary" aria-hidden />
                    <span className="mt-2 block font-semibold">Meet us online</span>
                    <span className="mt-1 block text-sm text-muted-foreground">Video call from anywhere. {opts.autoMeetingLinks ? "Your meeting link arrives with the confirmation." : "Your consultant emails the meeting link before the call."}</span>
                  </Choice>
                </div>
                {mode === "online" && opts.onlineProviders.length > 1 && (
                  <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Meeting provider">
                    {opts.onlineProviders.map((p) => <button key={p.id} type="button" aria-pressed={provider === p.id} onClick={() => setProvider(p.id)} className={`rounded-full border px-3.5 py-1.5 text-sm ${provider === p.id ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{p.label}</button>)}
                  </div>
                )}
              </Step>

              <Step n={3} title="Preferred language">
                <div className="flex flex-wrap gap-2" role="group" aria-label="Consultation language">
                  {LANGS.map((l) => (
                    <button key={l.id} type="button" disabled={!hasLang(l.id)} aria-pressed={lang === l.id} onClick={() => { setLang(l.id); setSlot(null); }}
                      className={`rounded-full border px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40 ${lang === l.id ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-foreground/40"}`}>
                      {l.label}{l.id !== "en" && <bdi className="ml-2 opacity-70" lang={l.id}>{l.native}</bdi>}
                    </button>
                  ))}
                </div>
                {LANGS.some((l) => !hasLang(l.id)) && <p className="mt-2.5 text-[13px] text-muted-foreground">Greyed-out languages have no consultant available for this meeting type at the moment.</p>}
              </Step>

              {pool.length > 1 && (
                <Step n={4} title="Consultant">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Choice selected={consultant === ""} onClick={() => { setConsultant(""); setSlot(null); }}><span className="block font-semibold">First available</span><span className="mt-0.5 block text-sm text-muted-foreground">Shows the most times</span></Choice>
                    {pool.map((c) => <Choice key={c.id} selected={consultant === c.id} onClick={() => { setConsultant(c.id); setSlot(null); }}><span className="block font-semibold">{c.name}</span>{c.title && <span className="mt-0.5 block text-sm text-muted-foreground">{c.title}</span>}</Choice>)}
                  </div>
                </Step>
              )}

              <Step n={pool.length > 1 ? 5 : 4} title="Date and time">
                {pool.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No consultant is available for this combination. Try another language or meeting type.</p>
                ) : (
                  <SlotPicker today={mode === "in_person" && opts.inPersonFrom > opts.today ? opts.inPersonFrom : opts.today} maxDaysAhead={opts.maxDaysAhead} load={load} depsKey={`${mode}|${lang}|${consultant}`} value={slot} onChange={setSlot} />
                )}
              </Step>

              <Step n={pool.length > 1 ? 6 : 5} title="Your details">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2"><label className="sb-label" htmlFor="bn">Full name</label><input id="bn" className="sb-input" required minLength={2} maxLength={200} autoComplete="name" value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} /></div>
                  <div><label className="sb-label" htmlFor="be">Email</label><input id="be" type="email" className="sb-input" required maxLength={320} autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
                  <div><label className="sb-label" htmlFor="bp">Phone / WhatsApp</label><input id="bp" type="tel" className="sb-input" required maxLength={40} autoComplete="tel" placeholder="+971 50 000 0000" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
                  <div className="sm:col-span-2"><label className="sb-label" htmlFor="br">About your business requirements (optional)</label><textarea id="br" className="sb-input min-h-[96px]" maxLength={4000} placeholder="Activity, where your customers are, number of partners and visas…" value={f.requirements} onChange={(e) => setF({ ...f, requirements: e.target.value })} /></div>
                  <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden"><label>Website<input tabIndex={-1} autoComplete="off" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} /></label></div>
                </div>
              </Step>
            </div>

            <aside className="lg:sticky lg:top-28 lg:self-start">
              <div className="sb-card p-6">
                <h2 className="sb-h3">Your booking</h2>
                <dl className="mt-4 space-y-3 text-sm">
                  <div><dt className="text-muted-foreground">Topic</dt><dd className="font-medium">{topic}</dd></div>
                  <div><dt className="text-muted-foreground">Meeting</dt><dd className="font-medium">{mode === "in_person" ? "In person, Business Bay office" : `Online${opts.onlineProviders.find((p) => p.id === provider) ? ` — ${opts.onlineProviders.find((p) => p.id === provider)!.label}` : ""}`}</dd></div>
                  <div><dt className="text-muted-foreground">Language</dt><dd className="font-medium">{LANGS.find((l) => l.id === lang)!.label}</dd></div>
                  <div><dt className="text-muted-foreground">When</dt><dd className="font-medium">{slot ? formatDubaiLong(slot.start) : "Choose a date and time"}</dd></div>
                  <div><dt className="text-muted-foreground">Duration</dt><dd className="font-medium">{opts.slotMinutes} minutes</dd></div>
                </dl>
                {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
                <button type="submit" className="sb-btn mt-5 w-full" disabled={busy || !slot || f.fullName.trim().length < 2 || !/^\S+@\S+\.\S+$/.test(f.email) || f.phone.trim().length < 5}>
                  {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}Confirm booking
                </button>
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">You will receive a confirmation email with a private link to reschedule or cancel. See our <a className="underline" href="/privacy-policy">privacy policy</a>.</p>
              </div>
              <a href={OFFICE.mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-4 flex items-start gap-3 rounded-xl border border-border p-4 text-sm hover:border-foreground/30">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brass" aria-hidden />
                <span><span className="block font-medium">Soft Bridge Dubai office</span><span className="text-muted-foreground">{OFFICE.full}</span></span>
              </a>
            </aside>
          </form>
        )}
      </Section>
    </PageShell>
  );
}
