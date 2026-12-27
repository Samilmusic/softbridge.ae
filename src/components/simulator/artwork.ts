// A first logo for the company being imagined, drawn from its name and its kind of business.
// The same drawing is used on the page, in the saved picture and as raised letters on the 3D model.
import type { Family } from "@/lib/simulator";
import type { Brand } from "@/lib/brief";

export const LOGO_STYLES = ["Symbol", "Initials", "Letters"] as const;
export const LOGO_COLORS = [["White", "#FFFFFF"], ["Violet", "#B3A2FF"], ["Rose", "#FFB9C4"], ["Green", "#A5E8C8"]] as const;
const SANS = '"Host Grotesk", system-ui, sans-serif', SERIF = 'Didot, "Bodoni 72", Baskerville, Georgia, serif';

type Ctx = CanvasRenderingContext2D;
const blob = (c: Ctx, f: () => void) => { c.beginPath(); f(); };
/** One symbol per interior, in a box of 100 by 100. */
const SYMBOL: Record<Family, (c: Ctx) => void> = {
  restaurant: (c) => { blob(c, () => { c.arc(50, 70, 40, Math.PI, 0); c.closePath(); }); c.fill(); blob(c, () => c.arc(50, 21, 7, 0, 7)); c.fill(); blob(c, () => c.roundRect(4, 78, 92, 10, 5)); c.fill(); },
  salon: (c) => { for (let k = 0; k < 6; k++) { c.save(); c.translate(50, 50); c.rotate((k * Math.PI) / 3); blob(c, () => c.ellipse(0, -28, 12, 21, 0, 0, 7)); c.fill(); c.restore(); } },
  office: (c) => { blob(c, () => c.roundRect(8, 8, 56, 56, 16)); c.fill(); c.save(); c.globalCompositeOperation = "destination-out"; blob(c, () => c.roundRect(31, 31, 66, 66, 20)); c.fill(); c.restore(); c.lineWidth = 10; blob(c, () => c.roundRect(41, 41, 48, 48, 13)); c.stroke(); },
  logistics: (c) => { c.lineWidth = 9; c.lineJoin = "round"; blob(c, () => { c.moveTo(50, 7); c.lineTo(89, 28); c.lineTo(89, 72); c.lineTo(50, 93); c.lineTo(11, 72); c.lineTo(11, 28); c.closePath(); c.moveTo(11, 28); c.lineTo(50, 50); c.lineTo(89, 28); c.moveTo(50, 50); c.lineTo(50, 93); }); c.stroke(); },
  shop: (c) => { blob(c, () => c.roundRect(12, 34, 76, 60, 13)); c.fill(); c.lineWidth = 9; blob(c, () => { c.moveTo(32, 38); c.lineTo(32, 28); c.arc(50, 28, 18, Math.PI, 0); c.lineTo(68, 38); }); c.stroke(); },
};
/** Up to two letters, whole characters of any alphabet. */
/** Two letters, or one where the script joins them (Arabic), without the Arabic article. */
export function initials(name: string) { const joined = /[\u0600-\u06ff]/.test(name), w = name.trim().split(/[\s&+.,-]+/).filter(Boolean).slice(0, joined ? 1 : undefined).map((x) => x.replace(/^\u0627\u0644(?=..)/, "")), at = (s = "") => [...s][0] ?? ""; return (at(w[0]) + (w.length > 1 ? at(w[w.length - 1]) : "")).toLocaleUpperCase(); }

/** Loads the letters before they are drawn for the first time. */
export const logoFonts = () => (document.fonts ? Promise.all(["500", "700"].map((w) => document.fonts.load(`${w} 100px "Host Grotesk"`))).catch(() => []) : Promise.resolve([]));

/** The logo on a clear ground, cut to its own size. `h` is the height of the picture in pixels. */
export function drawLogo({ name, style, color }: Brand, family: Family, h: number, ink: string = LOGO_COLORS[color]?.[1] ?? "#FFFFFF"): HTMLCanvasElement {
  const el = document.createElement("canvas"), c = el.getContext("2d")!, text = name.trim() || " ", latin = !/[^\s!-\u024f]/.test(text), pad = h * 0.08, box = h - pad * 2;
  const font = style === 1 ? `600 ${box * 0.66}px ${SERIF}` : style === 2 ? `700 ${box * 0.74}px ${SANS}` : `500 ${box * 0.7}px ${SANS}`;
  const type = () => { c.font = font; c.textBaseline = "alphabetic"; if (latin && "letterSpacing" in c) c.letterSpacing = `${(style === 1 ? 0.01 : -0.045) * box * 0.7}px`; };
  type(); const m = c.measureText(text), mark = style === 2 ? 0 : box, gap = mark ? box * 0.26 : 0;
  el.width = Math.ceil(pad * 2 + mark + gap + m.width + box * 0.04); el.height = Math.round(h); type();
  c.fillStyle = c.strokeStyle = ink; c.lineCap = "round";
  if (mark) {
    c.save(); c.translate(pad, pad); c.scale(box / 100, box / 100);
    if (style === 0) SYMBOL[family](c);
    else { blob(c, () => c.arc(50, 50, 48, 0, 7)); c.fill(); c.globalCompositeOperation = "destination-out"; const t = initials(name); if ("letterSpacing" in c) c.letterSpacing = "0px"; c.font = `400 ${[...t].length > 1 ? 45 : 58}px ${SERIF}`; c.textAlign = "center"; const q = c.measureText(t); c.fillText(t, 50, 50 + (q.actualBoundingBoxAscent - q.actualBoundingBoxDescent) / 2); }
    c.restore(); type();
  }
  // Centred on the height of a capital, so names with and without tails stand on the same line.
  const cap = c.measureText(latin ? "H" : text), y = h / 2 + (cap.actualBoundingBoxAscent - (latin ? 0 : cap.actualBoundingBoxDescent)) / 2 - (style === 2 ? box * 0.06 : 0);
  c.textAlign = "left"; c.direction = "ltr"; c.fillText(text, pad + mark + gap, y);
  if (style === 2) { blob(c, () => c.roundRect(pad, h - pad - box * 0.09, m.width, box * 0.075, box * 0.04)); c.fill(); }
  return el;
}
