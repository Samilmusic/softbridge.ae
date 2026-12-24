import * as React from "react";

/**
 * The owner's own footage of Dubai. It plays once and rests on its last frame, so nothing keeps
 * working in the background while the visitor scrolls. Reduced motion and data saving show the still.
 */
export function Film({ className = "" }: { className?: string }) {
  const ref = React.useRef<HTMLVideoElement>(null);
  React.useEffect(() => {
    const v = ref.current;
    const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!v || saver || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    v.src = matchMedia("(max-width: 760px)").matches ? "/media/dubai-dusk.mp4" : "/media/dubai-road.mp4";
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !v.ended) v.play().catch(() => {}); else v.pause(); });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return (
    <div aria-hidden className={`absolute inset-0 overflow-hidden bg-[var(--night)] ${className}`}>
      <picture>
        <source media="(max-width: 760px)" srcSet="/media/dubai-dusk.webp" />
        <img src="/media/dubai-road.webp" alt="" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" />
      </picture>
      <video ref={ref} muted playsInline preload="none" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(16_22_43/0)_0%,rgb(16_22_43/0.05)_30%,rgb(20_28_70/0.72)_58%,rgb(16_22_43/0.92)_100%)] md:bg-[linear-gradient(90deg,rgb(18_26_66/0.9)_0%,rgb(28_42_112/0.68)_40%,rgb(61_87_200/0)_74%)]" />
    </div>
  );
}
