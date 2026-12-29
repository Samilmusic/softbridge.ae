import { useEffect, useState } from "react";
import { WA_LINK } from "@/lib/site";
import { CompareBar } from "@/components/atlas/compare";

/** Compact sticky actions on phones, shown after the first screen. Desktop keeps these in the header. */
export function FloatingActions() {
  const [show, setShow] = useState(false);
  const [path, setPath] = useState("");
  useEffect(() => {
    setPath(window.location.pathname);
    // The bar steps aside while the visitor is answering questions on a country page, or filling in the form there or on the homepage.
    const busy = () => (window.location.pathname === "/" || window.location.pathname.includes("-company-formation")) && ["start", "quote", "desk"].some((id) => { const b = document.getElementById(id)?.getBoundingClientRect(); return !!b && b.top < window.innerHeight - 120 && b.bottom > 200; });
    const onScroll = () => { setShow(window.scrollY > 700 && !busy()); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  // The finder, booking and compare screens have their own primary action.
  const abroad = /^\/(usa|uk)-company-formation/.test(path), asia = path.startsWith("/singapore-company-formation");
  const quiet = /^\/(calculator|book-consultation|booking|compare|admin|portal|login)/.test(path);
  return (
    <>
      {!quiet && show && (
        <div className="fixed inset-x-0 bottom-0 z-30 bg-white/95 px-4 pb-[calc(0.6rem+env(safe-area-inset-bottom))] pt-2.5 shadow-[0_-10px_30px_-18px_rgb(16_22_43/0.35)] md:hidden">
          <div className="flex items-center gap-2">
            <a href={abroad ? "#start" : asia || path === "/" || path === "/pricing" ? "#quote" : "/book-consultation"} className="sb-btn !min-h-[48px] flex-1">{abroad ? "Start my company" : asia ? "Get my quote" : path === "/" ? "Get my price" : path === "/pricing" ? "Get it in writing" : "Speak to a consultant"}</a>
            <a href={WA_LINK} target="_blank" rel="noopener noreferrer" className="sb-btn-outline !min-h-[48px] !px-5">WhatsApp</a>
          </div>
        </div>
      )}
      {quiet && path.startsWith("/compare") ? null : <CompareBar />}
    </>
  );
}
