import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { CompactPhoneField } from "@/components/ui/compact-phone-field";
import { CountrySelect } from "@/components/ui/country-select";
import { CtaBand, FaqList, Notice, PageShell, Section, Steps, faqJsonLd, seo } from "@/components/platform/ui";
import { submitLead } from "@/lib/lead.functions";
import { WA_LINK } from "@/lib/site";

const FAQS = [
  { q: "Can I open the company without flying in?", a: "Often, yes. Several free zones accept remote applications. You need to travel for visa biometrics and the medical test if you want UAE residence." },
  { q: "What tax will the company pay?", a: "UAE corporate tax is 0% on taxable income up to AED 375,000 and 9% above it. There is no personal income tax on salaries. Your home country may still tax you, so speak to an adviser there before you move anything." },
  { q: "Can you guarantee a bank account?", a: "No. We prepare the file and introduce you to suitable banks. The bank alone decides." },
  { q: "What do the starting prices include?", a: "Each package lists its contents on the pricing page. Your activity, the authority, visas and premises change the total, so you get an itemised quotation before you pay." },
];

const PACKAGES = [
  { name: "Starter setup", price: "From AED 4,999", text: "Company formation, trade licence, tax registration support and a business website." },
  { name: "Remote setup", price: "From AED 13,900", text: "The starter package plus remote signing, document handling and bank file preparation." },
  { name: "All-inclusive", price: "From AED 18,900", text: "Licence, establishment card, residence visa, Emirates ID, bank file and ongoing support." },
];

export const Route = createFileRoute("/start")({
  head: () => seo({
    title: "Start your UAE company from AED 4,999 | Soft Bridge",
    description: "Licence, visa, tax registration and bank file handled by one team in Dubai. Leave your details and get an itemised price in writing.",
    path: "/start",
    extraScripts: [faqJsonLd(FAQS)],
  }),
  component: LandingPage,
});

function LandingPage() {
  return (
    <PageShell>
      <section className="sb-container grid gap-10 pb-12 pt-10 md:pb-20 md:pt-16 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-14">
        <div>
          <h1 className="sb-display">Open a UAE company from abroad</h1>
          <p className="sb-lead mt-5">One team in Dubai handles the licence, visa, tax registration and bank file. Setup starts from AED 4,999, and you see the full price in writing before you pay.</p>
          <ul className="mt-7 space-y-3">
            {["100% foreign ownership for most businesses", "Remote application where the authority allows it", "English, Arabic and Persian"].map((t) => (
              <li key={t} className="flex gap-3 text-[17px]"><Check className="mt-1 h-4 w-4 shrink-0" aria-hidden />{t}</li>
            ))}
          </ul>
          <a href={WA_LINK} target="_blank" rel="noopener noreferrer" className="sb-btn-light mt-8">WhatsApp us</a>
        </div>
        <LeadForm source="start-hero" />
      </section>
      <Section title="Where prices start" lead="These are the lowest prices for each package. Your quotation shows every line.">
        <div className="grid gap-4 md:grid-cols-3">
          {PACKAGES.map((p) => (
            <div key={p.name} className="sb-card p-6 md:p-7">
              <h3 className="text-[18px] font-medium">{p.name}</h3>
              <p className="mt-2 text-[30px] font-medium leading-tight tracking-tight">{p.price}</p>
              <p className="mt-3 text-[16px] leading-relaxed text-muted-foreground">{p.text}</p>
            </div>
          ))}
        </div>
        <a href="/pricing" className="sb-btn-outline mt-6">See what each package includes</a>
      </Section>
      <Section title="How it goes" className="!pt-0">
        <Steps items={["You tell us the business, the owners and how many visas you need.", "You get the right licence and an itemised price in writing.", "You send passport copies and sign. We file the application.", "We collect the licence, then handle visas, tax registration and the bank file."]} />
        <div className="mt-4 max-w-3xl"><Notice>Licences, visas and bank accounts are granted by the authority or the bank. We prepare and follow each application.</Notice></div>
      </Section>
      <Section title="Questions" className="!pt-0"><FaqList items={FAQS} /></Section>
      <CtaBand />
    </PageShell>
  );
}

function LeadForm({ source }: { source: string }) {
  const send = useServerFn(submitLead);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState("");
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !country.trim()) {
      toast.error("Please fill in name, email, and country");
      return;
    }
    if (!consent) {
      toast.error("Please agree to be contacted");
      return;
    }
    setLoading(true);
    try {
      await send({
        data: {
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          country: country.trim(),
          source,
        },
      });
      setDone(true);
      toast.success("Sent. We reply within one working day.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't send — please try again");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="sb-panel p-7 md:p-9" role="status">
        <h2 className="sb-h3">Thank you, {name.split(" ")[0]}</h2>
        <p className="mt-2 text-[17px] text-muted-foreground">A consultant will contact you within one working day.</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="sb-panel space-y-4 p-5 md:p-8">
      <h2 className="sb-h3">Get my price</h2>
      <div>
        <label htmlFor="ld-name" className="sb-label">Full name</label>
        <input id="ld-name" className="sb-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={200} required />
      </div>
      <div>
        <label htmlFor="ld-email" className="sb-label">Email</label>
        <input id="ld-email" type="email" className="sb-input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" maxLength={200} required />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <span className="sb-label">WhatsApp (optional)</span>
          <CompactPhoneField value={phone} onChange={setPhone} placeholder="WhatsApp number" />
        </div>
        <div>
          <span className="sb-label">Country</span>
          <CountrySelect value={country} onChange={(n: string) => setCountry(n)} placeholder="Choose a country" />
        </div>
      </div>
      <label className="flex cursor-pointer items-start gap-3 text-[15px] leading-snug text-muted-foreground">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[var(--primary)]" required />
        <span>Soft Bridge may contact me about this enquiry. <a href="/privacy-policy" className="underline">Privacy policy</a></span>
      </label>
      <button type="submit" disabled={loading} className="sb-btn w-full">
        {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{loading ? "Sending" : "Get my price"}
      </button>
    </form>
  );
}
