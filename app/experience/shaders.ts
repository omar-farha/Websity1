import * as THREE from "three";
import { CHAMBER_Z, GALLERY_Z, PORTAL_COUNT } from "./space";

// Real-time lights are replaced by one shared analytic model of a white room in
// daylight: every surface gets a tone from the way it faces, darkens softly
// where it meets another, and takes on colour near the teal lines and the
// doorways. No shadow maps or light loops to pay for.

export type SharedUniforms = ReturnType<typeof createSharedUniforms>;

export function createSharedUniforms() {
  const fill = <T,>(make: () => T) => Array.from({ length: PORTAL_COUNT }, make);
  return {
    uTime: { value: 0 },
    uTeal: { value: new THREE.Color("#0FC6C5") },
    uCyan: { value: new THREE.Color("#45F5ED") },
    uFogColor: { value: new THREE.Color("#F6FAFA") },
    uFogDensity: { value: 0.024 },
    uGlowPos: { value: new THREE.Vector3(0, 4, -60) },
    uGlowPower: { value: 1 },
    uPortalPos: { value: fill(() => new THREE.Vector4()) }, // xyz + power
    uPortalNormal: { value: fill(() => new THREE.Vector3(0, 0, 1)) },
    uPortalColor: { value: fill(() => new THREE.Color("#0FC6C5")) },
  };
}

export const COMMON = /* glsl */ `
uniform float uTime;
uniform vec3 uTeal, uCyan, uFogColor, uGlowPos;
uniform float uFogDensity, uGlowPower;
uniform vec4 uPortalPos[${PORTAL_COUNT}];
uniform vec3 uPortalNormal[${PORTAL_COUNT}];
uniform vec3 uPortalColor[${PORTAL_COUNT}];

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

vec3 hallSection(float z) { // half width, shoulder height, ceiling height
  if (z > ${GALLERY_Z.toFixed(1)}) return vec3(4.2, 3.3, 6.6);
  if (z > ${CHAMBER_Z.toFixed(1)}) return vec3(10.5, 6.4, 12.0);
  return vec3(17.0, 13.0, 24.0);
}

// How strongly a surface catches the colour of one strip running along z.
float strip(vec2 at, vec3 P, vec3 N) {
  vec2 d = at - P.xy;
  float r = length(d) + 0.001;
  return (max(dot(N.xy, d / r), 0.0) * 0.9 + 0.1) / (r * r * 0.9 + r * 0.6 + 0.35);
}

// Tone of a white surface: daylight from above and from the open side.
float daylight(vec3 P, vec3 N) {
  vec3 s = hallSection(P.z);
  float tone = 0.79 + 0.12 * N.y + 0.13 * max(N.x, 0.0) + 0.02 * max(-N.x, 0.0) - 0.07 * abs(N.z);
  // contact shade along the foot of the wall, under the shoulder and the ceiling
  float reach = s.x / 4.2;
  tone *= 1.0 - 0.26 * exp(-max(P.y, 0.0) / (0.5 * reach));
  tone *= 1.0 - 0.13 * exp(-abs(P.y - s.y) / (0.45 * reach)) * step(0.5, abs(N.x));
  tone *= 1.0 - 0.16 * exp(-max(s.z - P.y, 0.0) / (0.9 * reach));
  return tone;
}

// Colour thrown onto a white surface by the lines and the doorways.
vec3 bounce(vec3 color, vec3 P, vec3 N) {
  vec3 s = hallSection(P.z);
  float k = strip(vec2(-s.x + 0.12, 0.12), P, N) + strip(vec2(s.x - 0.12, 0.12), P, N) * 0.8;
  k += strip(vec2(-s.x + 0.1, s.y), P, N) * 0.7;
  color = mix(color, color * vec3(0.30, 0.98, 0.97), clamp(k * 0.20, 0.0, 0.75));
  for (int i = 0; i < ${PORTAL_COUNT}; i++) {
    vec3 d = uPortalPos[i].xyz - P;
    float r2 = dot(d, d);
    vec3 L = d / sqrt(r2);
    float facing = max(dot(-L, uPortalNormal[i]), 0.0);
    float w = uPortalPos[i].w * (max(dot(N, L), 0.0) * 0.8 + 0.1) * facing * 5.0 / (r2 + 7.0);
    vec3 hue = uPortalColor[i] / max(max(uPortalColor[i].r, uPortalColor[i].g), max(uPortalColor[i].b, 0.05));
    color = mix(color, color * mix(vec3(1.0), hue, 0.7), clamp(w * 0.75, 0.0, 0.6));
  }
  return color;
}

// Bright haze: the far end of the hall dissolves into daylight.
vec3 atmosphere(vec3 color, vec3 P, float amount) {
  vec3 ray = P - cameraPosition;
  float d = length(ray);
  float f = 1.0 - exp(-pow(d * uFogDensity, 1.35));
  float toward = max(dot(ray / d, normalize(uGlowPos - cameraPosition)), 0.0);
  vec3 air = mix(uFogColor * 0.93, vec3(1.0), pow(toward, 10.0) * min(uGlowPower, 1.0));
  return mix(color, air, f * amount);
}

vec3 dither(vec3 c) {
  return c + (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) / 340.0;
}
`;

export const OUTPUT = /* glsl */ `
#include <colorspace_fragment>
gl_FragColor.rgb = dither(gl_FragColor.rgb);
`;
