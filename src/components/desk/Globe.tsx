// The crystal Earth with its three markers. The ball is a studio render made from real coastlines (scripts/world-desk);
// the markers are ordinary links laid over it, so they work on every device from the first paint.
import * as React from "react";
import type { Place } from "@/lib/choose";

const BASE = import.meta.env.BASE_URL;
/** Printed by scripts/world-desk/project.py for the angle of the render: per cent of the picture, and a 2600 x 2480 drawing. */
const PINS: { id: Place; x: number; y: number; side: "left" | "right" }[] = [
  { id: "usa", x: 20.64, y: 33.23, side: "right" },
  { id: "uk", x: 53.49, y: 34.31, side: "left" },
  { id: "uae", x: 83.24, y: 43.91, side: "left" },
];
const ROUTES = [
  "M2164 1088C2155 1076 2132 1040 2109 1015C2085 991 2057 965 2023 941C1988 916 1949 891 1904 868C1860 845 1810 823 1756 803C1703 782 1644 764 1585 748C1525 732 1461 719 1399 708C1336 698 1271 691 1209 687C1147 683 1085 682 1028 684C970 686 914 691 864 699C813 706 766 717 725 729C684 742 647 756 616 772C584 788 549 815 536 824",
  "M2164 1088C2160 1083 2152 1068 2143 1058C2135 1048 2125 1037 2114 1027C2103 1017 2090 1006 2075 996C2060 986 2043 976 2025 966C2007 957 1987 948 1965 939C1943 930 1920 922 1895 914C1871 906 1845 899 1818 893C1791 887 1763 881 1735 876C1706 871 1677 867 1648 864C1619 860 1590 857 1561 855C1532 853 1502 852 1474 851C1446 850 1404 851 1390 850",
];
/** An ordinary click, which the site may handle itself. Anything else belongs to the browser. */
export const plain = (e: React.MouseEvent) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button);

export function Globe({ on, href, says, onOpen, onNear }: { /** The recommended country. */ on: Place | null; href: Record<Place, string>; says: Record<Place, string>; onOpen: (id: Place) => void; onNear: (id: Place) => void }) {
  return (
    <div className="wd-globe">
      <img src={`${BASE}media/desk/globe.webp`} srcSet={`${BASE}media/desk/globe-s.webp 760w, ${BASE}media/desk/globe.webp 1300w`} sizes="(max-width: 999px) 480px, 64vw" width={1300} height={1240} alt="A crystal globe with the United Arab Emirates, the United Kingdom and the United States marked" fetchPriority="high" decoding="async" draggable={false} />
      <svg viewBox="0 0 2600 2480" aria-hidden>{ROUTES.map((d) => <path key={d} d={d} vectorEffect="non-scaling-stroke" />)}</svg>
      {PINS.map((p) => (
        <a key={p.id} href={href[p.id]} className="wd-pin" data-side={p.side} data-on={on === p.id || undefined} aria-label={says[p.id]} style={p.side === "right" ? { left: `${p.x}%`, top: `${p.y}%` } : { right: `${(100 - p.x).toFixed(2)}%`, top: `${p.y}%` }}
          onPointerEnter={() => onNear(p.id)} onFocus={() => onNear(p.id)} onClick={(e) => { if (plain(e)) { e.preventDefault(); onOpen(p.id); } }}><i aria-hidden /><span>{p.id.toUpperCase()}</span></a>
      ))}
    </div>
  );
}
