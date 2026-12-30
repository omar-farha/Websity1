import * as THREE from "three";

export type CityUniforms = ReturnType<typeof createCityUniforms>;

const PAPER = { day: new THREE.Color("#cfe6e8"), night: new THREE.Color("#061219") };
const TEAL = { day: new THREE.Color("#0bb3b3"), night: new THREE.Color("#1fe6e0") };

export function createCityUniforms() {
  return {
    uTime: { value: 0 },
    /** 0 is an empty site, 1 the finished city. */
    uGrow: { value: 0 },
    /** 0 is noon, 1 is night with the lights on. */
    uNight: { value: 0 },
    uPaper: { value: PAPER.day.clone() },
    uTeal: { value: TEAL.day.clone() },
    /** The city fades into the haze around this point. */
    uFocus: { value: new THREE.Vector3() },
    uRadius: { value: 120 },
  };
}

type Coat = { material: THREE.MeshLambertMaterial; day: THREE.Color; night: THREE.Color };

/** Every painted surface, by day and by night. */
export class Palette {
  private coats: Coat[] = [];
  constructor(readonly uniforms: CityUniforms) {}

  card(day: string, night: string, options: { grows?: boolean; floors?: boolean } = {}) {
    const material = patch(new THREE.MeshLambertMaterial({ color: day }), this.uniforms, options);
    this.coats.push({ material, day: new THREE.Color(day), night: new THREE.Color(night) });
    return material;
  }

  apply(night: number) {
    const { uNight, uPaper, uTeal } = this.uniforms;
    uNight.value = night;
    uPaper.value.lerpColors(PAPER.day, PAPER.night, night);
    uTeal.value.lerpColors(TEAL.day, TEAL.night, night);
    for (const { material, day, night: dark } of this.coats) material.color.lerpColors(day, dark, night);
  }
}

const GROW = /* glsl */ `
#include <begin_vertex>
#ifdef GROWS
  float grown = clamp(uGrow * 2.0 - aDelay, 0.0, 1.0);
  grown = 1.0 - pow(1.0 - grown, 3.0);
  transformed.y = (transformed.y + 0.5) * max(grown, 0.001) - 0.5;
#endif
`;

const AWAY = "smoothstep(uRadius * 0.45, uRadius, distance(vSpot.xz, uFocus.xz))";

/** Adds growth, haze, storey lines and lit windows to a stock material, which
 * keeps three's own lights and shadows. */
function patch<M extends THREE.Material>(
  material: M,
  uniforms: CityUniforms,
  options: { grows?: boolean; floors?: boolean; depth?: boolean }
): M {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    const defines = `${options.grows ? "#define GROWS\n" : ""}${options.floors ? "#define FLOORS\n" : ""}`;
    shader.vertexShader =
      defines +
      shader.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float uGrow;\n#ifdef GROWS\nattribute float aDelay;\n#endif\nvarying vec3 vSpot;\nvarying vec3 vFace;")
        .replace("#include <begin_vertex>", GROW)
        .replace(
          "#include <project_vertex>",
          `#include <project_vertex>
          vec4 spot = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            spot = instanceMatrix * spot;
          #endif
          vSpot = (modelMatrix * spot).xyz;
          vFace = normal;`
        );
    if (options.depth) return;
    shader.fragmentShader =
      defines +
      shader.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform vec3 uFocus, uPaper, uTeal;\nuniform float uRadius, uNight;\nvarying vec3 vSpot;\nvarying vec3 vFace;")
        .replace(
          "#include <opaque_fragment>",
          `#include <opaque_fragment>
          #ifdef FLOORS
            if (abs(vFace.y) < 0.5) {
              float level = vSpot.y / 0.42;
              float px = fwidth(level);
              // storeys scored into the card, gone before they could shimmer
              float line = 1.0 - smoothstep(0.05, 0.05 + px, abs(fract(level) - 0.5));
              gl_FragColor.rgb *= 1.0 - 0.13 * line * smoothstep(0.45, 0.12, px);
              gl_FragColor.rgb *= mix(vec3(0.82, 0.89, 0.91), vec3(1.0), smoothstep(0.0, 1.8, vSpot.y));
              // windows: some rooms lit, most dark; far off they melt into a glow
              vec2 room = vec2((abs(vFace.x) > 0.5 ? vSpot.z : vSpot.x) / 0.36, level + 0.5);
              vec2 id = floor(room) + floor(vSpot.xz / 3.0) * vec2(7.0, 0.0);
              float on = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5453);
              vec2 at = abs(fract(room) - 0.5);
              float pane = step(at.x, 0.27) * step(at.y, 0.25);
              float near = smoothstep(0.9, 0.25, max(fwidth(room.x), px));
              vec3 lamp = on > 0.86 ? vec3(1.0, 0.7, 0.36) : mix(uTeal, vec3(0.8, 1.0, 1.0), 0.35);
              // lights come on one room after another as evening falls
              float lit = step(0.62, on) * step(fract(on * 91.0), uNight * 1.02 - 0.01) * mix(0.35, 1.0, fract(on * 57.0));
              gl_FragColor.rgb += lamp * lit * uNight * mix(0.16, pane * 0.9, near) * smoothstep(0.1, 0.5, vSpot.y);
            }
          #endif
          gl_FragColor.rgb = mix(gl_FragColor.rgb, uPaper, ${AWAY});`
        );
  };
  material.customProgramCacheKey = () => JSON.stringify(options);
  return material;
}

/** Shadows have to grow together with the buildings that throw them. */
export function growingShadow(uniforms: CityUniforms) {
  return patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), uniforms, { grows: true, depth: true });
}

/** Flat colour that ignores the light: streets, outlines and traffic. */
export function inkMaterial(uniforms: CityUniforms, options: { traffic?: boolean; opacity?: number } = {}) {
  const uStrength = { value: options.opacity ?? 1 };
  const material = new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uStrength },
    defines: options.traffic ? { TRAFFIC: 1 } : {},
    transparent: !options.traffic,
    depthWrite: !!options.traffic,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      uniform float uTime, uGrow;
      #ifdef TRAFFIC
        attribute vec4 aLane; // start, speed, direction (0 = x, 1 = z), warm
        varying float vWarm;
      #endif
      varying vec3 vSpot;
      void main() {
        vec4 w = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          w = instanceMatrix * w;
        #endif
        w = modelMatrix * w;
        #ifdef TRAFFIC
          float run = mod(aLane.x + uTime * aLane.y, 240.0) - 120.0;
          if (aLane.z < 0.5) w.x += run + 36.0; else w.z += run - 28.0;
          vWarm = aLane.w;
        #endif
        vSpot = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uTeal, uFocus, uPaper;
      uniform float uRadius, uStrength, uGrow, uNight;
      varying vec3 vSpot;
      #ifdef TRAFFIC
        varying float vWarm;
      #endif
      void main() {
        float away = ${AWAY};
        #ifdef TRAFFIC
          vec3 car = mix(mix(uTeal * 0.8, vec3(0.95, 0.45, 0.25), vWarm), mix(uTeal, vec3(1.0, 0.75, 0.42), vWarm), uNight);
          gl_FragColor = vec4(mix(car, uPaper, away), 1.0);
          if (away > 0.98) discard;
        #else
          gl_FragColor = vec4(uTeal, uStrength * (1.0 - away) * smoothstep(0.1, 0.6, uGrow));
        #endif
        #include <colorspace_fragment>
      }`,
  });
  return { material, uStrength };
}

/** The river: flat water with slow ripples; at night it holds the lights. */
export function waterMaterial(uniforms: CityUniforms) {
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec3 vSpot; varying vec2 vUv;
      void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vSpot = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uTeal, uFocus, uPaper; uniform float uRadius, uNight, uTime;
      varying vec3 vSpot; varying vec2 vUv;
      void main() {
        float s = sin(vSpot.z * 1.7 + sin(vSpot.x * 1.3 + uTime * 0.5) * 1.4 + uTime * 0.7);
        float t = sin(vSpot.z * 0.9 - vSpot.x * 0.8 - uTime * 0.4);
        float glint = smoothstep(0.86, 1.0, s * 0.6 + t * 0.4);
        float bank = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
        vec3 day = mix(vec3(0.16, 0.56, 0.6), vec3(0.24, 0.68, 0.71), bank) + glint * 0.16;
        vec3 night = mix(vec3(0.0, 0.075, 0.09), vec3(0.0, 0.03, 0.045), bank) + uTeal * (glint * 0.2 + (1.0 - bank) * 0.1);
        gl_FragColor = vec4(mix(mix(day, night, uNight), uPaper, ${AWAY}), 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

/** A lit screen showing part of a picture: `rect` is the part, in 0 to 1. */
export function screenMaterial(uniforms: CityUniforms) {
  const own = {
    uMap: { value: null as THREE.Texture | null },
    uRect: { value: new THREE.Vector4(0, 0, 1, 1) },
    uReady: { value: 0 },
    uHover: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms: { ...uniforms, ...own },
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vSpot;
      void main() {
        vUv = uv;
        vec4 p = modelMatrix * vec4(position, 1.0);
        vSpot = p.xyz;
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap; uniform vec4 uRect; uniform float uReady, uRadius, uNight; uniform vec3 uFocus, uPaper, uTeal;
      varying vec2 vUv; varying vec3 vSpot;
      void main() {
        // the picture is unrolled from the top when it arrives
        float shown = step(1.0 - vUv.y, uReady * 1.02);
        vec3 blank = mix(vec3(0.7, 0.88, 0.88), uTeal * 0.14, uNight);
        vec3 c = mix(blank, texture2D(uMap, uRect.xy + vUv * uRect.zw).rgb, shown);
        gl_FragColor = vec4(mix(c, uPaper, ${AWAY}), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  return { material, ...own };
}

/** The pool of light a screen throws on the square in front of it at night. */
export function poolMaterial(uniforms: CityUniforms, own: { uReady: { value: number }; uHover: { value: number } }) {
  return new THREE.ShaderMaterial({
    uniforms: { ...uniforms, ...own },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uTeal; uniform float uReady, uHover, uNight; varying vec2 vUv;
      void main() {
        float across = smoothstep(0.0, 0.42, vUv.x) * smoothstep(1.0, 0.58, vUv.x);
        vec3 light = mix(uTeal, vec3(1.0), 0.25) * across * vUv.y * vUv.y * uReady * uNight * (0.24 + uHover * 0.2);
        gl_FragColor = vec4(light, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}
