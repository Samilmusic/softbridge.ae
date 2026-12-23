import * as React from "react";

/**
 * Plays an entrance once, when the block scrolls into view. The server sends the
 * finished state, so nothing is hidden without JavaScript, for people who prefer
 * reduced motion, or when the block is already on screen.
 */
export function useEntrance<T extends HTMLElement>() {
  const ref = React.useRef<T>(null);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches || el.getBoundingClientRect().top < innerHeight) return;
    el.dataset.enter = "wait";
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      el.dataset.enter = "play"; io.disconnect();
    }, { rootMargin: "0px 0px -12% 0px" });
    io.observe(el);
    return () => { io.disconnect(); delete el.dataset.enter; };
  }, []);
  return ref;
}
