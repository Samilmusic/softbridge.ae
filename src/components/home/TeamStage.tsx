// The team on one stage: one person is open and large, the others stand beside them and open when chosen.
import * as React from "react";
import { Plus } from "lucide-react";
import { TEAM } from "@/data/team";
import "./team.css";

export function TeamStage() {
  const [open, setOpen] = React.useState("Samil"), [moved, setMoved] = React.useState(false), stage = React.useRef<HTMLUListElement>(null);
  const show = (name: string) => {
    setOpen(name); setMoved(true);
    // The button that was pressed goes away with the panel it opened, so the focus moves to what it opened.
    requestAnimationFrame(() => document.getElementById(`team-${name.toLowerCase()}`)?.focus({ preventScroll: true }));
    // On phones the open person is above the others, so bring them back into view.
    requestAnimationFrame(() => { const top = stage.current?.getBoundingClientRect().top ?? 100; if (top < 0) scrollBy({ top: top - 84, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); });
  };
  return (
    <ul className="ts" ref={stage} data-moved={moved || undefined}>
      {TEAM.map((p) => {
        const on = p.name === open, id = `team-${p.name.toLowerCase()}`;
        return (
          <li key={p.name} data-who={p.name.toLowerCase()} data-on={on || undefined}>
            <img src={p.cutout} alt={`${p.name}, ${p.role}`} loading="lazy" decoding="async" width={1254} height={1254} />
            <div className="ts-name"><h3>{p.name}</h3><p>{p.role}</p></div>
            <div className="ts-more" id={id} tabIndex={-1}>
              <p>{p.text}</p>
              {p.meets && <a href="/book-consultation">Book a meeting<span className="sr-only"> with {p.name}</span></a>}
            </div>
            <button type="button" aria-expanded={on} aria-controls={id} aria-label={`About ${p.name}, ${p.role}`} onClick={() => show(p.name)}><Plus aria-hidden /></button>
          </li>
        );
      })}
    </ul>
  );
}
