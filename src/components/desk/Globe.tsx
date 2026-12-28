// The Earth on the horizon, with its three markers. A still photograph shows from the first paint; on devices that can draw
// it, the same Earth then takes its place in 3D (live.ts) and turns when dragged. The markers are ordinary links laid over it.
import * as React from "react";
import { MoveHorizontal } from "lucide-react";
import earth from "@/assets/desk/earth.webp";
import earthM from "@/assets/desk/earth-m.webp";
import earthS from "@/assets/desk/earth-s.webp";
import type { Place } from "@/lib/choose";

/** Printed by scripts/world-desk/earth.py for the angle of the picture: per cent of it, and a 2048 x 1152 drawing. */
const PINS: { id: Place; x: number; y: number; side: "left" | "right" }[] = [
  { id: "usa", x: 14.91, y: 40.51, side: "right" },
  { id: "uk", x: 50.59, y: 20.82, side: "left" },
  { id: "uae", x: 86.38, y: 46.68, side: "left" },
];
const ROUTES = [
  "M1769 537C1758 520 1727 465 1700 430C1673 396 1642 361 1607 330C1572 298 1533 268 1491 242C1449 216 1403 192 1355 172C1307 153 1256 136 1204 125C1152 114 1098 106 1045 104C992 101 937 103 885 110C833 116 781 128 732 143C684 158 637 177 594 199C551 221 511 248 475 276C439 303 407 335 379 366C350 398 318 450 305 467",
  "M1769 537C1764 529 1750 503 1738 485C1727 468 1714 451 1701 435C1687 418 1672 402 1656 387C1640 371 1622 357 1604 343C1585 330 1565 317 1544 305C1524 293 1502 283 1479 274C1457 264 1433 256 1409 250C1385 243 1360 237 1335 233C1311 229 1285 226 1260 225C1235 223 1209 223 1184 224C1159 224 1134 226 1109 229C1084 232 1048 238 1036 240",
];
/** An ordinary click, which the site may handle itself. Anything else belongs to the browser. */
export const plain = (e: React.MouseEvent) =>
  !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button);

export function Globe({
  on,
  href,
  says,
  onOpen,
  onNear,
}: {
  /** The recommended country. */ on: Place | null;
  href: Record<Place, string>;
  says: Record<Place, string>;
  onOpen: (id: Place) => void;
  onNear: (id: Place) => void;
}) {
  const box = React.useRef<HTMLDivElement>(null),
    canvas = React.useRef<HTMLCanvasElement>(null),
    lines = React.useRef<SVGSVGElement>(null),
    [live, setLive] = React.useState(false),
    [turned, setTurned] = React.useState(false),
    back = React.useRef<() => void>(undefined);
  React.useEffect(() => {
    const el = box.current!,
      all = el.parentElement!,
      net = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
    if (net.connection?.saveData || (net.deviceMemory ?? 8) < 3) return;
    let gone = false,
      end: (() => void) | undefined;
    /** The offers stand outside this element, so the places' movements go to their common parent. */
    const clear = () => {
      for (const p of PINS)
        for (const k of ["x", "y", "show", "at"]) all.style.removeProperty(`--${p.id}-${k}`);
      lines.current?.querySelectorAll("path").forEach((e, i) => e.setAttribute("d", ROUTES[i]));
    };
    const begin = () =>
      import("./live")
        .then((m) =>
          gone || !canvas.current
            ? null
            : m.startEarth(el, canvas.current, {
                move: (spots, routes) => {
                  const k = el.clientWidth / 2048;
                  for (const s of spots) {
                    const set = (n: string, v: string) =>
                      all.style.setProperty(`--${s.place}-${n}`, v);
                    set("x", `${(s.x * k).toFixed(2)}px`);
                    set("y", `${(s.y * k).toFixed(2)}px`);
                    set("show", s.show.toFixed(3));
                    set("at", s.show < 0.5 ? "hidden" : "visible");
                  }
                  lines.current
                    ?.querySelectorAll("path")
                    .forEach((e, i) => e.setAttribute("d", routes[i]));
                },
                ready: () => {
                  if (!gone) setLive(true);
                },
                lost: () => {
                  setLive(false);
                  clear();
                },
                grab: () => setTurned(true),
              }),
        )
        .then((e) => {
          if (!e) return;
          if (gone) e.stop();
          else {
            end = e.stop;
            back.current = e.home;
          }
        })
        .catch(() => {
          /* the still picture stays */
        });
    // After the page itself has loaded, and only when the Earth is on the screen.
    const see = new IntersectionObserver((x) => {
        if (x.some((i) => i.isIntersecting)) {
          see.disconnect();
          void begin();
        }
      }),
      ready = () => see.observe(el);
    if (document.readyState === "complete") ready();
    else addEventListener("load", ready, { once: true });
    return () => {
      gone = true;
      removeEventListener("load", ready);
      see.disconnect();
      end?.();
      clear();
    };
  }, []);
  // A recommendation shows its country from the front view.
  React.useEffect(() => {
    if (on) back.current?.();
  }, [on]);
  return (
    <div ref={box} className="wd-globe" data-live={live || undefined}>
      <img
        src={earthM}
        srcSet={`${earthS} 1000w, ${earthM} 1700w, ${earth} 3000w`}
        sizes="(max-width: 999px) 480px, min(110vw, 2250px)"
        width={3000}
        height={1688}
        alt="The Earth from space, with the United Arab Emirates, the United Kingdom and the United States marked"
        fetchPriority="high"
        decoding="async"
        draggable={false}
      />
      <canvas ref={canvas} aria-hidden />
      <svg ref={lines} viewBox="0 0 2048 1152" aria-hidden>
        {ROUTES.map((d) => (
          <path key={d} d={d} vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      {PINS.map((p) => (
        <a
          key={p.id}
          href={href[p.id]}
          className="wd-pin"
          draggable={false}
          data-place={p.id}
          data-side={p.side}
          data-on={on === p.id || undefined}
          aria-label={says[p.id]}
          style={
            p.side === "right"
              ? { left: `${p.x}%`, top: `${p.y}%` }
              : { right: `${(100 - p.x).toFixed(2)}%`, top: `${p.y}%` }
          }
          onPointerEnter={() => onNear(p.id)}
          onFocus={() => onNear(p.id)}
          onClick={(e) => {
            if (plain(e)) {
              e.preventDefault();
              onOpen(p.id);
            }
          }}
        >
          <i aria-hidden />
          <span>{p.id.toUpperCase()}</span>
        </a>
      ))}
      {live && (
        <p className="wd-hint" data-done={turned || undefined}>
          <MoveHorizontal aria-hidden />
          Drag to turn the Earth
        </p>
      )}
    </div>
  );
}
