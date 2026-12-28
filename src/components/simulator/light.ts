// Shaders of the district. The light in it is path traced beforehand (scripts/simulator/district) and stored as pictures and
// corner colours: `day` holds sun, sky and everything they bounce off, `night` holds the lamps alone. The page mixes the two.
import * as THREE from "three";

export const HAZE = new THREE.Color(0.6, 0.5, 0.48);
export interface Shared { [k: string]: { value: unknown } }
export function shared(): Shared {
  return {
    uDay: { value: new THREE.Vector3(1, 1, 1) }, uLamp: { value: 0 }, uTime: { value: 0 }, uHaze: { value: HAZE.clone() }, uAir: { value: new THREE.Vector2(120, 620) },
    /** The plot in focus: centre x, z and half sizes. */
    uPlot: { value: new THREE.Vector4(0, 0, 1, 1) }, uDim: { value: 0 }, /** Things nearer to the camera than this step aside. */ uNear: { value: 0 }, uEnv: { value: null }, uEnvNight: { value: null },
  };
}

// Clamped: at the smoothed edge of a very thin shape a corner colour runs past its range, and one such pixel would bloom.
const DECODE = "vec3 dec(vec3 c) { return pow(clamp(c, 0.0, 1.0), vec3(2.2)) * 4.0; }";
const FRAG = `
precision highp float;
uniform vec3 uDay; uniform float uLamp; uniform vec3 uHaze; uniform vec2 uAir; uniform vec4 uPlot; uniform float uDim; uniform sampler2D uEnv; uniform sampler2D uEnvNight;
varying vec3 vW;
${DECODE}
// What does not belong to the chosen business steps back: darker and quieter, never hidden.
vec3 focus(vec3 c) { vec2 q = abs(vW.xz - uPlot.xy) - uPlot.zw; float o = smoothstep(0.0, 7.0, max(q.x, q.y)) * uDim, g = dot(c, vec3(0.2126, 0.7152, 0.0722)); return mix(c, mix(vec3(g), c, 0.55) * vec3(0.54, 0.55, 0.62), o); }
vec3 air(vec3 c) { float d = distance(cameraPosition, vW); return mix(c, uHaze, 0.42 * smoothstep(uAir.x, uAir.y, d)); }
vec3 env(vec3 d) { vec2 u = vec2(atan(d.x, -d.z) / 6.2831853 + 0.5, asin(clamp(d.y, -1.0, 1.0)) / 3.14159265 + 0.5); return dec(texture2D(uEnv, u).rgb) * uDay + dec(texture2D(uEnvNight, u).rgb) * uLamp; }
vec3 facet() { vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); return dot(n, cameraPosition - vW) < 0.0 ? -n : n; }
float fres(float c) { return pow(1.0 - c, 5.0); }
`;
const OUT = "gl_FragColor = vec4(air(focus(c)), 1.0);";

export function materials(u: Shared) {
  const make = (o: Partial<THREE.ShaderMaterialParameters> & { vertexShader: string; fragmentShader: string }, own: Shared = {}) => new THREE.ShaderMaterial({ ...o, uniforms: { ...u, ...own }, toneMapped: false });
  return {
    /** Large faces: two pictures. */
    atlas: (day: THREE.Texture, night: THREE.Texture) => make({
      vertexShader: "varying vec3 vW; varying vec2 vU; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `uniform sampler2D tDay; uniform sampler2D tNight; varying vec2 vU; ${FRAG} void main() { vec3 c = dec(texture2D(tDay, vU).rgb) * uDay + dec(texture2D(tNight, vU).rgb) * uLamp; ${OUT} }`,
    }, { tDay: { value: day }, tNight: { value: night } }),
    /** Frames, furniture, letters: light at the corners. The fourth value is how mirror-like the surface is. */
    corner: () => make({
      vertexShader: "attribute vec4 color; attribute vec4 color_1; varying vec3 vW; varying vec4 vD; varying vec3 vN; void main() { vD = color; vN = color_1.rgb; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `varying vec4 vD; varying vec3 vN; ${FRAG} void main() { vec3 c = dec(vD.rgb) * uDay + dec(vN) * uLamp; if (vD.a > 0.02) { vec3 n = facet(), v = normalize(cameraPosition - vW); c += env(reflect(-v, n)) * vD.a * (0.10 + 0.9 * fres(max(dot(n, v), 0.0))); } ${OUT} }`,
    }),
    /** Things drawn many times. aLit: sun, sky, moment of the step, 1 while walking. aside: how readily they give way in front of the camera. */
    prop: (aside = 1) => make({
      vertexShader: `attribute vec4 color; attribute vec4 color_1; attribute vec4 color_2; attribute vec4 aLit; varying vec3 vW; varying vec3 vNor; varying vec4 vSun; varying vec3 vSky; varying vec3 vNight; varying vec2 vL; varying float vNear; uniform float uNear; uniform float uAside;
        void main() { vNear = clamp(smoothstep(uNear * uAside * 0.98, uNear * uAside, distance(cameraPosition, instanceMatrix[3].xyz + vec3(0.0, 2.0, 0.0))) * 1.1 - 0.05, 0.0, 1.0); vSun = color; vSky = color_2.rgb; vNight = color_1.rgb; vL = aLit.xy; vec3 p = position;
          if (aLit.w > 0.5) { float low = step(p.y, 1.42) * max(step(0.2, abs(p.x)), step(p.y, 0.9)); p.z *= mix(1.0, cos(aLit.z), low); p.y += 0.022 * abs(sin(aLit.z)); }
          vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0); vW = w.xyz; vNor = mat3(instanceMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec3 vNor; varying vec4 vSun; varying vec3 vSky; varying vec3 vNight; varying vec2 vL; varying float vNear; ${FRAG} void main() { if (vNear < 0.999 && fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584)))) >= vNear) discard; vec3 sky = dec(vSky), c = (dec(vSun.rgb) * vL.x + sky * vL.y) * uDay + sky * vec3(2.4, 1.75, 1.15) * (1.0 - smoothstep(0.05, 0.5, vL.y)) * (0.55 + 0.75 * uLamp) + sky * vec3(1.5, 1.05, 0.7) * uLamp * 0.42 + dec(vNight) * uLamp * 0.5;
        if (vSun.a > 0.02) { vec3 v = normalize(cameraPosition - vW), n = normalize(vNor); n = dot(n, v) < 0.0 ? -n : n; c += env(reflect(-v, n)) * vSun.a * (0.10 + 0.9 * fres(max(dot(n, v), 0.0))) * (0.35 + 0.65 * vL.y); } ${OUT} }`, side: THREE.DoubleSide,
    }, { uAside: { value: aside } }),
    /** Panes: clear from the front, a mirror of the city at an angle. */
    glass: (mirror: number) => make({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide,
      vertexShader: "varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `uniform float uMirror; ${FRAG} void main() { vec3 n = facet(), v = normalize(cameraPosition - vW); float f = clamp(uMirror + 0.96 * fres(max(dot(n, v), 0.0)), 0.0, 1.0); vec3 r = reflect(-v, n); vec3 c = air(focus(env(r))) * f; gl_FragColor = vec4(c, min(1.0, f + 0.08)); }`,
    }, { uMirror: { value: mirror } }),
    /** The sky. The picture covers 10 degrees below to 50 above the horizon. */
    sky: (day: THREE.Texture) => make({
      side: THREE.BackSide, depthWrite: false,
      vertexShader: "varying vec3 vP; varying vec3 vW; void main() { vP = position; vW = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }",
      fragmentShader: `uniform sampler2D tDay; varying vec3 vP; ${FRAG} void main() { vec3 d = normalize(vP);
        // The landscape stands on a wall (stage.ts, arcWall). From a high camera its horizon lies lower than the real one, and the sky comes down to it.
        vec2 p = cameraPosition.xz - vec2(0.0, 20.0), q = normalize(d.xz + vec2(1e-5)); float b = dot(p, q), away = -b + sqrt(max(1.0, b * b - dot(p, p) + 55696.0)), low = degrees(asin(d.y)) - degrees(atan((9.0 - cameraPosition.y) / away)); d.y = sin(radians(low));
        vec2 u = vec2(atan(d.x, -d.z) / 6.2831853 + 0.5, clamp((max(low, 0.25) + 10.0) / 60.0, 0.004, 0.996));
        vec3 c = dec(texture2D(tDay, u).rgb); vec3 dusk = mix(mix(vec3(0.42, 0.215, 0.115), vec3(0.105, 0.115, 0.185), smoothstep(-0.02, 0.17, d.y)), vec3(0.022, 0.042, 0.125), smoothstep(0.08, 0.42, d.y)); c = mix(c, dusk + c * vec3(0.10, 0.07, 0.08), uLamp); gl_FragColor = vec4(mix(c, c * 0.84, uDim), 1.0); }`,
    }, { tDay: { value: day } }),
    /** Landmarks and landscape of one emirate, on a wall around the north of the district. The picture's fourth value is what covers the sky. */
    horizon: (black: THREE.Texture) => make({
      transparent: true, side: THREE.DoubleSide,
      vertexShader: "varying vec2 vU; varying vec3 vW; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `uniform sampler2D tDay; uniform sampler2D tNight; varying vec2 vU; ${FRAG} void main() { vec4 t = texture2D(tDay, vU); if (t.a < 0.02) discard; vec3 c = dec(t.rgb) * uDay * mix(1.0, 1.35, uLamp) + dec(texture2D(tNight, vU).rgb) * uLamp * 1.5; float side = smoothstep(0.0, 0.03, min(vU.x, 1.0 - vU.x)); gl_FragColor = vec4(mix(c, c * 0.80, uDim), t.a * side); }`,
    }, { tDay: { value: black }, tNight: { value: black } }),
    /** The line of light around the chosen plot. h runs along it, uDraw is how much has been drawn. */
    line: () => make({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: "attribute vec2 aAt; varying vec2 vA; varying vec3 vW; void main() { vA = aAt; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: "uniform float uDraw; uniform float uTime; varying vec2 vA; varying vec3 vW; void main() { float on = smoothstep(uDraw + 0.002, uDraw - 0.02, vA.x) * min(1.0, uDraw * 6.0), head = exp(-abs(vA.x - uDraw) * 60.0) * step(uDraw, 0.995), up = vA.y; vec3 c = mix(vec3(0.46, 0.33, 1.0), vec3(1.0), 0.35) * (up < 0.0 ? 2.6 : pow(1.0 - up, 4.0) * 0.15) * (on + head * 2.0); gl_FragColor = vec4(c, 1.0); }",
    }, { uDraw: { value: 0 } }),
    /** Soft shadow under what moves. */
    shade: () => make({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: "varying vec2 vQ; varying float vS; attribute float aSun; void main() { vQ = uv * 2.0 - 1.0; vS = aSun; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }",
      fragmentShader: "varying vec2 vQ; varying float vS; uniform float uLamp; void main() { vec2 q = abs(vQ); float a = (1.0 - smoothstep(0.55, 1.0, q.x)) * (1.0 - smoothstep(0.5, 1.0, q.y)); gl_FragColor = vec4(0.03, 0.035, 0.05, a * mix(0.62, 0.4, uLamp)); }" }),
    /** Where a person of the team stands. */
    spot: () => make({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: "varying vec2 vQ; varying float vK; void main() { vQ = uv * 2.0 - 1.0; vK = length(instanceMatrix[0].xyz); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec2 vQ; varying float vK; void main() { float r = length(vQ); gl_FragColor = vec4(mix(vec3(0.46, 0.33, 1.0), vec3(1.0), 0.4) * (smoothstep(0.08, 0.0, abs(r - 0.82)) * 1.8 + smoothstep(0.82, 0.0, r) * 0.25) * min(1.0, vK), 1.0); }" }),
    flag: () => make({ side: THREE.DoubleSide,
      vertexShader: "uniform float uTime; varying vec2 vU; varying vec3 vW; varying float vN; void main() { vU = uv; vec3 p = position; float a = uv.x; p.z += sin(a * 7.0 - uTime * 4.2) * 0.22 * a; p.y -= 0.18 * a * a; vN = cos(a * 7.0 - uTime * 4.2) * a; vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `varying vec2 vU; varying float vN; ${FRAG} void main() { vec3 c = vU.x < 0.25 ? vec3(0.75, 0.02, 0.03) : vU.y > 0.667 ? vec3(0.0, 0.17, 0.05) : vU.y > 0.333 ? vec3(0.9) : vec3(0.012); c *= (1.0 + 0.45 * vN) * (uDay + uLamp * 0.25); ${OUT} }` }),
  };
}
