import { createFileRoute } from "@tanstack/react-router";
import * as React from "react";
import { useServerFn } from "@tanstack/react-start";
import { Building2, Video, CalendarPlus, CheckCircle2, Loader2, MapPin, MessageCircle } from "lucide-react";
import { PageShell, Section, Notice, seo, breadcrumbJsonLd } from "@/components/platform/ui";
import { readUtm, track } from "@/components/platform/EnquiryForm";
import { SlotPicker, localZone, zoneDiffers, hhmm, type SlotOption } from "@/components/platform/SlotPicker";
import { getBookingOptions, getAvailability, bookConsultation } from "@/lib/consult.functions";
import { submitEnquiry } from "@/lib/enquiry.functions";
import { addDays, formatDubaiLong, formatInZone, LANGUAGES, officeHourSlots, type Lang } from "@/lib/slots";
import { OFFICE, SITE, WA_LINK, waLink } from "@/lib/site";
import { loadTold } from "@/lib/told";
import { SERVICE_CATEGORIES } from "@/data/services";

type Mode = "in_person" | "online";
const LANGS = LANGUAGES;
const TOPICS = ["Not sure yet, I need guidance", ...SERVICE_CATEGORIES.map((c) => c.name), "Existing client: renewal or change"];

export const Route = createFileRoute("/book-consultation")({
  validateSearch: (s: Record<string, unknown>) => ({
    topic: typeof s.topic === "string" ? s.topic.slice(0, 160) : undefined,
    mode: s.mode === "in_person" || s.mode === "online" ? (s.mode as Mode) : undefined,
    details: typeof s.details === "string" ? s.details.slice(0, 1500) : undefined,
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

const chip = (on: boolean) => `min-h-[46px] rounded-full px-5 text-[16px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${on ? "bg-[var(--night)] text-white" : "bg-[#EEF2FA] hover:bg-[#D5DFF8]"}`;

function ModeCard({ on, icon: Icon, title, text, tone, ...rest }: { on: boolean; icon: typeof Video; title: string; text: string; tone: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" aria-pressed={on} {...rest}
      className={`flex items-center gap-4 rounded-[24px] p-3 pr-5 text-left transition-shadow disabled:cursor-not-allowed disabled:opacity-50 ${on ? "bg-white shadow-[inset_0_0_0_2px_var(--night)]" : "bg-[#F1F4FA] hover:shadow-[inset_0_0_0_1px_rgb(61_87_200/0.45)]"}`}>
      <span className="grid h-[72px] w-[72px] shrink-0 place-items-center rounded-[18px]" style={{ background: tone }}><Icon className="h-7 w-7 text-[var(--night)]" strokeWidth={1.6} aria-hidden /></span>
      <span><span className="block text-[18px] font-medium leading-tight tracking-[-0.02em]">{title}</span><span className="mt-1 block text-[15px] leading-snug text-muted-foreground">{text}</span></span>
    </button>
  );
}

function Step({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-t border-border py-8 first:border-t-0 first:pt-0 last:pb-0 lg:py-10">
      <legend className="float-left mb-5 w-full text-[22px] font-medium leading-tight tracking-[-0.03em]">{title}</legend>
      <div className="clear-both">{children}</div>
    </fieldset>
  );
}

function Page() {
  const search = Route.useSearch();
  const loadOptions = useServerFn(getBookingOptions);
  const loadAvail = useServerFn(getAvailability);
  const book = useServerFn(bookConsultation);
  const request = useServerFn(submitEnquiry);
  const details = React.useRef<HTMLDivElement>(null);

  const [opts, setOpts] = React.useState<Options | null>(null);
  const [optsError, setOptsError] = React.useState(false);
  const [topic, setTopic] = React.useState(search.topic && !TOPICS.includes(search.topic) ? search.topic : search.topic ?? TOPICS[0]);
  const [mode, setMode] = React.useState<Mode>(search.mode ?? "in_person");
  const [provider, setProvider] = React.useState<string>("");
  const [lang, setLang] = React.useState<Lang>("en");
  const [consultant, setConsultant] = React.useState<string>("");
  const [slot, setSlot] = React.useState<SlotOption | null>(null);
  const [f, setF] = React.useState({ fullName: "", email: "", phone: "", requirements: search.details ?? "", website: "" });
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [done, setDone] = React.useState<Booked | null>(null);
  const [asked, setAsked] = React.useState(false);
  const tz = React.useMemo(localZone, []);

  // Opened without a prefilled link: bring along what the visitor told us on other pages.
  React.useEffect(() => {
    const b = search.details ? null : loadTold();
    if (!b) return;
    setF((x) => (x.requirements ? x : { ...x, requirements: b.text }));
    if (!search.topic) setTopic(b.topic);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    loadOptions().then((o) => {
      setOpts(o); setProvider(o.onlineProviders[0]?.id ?? "");
      // If the meeting type asked for has no consultant yet, fall back to the one that does.
      if (o.consultants.length === 0) return;
      const has = (m: Mode) => o.consultants.some((c) => c.modes.includes(m));
      setMode((m) => (has(m) ? m : has("online") ? "online" : has("in_person") ? "in_person" : m));
    }).catch(() => setOptsError(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // No consultant calendar yet: the visitor asks for a time and a person confirms it.
  const asking = !!opts && opts.consultants.length === 0;
  const pool = (opts?.consultants ?? []).filter((c) => c.modes.includes(mode) && c.languages.includes(lang));
  React.useEffect(() => { if (consultant && !pool.some((c) => c.id === consultant)) setConsultant(""); }, [pool, consultant]);
  const hasMode = (m: Mode) => asking || (opts?.consultants ?? []).some((c) => c.modes.includes(m));
  const hasLang = (l: Lang) => asking || (opts?.consultants ?? []).some((c) => c.modes.includes(mode) && c.languages.includes(l));

  const load = React.useCallback(
    async (from: string, days: number) => asking
      ? officeHourSlots(from, days, mode, { slot_minutes: opts!.slotMinutes, max_days_ahead: opts!.maxDaysAhead, in_person_from: opts!.inPersonFrom })
      : (await loadAvail({ data: { from, days, mode, language: lang, consultantId: consultant || undefined } })).days,
    [loadAvail, asking, opts, mode, lang, consultant],
  );

  const pick = (s: SlotOption | null) => {
    setSlot(s); setError(null);
    if (s && matchMedia("(max-width: 1023px)").matches) details.current?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  // Office meetings start the day after the office opens, so the first visitors find it ready.
  const officeFrom = opts ? (addDays(opts.inPersonFrom, 1)) : "";
  const place = mode === "in_person" ? "Business Bay office" : "Online";
  const langName = LANGS.find((l) => l.id === lang)!.label;

  const withWhom = asking ? null : pool.length === 1 ? pool[0].name : pool.find((c) => c.id === consultant)?.name ?? null;
  React.useEffect(() => { if (asked) window.scrollTo({ top: 0, behavior: "instant" }); }, [asked]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slot) { setError("Please choose a date and time."); return; }
    setBusy(true); setError(null);
    try {
      if (asking) {
        await request({ data: {
          kind: "callback", fullName: f.fullName, email: f.email, phone: f.phone, language: lang, website: f.website,
          interest: `Meeting request: ${formatInZone(slot.start, "Asia/Dubai", { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false })} Dubai time, ${place}`.slice(0, 160),
          message: [`Requested time: ${formatDubaiLong(slot.start)}`, `Meeting: ${place}`, `Language: ${langName}`, `Topic: ${topic}`, `Visitor's time zone: ${tz}`, f.requirements.trim()].filter(Boolean).join("\n").slice(0, 4000),
          sourcePage: window.location.pathname, utm: readUtm(),
        } });
        track("generate_lead", { lead_source: "meeting_request", mode, language: lang });
        setAsked(true);
        return;
      }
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
      setError(/available|taken|already|Too many/i.test(m) ? m : /valid/i.test(m) ? "Please check your email address and phone number." : "We could not send this. Please try again, or contact us on WhatsApp.");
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
            <p className="sb-lead mt-3">Reference <strong className="text-foreground">{done.reference}</strong>. {done.emailSent ? `A confirmation has been sent to ${f.email}.` : "The confirmation email could not be sent, so please save this page or the calendar file below."}</p>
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
            <div className="mt-8"><Notice>Keep the link that changes this booking private: anyone who has it can move or cancel the meeting. If you need help, message us on <a className="sb-link" href={WA_LINK} target="_blank" rel="noopener noreferrer">WhatsApp</a>.</Notice></div>
          </div>
        </Section>
      </PageShell>
    );
  }

  if (asked && slot) {
    const when = formatDubaiLong(slot.start);
    return (
      <PageShell>
        <Section>
          <div className="mx-auto max-w-2xl" role="status">
            <CheckCircle2 className="h-10 w-10 text-primary" aria-hidden />
            <h1 className="sb-h1 mt-5">We have your request</h1>
            <p className="sb-lead mt-4">Our team checks the time and confirms it with you by phone, WhatsApp or email. The meeting is not final until you hear from us.</p>
            <dl className="sb-card mt-8 divide-y divide-border px-6 text-[16px]">
              {[["Time you asked for", when], ["Where", mode === "in_person" ? OFFICE.full : "Online video call"], ["Language", langName], ["Topic", topic]].map(([k, v]) => (
                <div key={k} className="grid gap-1 py-4 sm:grid-cols-[180px_1fr]"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>
              ))}
            </dl>
            <div className="mt-7 flex flex-wrap gap-3">
              <a className="sb-btn" target="_blank" rel="noopener noreferrer" data-own href={waLink(`Hello Soft Bridge, I asked for a meeting on ${when}, ${place}. My name is ${f.fullName}.${f.requirements.trim() ? `\n\n${f.requirements.trim()}` : ""}`)}><MessageCircle className="h-4 w-4" aria-hidden />Confirm faster on WhatsApp</a>
              {mode === "in_person" && <a className="sb-btn-outline" href={OFFICE.directionsUrl} target="_blank" rel="noopener noreferrer">Get directions</a>}
            </div>
          </div>
        </Section>
      </PageShell>
    );
  }

  const ready = !!slot && f.fullName.trim().length >= 2 && /^\S+@\S+\.\S+$/.test(f.email) && f.phone.trim().length >= 5;
  const missing = !slot ? "Choose a day and time first." : !ready ? "Fill in your name, email and phone." : null;

  return (
    <PageShell>
      <section className="sb-container pb-20 pt-10 lg:pb-28 lg:pt-14">
        <h1 className="sb-h1">Book a meeting</h1>
        <p className="sb-lead mt-4 max-w-2xl">Pick a day and time. Bring the idea, and we go through the licence, the location and the price with you.</p>

        {optsError && <div className="mt-8"><Notice title="The calendar is not available right now">Please contact us on <a className="sb-link" href={WA_LINK} target="_blank" rel="noopener noreferrer">WhatsApp</a> or at <a className="sb-link" href={`mailto:${SITE.email}`}>{SITE.email}</a> and we will arrange a time with you.</Notice></div>}

        {!optsError && (
          <form onSubmit={submit} className="mt-8 grid items-start gap-3 lg:mt-10 lg:grid-cols-[minmax(0,1fr)_400px]" noValidate>
            <div className="sb-card min-w-0 p-5 md:p-8 lg:p-10">
              <Step title="How would you like to meet?">
                <div className="grid gap-3 sm:grid-cols-2">
                  <ModeCard on={mode === "in_person"} disabled={!!opts && !hasMode("in_person")} onClick={() => { setMode("in_person"); setSlot(null); }} icon={Building2} title="At our office" text={`${OFFICE.line1}, ${OFFICE.area}`} tone="linear-gradient(140deg,#A5D3F6,#8FA3E6)" />
                  <ModeCard on={mode === "online"} disabled={!!opts && !hasMode("online")} onClick={() => { setMode("online"); setSlot(null); }} icon={Video} title="Video call" text={opts && !asking && opts.autoMeetingLinks ? "The link comes with your confirmation" : "From anywhere. We send you the link"} tone="linear-gradient(140deg,#C9C2EF,#F1D3E2)" />
                </div>
                {mode === "online" && opts && !asking && opts.onlineProviders.length > 1 && (
                  <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Meeting provider">
                    {opts.onlineProviders.map((p) => <button key={p.id} type="button" aria-pressed={provider === p.id} onClick={() => setProvider(p.id)} className={chip(provider === p.id)}>{p.label}</button>)}
                  </div>
                )}
                <div className="mt-5 flex flex-wrap items-center gap-2" role="group" aria-label="Meeting language">
                  <span className="mr-2 w-full text-[16px] text-muted-foreground sm:w-auto">Language</span>
                  {LANGS.map((l) => (
                    <button key={l.id} type="button" disabled={!!opts && !hasLang(l.id)} aria-pressed={lang === l.id} aria-label={l.label} onClick={() => { setLang(l.id); if (!asking) setSlot(null); }} className={chip(lang === l.id)}><bdi lang={l.id}>{l.native}</bdi></button>
                  ))}
                </div>
                {!asking && pool.length > 1 && (
                  <div className="mt-5 flex flex-wrap items-center gap-2" role="group" aria-label="Consultant">
                    <span className="mr-2 w-full text-[16px] text-muted-foreground sm:w-auto">With</span>
                    <button type="button" aria-pressed={consultant === ""} onClick={() => { setConsultant(""); setSlot(null); }} className={chip(consultant === "")}>First available</button>
                    {pool.map((c) => <button key={c.id} type="button" aria-pressed={consultant === c.id} title={c.title ?? undefined} onClick={() => { setConsultant(c.id); setSlot(null); }} className={chip(consultant === c.id)}>{c.name}</button>)}
                  </div>
                )}
              </Step>

              <Step title="Which day and time?">
                {!opts ? <p className="flex min-h-[330px] items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />Loading the calendar</p>
                  : !asking && pool.length === 0 ? <p className="text-[16px] text-muted-foreground">Nobody is available for this combination. Try another language or meeting type.</p>
                  : <SlotPicker today={mode === "in_person" && officeFrom > opts.today ? officeFrom : opts.today} maxDaysAhead={opts.maxDaysAhead} load={load} depsKey={asking ? mode : `${mode}|${lang}|${consultant}`} value={slot} onChange={pick} />}
              </Step>
            </div>

            <div ref={details} className="sb-card scroll-mt-24 overflow-hidden p-2 lg:sticky lg:top-24">
              <div className="rounded-[24px] p-5 text-white" style={{ background: "linear-gradient(150deg,#10162B 0%,#1E2A5E 60%,#3D57C8 130%)" }} aria-live="polite">
                <p className="text-[15px] text-white/75">Your meeting</p>
                {slot ? (
                  <div key={slot.start} className="sb-answer mt-1">
                    <p className="text-[24px] font-medium leading-tight tracking-[-0.03em]">{formatInZone(slot.start, "Asia/Dubai", { weekday: "long", day: "numeric", month: "long" })}</p>
                    <p className="mt-1 text-[17px]">{hhmm(slot.start, "Asia/Dubai")} to {hhmm(slot.end, "Asia/Dubai")}, Dubai time</p>
                    {zoneDiffers(tz, slot.start) && <p className="text-[15px] text-white/75">{formatInZone(slot.start, tz, { weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false })} your time</p>}
                  </div>
                ) : <p className="mt-1 text-[24px] font-medium leading-tight tracking-[-0.03em]">Choose a day and time</p>}
                <p className="mt-4 flex items-start gap-2 text-[15px] text-white/85">{mode === "in_person" ? <><MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /><a href={OFFICE.mapsUrl} target="_blank" rel="noopener noreferrer" className="underline decoration-white/40 underline-offset-4">{OFFICE.line1}, {OFFICE.area}</a></> : <><Video className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />Video call</>}</p>
                <p className="mt-2 text-[15px] text-white/85">{langName}{withWhom ? `, with ${withWhom}` : ""}</p>
              </div>

              <div className="grid gap-4 p-4 pt-6 md:p-5 md:pt-6">
                <div><label className="sb-label" htmlFor="bn">Full name</label><input id="bn" className="sb-input" required minLength={2} maxLength={200} autoComplete="name" value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} /></div>
                <div><label className="sb-label" htmlFor="bp">Phone / WhatsApp</label><input id="bp" type="tel" className="sb-input" required maxLength={40} autoComplete="tel" placeholder="+971 50 000 0000" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
                <div><label className="sb-label" htmlFor="be">Email</label><input id="be" type="email" className="sb-input" required maxLength={320} autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
                <div><label className="sb-label" htmlFor="topic">What is it about?</label>
                  <select id="topic" className="sb-input" value={topic} onChange={(e) => setTopic(e.target.value)}>
                    {!TOPICS.includes(topic) && <option value={topic}>{topic}</option>}
                    {TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div><label className="sb-label" htmlFor="br">{/^(Destination|Goal|Business|Company):/.test(f.requirements) ? "What you already told us" : "Anything we should know? (optional)"}</label><textarea id="br" className={`sb-input ${/^(Destination|Goal|Business|Company):/.test(f.requirements) ? "min-h-[190px]" : "min-h-[84px]"}`} maxLength={3400} value={f.requirements} onChange={(e) => setF({ ...f, requirements: e.target.value })} /></div>
                <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden"><label>Website<input tabIndex={-1} autoComplete="off" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} /></label></div>
                {error && <p role="alert" className="text-[15px] text-destructive">{error}</p>}
                <button type="submit" className="sb-btn w-full" disabled={busy || !ready}>{busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{asking ? "Request this time" : "Confirm booking"}</button>
                {missing && <p className="-mt-1 text-center text-[14px] text-muted-foreground">{missing}</p>}
                <p className="text-[14px] leading-relaxed text-muted-foreground">{asking ? "This is a request. We check the time and confirm it with you, usually within one working day." : "You receive an email with a private link to move or cancel the meeting."} See our <a className="underline" href="/privacy-policy">privacy policy</a>.</p>
              </div>
            </div>
          </form>
        )}

        <p className="mt-8 text-[16px] text-muted-foreground">Prefer to talk now? Call <a className="sb-link" href={`tel:+${SITE.phoneRaw}`}>{SITE.phone}</a> or message us on <a className="sb-link" href={WA_LINK} target="_blank" rel="noopener noreferrer">WhatsApp</a>. {SITE.hours.replace("Mon–Fri: ", "Monday to Friday, ")}, Dubai time.</p>
      </section>
    </PageShell>
  );
}
