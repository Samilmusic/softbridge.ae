// Cars, a metro train and people: simple rules that keep the streets of the district alive.
// Coordinates are those of the 3D scene in metres: x east, z south.
export interface Mover { prop: string; x: number; z: number; /** degrees, as in the baked scene */ turn: number; walk: number; sun: number; phase: number }
type Pose = [x: number, z: number, turn: number];
interface Lane { at: (p: number) => Pose; long: number; /** Stop lines and which light they obey. */ stops: number[]; main: boolean; cars: { p: number; v: number; m: Mover }[]; speed: number }
const CARS = ["car_white", "suv_black", "car_silver", "car_blue", "suv_white", "car_sand", "van", "car_red", "car_black", "suv_sand"];

export function createTraffic(few: boolean) {
  let k = 0; const next = () => CARS[(k = (k * 7 + 3) % CARS.length)], lanes: Lane[] = [], movers: Mover[] = [];
  const lane = (at: (p: number) => Pose, long: number, stops: number[], main: boolean, n: number, speed: number) => { const c = few ? Math.ceil(n * 0.6) : n; lanes.push({ at, long, stops, main, speed, cars: Array.from({ length: c }, (_, i) => { const m: Mover = { prop: next(), x: 0, z: 0, turn: 0, walk: 0, sun: 1, phase: 0 }; movers.push(m); return { p: (long * (i + 0.2 + 0.25 * ((i * 5) % 3))) / c, v: speed, m }; }) }); };
  const west = (z: number): ((p: number) => Pose) => (p) => [185 - p, z, 180], east = (z: number): ((p: number) => Pose) => (p) => [-185 + p, z, 0];
  lane(west(13.9), 370, [170.5], true, 6, 11); lane(west(17.4), 370, [170.5], true, 5, 12.5); lane(east(21), 370, [172.5], true, 5, 12.5); lane(east(24.3), 370, [172.5], true, 6, 11);
  lane(east(-28.5), 370, [176], true, 3, 8); lane(west(-32.6), 370, [174], true, 3, 8);
  // Down the side street, then right into the boulevard while its traffic waits.
  const R = 7, S = 190 + 13.9 - R, A = (R * Math.PI) / 2; lane((p) => { if (p < S) return [-2.6, -190 + p, 270]; const a = Math.min(1, (p - S) / A) * (Math.PI / 2); return p < S + A ? [-2.6 - R + R * Math.cos(a), 13.9 - R + R * Math.sin(a), 270 - (a * 180) / Math.PI] : [-2.6 - R - (p - S - A), 13.9, 180]; }, S + A + 175, [152.5, S - 1.5], false, 4, 9);
  // people: line, range, side
  const W = ["man_kandura", "woman_abaya", "man_suit", "woman_a", "man_b", "woman_b"], paths: [number, number, number, number][] = [[7.4, -70, -9, 1], [8.1, -68, -9, -1], [8.4, 10, 90, 1], [7.7, 10, 92, -1], [30.6, -66, 90, 1], [31.6, -60, 92, -1], [-36.4, -60, -9, 1], [7.9, 14, 60, 1], [8.8, -60, -10, 1], [30.2, -20, 60, -1]];
  const walkers = paths.flatMap(([z, a, b, d], i) => Array.from({ length: few ? 1 : 2 }, (_, j) => ({ prop: W[(i + j * 2) % 6], z: z + j * 0.35, a, b, d, p: a + ((b - a) * ((i * 0.37 + j * 0.53) % 1)), v: 1.15 + ((i * 3 + j) % 5) * 0.08 })));
  const people = walkers.map((w) => { const m: Mover = { prop: w.prop, x: 0, z: w.z, turn: 0, walk: /kandura|abaya/.test(w.prop) ? 0 : 1, sun: 1, phase: 0 }; movers.push(m); return m; });
  let clock = 3, train = -260;
  return {
    movers, train: () => train,
    step(dt: number) {
      clock = (clock + dt) % 30; const ew = clock < 15, ns = clock > 18 && clock < 27;
      train += dt * (Math.abs(train) < 60 ? 17 : 21); if (train > 520) train = -420;
      for (const l of lanes) {
        const go = l.main ? ew : ns, n = l.cars.length;
        for (let i = 0; i < n; i++) {
          const c = l.cars[i], a = l.cars[(i + 1) % n]; let gap = n > 1 ? a.p - c.p : 1e3; if (gap <= 0) gap += l.long; gap -= 8.2;
          if (!go) for (const s of l.stops) { const g = s - c.p; if (g > -0.6) gap = Math.min(gap, g); }
          const want = Math.min(l.speed, Math.max(0, gap) * 0.75); c.v += Math.max(-9 * dt, Math.min(3.2 * dt, want - c.v)); c.p += Math.max(0, c.v) * dt;
        }
        for (const c of l.cars) { if (c.p > l.long) c.p -= l.long; [c.m.x, c.m.z, c.m.turn] = l.at(c.p); }
        l.cars.sort((a, b) => a.p - b.p);
      }
      walkers.forEach((w, i) => { w.p += w.d * w.v * dt; if (w.p > w.b) w.p = w.a; if (w.p < w.a) w.p = w.b; const v = people[i]; v.x = w.p; v.turn = w.d > 0 ? 90 : 270; v.phase += (dt * w.v * Math.PI) / 0.78; });
    },
  };
}
