import * as THREE from "three";
import { CHAMBER_Z, GALLERY_Z, PORTAL_COUNT } from "../experience/space";

// Real-time lights are replaced by one shared analytic model: the light lines
// are infinite strips along the hall and each doorway is a soft area light.
// Every surface evaluates them directly, so there are no shadow maps or light
// loops to pay for and the glossy streaks on the walls come for free.

export type SharedUniforms = ReturnType<typeof createSharedUniforms>;

export function createSharedUniforms() {
  const fill = <T,>(make: () => T) => Array.from({ length: PORTAL_COUNT }, make);
  return {
    uTime: { value: 0 },
    uTeal: { value: new THREE.Color("#0FC6C5") },
    uCyan: { value: new THREE.Color("#45F5ED") },
    uFogColor: { value: new THREE.Color("#05090C") },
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

// Diffuse + glossy response to one strip light running along z.
float strip(vec2 at, vec3 P, vec3 N, vec3 R, float rough, float gloss) {
  vec2 d = at - P.xy;
  float r = length(d) + 0.001;
  float diffuse = (max(dot(N.xy, d / r), 0.0) * 0.9 + 0.03) / (r * r * 0.7 + r * 0.9 + 0.12);
  float rl = length(R.xy) + 0.0001;
  vec2 rd = R.xy / rl;
  float t = dot(d, rd);
  float miss = d.x * rd.y - d.y * rd.x;
  float w = rough * max(t, 0.0) / rl * 0.35 + 0.05;
  float spec = t > 0.0 ? exp(-miss * miss / (w * w)) / (1.0 + t * 0.55) : 0.0;
  return diffuse + spec * gloss;
}

vec3 hallLight(vec3 P, vec3 N, vec3 V, float rough, float gloss) {
  vec3 s = hallSection(P.z);
  vec3 R = reflect(-V, N);
  float scale = s.x / 4.2;
  vec3 c = uTeal * 0.15 * scale * strip(vec2(-s.x + 0.12, 0.12), P, N, R, rough, gloss);
  c += uTeal * 0.11 * scale * strip(vec2(s.x - 0.12, 0.12), P, N, R, rough, gloss);
  c += uCyan * 0.10 * scale * strip(vec2(-s.x + 0.1, s.y), P, N, R, rough, gloss);
  // A cool, colourless wash from above keeps the stone from turning all teal.
  c += vec3(0.62, 0.74, 0.80) * 0.11 * scale * strip(vec2(s.x * 0.18, s.z - 0.3), P, N, R, 0.9, gloss * 0.35);

  for (int i = 0; i < ${PORTAL_COUNT}; i++) {
    vec3 d = uPortalPos[i].xyz - P;
    float r2 = dot(d, d);
    vec3 L = d / sqrt(r2);
    float facing = max(dot(-L, uPortalNormal[i]), 0.0);
    c += uPortalColor[i] * uPortalPos[i].w * (max(dot(N, L), 0.0) * 0.8 + 0.1) * facing * 5.0 / (r2 + 7.0);
  }

  vec3 g = uGlowPos - P;
  float gd = length(g);
  c += uTeal * uGlowPower * 0.20 * max(dot(N, g / gd), 0.0) * exp(-gd * 0.022);
  return c;
}

// Fog that catches the light at the end of the hall.
vec3 atmosphere(vec3 color, vec3 P, float amount) {
  vec3 ray = P - cameraPosition;
  float d = length(ray);
  float f = 1.0 - exp(-pow(d * uFogDensity, 1.35));
  float toward = max(dot(ray / d, normalize(uGlowPos - cameraPosition)), 0.0);
  vec3 air = uFogColor * 0.9 + uTeal * uGlowPower * (pow(toward, 14.0) * 0.055 + pow(toward, 120.0) * 0.17);
  return mix(color, air, f * amount);
}

vec3 dither(vec3 c) {
  return c + (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) / 340.0;
}
`;

export const OUTPUT = /* glsl */ `
#include <colorspace_fragment>
// Drawing into the bloom pass stays linear, where the same noise would look
// ten times stronger in the shadows.
float ditherScale = linearToOutputTexel(vec4(0.01)).r > 0.02 ? 1.0 : 0.1;
// Clamped last: one invalid pixel would be smeared over the screen by the bloom.
gl_FragColor.rgb = max(mix(gl_FragColor.rgb, dither(gl_FragColor.rgb), ditherScale), 0.0);
`;
