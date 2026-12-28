// The chosen window opens until its view fills the screen, and the country page appears behind it. The picture lies on
// <body>, outside React, so it stays in place while one page is exchanged for the other.
const RATIO = 1.5, CROP = 0.72, HOLD = 1800;
/** Where the window's upright crop has its centre in the full photograph. Same numbers as in docs/photo-sources.md. */
export const VIEW = { uae: { img: "launch-ae", x: 0.47 }, usa: { img: "launch-us", x: 0.502 }, uk: { img: "launch-uk", x: 0.612 } } as const;
export type ViewId = keyof typeof VIEW;
const BASE = import.meta.env.BASE_URL;
export const view = (id: ViewId, size: "" | "-s" | "-wide" = "") => `${BASE}media/global/${VIEW[id].img}${size}.webp`;
const loaded = new Set<string>();
/** Fetch the full view as soon as a visitor shows interest in a window. */
export function warm(id: ViewId) { const u = view(id, "-wide"); if (loaded.has(u)) return; loaded.add(u); new Image().src = u; }

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
let busy = false;

export async function expand(id: ViewId, glass: HTMLElement | null, go: () => Promise<unknown> | void) {
  if (busy) return;
  if (!glass || calm() || !glass.animate) { await go(); return; }
  busy = true; warm(id);
  const b = glass.getBoundingClientRect(), W = innerWidth, H = innerHeight, cx = VIEW[id].x;
  // The photograph at the size it has behind the glass, and at the size that covers the screen.
  const h0 = Math.max(b.height, b.width / CROP), w0 = h0 * RATIO, x0 = b.left + b.width / 2 - cx * w0, y0 = b.top;
  const h1 = Math.max(H, W / RATIO), w1 = h1 * RATIO, x1 = Math.min(0, Math.max(W - w1, W / 2 - cx * w1)), y1 = Math.min(0, (H - h1) * 0.35);
  const veil = document.createElement("div"), photo = document.createElement("div"), crop = new Image(), full = new Image();
  veil.setAttribute("aria-hidden", "true"); veil.className = "lp-veil";
  veil.style.cssText = "position:fixed;inset:0;z-index:70;overflow:hidden;will-change:clip-path";
  photo.style.cssText = `position:absolute;left:0;top:0;width:${w1}px;height:${h1}px;transform-origin:0 0;will-change:transform`;
  crop.src = glass.querySelector("img")?.currentSrc || view(id); crop.style.cssText = `position:absolute;top:0;left:${(cx - CROP / RATIO / 2) * 100}%;width:${(CROP / RATIO) * 100}%;max-width:none;height:100%`;
  full.src = view(id, "-wide"); full.style.cssText = "position:absolute;inset:0;width:100%;max-width:none;height:100%;opacity:0;transition:opacity .25s";
  full.decode().then(() => { full.style.opacity = "1"; }, () => {});
  photo.append(crop, full); veil.append(photo); document.body.append(veil);
  const opt: KeyframeAnimationOptions = { duration: 820, easing: "cubic-bezier(0.62, 0.02, 0.16, 1)", fill: "both" };
  const open = veil.animate([{ clipPath: `inset(${b.top}px ${W - b.right}px ${H - b.bottom}px ${b.left}px round 6px)` }, { clipPath: "inset(0px 0px 0px 0px round 0px)" }], opt);
  photo.animate([{ transform: `translate(${x0}px, ${y0}px) scale(${h0 / h1})` }, { transform: `translate(${x1}px, ${y1}px) scale(1)` }], opt);
  try {
    await Promise.race([open.finished, wait(1200)]);
    await Promise.race([Promise.resolve(go()), wait(6000)]);
    // The country page is there; its own first picture should be too before the view gives way.
    await wait(60);
    const first = document.querySelector<HTMLImageElement>("main img");
    if (first && !first.complete) await Promise.race([new Promise((r) => { first.addEventListener("load", r, { once: true }); first.addEventListener("error", r, { once: true }); }), wait(HOLD)]);
    await Promise.race([veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 620, easing: "ease-in-out", fill: "both" }).finished, wait(900)]);
  } finally { veil.remove(); busy = false; }
}
