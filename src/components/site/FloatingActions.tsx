import { useEffect, useState } from "react";
import { WA_LINK } from "@/lib/site";
import { CompareBar } from "@/components/atlas/compare";

/** Compact sticky actions on phones, shown after the first screen. Desktop keeps these in the header. */
export function FloatingActions() {
  const [show, setShow] = useState(false);
  const [path, setPath] = useState("");
  useEffect(() => {
    setPath(window.location.pathname);
    const onScroll = () => { setShow(window.scrollY > 700); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  // The finder, booking and compare screens have their own primary action.
  const quiet = /^\/(calculator|book-consultation|booking|compare|admin|portal|login)/.test(path);
  return (
    <>
      {!quiet && show && (
        <div className="fixed inset-x-0 bottom-0 z-30 bg-white/90 px-4 pb-[calc(0.6rem+env(safe-area-inset-bottom))] pt-2.5 shadow-[0_-10px_30px_-18px_rgb(16_22_43/0.35)] backdrop-blur-xl md:hidden">
          <div className="flex items-center gap-2">
            <a href={path === "/" ? "/pricing#estimate" : path === "/pricing" ? "#quote" : "/book-consultation"} className="sb-btn !min-h-[48px] flex-1">{path === "/" ? "See my price" : path === "/pricing" ? "Get it in writing" : "Speak to a consultant"}</a>
            <a href={WA_LINK} target="_blank" rel="noopener noreferrer" className="sb-btn-outline !min-h-[48px] !px-5">WhatsApp</a>
          </div>
        </div>
      )}
      {quiet && path.startsWith("/compare") ? null : <CompareBar />}
    </>
  );
}
