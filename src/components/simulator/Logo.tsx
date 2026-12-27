// The logo on the page itself, drawn again once the letters of the website have loaded.
import * as React from "react";
import type { Family } from "@/lib/simulator";
import type { Brand } from "@/lib/brief";
import { drawLogo, logoFonts } from "./artwork";

export function Logo({ brand, family }: { brand: Brand; family: Family }) {
  const ref = React.useRef<HTMLCanvasElement>(null), { name, style, color } = brand;
  React.useEffect(() => { let on = true; const paint = () => { const el = ref.current, l = drawLogo({ name, style, color }, family, 128); if (!on || !el) return; el.width = l.width; el.height = l.height; el.getContext("2d")!.drawImage(l, 0, 0); }; paint(); logoFonts().then(paint); return () => { on = false; }; }, [name, style, color, family]);
  return <canvas ref={ref} role="img" aria-label={`Logo of ${name}`} />;
}
