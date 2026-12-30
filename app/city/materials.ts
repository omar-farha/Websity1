import * as THREE from "three";

export type CityUniforms = ReturnType<typeof createCityUniforms>;

export function createCityUniforms() {
  return {
    uTime: { value: 0 },
    /** 0 is an empty site, 1 the finished city. */
    uGrow: { value: 0 },
    /** The model fades into the page around this point. */
    uFocus: { value: new THREE.Vector3() },
    uRadius: { value: 40 },
  };
}

const GROW = /* glsl */ `
#include <begin_vertex>
#ifdef GROWS
  float grown = clamp(uGrow * 2.0 - aDelay, 0.0, 1.0);
  grown = 1.0 - pow(1.0 - grown, 3.0);
  transformed.y = (transformed.y + 0.5) * max(grown, 0.001) - 0.5;
#endif
`;

const FADE = /* glsl */ `
  float away = smoothstep(uRadius * 0.5, uRadius, distance(vSpot.xz, uFocus.xz));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0), away);
`;

/** Adds growth, the fade to paper and light model-maker's detail to a stock
 * material, which keeps three's own lights and shadows. */
function patch(material: THREE.Material, uniforms: CityUniforms, options: { grows?: boolean; floors?: boolean; fade?: boolean }) {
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
    if (options.fade === false) return;
    shader.fragmentShader =
      defines +
      shader.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform vec3 uFocus;\nuniform float uRadius;\nvarying vec3 vSpot;\nvarying vec3 vFace;")
        .replace(
          "#include <opaque_fragment>",
          `#include <opaque_fragment>
          #ifdef FLOORS
            if (abs(vFace.y) < 0.5) {
              // storeys scored into the card, gone before they could shimmer
              float level = vSpot.y / 0.42;
              float px = fwidth(level);
              float line = 1.0 - smoothstep(0.05, 0.05 + px, abs(fract(level) - 0.5));
              gl_FragColor.rgb *= 1.0 - 0.09 * line * smoothstep(0.45, 0.12, px);
              gl_FragColor.rgb *= mix(vec3(0.86, 0.91, 0.92), vec3(1.0), smoothstep(0.0, 1.5, vSpot.y));
            }
          #endif
          ${FADE}`
        );
  };
  material.customProgramCacheKey = () => JSON.stringify(options);
  return material;
}

export function cardMaterial(uniforms: CityUniforms, options: { grows?: boolean; floors?: boolean; color?: string } = {}) {
  const { color = "#ffffff", ...rest } = options;
  return patch(new THREE.MeshLambertMaterial({ color }), uniforms, rest);
}

/** Shadows have to grow together with the buildings that throw them. */
export function growingShadow(uniforms: CityUniforms) {
  return patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), uniforms, { grows: true, fade: false });
}

/** Flat colour that ignores the light: streets, outlines and traffic. */
export function inkMaterial(uniforms: CityUniforms, options: { traffic?: boolean; opacity?: number } = {}) {
  const uStrength = { value: options.opacity ?? 1 };
  const material = new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uStrength, uTeal: { value: new THREE.Color("#0FC6C5") } },
    defines: options.traffic ? { TRAFFIC: 1 } : {},
    transparent: !options.traffic,
    depthWrite: !!options.traffic,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      uniform float uTime, uGrow;
      #ifdef TRAFFIC
        attribute vec4 aLane; // start, speed, direction (0 = x, 1 = z), delay
      #endif
      varying vec3 vSpot;
      void main() {
        vec4 w = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          w = instanceMatrix * w;
        #endif
        w = modelMatrix * w;
        #ifdef TRAFFIC
          float run = mod(aLane.x + uTime * aLane.y, 128.0) - 64.0;
          if (aLane.z < 0.5) w.x += run; else w.z += run - 12.0;
        #endif
        vSpot = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uTeal, uFocus;
      uniform float uRadius, uStrength, uGrow;
      varying vec3 vSpot;
      void main() {
        float away = smoothstep(uRadius * 0.5, uRadius, distance(vSpot.xz, uFocus.xz));
        #ifdef TRAFFIC
          gl_FragColor = vec4(mix(uTeal, vec3(1.0), away), 1.0);
          if (away > 0.98) discard;
        #else
          gl_FragColor = vec4(uTeal, uStrength * (1.0 - away) * smoothstep(0.1, 0.6, uGrow));
        #endif
        #include <colorspace_fragment>
      }`,
  });
  return { material, uStrength };
}
