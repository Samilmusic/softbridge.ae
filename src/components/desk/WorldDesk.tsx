// The opening of the homepage: one field for the business idea, the Earth on the horizon and the four destinations. Three stand
// beside their place on the map; Singapore stands above the eastern horizon, and the Earth turns to show it. The sentence decides the goal; when it does not say, that is the first question. Then comes a
// recommendation with the confirmed price.
import * as React from "react";
import { useRouter } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Globe2,
  ShoppingBag,
  Building2,
} from "lucide-react";
import dubai from "@/assets/desk/dubai.webp";
import london from "@/assets/desk/london.webp";
import newYork from "@/assets/desk/new-york.webp";
import singapore from "@/assets/desk/singapore.webp";
import { PATH, PRICE, SOURCES } from "@/data/global";
import { LICENCE_FROM, aed } from "@/data/packages";
import { SG_QUOTE } from "@/data/singapore";
import { briefFrom, saveBrief } from "@/lib/brief";
import { PLACE_NAME, readChoice, tripReplies, type ChooseId, type Place } from "@/lib/choose";
import { GOALS, deskAsks, deskLines, goalLabel, readGoal, setup, type Desk, type Goal } from "@/lib/desk";
import { readIntent } from "@/lib/intent";
import { saveDesk, saveTrip } from "@/lib/told";
import { Globe, plain } from "./Globe";
import "./desk.css";

export const HREF: Record<Place, string> = {
  uae: "/uae-company-formation",
  usa: PATH.usa,
  uk: PATH.uk,
  singapore: PATH.singapore,
};
const OFFERS: Record<
  Place,
  { name: string; photo: string; from?: boolean; price: string; what: string }
> = {
  uae: {
    name: "United Arab Emirates",
    photo: dubai,
    from: true,
    price: aed(LICENCE_FROM),
    what: "Licence only",
  },
  usa: {
    name: "United States",
    photo: newYork,
    price: PRICE.usa.text,
    what: "LLC, EIN and banking assistance",
  },
  uk: {
    name: "United Kingdom",
    photo: london,
    price: PRICE.uk.text,
    what: "Company formation package",
  },
  singapore: {
    name: "Singapore",
    photo: singapore,
    price: SG_QUOTE,
    what: "Pte. Ltd. formation for Asia",
  },
};
const NAME: Record<Place, string> = { uae: "UAE", usa: "USA", uk: "UK", singapore: "Singapore" };
const SAYS: Record<Place, string> = {
  uae: `UAE: start a company, licence from ${aed(LICENCE_FROM)}`,
  usa: `USA: form an LLC, ${PRICE.usa.text}`,
  uk: `UK: form a limited company, ${PRICE.uk.text}`,
  singapore: "Singapore: form a private limited company, quoted in writing",
};
const GROUPS: { title: string; places: Place[] }[] = [
  { title: "Start in the UAE", places: ["uae"] },
  { title: "Expand from the UAE and GCC", places: ["usa", "uk", "singapore"] },
];
const KEEP = "sb-desk";
const EMPTY: Desk = { idea: "", goal: "start", place: null, said: {} };
type Go = (href: string) => Promise<unknown> | void;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** `onGo` replaces the site's own navigation, for the isolated preview. */
export function WorldDesk({ onGo }: { onGo?: Go }) {
  const router = useRouter({ warn: false }),
    [d, setD] = React.useState<Desk>(EMPTY),
    [asked, setAsked] = React.useState(false),
    [unsure, setUnsure] = React.useState(false),
    [past, setPast] = React.useState<Desk[]>([]),
    [miss, setMiss] = React.useState(false);
  /** Set by "Plan my expansion": the visitor has said what they want before writing. */
  const [abroad, setAbroad] = React.useState(false),
    [toward, setToward] = React.useState<Place | null>(null);
  const field = React.useRef<HTMLTextAreaElement>(null),
    id = React.useId();
  // Coming back from a country page finds the panel as it was left.
  React.useEffect(() => {
    try {
      const k = JSON.parse(sessionStorage.getItem(KEEP) || "null");
      if (k?.d?.idea) {
        setD(k.d);
        setAsked(!!k.asked);
        setUnsure(!!k.unsure);
      }
    } catch {
      /* storage blocked */
    }
  }, []);
  React.useEffect(() => {
    try {
      if (d.idea.trim()) sessionStorage.setItem(KEEP, JSON.stringify({ d, asked, unsure }));
    } catch {
      /* storage blocked */
    }
  }, [d, asked, unsure]);
  React.useEffect(() => {
    const e = field.current;
    if (e) {
      e.style.height = "auto";
      e.style.height = `${Math.min(e.scrollHeight, 132)}px`;
    }
  }, [d.idea, asked]);

  const go: Go =
    onGo ??
    ((href) => {
      const [to, hash] = href.split("#");
      return router.navigate({ to, hash });
    });
  const near = (p: Place) => {
    if (!onGo) router.preloadRoute({ to: HREF[p] }).catch(() => {});
  };
  const open = (p: Place, href = HREF[p]) => {
    near(p);
    void go(href);
  };

  const q = asked && !unsure ? (deskAsks(d)[0] ?? null) : null,
    s = asked && !unsure && !q ? setup(d) : null;
  // WhatsApp, the booking page and the price form know the business from the first answer on.
  React.useEffect(() => {
    if (!asked) return;
    const lines: [string, string][] = s
      ? deskLines(d, s)
      : [...(unsure ? [] : [["Goal", goalLabel(d)] as [string, string]]), ["Business", d.idea]];
    saveDesk({
      idea: d.idea,
      topic: s
        ? `${NAME[s.place]} company formation: ${s.heard[0] || d.idea}`.slice(0, 120)
        : `Company formation: ${d.idea}`.slice(0, 120),
      lines,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `s` follows from these
  }, [d, asked, unsure]);
  const pickGoal = (goal: Goal) => {
    setUnsure(false);
    setD({ ...d, goal, place: goal === "start" ? "uae" : null });
  };
  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const idea = d.idea.trim();
    if (idea.length < 3) {
      setMiss(true);
      field.current?.focus();
      return;
    }
    const read = readGoal(idea),
      aim = abroad && read?.goal !== "expand"
          ? { goal: "expand" as const, place: read?.place === "uae" ? null : (read?.place ?? null) }
          : read;
    setPast([]);
    setUnsure(!aim);
    setD({ idea, goal: aim?.goal ?? "start", place: aim?.place ?? null, said: {} });
    setAsked(true);
  };
  const say = (k: ChooseId, text: string, key?: string) => {
    setPast([...past, d]);
    setD({ ...d, said: { ...d.said, [k]: { text, key: key ?? readChoice(k, text) } } });
  };
  const back = () => {
    const p = past[past.length - 1];
    if (!p) {
      setAsked(false);
      setD({ ...d, said: {} });
      return;
    }
    setD(p);
    setPast(past.slice(0, -1));
  };
  const reset = () => {
    setAsked(false);
    setAbroad(false);
    setPast([]);
    setD({ ...d, said: {} });
  };
  /** Take the answers along, so the country's own journey goes on where this one stopped. */
  const start = (p: Place) => {
    if (s) {
      const v = s.choices.visa?.key,
        a = v === "yes" ? { visas: 1 } : v === "no" ? { visas: 0 } : {};
      if (p === "uae") saveBrief(briefFrom(readIntent(d.idea, a), a));
      else saveTrip(p, { country: p, replies: tripReplies(s.choices, p) });
    }
    open(p, p === "uae" ? HREF.uae : `${HREF[p]}#start`);
  };
  React.useEffect(() => {
    const f = () => {
      if (location.hash === "#desk") {
        document.getElementById("desk")?.scrollIntoView({ block: "center" });
        field.current?.focus({ preventScroll: true });
      }
    };
    f();
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  const plan = (e: React.MouseEvent) => {
    e.preventDefault();
    reset();
    setAbroad(true);
    document
      .getElementById("desk")
      ?.scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" });
    requestAnimationFrame(() => field.current?.focus({ preventScroll: true }));
  };

  return (
    <>
      <section
        className="wd"
        aria-label="Start or expand your company"
        data-stage={asked ? "step" : "open"}
      >
        <div className="wd-in">
          <Globe on={s?.place ?? null} toward={asked ? null : toward} href={HREF} says={SAYS} onOpen={open} onNear={near} />
          <div className="wd-words">
            <h1>
              Build locally. <span>Expand globally.</span>
            </h1>
            <p>
              Company formation in Dubai and across the UAE, US LLC, UK and Singapore company
              formation. Start here, or take your UAE or GCC company to America, Britain and Asia.
            </p>
          </div>
          {!asked && (
            <form id="desk" className="wd-ask" onSubmit={submit} noValidate>
              <div className="wd-field" data-miss={miss || undefined}>
                <label className="sr-only" htmlFor={id}>
                  Describe your business idea
                </label>
                <textarea
                  ref={field}
                  id={id}
                  rows={1}
                  value={d.idea}
                  maxLength={400}
                  placeholder={
                    abroad ? "What does your company do?" : "Describe your business idea"
                  }
                  aria-invalid={miss || undefined}
                  aria-describedby={miss ? `${id}-m` : undefined}
                  enterKeyHint="go"
                  onChange={(e) => {
                    setMiss(false);
                    setD({ ...d, idea: e.target.value });
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) submit(e);
                  }}
                />
                <button type="submit" className="wd-go">
                  Find my business setup
                  <ArrowRight aria-hidden />
                </button>
              </div>
              {miss && (
                <p className="wd-miss" id={`${id}-m`} role="alert">
                  Write a few words about the business first.
                </p>
              )}
            </form>
          )}
          {!asked && (
            <div className="wd-to">
              {GROUPS.map((g) => (
                <div key={g.title} className="wd-group">
                  <h2 className="sr-only">{g.title}</h2>
                  <ul>
                    {g.places.map((p) => {
                      const o = OFFERS[p];
                      return (
                        <li key={p} data-place={p}>
                          <a
                            href={HREF[p]}
                            draggable={false}
                            onPointerEnter={(e) => {
                              near(p);
                              if (e.pointerType === "mouse") setToward(p);
                            }}
                            onPointerLeave={() => setToward(null)}
                            onFocus={() => {
                              near(p);
                              setToward(p);
                            }}
                            onBlur={() => setToward(null)}
                            onClick={(e) => {
                              if (plain(e)) {
                                e.preventDefault();
                                open(p);
                              }
                            }}
                          >
                            <img src={o.photo} width={264} height={288} alt="" decoding="async" />
                            <strong>
                              <span className="wd-long">{o.name}</span>
                              <span className="wd-short">{NAME[p]}</span>
                            </strong>
                            <b data-text={!/\d/.test(o.price) || undefined}>
                              {o.from && <small>From </small>}
                              {o.price}
                            </b>
                            <em>{o.what}</em>
                            <ArrowRight aria-hidden />
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
              <p className="wd-terms">
                US and UK prices cover the first year. {PRICE.usa.text} is for Wyoming or Delaware.
                Banks make their own decisions.
              </p>
            </div>
          )}
          {asked && (
            <div className="wd-panel" id="desk">
              {unsure && <GoalStep back={reset} pick={pickGoal} />}
              {q && <Question key={q.id} q={q} d={d} back={back} say={say} />}
              {s && <Result d={d} s={s} back={back} reset={reset} start={start} />}
            </div>
          )}
        </div>
      </section>
      <section className="wd-abroad" aria-labelledby={`${id}-a`}>
        <div className="wd-abroad-in">
          <div>
            <h2 id={`${id}-a`}>
              Your company runs in the Gulf. <span>Take it further.</span>
            </h2>
            <a href="#desk" className="wd-btn" onClick={plan}>
              Plan my expansion
              <ArrowRight aria-hidden />
            </a>
          </div>
          <ul>
            {(
              [
                [
                  FileText,
                  "International invoicing",
                  "Bill clients abroad from a US, UK or Singapore company.",
                ],
                [
                  Globe2,
                  "New markets",
                  "Reach American, British and Asian customers through a company in their region.",
                ],
                [
                  Building2,
                  "Professional presence",
                  "A registered company behind your name where your clients are.",
                ],
                [
                  ShoppingBag,
                  "International e-commerce",
                  "Sell to shoppers overseas through a company of your own.",
                ],
              ] as const
            ).map(([I, t, x]) => (
              <li key={t}>
                <I aria-hidden />
                <h3>{t}</h3>
                <p>{x}</p>
              </li>
            ))}
          </ul>
          <p>
            For UAE and GCC companies. Banks and payment companies check every applicant and decide
            for themselves.
          </p>
        </div>
      </section>
    </>
  );
}

function useHeading(k: unknown) {
  const h = React.useRef<HTMLHeadingElement>(null);
  React.useEffect(() => {
    const e = h.current;
    if (!e) return;
    e.focus({ preventScroll: true });
    const top = e.getBoundingClientRect().top;
    if (top < 90 || top > innerHeight * 0.75)
      e.scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" });
  }, [k]);
  return h;
}
/** The first question, only when the sentence leaves the goal open. */
function GoalStep({ back, pick }: { back: () => void; pick: (g: Goal) => void }) {
  const h = useHeading("goal");
  return (
    <div className="wd-step">
      <div className="wd-bar">
        <button type="button" onClick={back} aria-label="Back">
          <ArrowLeft aria-hidden />
        </button>
        <p>First question</p>
      </div>
      <h2 ref={h} tabIndex={-1}>
        What would you like to do?
      </h2>
      <p className="wd-why">Your answer decides which countries we compare.</p>
      <div className="wd-chips" role="group" aria-label="What would you like to do?">
        {GOALS.map((g) => (
          <button key={g.id} type="button" onClick={() => pick(g.id)}>
            {g.label}
          </button>
        ))}
      </div>
    </div>
  );
}
function Question({
  q,
  d,
  back,
  say,
}: {
  q: NonNullable<ReturnType<typeof deskAsks>[0]>;
  d: Desk;
  back: () => void;
  say: (k: ChooseId, text: string, key?: string) => void;
}) {
  const [draft, setDraft] = React.useState(""),
    h = useHeading(q.id),
    id = React.useId(),
    n = Object.keys(d.said).length + 1,
    of = n - 1 + deskAsks(d).length;
  return (
    <div className="wd-step">
      <div className="wd-bar">
        <button type="button" onClick={back} aria-label="Back">
          <ArrowLeft aria-hidden />
        </button>
        <p>{of > 1 ? `Question ${n} of ${of}` : "One question"}</p>
      </div>
      <h2 ref={h} tabIndex={-1}>
        {q.ask}
      </h2>
      <p className="wd-why">{q.why}</p>
      <div className="wd-chips" role="group" aria-label={q.ask}>
        {q.options.map((o) => (
          <button key={o.label} type="button" onClick={() => say(q.id, o.label, o.key)}>
            {o.label}
          </button>
        ))}
      </div>
      <form
        className="wd-own"
        onSubmit={(e) => {
          e.preventDefault();
          const t = draft.trim();
          if (t.length > 1) say(q.id, t);
        }}
      >
        <label className="sr-only" htmlFor={id}>
          {q.ask} In your own words
        </label>
        <input
          id={id}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={300}
          autoComplete="off"
          enterKeyHint="next"
          placeholder={q.field}
          list={q.list ? `${id}-l` : undefined}
        />
        {q.list && (
          <datalist id={`${id}-l`}>
            {q.list.map((x) => (
              <option key={x} value={x} />
            ))}
          </datalist>
        )}
        <button type="submit" disabled={draft.trim().length < 2} aria-label="Continue">
          <ArrowRight aria-hidden />
        </button>
      </form>
    </div>
  );
}
function Result({
  d,
  s,
  back,
  reset,
  start,
}: {
  d: Desk;
  s: ReturnType<typeof setup>;
  back: () => void;
  reset: () => void;
  start: (p: Place) => void;
}) {
  const h = useHeading("setup"),
    Name = PLACE_NAME[s.place],
    lines = deskLines(d, s),
    book = `/book-consultation?mode=online&topic=${encodeURIComponent(`${NAME[s.place]} company formation: ${s.heard[0]}`.slice(0, 120))}&details=${encodeURIComponent(
      lines
        .map(([k, v]) => `${k}: ${v}`)
        .join("\n")
        .slice(0, 1500),
    )}`;
  return (
    <div className="wd-step wd-setup">
      <div className="wd-bar">
        <button type="button" onClick={back} aria-label="Back">
          <ArrowLeft aria-hidden />
        </button>
        <p>Our recommendation</p>
        <button type="button" className="wd-again" onClick={reset}>
          Change answers
        </button>
      </div>
      <h2 ref={h} tabIndex={-1}>
        {d.goal === "expand" ? "Expand to" : "Start in"} <span>{Name}</span>
      </h2>
      <p className="wd-heard">{s.heard.join(" · ")}</p>
      <p className="wd-why">{s.why}</p>
      <p className="wd-cost">
        <b data-text={!/\d/.test(s.price) || undefined}>{s.price}</b>
        <span>{s.priceNote}</span>
      </p>
      {s.checks.length > 0 && (
        <ul className="wd-checks">
          {s.checks.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      )}
      <div className="wd-next">
        <button type="button" className="wd-btn" onClick={() => start(s.place)}>
          Continue in {Name}
          <ArrowRight aria-hidden />
        </button>
        <a href={book} className="wd-btn-2">
          Ask a consultant
        </a>
      </div>
      {s.also && (
        <p className="wd-also">
          {s.also.why}{" "}
          <button type="button" onClick={() => start(s.also!.place)}>
            See {PLACE_NAME[s.also.place]}
          </button>
        </p>
      )}
      <details className="wd-needs">
        <summary>What {Name} asks of you</summary>
        <ul>
          {s.needs.map((n) => (
            <li key={n.t}>
              <Check aria-hidden />
              <div>
                <strong>{n.t}</strong> {n.d}{" "}
                {n.source ? (
                  <a href={SOURCES[n.source].href} target="_blank" rel="noopener noreferrer">
                    Official page
                  </a>
                ) : (
                  <a href={n.href}>{n.label}</a>
                )}
              </div>
            </li>
          ))}
        </ul>
        <p>{s.read}. General guidance, not legal or tax advice.</p>
      </details>
    </div>
  );
}
