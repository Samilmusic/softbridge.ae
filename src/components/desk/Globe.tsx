// The Earth on the horizon, with its four markers. A still photograph shows from the first paint; on devices that can draw it,
// the same Earth then takes its place in 3D (live.ts) and turns when dragged. Singapore's marker comes into view when the
// Earth turns east. The markers are ordinary links laid over it.
import * as React from "react";
import { MoveHorizontal } from "lucide-react";
import earth from "@/assets/desk/earth.webp";
import earthM from "@/assets/desk/earth-m.webp";
import earthS from "@/assets/desk/earth-s.webp";
import type { Place } from "@/lib/choose";

/** Printed by scripts/world-desk/earth.py for the angle of the picture: per cent of it, and a 2048 x 1152 drawing. */
const PINS: { id: Place; x: number; y: number; side: "left" | "right" }[] = [
  { id: "usa", x: 13.63, y: 41.72, side: "right" },
  { id: "uk", x: 50.82, y: 21.22, side: "left" },
  { id: "uae", x: 86.7, y: 46.89, side: "left" },
  { id: "singapore", x: 89.7, y: 76.44, side: "left" },
];
const ROUTES = [
  "M1775 540C1764 521 1732 463 1705 426C1677 389 1644 353 1608 320C1572 286 1532 254 1488 227C1444 199 1396 174 1346 153C1297 133 1243 116 1190 104C1136 93 1080 86 1025 84C970 82 914 85 860 92C807 100 753 113 704 129C655 146 607 167 564 191C520 216 480 244 444 275C409 305 377 339 349 373C322 407 291 463 279 481",
  "M1775 540C1771 531 1757 505 1745 488C1734 471 1722 453 1708 437C1694 421 1680 405 1664 389C1647 374 1630 359 1612 346C1593 332 1573 319 1552 308C1532 296 1510 286 1487 277C1464 267 1441 259 1417 253C1393 246 1368 241 1343 237C1318 233 1292 230 1267 228C1241 227 1215 227 1190 227C1165 228 1139 230 1114 233C1090 236 1053 243 1041 244",
  "M1775.7 540.2C1805.8 545.2 1834.4 551.6 1860.9 559.5C1885.2 569 1906.7 580 1925.3 592.7C1940.7 607 1952.6 622.8 1961 640.1C1965.7 658.7 1966.7 678.5 1964 699.3C1957.9 720.9 1948.4 743.2 1935.9 765.9L1928.5 777.4",
];
const PIN_NAME: Record<Place, string> = { usa: "USA", uk: "UK", uae: "UAE", singapore: "Singapore" };
/** An ordinary click, which the site may handle itself. Anything else belongs to the browser. */
export const plain = (e: React.MouseEvent) =>
  !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button);

export function Globe({
  on,
  toward,
  href,
  says,
  onOpen,
  onNear,
}: {
  /** The recommended country. */ on: Place | null;
  /** The country whose offer the visitor is looking at. */ toward: Place | null;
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
    look = React.useRef<(at: Place | null) => void>(undefined);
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
            look.current = e.look;
            if (seen.current) e.look(seen.current);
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
  // A recommendation, or an offer the visitor points at, shows its country.
  const at = on ?? toward,
    seen = React.useRef(at);
  React.useEffect(() => {
    if (seen.current === at && !at) return;
    seen.current = at;
    look.current?.(at);
  }, [at]);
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
          <span>{PIN_NAME[p.id]}</span>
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
