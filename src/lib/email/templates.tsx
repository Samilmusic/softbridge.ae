import { NEXT_STEPS } from "@/data/global";
import * as React from "react";
import {
  Body, Container, Head, Heading, Html, Img, Preview, Section, Text, Button, Hr, Link,
} from "@react-email/components";

const BRAND = "Soft Bridge FZE LLC";
const REG_NO = "262524808888";
const ADDRESS = "Dubai office: Office 1017, Park Lane Tower, Business Bay, Dubai, UAE";
const SUPPORT_EMAIL = "info@softbridge.ae";
const WEBSITE = "https://softbridge.ae";
const LOGO_URL = "https://softbridge.ae/logo-sb.png";
const WA = "https://wa.me/971502429035";

const main: React.CSSProperties = { backgroundColor: "#f6f7fb", fontFamily: "Inter, Helvetica, Arial, sans-serif", color: "#0f172a", margin: 0, padding: 0 };
const container: React.CSSProperties = { maxWidth: 600, margin: "0 auto", padding: "32px 20px" };
const card: React.CSSProperties = { background: "#ffffff", border: "1px solid #eceef5", borderRadius: 18, padding: "32px 28px", marginTop: 16, boxShadow: "0 8px 30px rgba(15,23,42,0.06)" };
const logo: React.CSSProperties = { fontFamily: "Inter, Arial, sans-serif", fontSize: 12, letterSpacing: "0.28em", color: "#6d28d9", textTransform: "uppercase", fontWeight: 700 };
const h1: React.CSSProperties = { fontFamily: "Inter, Arial, sans-serif", fontSize: 24, fontWeight: 700, color: "#0f172a", margin: "8px 0 4px", lineHeight: "30px" };
const h2: React.CSSProperties = { fontFamily: "Inter, Arial, sans-serif", fontSize: 15, fontWeight: 600, color: "#6d28d9", margin: "20px 0 8px" };
const sub: React.CSSProperties = { fontSize: 14, color: "#64748b", margin: "0 0 8px", lineHeight: "22px" };
const p: React.CSSProperties = { fontSize: 14, lineHeight: "22px", color: "#334155", margin: "12px 0" };
const btn: React.CSSProperties = { background: "linear-gradient(180deg,#7c3aed,#5b21b6)", color: "#ffffff", padding: "12px 22px", borderRadius: 10, fontSize: 13, fontWeight: 600, textDecoration: "none", display: "inline-block", letterSpacing: "0.01em" };
const btnGhost: React.CSSProperties = { background: "#f5f3ff", border: "1px solid #ddd6fe", color: "#5b21b6", padding: "10px 18px", borderRadius: 10, fontSize: 13, fontWeight: 600, textDecoration: "none", display: "inline-block" };
const meta: React.CSSProperties = { fontSize: 12, color: "#94a3b8", marginTop: 28, textAlign: "center", lineHeight: "20px" };
const stat: React.CSSProperties = { display: "block", background: "#faf7ff", border: "1px solid #ede9fe", borderRadius: 10, padding: "12px 14px", margin: "8px 0", fontSize: 13, color: "#3b1f80" };
const lineItem: React.CSSProperties = { fontSize: 13, lineHeight: "22px", color: "#334155", margin: "2px 0" };
const totalBox: React.CSSProperties = { background: "linear-gradient(135deg,#ede9fe,#f5f3ff)", border: "1px solid #c4b5fd", borderRadius: 12, padding: "16px 18px", margin: "14px 0", color: "#3b1f80" };

function Shell({ preview, children }: { preview: string; children: React.ReactNode }) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Section style={{ textAlign: "center", padding: "8px 0 4px" }}>
            <Img src={LOGO_URL} alt="Soft Bridge" width="56" height="56" style={{ display: "inline-block", borderRadius: 999 }} />
          </Section>
          <Text style={{ ...logo, textAlign: "center" }}>{BRAND}</Text>
          <Section style={card}>{children}</Section>
          <Text style={meta}>
            <strong style={{ color: "#334155" }}>{BRAND}</strong><br />
            Registration No: {REG_NO}<br />
            {ADDRESS} · <Link href={`mailto:${SUPPORT_EMAIL}`} style={{ color: "#6d28d9" }}>{SUPPORT_EMAIL}</Link> · <Link href={WEBSITE} style={{ color: "#6d28d9" }}>softbridge.ae</Link><br />
            <Link href={WA} style={{ color: "#6d28d9" }}>WhatsApp +971 50 242 9035</Link>
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

// 1. Booking confirmation
export interface BookingProps { name: string; date?: string; method?: string; portalUrl: string; }
export const BookingConfirmation = ({ name, date, method, portalUrl }: BookingProps) => (
  <Shell preview="Your Soft Bridge consultation is confirmed">
    <Heading style={h1}>Consultation booked, {name}.</Heading>
    <Text style={sub}>Thank you for choosing Soft Bridge. A consultant will be in touch shortly.</Text>
    {date && <span style={stat}>🗓 <strong>When:</strong> {date}</span>}
    {method && <span style={stat}>💬 <strong>Method:</strong> {method}</span>}
    <span style={stat}>👤 <strong>Your dedicated consultant</strong> will reach out within one business day.</span>
    <Section style={{ marginTop: 18 }}>
      <Button href={portalUrl} style={btn}>Open client portal</Button>
      &nbsp;&nbsp;
      <Button href={WA} style={btnGhost}>WhatsApp us</Button>
    </Section>
  </Shell>
);

// 2. Welcome + magic link
export interface WelcomeProps { name: string; magicLink: string; }
export const WelcomeMagicLink = ({ name, magicLink }: WelcomeProps) => (
  <Shell preview="Your Soft Bridge client portal is ready">
    <Heading style={h1}>Welcome, {name}.</Heading>
    <Text style={sub}>Your private client portal has been created. Use the secure link below to sign in — no password required.</Text>
    <Section style={{ marginTop: 16 }}>
      <Button href={magicLink} style={btn}>Open my portal</Button>
    </Section>
    <Hr style={{ borderColor: "rgba(255,255,255,0.08)", margin: "20px 0" }} />
    <Text style={p}>From here you can track your setup stage, upload documents, message your consultant and view invoices.</Text>
    <Text style={{ ...p, color: "#7c8499", fontSize: 12 }}>This link expires in 1 hour. If you didn't request it, you can ignore this email.</Text>
  </Shell>
);

// 3. Document request
export interface DocRequestProps { name: string; docTitle: string; description?: string; portalUrl: string; }
export const DocumentRequest = ({ name, docTitle, description, portalUrl }: DocRequestProps) => (
  <Shell preview={`Document required: ${docTitle}`}>
    <Heading style={h1}>Action needed: {docTitle}</Heading>
    <Text style={sub}>Hi {name}, to progress your setup we need the following from you:</Text>
    <span style={stat}>📄 <strong>{docTitle}</strong>{description ? ` — ${description}` : ""}</span>
    <Text style={p}>Please upload it from your portal. Files are encrypted and only visible to your assigned consultant.</Text>
    <Section style={{ marginTop: 16 }}>
      <Button href={portalUrl} style={btn}>Upload document</Button>
    </Section>
  </Shell>
);

// 4. Status update (stage change)
export interface StatusUpdateProps {
  name: string;
  stageLabel: string;
  completed?: string;
  nextStep?: string;
  note?: string;
  portalUrl: string;
}
export const StatusUpdate = ({ name, stageLabel, completed, nextStep, note, portalUrl }: StatusUpdateProps) => (
  <Shell preview={`Update: ${stageLabel}`}>
    <Heading style={h1}>Status update for {name}</Heading>
    <Text style={sub}>Your UAE business setup just moved forward.</Text>
    <span style={stat}>✅ <strong>Current stage:</strong> {stageLabel}</span>
    {completed && <span style={stat}>🎯 <strong>Completed:</strong> {completed}</span>}
    {nextStep && <span style={stat}>➡️ <strong>What's next:</strong> {nextStep}</span>}
    {note && <Text style={p}>{note}</Text>}
    <Section style={{ marginTop: 16 }}>
      <Button href={portalUrl} style={btn}>View full timeline</Button>
      &nbsp;&nbsp;
      <Button href={WA} style={btnGhost}>WhatsApp us</Button>
    </Section>
  </Shell>
);

// 5. Invoice
export interface InvoiceProps { name: string; invoiceNumber: string; amountAed: number; dueDate?: string; portalUrl: string; }
export const Invoice = ({ name, invoiceNumber, amountAed, dueDate, portalUrl }: InvoiceProps) => (
  <Shell preview={`Invoice ${invoiceNumber} from Soft Bridge`}>
    <Heading style={h1}>Invoice {invoiceNumber}</Heading>
    <Text style={sub}>Hi {name}, your invoice is ready.</Text>
    <span style={stat}>💎 <strong>Amount:</strong> AED {amountAed.toLocaleString()}</span>
    {dueDate && <span style={stat}>⏱ <strong>Due:</strong> {dueDate}</span>}
    <Section style={{ marginTop: 16 }}>
      <Button href={portalUrl} style={btn}>View &amp; pay</Button>
    </Section>
  </Shell>
);

// 6. Quote — premium quotation email
export interface QuoteProps {
  name: string;
  quoteNumber: string;
  recommendedStructure: string;
  jurisdiction: string;
  numberOfVisas: number;
  includedServices: string[];
  optionalAddons: string[];
  governmentFees: { min: number; max: number };
  serviceFees: { min: number; max: number };
  totalCost: { min: number; max: number };
  timelineDays: { min: number; max: number };
  dashboardUrl: string;
  bookingUrl: string;
}
export const QuoteEmail = (q: QuoteProps) => (
  <Shell preview={`Your Soft Bridge UAE business setup quotation — ${q.quoteNumber}`}>
    <Text style={{ ...sub, marginBottom: 4 }}>Quotation {q.quoteNumber}</Text>
    <Heading style={h1}>Your UAE business setup quote, {q.name}.</Heading>
    <Text style={p}>Based on what you shared, here is a preliminary structure tailored to your goals. Final numbers are confirmed after a 15-minute call.</Text>

    <Heading style={h2}>Recommended structure</Heading>
    <span style={stat}>🏛 <strong>{q.recommendedStructure}</strong> · {q.jurisdiction}</span>
    {q.numberOfVisas > 0 && <span style={stat}>🛂 <strong>Visas:</strong> {q.numberOfVisas}</span>}
    <span style={stat}>⏱ <strong>Estimated timeline:</strong> {q.timelineDays.min}–{q.timelineDays.max} working days</span>

    <Heading style={h2}>Included services</Heading>
    {q.includedServices.map((s) => <Text key={s} style={lineItem}>• {s}</Text>)}

    {q.optionalAddons.length > 0 && (<>
      <Heading style={h2}>Optional add-ons</Heading>
      {q.optionalAddons.map((s) => <Text key={s} style={lineItem}>• {s}</Text>)}
    </>)}

    <Heading style={h2}>Investment estimate</Heading>
    <Text style={lineItem}>Government &amp; authority fees: <strong>AED {q.governmentFees.min.toLocaleString()} – {q.governmentFees.max.toLocaleString()}</strong></Text>
    <Text style={lineItem}>Soft Bridge service fees: <strong>AED {q.serviceFees.min.toLocaleString()} – {q.serviceFees.max.toLocaleString()}</strong></Text>
    <Section style={totalBox}>
      <Text style={{ ...sub, color: "#f0e3c2", marginBottom: 4 }}>Total estimated cost</Text>
      <Text style={{ fontFamily: "Sora, Inter, Arial, sans-serif", fontSize: 22, color: "#ffffff", margin: 0, fontWeight: 700 }}>
        AED {q.totalCost.min.toLocaleString()} – {q.totalCost.max.toLocaleString()}
      </Text>
    </Section>

    <Section style={{ marginTop: 16 }}>
      <Button href={q.bookingUrl} style={btn}>Book free consultation</Button>
      &nbsp;&nbsp;
      <Button href={q.dashboardUrl} style={btnGhost}>Open client portal</Button>
    </Section>

    <Text style={{ ...p, color: "#7c8499", fontSize: 12, marginTop: 20 }}>
      Disclaimer: Final quotation may vary depending on business activity, selected jurisdiction, visa requirements, office requirements, nationality, government authority approval, and third-party fees.
    </Text>
  </Shell>
);

// 7. Internal quote notification (sent to Soft Bridge team)
export interface InternalQuoteProps {
  name: string; email: string; whatsapp?: string;
  jurisdiction: string; numberOfVisas: number;
  totalCost: { min: number; max: number };
  quoteNumber: string;
}
export const InternalQuoteNotice = (q: InternalQuoteProps) => (
  <Shell preview={`New quote ${q.quoteNumber} from ${q.name}`}>
    <Heading style={h1}>New quote: {q.quoteNumber}</Heading>
    <span style={stat}><strong>{q.name}</strong> · {q.email}{q.whatsapp ? ` · ${q.whatsapp}` : ""}</span>
    <span style={stat}>🏛 <strong>{q.jurisdiction}</strong> · {q.numberOfVisas} visas</span>
    <span style={stat}>💎 AED {q.totalCost.min.toLocaleString()} – {q.totalCost.max.toLocaleString()}</span>
    <Text style={p}>Reach out within 1 business day to confirm scope and convert.</Text>
  </Shell>
);

// 8. OTP verification
export interface OtpProps { name: string; code: string; expiresMinutes: number; }
const otpWrap: React.CSSProperties = {
  textAlign: "center",
  margin: "28px 0",
};
const otpBox: React.CSSProperties = {
  display: "inline-block",
  fontFamily: "'JetBrains Mono', 'Courier New', monospace",
  fontSize: 48,
  lineHeight: "1.1",
  letterSpacing: "0.35em",
  fontWeight: 800,
  color: "#0b1a3a",
  textAlign: "center",
  backgroundColor: "#ffffff",
  border: "2px solid #6d28d9",
  borderRadius: 14,
  padding: "22px 28px 22px 40px",
  margin: "0 auto",
  boxShadow: "0 6px 18px rgba(109,40,217,0.18)",
  minWidth: 220,
};
export const OtpEmail = ({ name, code, expiresMinutes }: OtpProps) => (
  <Shell preview="Your Soft Bridge verification code">
    <Heading style={h1}>Verify your email, {name}.</Heading>
    <Text style={sub}>Use this verification code to continue setting up your Soft Bridge client portal.</Text>
    <div style={otpWrap}>
      <span style={otpBox}>{code}</span>
    </div>
    <Text style={{ ...p, color: "#6b7280", fontSize: 12, textAlign: "center" }}>
      This code expires in {expiresMinutes} minutes and can be used only once.
    </Text>
    <Hr style={{ borderColor: "rgba(0,0,0,0.08)", margin: "18px 0" }} />
    <Text style={{ ...p, color: "#6b7280", fontSize: 12 }}>
      For your security, never share this code with anyone — not even a Soft Bridge representative.
      If you didn't request this, you can safely ignore this email.
    </Text>
  </Shell>
);

// 9. Setup request received (post-onboarding)
export interface SetupReceivedProps {
  name: string;
  jurisdiction?: string;
  activity?: string;
  visas?: number;
  goals?: string[];
  portalUrl: string;
  bookingUrl: string;
}
export const SetupReceivedEmail = ({ name, jurisdiction, activity, visas, goals, portalUrl, bookingUrl }: SetupReceivedProps) => (
  <Shell preview="We received your UAE business setup request">
    <Heading style={h1}>Thank you, {name}.</Heading>
    <Text style={sub}>Your UAE business setup request has been received. A dedicated consultant will review your profile and reach out within one business day.</Text>
    {activity && <span style={stat}>🏢 <strong>Activity:</strong> {activity}</span>}
    {jurisdiction && <span style={stat}>🏛 <strong>Preferred jurisdiction:</strong> {jurisdiction}</span>}
    {typeof visas === "number" && visas > 0 && <span style={stat}>🛂 <strong>Visas:</strong> {visas}</span>}
    {goals && goals.length > 0 && <span style={stat}>🎯 <strong>What matters most:</strong> {goals.join(" · ")}</span>}
    <Section style={{ marginTop: 18 }}>
      <Button href={portalUrl} style={btn}>Open my portal</Button>
      &nbsp;&nbsp;
      <Button href={bookingUrl} style={btnGhost}>Book consultation</Button>
    </Section>
  </Shell>
);

// 10. Internal — new setup submitted
export interface InternalSetupProps {
  name: string; email: string; whatsapp?: string; nationality?: string;
  activity?: string; jurisdiction?: string; visas?: number;
  residency?: string; bank?: string; tax?: string; office?: string;
  website?: boolean; goals?: string[];
}
export const InternalSetupNotice = (s: InternalSetupProps) => (
  <Shell preview={`New setup request from ${s.name}`}>
    <Heading style={h1}>New setup request</Heading>
    <span style={stat}><strong>{s.name}</strong> · {s.email}{s.whatsapp ? ` · ${s.whatsapp}` : ""}{s.nationality ? ` · ${s.nationality}` : ""}</span>
    {s.activity && <span style={stat}>🏢 {s.activity}</span>}
    {s.jurisdiction && <span style={stat}>🏛 {s.jurisdiction}{typeof s.visas === "number" ? ` · ${s.visas} visas` : ""}</span>}
    {(s.residency || s.bank || s.tax) && (
      <span style={stat}>
        {s.residency ? `Residency: ${s.residency}` : ""}{s.bank ? ` · Bank: ${s.bank}` : ""}{s.tax ? ` · Tax: ${s.tax}` : ""}
      </span>
    )}
    {(s.office || typeof s.website === "boolean") && (
      <span style={stat}>
        {s.office ? `Office: ${s.office}` : ""}{typeof s.website === "boolean" ? ` · Website: ${s.website ? "yes" : "no"}` : ""}
      </span>
    )}
    {s.goals && s.goals.length > 0 && <span style={stat}>🎯 {s.goals.join(" · ")}</span>}
    <Text style={p}>Reach out within 1 business day to confirm scope.</Text>
  </Shell>
);



// ---------------------------------------------------------------------
// Consultation appointments (booking system)
// ---------------------------------------------------------------------
export interface AppointmentProps {
  kind: "confirmed" | "rescheduled" | "cancelled" | "reminder";
  name: string;
  reference: string;
  whenDubai: string;          // e.g. "Monday, 4 January 2027 at 10:00 (Dubai time, GST)"
  whenLocal?: string;         // same instant in the customer's own timezone, when it differs
  mode: "in_person" | "online";
  providerLabel?: string;     // "Google Meet" …
  meetingUrl?: string;        // only set when a real link exists
  consultantName?: string;
  languageLabel?: string;
  service?: string;
  manageUrl?: string;
  officeAddress: string;
  mapsUrl: string;
}
const APPT_TITLES: Record<AppointmentProps["kind"], string> = {
  confirmed: "Your consultation is confirmed",
  rescheduled: "Your consultation has been rescheduled",
  cancelled: "Your consultation has been cancelled",
  reminder: "Reminder: your Soft Bridge consultation",
};
export const AppointmentEmail = (a: AppointmentProps) => (
  <Shell preview={`${APPT_TITLES[a.kind]} — ${a.reference}`}>
    <Heading style={h1}>{APPT_TITLES[a.kind]}</Heading>
    <Text style={sub}>Hello {a.name}, reference <strong>{a.reference}</strong>.</Text>
    {a.kind !== "cancelled" && (
      <>
        <span style={stat}><strong>When:</strong> {a.whenDubai}</span>
        {a.whenLocal && <span style={stat}><strong>Your local time:</strong> {a.whenLocal}</span>}
        {a.mode === "in_person" ? (
          <>
            <span style={stat}><strong>Where:</strong> {a.officeAddress}</span>
            <Text style={p}>
              Please bring a passport copy or Emirates ID for building reception and arrive five minutes early.{" "}
              <Link href={a.mapsUrl} style={{ color: "#6d28d9" }}>Open in Google Maps</Link>
            </Text>
          </>
        ) : (
          <>
            <span style={stat}><strong>Where:</strong> Online{a.providerLabel ? ` — ${a.providerLabel}` : ""}</span>
            {a.meetingUrl ? (
              <Section style={{ textAlign: "center", margin: "18px 0 6px" }}>
                <Button href={a.meetingUrl} style={btn}>Join the meeting</Button>
              </Section>
            ) : (
              <Text style={p}>Your consultant will email the meeting link to this address before the consultation.</Text>
            )}
          </>
        )}
        {a.consultantName && <span style={stat}><strong>Consultant:</strong> {a.consultantName}</span>}
        {a.languageLabel && <span style={stat}><strong>Language:</strong> {a.languageLabel}</span>}
        {a.service && <span style={stat}><strong>Topic:</strong> {a.service}</span>}
      </>
    )}
    {a.kind === "cancelled" && (
      <Text style={p}>The consultation scheduled for {a.whenDubai} is cancelled. You can book a new time whenever suits you.</Text>
    )}
    {a.manageUrl && a.kind !== "cancelled" && (
      <>
        <Hr style={{ borderColor: "#eceef5", margin: "22px 0 14px" }} />
        <Text style={p}>Need a different time? Use your private link to reschedule or cancel. Do not forward it.</Text>
        <Section style={{ textAlign: "center" }}>
          <Button href={a.manageUrl} style={btnGhost}>Reschedule or cancel</Button>
        </Section>
      </>
    )}
  </Shell>
);

export interface InternalAppointmentProps {
  event: string;
  reference: string;
  name: string;
  email: string;
  phone: string;
  whenDubai: string;
  mode: string;
  consultantName?: string;
  language?: string;
  service?: string;
  requirements?: string;
  adminUrl: string;
}
export const InternalAppointmentNotice = (a: InternalAppointmentProps) => (
  <Shell preview={`[${a.event}] ${a.reference} · ${a.name}`}>
    <Heading style={h1}>{a.event}: {a.reference}</Heading>
    <span style={stat}><strong>Client:</strong> {a.name} · {a.email} · {a.phone}</span>
    <span style={stat}><strong>When:</strong> {a.whenDubai}</span>
    <span style={stat}><strong>Mode:</strong> {a.mode}{a.language ? ` · ${a.language}` : ""}</span>
    {a.consultantName && <span style={stat}><strong>Consultant:</strong> {a.consultantName}</span>}
    {a.service && <span style={stat}><strong>Topic:</strong> {a.service}</span>}
    {a.requirements && <Text style={p}>{a.requirements}</Text>}
    <Section style={{ textAlign: "center", marginTop: 16 }}>
      <Button href={a.adminUrl} style={btn}>Open in admin</Button>
    </Section>
  </Shell>
);

export interface InternalLeadProps {
  source: string;
  name: string;
  email?: string;
  phone?: string;
  interest?: string;
  lines: string[];
  adminUrl: string;
}
export const InternalLeadNotice = (a: InternalLeadProps) => (
  <Shell preview={`[Lead] ${a.name} · ${a.source}`}>
    <Heading style={h1}>New lead: {a.name}</Heading>
    <span style={stat}><strong>Source:</strong> {a.source}{a.interest ? ` · ${a.interest}` : ""}</span>
    <span style={stat}><strong>Contact:</strong> {[a.email, a.phone].filter(Boolean).join(" · ")}</span>
    {a.lines.map((l, i) => <Text key={i} style={lineItem}>{l}</Text>)}
    <Section style={{ textAlign: "center", marginTop: 16 }}>
      <Button href={a.adminUrl} style={btn}>Open CRM</Button>
    </Section>
  </Shell>
);

// Customer: a US or UK package was paid online
export interface OrderPaidProps { name: string; what: string; amount: string; country: "usa" | "uk"; company?: string }
export const OrderPaidEmail = (o: OrderPaidProps) => (
  <Shell preview={`Payment received: ${o.what}`}>
    <Heading style={h1}>Thank you, {o.name}.</Heading>
    <Text style={sub}>We received your payment of {o.amount} for the {o.what}{o.company ? `, for ${o.company}` : ""}. A consultant writes to you within one working day.</Text>
    {NEXT_STEPS[o.country].map((s) => <span key={s.t} style={stat}><strong>{s.t}:</strong> {s.d}</span>)}
    <Text style={p}>Reply to your consultant with a passport copy and proof of address. We never ask for your card number by email, phone or WhatsApp.</Text>
  </Shell>
);
