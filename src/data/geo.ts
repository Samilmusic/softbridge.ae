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
  UAE: { center: [54.2, 24.45], span: 8.6, tilt: 52, bearing: 0 },
  Dubai: { center: [55.24, 25.09], span: 0.82, tilt: 40, bearing: -32 },
  "Abu Dhabi": { center: [54.52, 24.56], span: 0.95, tilt: 40, bearing: 18 },
  Sharjah: { center: [55.49, 25.35], span: 0.5, tilt: 40, bearing: -20 },
  Ajman: { center: [55.45, 25.41], span: 0.22, tilt: 40, bearing: -12 },
  "Umm Al Quwain": { center: [55.58, 25.56], span: 0.42, tilt: 40, bearing: 0 },
  "Ras Al Khaimah": { center: [55.9, 25.72], span: 0.75, tilt: 38, bearing: 26 },
  Fujairah: { center: [56.3, 25.16], span: 0.6, tilt: 38, bearing: 60 },
  Northern: { center: [55.72, 25.4], span: 1.9, tilt: 54, bearing: 14 },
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

/** Landmark towers, drawn as architectural miniatures at their real positions. Height in metres. */
export const LANDMARKS: { name: string; point: LngLat; height: number; kind: "spire" | "tower" | "sail" | "twin" | "wheel" }[] = [
  { name: "Burj Khalifa", point: [55.2744, 25.1972], height: 828, kind: "spire" },
  { name: "Business Bay", point: [55.2652, 25.1852], height: 330, kind: "tower" },
  { name: "DIFC Gate District", point: [55.2822, 25.2132], height: 300, kind: "tower" },
  { name: "Emirates Towers", point: [55.2832, 25.2172], height: 355, kind: "twin" },
  { name: "Burj Al Arab", point: [55.1853, 25.1412], height: 321, kind: "sail" },
  { name: "Dubai Marina", point: [55.1402, 25.0852], height: 414, kind: "tower" },
  { name: "Jumeirah Lakes Towers", point: [55.1442, 25.0722], height: 360, kind: "tower" },
  { name: "Ain Dubai", point: [55.1202, 25.0802], height: 250, kind: "wheel" },
  { name: "Etihad Towers", point: [54.3222, 24.4582], height: 305, kind: "twin" },
  { name: "Al Maryah Island", point: [54.3912, 24.5022], height: 280, kind: "tower" },
  { name: "Burj Mohammed Bin Rashid", point: [54.3572, 24.4882], height: 381, kind: "tower" },
  { name: "Sharjah Corniche", point: [55.3832, 25.3412], height: 190, kind: "tower" },
  { name: "Ajman Corniche", point: [55.4352, 25.4122], height: 150, kind: "tower" },
  { name: "Ras Al Khaimah City", point: [55.9422, 25.7862], height: 120, kind: "tower" },
  { name: "Fujairah City", point: [56.3382, 25.1242], height: 130, kind: "tower" },
];

/** Urban footprints (centre, radius in km, density) used to scatter low building blocks. */
export const URBAN: { point: LngLat; radiusKm: number; count: number; max: number }[] = [
  { point: [55.2752, 25.2002], radiusKm: 3.2, count: 60, max: 300 },
  { point: [55.1432, 25.0802], radiusKm: 2.6, count: 46, max: 300 },
  { point: [55.3102, 25.2602], radiusKm: 4.2, count: 44, max: 120 },
  { point: [55.2002, 25.1202], radiusKm: 5.5, count: 36, max: 90 },
  { point: [55.38, 25.12], radiusKm: 2.4, count: 16, max: 70 },
  { point: [54.3702, 24.4802], radiusKm: 4.4, count: 60, max: 260 },
  { point: [54.6102, 24.4502], radiusKm: 3.4, count: 18, max: 70 },
  { point: [55.3952, 25.3402], radiusKm: 3.4, count: 40, max: 170 },
  { point: [55.4452, 25.4052], radiusKm: 2.2, count: 22, max: 130 },
  { point: [55.5602, 25.5602], radiusKm: 1.8, count: 10, max: 60 },
  { point: [55.9452, 25.7852], radiusKm: 2.6, count: 18, max: 100 },
  { point: [56.3362, 25.1262], radiusKm: 2.2, count: 16, max: 110 },
  { point: [55.7602, 24.2102], radiusKm: 4.2, count: 14, max: 50 }, // Al Ain
];
