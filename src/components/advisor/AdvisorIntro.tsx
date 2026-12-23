import { WA_LINK } from "@/lib/site";

export function AdvisorIntro({ onStart }: { onStart: () => void }) {
  return (
    <section className="sb-container pb-20 pt-36 md:pb-28 md:pt-48">
      <h1 className="sb-h1 max-w-3xl">Compare UAE company structures</h1>
      <p className="sb-lead mt-5">Answer eight short questions about the business, visas, office and bank account. You get the structures that fit best, with the reasons.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" onClick={onStart} className="sb-btn">Start</button>
        <a href={WA_LINK} target="_blank" rel="noopener noreferrer" className="sb-btn-light">WhatsApp us</a>
      </div>
    </section>
  );
}
