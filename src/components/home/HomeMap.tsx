// The Business Atlas behind the homepage opening: the same map, places and actions as /atlas, in evening light.
// A still of the same view (scripts/atlas/evening_stills.cjs) is shown first, so the page reads at once; the live map takes over when the browser is idle.
import * as React from "react";
import type { AtlasViewProps } from "@/components/atlas/types";

const Atlas3D = React.lazy(() => import("@/components/atlas/Atlas3D"));
const Atlas2D = React.lazy(() => import("@/components/atlas/Atlas2D"));

/** How the country is framed: beside the words on wide screens, below them on phones. */
const FRAME = {
  wide: { overview: { center: [54.62, 24.55] as [number, number], span: 4.3, tilt: 36, bearing: -10 }, focus: { x: 0.6, y: 0.56 } },
  tall: { overview: { center: [55.05, 24.72] as [number, number], span: 2.55, tilt: 47, bearing: -34 } },
};
/** Phones differ in height but the words above the map do not, so the map is placed by distance from the top. */
const TALL_CENTRE = { country: 632, emirate: 545 };
const at = (px: number, height: number) => Math.min(1.1, px / Math.max(480, height));

function webglOk() {
  try { const c = document.createElement("canvas"); return !!c.getContext("webgl2"); } catch { return false; }
}

type Props = Pick<AtlasViewProps, "emirate" | "selectedKey" | "highlight" | "onSelectEmirate" | "onSelectPlace"> & { glassRoot: React.RefObject<HTMLElement | null>; panelOpen: boolean };

export function HomeMap({ glassRoot, panelOpen, ...view }: Props) {
  const [mode, setMode] = React.useState<"still" | "3d" | "2d">("still");
  const [ready, setReady] = React.useState(false);
  const [wide, setWide] = React.useState(true);
  const [size, setSize] = React.useState({ box: 760, screen: 760 });
  const box = React.useRef<HTMLDivElement>(null);
  const wanted = view.emirate !== null;

  React.useEffect(() => {
    const mq = matchMedia("(min-width: 1024px)"), on = () => setWide(mq.matches);
    on(); mq.addEventListener("change", on);
    const ro = new ResizeObserver(([e]) => setSize({ box: e.contentRect.height, screen: Math.max(700, innerHeight) }));
    if (box.current) ro.observe(box.current);
    return () => { mq.removeEventListener("change", on); ro.disconnect(); };
  }, []);
  React.useEffect(() => {
    if (mode !== "still") return;
    const start = () => setMode(webglOk() ? "3d" : "2d");
    if (wanted) { start(); return; }
    let idle = 0, timer = 0;
    const later = () => { if (typeof requestIdleCallback === "function") idle = requestIdleCallback(start, { timeout: 2500 }); else timer = window.setTimeout(start, 600); };
    if (document.readyState === "complete") later(); else window.addEventListener("load", later, { once: true });
    return () => { window.removeEventListener("load", later); if (idle) cancelIdleCallback(idle); clearTimeout(timer); };
  }, [mode, wanted]);
  // Tells the glass elements whether the map refracts them, or whether they need the plain CSS version.
  React.useEffect(() => {
    const el = glassRoot.current;
    if (!el) return;
    if (ready && mode === "3d") el.dataset.optical = ""; else delete el.dataset.optical;
  }, [ready, mode, glassRoot]);

  const frame = wide ? FRAME.wide : FRAME.tall;
  // With a place or an emirate open, its panel takes the right side on wide screens.
  // On wide screens the map grows with a long answer; the country keeps its place on the first screen.
  const down = (y: number) => (y * size.screen) / size.box;
  const focus = wide ? (view.emirate ? { x: panelOpen ? 0.58 : 0.7, y: down(0.5) } : { x: FRAME.wide.focus.x, y: down(FRAME.wide.focus.y) }) : { x: 0.5, y: at(view.emirate ? TALL_CENTRE.emirate : TALL_CENTRE.country, size.box) };
  const shared = { ...view, focus };
  return (
    <div ref={box} className="hm-map" data-live={ready || undefined}>
      <picture>
        <source media="(max-width: 1023px)" srcSet="/media/atlas-evening-tall.webp" />
        <img src="/media/atlas-evening.webp" alt="" fetchPriority="high" className="hm-still" />
      </picture>
      {mode !== "still" && (
        <React.Suspense fallback={null}>
          <div className="hm-live">
            {mode === "3d"
              ? <Atlas3D {...shared} dusk overview={frame.overview} glassRoot={glassRoot} onReady={() => setReady(true)} onFail={() => { setReady(false); setMode("2d"); }} />
              : <div className="hm-flat"><Atlas2D {...shared} onReady={() => setReady(true)} /></div>}
          </div>
        </React.Suspense>
      )}
    </div>
  );
}
