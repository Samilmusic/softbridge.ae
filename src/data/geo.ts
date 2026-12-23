// Geography for the Business Atlas.
// Emirate outlines: Natural Earth (public domain). Terrain: Mapzen / AWS Terrain Tiles.
// Jurisdiction points are placed at the district each authority names as its location
// (district-level accuracy; not a street address).
import geo from "./uae-geo.json";
import { FREE_ZONES, MAINLAND, type FreeZone } from "./index";

export const GEO = geo as {
  bounds: { w: number; e: number; s: number; n: number };
  grid: [number, number];
  maxElevation: number;
  emirates: { name: string; rings: [number, number][][] }[];
};

export type LngLat = [number, number];

/** [longitude, latitude] of each free zone's main site. */
export const ZONE_POINT: Record<string, LngLat> = {
  ifza: [55.3795, 25.1212],
  "meydan-free-zone": [55.3005, 25.1562],
  "dwtc-free-zone": [55.2867, 25.2253],
  dmcc: [55.1412, 25.0693],
  "dubai-south": [55.1612, 24.8962],
  dafz: [55.3752, 25.2622],
  "dubai-silicon-oasis": [55.3893, 25.1262],
  "dubai-commercity": [55.3692, 25.2392],
  jafza: [55.0612, 24.9857],
  "dubai-internet-city": [55.1562, 25.0952],
  "dubai-media-city": [55.1502, 25.0932],
  "dubai-knowledge-park": [55.1642, 25.1022],
  "dubai-design-district": [55.2982, 25.1882],
  "dubai-science-park": [55.2422, 25.0802],
  "dubai-production-city": [55.1872, 25.0352],
  "dubai-studio-city": [55.2452, 25.0422],
  "dubai-international-academic-city": [55.4102, 25.1182],
  "dubai-outsource-city": [55.4212, 25.1252],
  difc: [55.2802, 25.2112],
  "dubai-healthcare-city": [55.3232, 25.2312],
  "dubai-humanitarian": [55.0722, 24.8562],
  duqe: [55.2792, 25.2682],
  "expo-city-dubai": [55.1502, 24.9632],
  adgm: [54.3902, 24.5022],
  kezad: [54.6602, 24.7902],
  "masdar-city-free-zone": [54.6182, 24.4292],
  twofour54: [54.6052, 24.4952],
  adafz: [54.6512, 24.4422],
  "spc-free-zone": [55.4922, 25.3082],
  "shams-sharjah-media-city": [55.5852, 25.3262],
  "saif-zone": [55.5052, 25.3352],
  "hamriyah-free-zone": [55.4902, 25.4702],
  srtip: [55.4782, 25.3052],
  "sharjah-healthcare-city": [55.4702, 25.3152],
  "ajman-free-zone": [55.4362, 25.4132],
  "ajman-media-city-free-zone": [55.4592, 25.4022],
  "ajman-nuventures-centre-free-zone": [55.4472, 25.3952],
  rakez: [55.7802, 25.6902],
  "rak-icc": [55.9432, 25.7892],
  "innovation-city-rak": [55.8002, 25.6702],
  "uaq-free-trade-zone": [55.5752, 25.5852],
  "fujairah-free-zone": [56.3502, 25.1702],
  "creative-city-fujairah": [56.3302, 25.1282],
};

/** Where each emirate's mainland licensing authority sits (the city centre). */
export const MAINLAND_POINT: Record<string, LngLat> = {
  Dubai: [55.3072, 25.2582],
  "Abu Dhabi": [54.3702, 24.4662],
  Sharjah: [55.3912, 25.3472],
  Ajman: [55.4442, 25.4052],
  "Ras Al Khaimah": [55.9462, 25.7892],
  "Umm Al Quwain": [55.5552, 25.5652],
  Fujairah: [56.3342, 25.1222],
};

/** Camera scenes: centre point and how much ground (in degrees of longitude) is in view. */
export const SCENES: Record<string, { center: LngLat; span: number; tilt: number; bearing: number }> = {
  UAE: { center: [54.75, 24.55], span: 3.3, tilt: 42, bearing: -8 },
  Dubai: { center: [55.225, 25.15], span: 0.36, tilt: 24, bearing: -46 },
  "Abu Dhabi": { center: [54.4, 24.465], span: 0.36, tilt: 24, bearing: 38 },
  Sharjah: { center: [55.405, 25.335], span: 0.24, tilt: 24, bearing: -40 },
  Ajman: { center: [55.455, 25.4], span: 0.18, tilt: 25, bearing: -30 },
  "Umm Al Quwain": { center: [55.59, 25.555], span: 0.3, tilt: 26, bearing: 0 },
  "Ras Al Khaimah": { center: [55.98, 25.78], span: 0.5, tilt: 22, bearing: -60 },
  Fujairah: { center: [56.3, 25.17], span: 0.42, tilt: 22, bearing: 80 },
  // Low approaches used by the scroll-driven flight, where the skylines are the subject.
  "Dubai skyline": { center: [55.271, 25.196], span: 0.068, tilt: 15, bearing: -62 },
  "Abu Dhabi skyline": { center: [54.338, 24.47], span: 0.085, tilt: 16, bearing: -28 },
  "Sharjah skyline": { center: [55.385, 25.325], span: 0.13, tilt: 19, bearing: -48 },
  Northern: { center: [55.72, 25.4], span: 1.9, tilt: 44, bearing: 14 },
};

export interface AtlasPlace {
  key: string;            // free zone slug or "mainland-<slug>"
  type: "free_zone" | "offshore" | "mainland";
  name: string;
  short: string;
  emirate: string;
  point: LngLat;
  href: string;
}

export const PLACES: AtlasPlace[] = [
  ...MAINLAND.map((m): AtlasPlace => ({
    key: `mainland-${m.slug}`, type: "mainland", name: `${m.emirate} Mainland`, short: `${m.emirate} Mainland`, emirate: m.emirate,
    point: MAINLAND_POINT[m.emirate], href: `/mainland/${m.slug}`,
  })),
  ...FREE_ZONES.filter((z) => ZONE_POINT[z.slug]).map((z: FreeZone): AtlasPlace => ({
    key: z.slug, type: z.kind === "offshore" ? "offshore" : "free_zone", name: z.name, short: z.shortName || z.name, emirate: z.emirate,
    point: ZONE_POINT[z.slug], href: `/free-zones/${z.slug}`,
  })),
];

export const placeByKey = (key: string) => PLACES.find((p) => p.key === key);
