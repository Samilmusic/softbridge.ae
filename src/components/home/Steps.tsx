// The four steps, split by who does the work: the client's part on white, ours on the tinted band below it.
import "./sections.css";

const STEPS: { you: string; we: string }[] = [
  { you: "Tell us the business", we: "We recommend the country and the company, with the price in writing." },
  { you: "Send your papers and sign", we: "We tell you which ones and prepare the application." },
  { you: "Get your company", we: "We file it, follow every approval and send you the documents." },
  { you: "Start working", we: "We help with the bank, tax numbers and renewals, and with visas in the UAE." },
];

export function Steps() {
  return (
    <section className="pb-16 lg:pb-28" id="steps">
      <div className="sb-container">
        <h2 className="sb-h2 lg:!text-[56px] lg:!leading-none">Four steps. Your part is small.</h2>
        <div className="sb-panel hs-steps">
          <p className="hs-who" aria-hidden>Your part</p>
          <p className="hs-who hs-ours" aria-hidden>Our part</p>
          <ol>
            {STEPS.map((s, i) => (
              <li key={s.you}>
                <div className="hs-you"><span aria-hidden>{i + 1}</span><h3>{s.you}</h3></div>
                <div className="hs-we"><span className="hs-tag">Our part</span><p>{s.we}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
