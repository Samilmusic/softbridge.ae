import { Monogram } from "./ui";

/**
 * Logos from each authority's own website (December 2026), shown at the owner's request to
 * identify the free zone. The marks belong to the authorities. To take one down, delete its
 * line and its file in public/logos/zones: a monogram appears instead.
 * [width, height, 1 when the official file is white and needs a dark tile]
 */
const LOGOS: Record<string, number[]> = {
  "ifza": [480, 115],
  "ajman-free-zone": [480, 99],
  "spc-free-zone": [480, 168],
  "meydan-free-zone": [244, 88],
  "dmcc": [480, 140, 1],
  "rakez": [132, 170],
  "jafza": [260, 170],
  "dafz": [468, 170],
  "dubai-south": [191, 170],
  "dubai-silicon-oasis": [103, 56, 1],
  "dwtc-free-zone": [480, 125, 1],
  "dubai-commercity": [480, 86],
  "dubai-internet-city": [225, 31],
  "dubai-media-city": [480, 73],
  "dubai-knowledge-park": [480, 57],
  "dubai-design-district": [473, 170],
  "dubai-science-park": [480, 68],
  "dubai-production-city": [480, 60],
  "dubai-studio-city": [480, 69],
  "dubai-international-academic-city": [350, 170],
  "dubai-healthcare-city": [480, 118, 1],
  "dubai-humanitarian": [343, 104],
  "expo-city-dubai": [262, 124],
  "kezad": [254, 58],
  "masdar-city-free-zone": [480, 156],
  "shams-sharjah-media-city": [398, 170, 1],
  "hamriyah-free-zone": [299, 170],
  "srtip": [480, 130],
  "sharjah-healthcare-city": [480, 110],
  "ajman-nuventures-centre-free-zone": [479, 170],
  "innovation-city-rak": [480, 100, 1],
};
export const ZONES_WITH_LOGO = Object.keys(LOGOS);

/** Official logo in a tile, drawn at similar visual weight whatever its shape. Falls back to a monogram. */
export function ZoneLogo({ slug, name, size = "md", decorative, flush }: { slug: string; name: string; size?: "sm" | "md" | "lg"; decorative?: boolean; /** On a white card: no tile round coloured logos, so they line up with the text. */ flush?: boolean }) {
  const l = LOGOS[slug];
  const [tw, th] = { sm: [112, 56], md: [168, 84], lg: [232, 116] }[size];
  if (!l) return <Monogram text={name} size={Math.round(th * 0.8)} />;
  const r = l[0] / l[1];
  const h = Math.min(th * 0.68, Math.sqrt((tw * th * 0.27) / r), (tw * 0.8) / r);
  const img = <img src={`/logos/zones/${slug}.webp`} alt={decorative ? "" : `${name} logo`} width={Math.round(h * r)} height={Math.round(h)} loading="lazy" decoding="async" />;
  if (flush && !l[2]) return img;
  return (
    <span className={`inline-grid shrink-0 place-items-center rounded-[18px] ${l[2] ? "bg-[var(--night)]" : "bg-white"}`} style={{ width: tw, height: th }}>
      {img}
    </span>
  );
}
