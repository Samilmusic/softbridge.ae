import type { Answers, Question } from "@/lib/intent";

/** One question at a time, asked only when the answer changes the recommendation. */
export function FollowUp({ q, onAnswer }: { q: Question; onAnswer: (a: Answers) => void }) {
  return (
    <div className="sb-soft p-4 sm:p-5" role="group" aria-label={q.ask}>
      <p className="text-[17px] font-medium leading-snug">{q.ask}</p>
      <p className="mt-1 text-[14.5px] leading-relaxed text-muted-foreground">{q.why}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {q.options.map((o) => <button key={o.label} type="button" className="sb-chip !min-h-[42px] !bg-white !px-4 hover:!bg-[#DDE3EE]" onClick={() => onAnswer(o.set)}>{o.label}</button>)}
      </div>
    </div>
  );
}
