// The Business Atlas behind the homepage opening: the same map, places and actions as /atlas, in evening light.
// The page marks the space it leaves for the map with .hm-safe (styles.css); the still and both maps fit the seven emirates inside it.
// A still of the same view (scripts/atlas/evening_stills.cjs) is shown first, so the page reads at once; the live map takes over when the browser is idle.
import * as React from "react";
import type { SafeRect } from "@/components/atlas/fit";
import type { AtlasViewProps } from "@/components/atlas/types";

const Atlas3D = React.lazy(() => import("@/components/atlas/Atlas3D"));
const Atlas2D = React.lazy(() => import("@/components/atlas/Atlas2D"));

function webglOk() {
  try { const c = document.createElement("canvas"); return !!c.getContext("webgl2"); } catch { return false; }
}

type Props = Pick<AtlasViewProps, "emirate" | "selectedKey" | "highlight" | "onSelectEmirate" | "onSelectPlace"> & { glassRoot: React.RefObject<HTMLElement | null> };

export function HomeMap({ glassRoot, ...view }: Props) {
  const [mode, setMode] = React.useState<"still" | "3d" | "2d">("still");
  const [ready, setReady] = React.useState(false);
  const [safe, setSafe] = React.useState<SafeRect | null>(null);
  const box = React.useRef<HTMLDivElement>(null), room = React.useRef<HTMLDivElement>(null);
  const wanted = view.emirate !== null;

  React.useEffect(() => {
    const measure = () => {
      const b = box.current?.getBoundingClientRect(), r = room.current?.getBoundingClientRect();
      if (!b || !r || r.width < 40 || r.height < 40) return;
      const n = { x: Math.round(r.left - b.left), y: Math.round(r.top - b.top), w: Math.round(r.width), h: Math.round(r.height) };
      setSafe((o) => (o && o.x === n.x && o.y === n.y && o.w === n.w && o.h === n.h ? o : n));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(box.current!); ro.observe(room.current!);
    return () => ro.disconnect();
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
  const shared = safe && { ...view, safe, dusk: true, glassRoot };
  return (
    <div className="hm-ground">
      <div ref={room} className="hm-safe">
        <picture>
          <source media="(max-width: 1023px)" srcSet="/media/atlas-evening-tall.webp" />
          <img src="/media/atlas-evening.webp" alt="" width={2000} height={1400} fetchPriority="high" className="hm-still" />
        </picture>
      </div>
      <div ref={box} className="hm-map" data-live={ready || undefined}>
        {mode !== "still" && shared && (
          <React.Suspense fallback={null}>
            <div className="hm-live">
              {mode === "3d"
                ? <Atlas3D {...shared} onReady={() => setReady(true)} onFail={() => { setReady(false); setMode("2d"); }} />
                : <Atlas2D {...shared} onReady={() => setReady(true)} />}
            </div>
          </React.Suspense>
        )}
      </div>
    </div>
  );
}
