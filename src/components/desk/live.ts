// The Earth in 3D. One rectangle, ray traced in the shader with the camera of scripts/world-desk/earth.py, so its first
// picture is the still photograph underneath, and the markers and offers follow the same arithmetic. It draws only while
// something moves: nothing runs while the Earth is at rest.
import clouds from "@/assets/desk/clouds.webp";
import map from "@/assets/desk/map.webp";
import mapM from "@/assets/desk/map-m.webp";
import water from "@/assets/desk/water.webp";
import type { Place } from "@/lib/choose";

/** The drawing of the still picture: its size, the globe's radius and centre, and the camera. Same numbers as earth.py. */
const W = 2048,
  H = 1152,
  RP = 931,
  CX = 1024,
  CY = 1000,
  DIST = 12,
  K = Math.sqrt(DIST * DIST - 1),
  ROLL = 6;
export const HOME = { lon: -10, lat: 2 };
/** Singapore lies behind the horizon of the first view, so the Earth turns to this one to show it, with the UAE still in sight. */
const EAST = { lon: 74, lat: -26 };
/** Inland points of each country, so that the whole dot stands on land. The same numbers as earth.py. */
export const SPOTS: Record<Place, [number, number]> = {
  usa: [-79, 39.4],
  uk: [-0.9, 51.9],
  uae: [55.3, 24.1],
  singapore: [103.8, 1.35],
};
const ROUTES: [Place, Place, number][] = [
  ["uae", "usa", 0.13],
  ["uae", "uk", 0.07],
  ["uae", "singapore", 0.08],
];
type V = [number, number, number];
const rad = Math.PI / 180,
  ball = ([lo, la]: [number, number]): V => [
    Math.cos(la * rad) * Math.cos(lo * rad),
    Math.cos(la * rad) * Math.sin(lo * rad),
    Math.sin(la * rad),
  ];

/** Rows of the turn from the Earth to the camera: x right, y up, z towards the visitor. */
export function turn(lon: number, lat: number): [V, V, V] {
  const f = ball([lon, lat]),
    e: V = [-Math.sin(lon * rad), Math.cos(lon * rad), 0],
    n: V = [f[1] * e[2] - f[2] * e[1], f[2] * e[0] - f[0] * e[2], f[0] * e[1] - f[1] * e[0]],
    c = Math.cos(ROLL * rad),
    s = Math.sin(ROLL * rad);
  return [
    [c * e[0] - s * n[0], c * e[1] - s * n[1], c * e[2] - s * n[2]],
    [s * e[0] + c * n[0], s * e[1] + c * n[1], s * e[2] + c * n[2]],
    f,
  ];
}
/** Where a point of the Earth falls on the drawing, and how far it faces the visitor (1 is the middle, 0 the edge). */
export function project(m: [V, V, V], p: V, h = 1) {
  const [x, y, z] = m.map((r) => (r[0] * p[0] + r[1] * p[1] + r[2] * p[2]) * h);
  return {
    x: CX + (x / (DIST - z)) * K * RP,
    y: CY - (y / (DIST - z)) * K * RP,
    z,
    seen: z * DIST > 1 || (Math.hypot(x, y) / (DIST - z)) * K > 1,
  };
}
/** The part of a route in front of the Earth, as an SVG path. */
export function route(m: [V, V, V], [a, b, lift]: [Place, Place, number], n = 40) {
  const A = ball(SPOTS[a]),
    B = ball(SPOTS[b]),
    w = Math.acos(A[0] * B[0] + A[1] * B[1] + A[2] * B[2]);
  let d = "",
    on = false;
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      u = Math.sin((1 - t) * w) / Math.sin(w),
      v = Math.sin(t * w) / Math.sin(w),
      p = project(
        m,
        [A[0] * u + B[0] * v, A[1] * u + B[1] * v, A[2] * u + B[2] * v],
        1 + lift * Math.sin(Math.PI * t),
      );
    if (p.seen) d += `${on ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    on = p.seen;
  }
  return d;
}

const VERT = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;
/** The light, the sea and the air are those of earth.py; `photo` gives them the tones of the finished photograph. */
const FRAG = `#version 300 es
precision highp float;
uniform vec2 size; uniform mat3 turn; uniform sampler2D map, clouds, water; out vec4 o;
const float D = ${DIST}., K = ${K};
vec3 srgb(vec3 x) { return mix(x * 12.92, 1.055 * pow(max(x, 0.), vec3(1. / 2.4)) - .055, step(.0031308, x)); }
vec3 photo(vec3 c) {
  vec3 r = vec3(-.068, -.072, -.079) + c.r * vec3(1.183, .452, .951) + c.g * vec3(.412, .987, -.842) + c.b * vec3(-.908, -.761, .637);
  r += c.r * c.r * vec3(.775, .252, -.315) + c.g * c.g * vec3(3.495, 3.951, 4.021) + c.b * c.b * vec3(1.7, 2.181, 2.07);
  return clamp(r + c.r * c.g * vec3(-3.469, -2.828, -1.95) + c.r * c.b * vec3(1.853, 1.834, 1.421) + c.g * c.b * vec3(-3.965, -5.013, -4.941), 0., 1.);
}
void main() {
  float u = ${W}. / size.x; vec2 q = vec2(gl_FragCoord.x * u - ${CX}., (size.y - gl_FragCoord.y) * u - ${CY}.) / ${RP}.; float r = length(q);
  float k = clamp((.9985 - r) * ${RP}. / u + .5, 0., 1.), glow = .3 * exp(-max(r - 1., 0.) / .009), a = k + (1. - k) * glow;
  vec3 air = vec3(.471, .667, .922);
  vec2 g = q * min(1., .9995 / max(r, 1e-5));
  vec3 d = normalize(vec3(g.x / K, -g.y / K, -1.)); float b = d.z * D; vec3 P = vec3(0., 0., D) + (-b - sqrt(max(b * b - K * K, 0.))) * d, L = P * turn;
  vec2 t = vec2(atan(L.y, L.x) / 6.2831853 + .5, acos(clamp(L.z, -1., 1.)) / 3.14159265), dx = dFdx(t), dy = dFdy(t); dx.x -= round(dx.x); dy.x -= round(dy.x);
  if (r > 1.06) { o = vec4(0.); return; }
  vec3 s = normalize(vec3(-.2, .75, .62)); float nl = dot(P, s), mu = clamp(-dot(P, d), 0., 1.), day = clamp(nl, 0., 1.) * .9 + .1, sea = textureGrad(water, t, dx, dy).r;
  vec3 x = textureGrad(map, t, dx, dy).rgb * 1.9 * day * (1. - .36 * textureGrad(clouds, t + vec2(.00139, 0.), dx, dy).r);
  float gl = clamp(dot(P, normalize(s - d)), 0., 1.); x += sea * (.16 * pow(gl, 90.) + .1 * pow(gl, 14.)) * step(0., nl) * vec3(1., .97, .9);
  x = mix(x, pow(day, .9) * vec3(.93, .95, .98), clamp(textureGrad(clouds, t, dx, dy).r * .84, 0., 1.));
  x = mix(x, vec3(.42, .66, 1.), (.05 + .75 * pow(1. - mu, 3.2)) * clamp(nl * 1.3 + .25, 0., 1.));
  x = photo(srgb(clamp((1. - exp(-x * 1.55)) / (1. - exp(-1.55)), 0., 1.)));
  o = vec4(mix(air, x, k) * a, a);
}`;

const settle = () =>
  new Promise<void>((r) =>
    "requestIdleCallback" in window
      ? requestIdleCallback(() => r(), { timeout: 1500 })
      : setTimeout(r, 200),
  );
async function picture(src: string) {
  const b = await (await fetch(src, { priority: "low" })).blob();
  return createImageBitmap(b, { colorSpaceConversion: "none", premultiplyAlpha: "none" });
}

export type Spot = {
  place: Place;
  /** Distance from its first position, in the drawing's units. */ x: number;
  y: number;
  /** 0 behind the horizon, 1 in full view. */ show: number;
};
type Live = {
  /** Turns to the view that shows this place, or back to the first view. */
  look: (at: Place | null) => void;
  stop: () => void;
};

/** Resolves to null when this device should keep the still picture. */
export async function startEarth(
  box: HTMLElement,
  canvas: HTMLCanvasElement,
  on: {
    move: (s: Spot[], routes: string[]) => void;
    ready: () => void;
    lost: () => void;
    grab: () => void;
  },
): Promise<Live | null> {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    powerPreference: "high-performance",
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) return null;
  const sharp =
    devicePixelRatio * box.clientWidth > 1500 && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 8192;
  const shader = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn("Earth:", gl.getProgramInfoLog(prog));
    return null;
  }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const soft = gl.getExtension("EXT_texture_filter_anisotropic"),
    pics = await Promise.all([sharp ? map : mapM, clouds, water].map(picture)).catch(() => null);
  if (!pics || gl.isContextLost()) return null;
  for (let i = 0; i < 3; i++) {
    await settle();
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    if (i) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, pics[i]);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, pics[i]);
    pics[i].close();
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (soft) gl.texParameteri(gl.TEXTURE_2D, soft.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    gl.uniform1i(gl.getUniformLocation(prog, ["map", "clouds", "water"][i]), i);
  }
  const uSize = gl.getUniformLocation(prog, "size"),
    uTurn = gl.getUniformLocation(prog, "turn"),
    calm = matchMedia("(prefers-reduced-motion: reduce)"),
    first = turn(HOME.lon, HOME.lat),
    places = Object.keys(SPOTS) as Place[],
    start = places.map((p) => project(first, ball(SPOTS[p])));
  let lon = HOME.lon,
    lat = HOME.lat,
    vx = 0,
    vy = 0,
    held: number | null = null,
    px = 0,
    py = 0,
    pt = 0,
    scale = 1,
    raf = 0,
    last = 0,
    slow = 0,
    back: { t: number; lon: number; lat: number } | null = null,
    wait = 0,
    dead = false,
    goal = HOME;

  const draw = () => {
    const full = Math.min(devicePixelRatio, 2) * scale,
      w = Math.max(1, Math.round(box.clientWidth * full)),
      h = Math.max(1, Math.round(box.clientHeight * full));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const m = turn(lon, lat);
    gl.viewport(0, 0, w, h);
    gl.uniform2f(uSize, w, h);
    gl.uniformMatrix3fv(uTurn, true, m.flat());
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    on.move(
      places.map((place, i) => {
        const p = project(m, ball(SPOTS[place])),
          s = Math.min(1, Math.max(0, (p.z - 0.1) / 0.16));
        return { place, x: p.x - start[i].x, y: p.y - start[i].y, show: s * s * (3 - 2 * s) };
      }),
      ROUTES.map((r) => route(m, r)),
    );
  };
  const frame = (now: number) => {
    raf = 0;
    if (dead) return;
    const dt = Math.min(0.05, (now - last) / 1000),
      moving = held !== null || back || Math.hypot(vx, vy) > 0.4;
    // A device that can't keep up gets fewer pixels while the Earth turns, and all of them again when it rests.
    // If that isn't enough either, the still picture returns.
    if (last && moving) {
      slow = slow * 0.85 + Math.min(200, now - last) * 0.15; // one stall says nothing
      if (slow > 26 && scale > 0.5) {
        scale = Math.max(0.5, scale - 0.15);
        slow = 16;
      } else if (slow > 90) {
        stop();
        on.lost();
        return;
      }
    }
    last = moving ? now : 0;
    if (back) {
      const t = Math.min(1, (now - back.t) / 1300),
        e = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
      lon = back.lon + (goal.lon - back.lon) * e;
      lat = back.lat + (goal.lat - back.lat) * e;
      if (t === 1) back = null;
    } else if (held === null && moving) {
      lon += vx * dt;
      lat = Math.max(-40, Math.min(62, lat + vy * dt));
      const f = Math.exp(-dt / 0.45);
      vx *= f;
      vy *= f;
    }
    if (moving) {
      draw();
      raf = requestAnimationFrame(frame);
    } else {
      vx = vy = 0;
      scale = 1;
      draw();
      rest();
    }
  };
  const wake = () => {
    if (!raf && !dead) raf = requestAnimationFrame(frame);
  };
  const home = () => {
    clearTimeout(wait);
    vx = vy = 0;
    lon = ((((lon - goal.lon + 180) % 360) + 360) % 360) - 180 + goal.lon;
    if (Math.abs(lon - goal.lon) + Math.abs(lat - goal.lat) < 0.01) return;
    if (calm.matches) {
      lon = goal.lon;
      lat = goal.lat;
    } else back = { t: performance.now(), lon, lat };
    wake();
  };
  const look = (at: Place | null) => {
    goal = at === "singapore" ? EAST : HOME;
    if (held === null) home();
  };
  /** The prices come back into view by themselves once the visitor has let go for a while. */
  const rest = () => {
    clearTimeout(wait);
    wait = window.setTimeout(home, 6000);
  };
  const down = (e: PointerEvent) => {
    if (e.button || held !== null || (e.target as Element).closest("a")) return;
    held = e.pointerId;
    back = null;
    vx = vy = 0;
    clearTimeout(wait);
    px = e.clientX;
    py = e.clientY;
    pt = e.timeStamp;
  };
  const move = (e: PointerEvent) => {
    if (e.pointerId !== held) return;
    const dx = e.clientX - px,
      dy = e.clientY - py;
    if (!("held" in box.dataset)) {
      if (Math.hypot(dx, dy) < 4) return;
      box.setPointerCapture(held);
      box.dataset.held = "";
      on.grab();
    }
    const deg = 1 / rad / ((box.clientWidth * RP) / W),
      dt = Math.max(8, e.timeStamp - pt) / 1000,
      a = -dx * deg,
      b = e.pointerType === "touch" ? 0 : dy * deg;
    lon += a;
    lat = Math.max(-40, Math.min(62, lat + b));
    vx = vx * 0.4 + (a / dt) * 0.6;
    vy = vy * 0.4 + (b / dt) * 0.6;
    px = e.clientX;
    py = e.clientY;
    pt = e.timeStamp;
    wake();
  };
  const up = (e: PointerEvent) => {
    if (e.pointerId !== held) return;
    held = null;
    delete box.dataset.held;
    if (calm.matches || e.timeStamp - pt > 90) vx = vy = 0;
    const v = Math.hypot(vx, vy);
    if (v > 220) {
      vx *= 220 / v;
      vy *= 220 / v;
    }
    wake();
  };
  const lost = (e: Event) => {
    e.preventDefault();
    stop();
    on.lost();
  };
  const size = new ResizeObserver(() => wake());
  function stop() {
    dead = true;
    cancelAnimationFrame(raf);
    clearTimeout(wait);
    size.disconnect();
    box.removeEventListener("pointerdown", down);
    box.removeEventListener("pointermove", move);
    box.removeEventListener("pointerup", up);
    box.removeEventListener("pointercancel", up);
    canvas.removeEventListener("webglcontextlost", lost);
    gl!.getExtension("WEBGL_lose_context")?.loseContext();
  }
  box.addEventListener("pointerdown", down);
  box.addEventListener("pointermove", move);
  box.addEventListener("pointerup", up);
  box.addEventListener("pointercancel", up);
  canvas.addEventListener("webglcontextlost", lost);
  draw();
  on.ready();
  size.observe(box);
  return { look, stop };
}
