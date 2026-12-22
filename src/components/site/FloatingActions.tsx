import { useEffect, useState } from "react";
import { WA_LINK } from "@/lib/site";
import { CompareBar } from "@/components/atlas/compare";

/** Compact sticky actions on phones, shown after the first screen. Desktop keeps these in the header. */
export function FloatingActions() {
  const [show, setShow] = useState(false);
  const [path, setPath] = useState("");
  useEffect(() => {
    setPath(window.location.pathname);
    const onScroll = () => setShow(window.scrollY > 520);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  // The finder, booking and compare screens have their own primary action.
  const quiet = /^\/(calculator|book-consultation|booking|compare|admin|portal|login)/.test(path);
  return (
    <>
      {!quiet && show && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-[rgb(252_250_244/0.96)] px-4 pb-[calc(0.6rem+env(safe-area-inset-bottom))] pt-2.5 backdrop-blur md:hidden">
          <div className="flex items-center gap-2">
            <a href="/calculator" className="sb-btn !min-h-[46px] flex-1">Find my setup</a>
            <a href={WA_LINK} target="_blank" rel="noopener noreferrer" className="sb-btn-outline !min-h-[46px] !px-4">WhatsApp</a>
          </div>
        </div>
      )}
      {quiet && path.startsWith("/compare") ? null : <CompareBar />}
    </>
  );
}
