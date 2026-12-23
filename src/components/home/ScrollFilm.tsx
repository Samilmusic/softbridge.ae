// Full-screen film of Dubai that advances as the page scrolls. Real footage, cut into still frames and drawn on a
// canvas, so scrubbing is exact in every browser. The page itself always scrolls normally: nothing is captured.
import * as React from "react";

const FRAMES = 195, INTRO_END = 44;
/** Where each scroll position (in chapters) sits in the film: dawn, then the highway by day, then sunset. */
const KEYS: [number, number][] = [[0, INTRO_END], [0.62, 59], [0.92, 60], [3.6, 149], [3.92, 150], [5.1, 194]];
const frameAt = (u: number) => {
  if (u <= KEYS[0][0]) return KEYS[0][1];
  for (let i = 1; i < KEYS.length; i++) if (u <= KEYS[i][0]) { const [a, fa] = KEYS[i - 1], [b, fb] = KEYS[i]; return fa + ((u - a) / (b - a)) * (fb - fa); }
  return FRAMES - 1;
};
const src = (v: "d" | "m", i: number) => `/film/v1/${v}/${String(i).padStart(3, "0")}.webp`;

/** Coarse to fine: the whole film is watchable after a few frames, then fills in. */
function loadOrder(finest: number) {
  const seen = new Set<number>(), out: number[] = [], add = (i: number) => { if (!seen.has(i)) { seen.add(i); out.push(i); } };
  [0, 59, 60, 149, 150, 194].forEach(add);
  for (let i = 0; i <= INTRO_END; i += Math.max(2, finest)) add(i);
  for (let step = 8; step >= finest; step /= 2) for (let i = 0; i < FRAMES; i += step) add(i);
  return out;
}

export function ScrollFilm({ children }: { children: React.ReactNode }) {
  const chapters = React.Children.toArray(children);
  const root = React.useRef<HTMLElement>(null);
  const canvas = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const el = root.current!, cv = canvas.current!, ctx = cv.getContext("2d", { alpha: false });
    if (!ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const net = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    const slow = !!net?.saveData || /2g|3g/.test(net?.effectiveType ?? "");
    let variant: "d" | "m" = window.innerWidth / window.innerHeight < 0.9 ? "m" : "d";
    let imgs: (HTMLImageElement | undefined)[] = [], gen = 0, raf = 0, shown = 0, drawn = -1, introAt = 0, dead = false, engaged = window.scrollY > 0, waiting: (() => void)[] = [];
    const blocks = [...el.querySelectorAll<HTMLElement>("[data-chapter]")], inner = blocks.map((b) => b.querySelector<HTMLElement>("[data-chapter-body]")!);

    const load = () => {
      waiting = []; const g = ++gen, q = loadOrder(still || slow ? 8 : 1), coarse = loadOrder(8).length; let taken = 0; imgs = [];
      const next = () => {
        // The full-detail film is fetched only once the visitor starts scrolling.
        if (taken >= coarse && !engaged) { waiting.push(next); return; }
        taken++; const i = q.shift(); if (i === undefined || g !== gen || dead) return;
        const im = new Image(); im.decoding = "async"; im.src = src(variant, i);
        im.decode().then(() => { if (g === gen) { imgs[i] = im; drawn = -1; kick(); } }).catch(() => {}).finally(next);
      };
      for (let k = 0; k < 6; k++) next();
    };
    const near = (f: number, dir: 1 | -1) => { for (let i = dir < 0 ? Math.floor(f) : Math.ceil(f); i >= 0 && i < FRAMES; i += dir) if (imgs[i]) return i; return -1; };
    const paint = (i: number, alpha: number) => {
      const im = imgs[i]!, s = Math.max(cv.width / im.naturalWidth, cv.height / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
      ctx.globalAlpha = alpha; ctx.drawImage(im, (cv.width - w) / 2, (cv.height - h) / 2, w, h); ctx.globalAlpha = 1;
    };
    const draw = (f: number) => {
      const a = near(f, -1), b = near(f, 1); if (a < 0 && b < 0) return;
      const one = a < 0 ? b : b < 0 ? a : b - a > 2 ? (f - a < b - f ? a : b) : -1;
      // Dissolve between clips and through the time-lapse; elsewhere the camera moves, so show one sharp frame.
      const mix = one < 0 && (b <= 60 || (a <= 149 && b >= 150));
      if (one >= 0) paint(one, 1); else if (!mix) paint(f - a < b - f ? a : b, 1); else { paint(a, 1); if (b !== a) paint(b, (f - a) / (b - a)); }
      cv.style.opacity = "1";
    };
    const position = () => {
      const vh = window.innerHeight, tops = blocks.map((b) => b.getBoundingClientRect());
      let u = 0;
      tops.forEach((r, i) => { if (r.top <= 0) u = i + Math.min(1, -r.top / r.height); });
      // Each chapter holds still, then clears before the next one arrives.
      tops.forEach((r, i) => {
        const into = i === 0 ? 1 : Math.min(1, Math.max(0, (vh * 0.5 - r.top) / (vh * 0.4))), out = i === tops.length - 1 ? 1 : Math.min(1, Math.max(0, (r.bottom - vh * 0.8) / (vh * 0.2)));
        inner[i].style.opacity = String(Math.min(into, out)); inner[i].style.visibility = Math.min(into, out) < 0.02 ? "hidden" : "visible";
      });
      return u;
    };
    const tick = (now: number) => {
      raf = 0;
      const r = el.getBoundingClientRect(); if (r.bottom < 0) return;
      const u = position();
      let target = frameAt(u), playing = false;
      if (still) target = [0, 80, 110, 140, 160, 190][Math.min(5, Math.round(u))];
      else if (u < 0.01) {
        const ready = imgs[8] && imgs[16] && imgs[24] && imgs[INTRO_END - (INTRO_END % 8)];
        if (ready && !introAt) introAt = now;
        const p = introAt ? Math.min(1, (now - introAt) / 6500) : 0; target = p * INTRO_END; playing = !!introAt && p < 1;
      } else introAt = introAt || now - 6500;
      shown = still ? target : Math.abs(target - shown) < 0.02 ? target : shown + (target - shown) * (playing ? 1 : 0.14);
      if (shown !== drawn) { draw(shown); drawn = shown; }
      if (playing || shown !== target) kick();
    };
    function kick() { if (!raf && !dead) raf = requestAnimationFrame(tick); }
    const size = () => {
      const k = Math.min(window.devicePixelRatio || 1, 1.5), w = Math.round(cv.clientWidth * k), h = Math.round(cv.clientHeight * k);
      const v = window.innerWidth / window.innerHeight < 0.9 ? "m" : "d"; if (v !== variant) { variant = v; load(); }
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; drawn = -1; }
      kick();
    };
    const onScroll = () => { if (!engaged && window.scrollY > 4) { engaged = true; waiting.splice(0).forEach((f) => f()); } kick(); };
    size(); load();
    window.addEventListener("scroll", onScroll, { passive: true }); window.addEventListener("resize", size);
    return () => { dead = true; gen++; cancelAnimationFrame(raf); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", size); };
  }, []);

  return (
    <section ref={root} id="film" className="sb-film relative bg-[oklch(0.2_0.06_300)] text-white" aria-label="Setting up a company in Dubai">
      <div className="sticky top-0 h-[100lvh] overflow-hidden" aria-hidden>
        <picture>
          <source media="(max-aspect-ratio: 9/10)" srcSet={src("m", 0)} />
          <img src={src("d", 0)} alt="" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" />
        </picture>
        <canvas ref={canvas} className="absolute inset-0 h-full w-full opacity-0" />
        <div className="sb-film-scrim absolute inset-0" />
      </div>
      <div className="relative -mt-[100lvh]">
        {chapters.map((c, i) => (
          <div key={i} data-chapter className={i === chapters.length - 1 ? "h-[125svh]" : "h-[145svh]"}>
            <div className="sticky top-0 flex h-[100svh] items-end pb-9 pt-[72px] lg:items-center lg:pb-0 lg:pt-0">
              <div data-chapter-body className="sb-container w-full"><div className="max-w-[620px]">{c}</div></div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
