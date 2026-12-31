import * as THREE from "three";

export type SiteUniforms = ReturnType<typeof createUniforms>;

const PAPER = { day: new THREE.Color("#cfe6e8"), night: new THREE.Color("#061219") };
const TEAL = { day: new THREE.Color("#0bb3b3"), night: new THREE.Color("#1fe6e0") };

export const createUniforms = () => ({
  /** 0 is noon, 1 is night with the lights on. */
  uNight: { value: 0 },
  uPaper: { value: PAPER.day.clone() },
  uTeal: { value: TEAL.day.clone() },
  /** The ground fades into the haze around this point. */
  uFocus: { value: new THREE.Vector3() },
  uRadius: { value: 80 },
});

/** Every painted surface, by day and by night. */
export class Palette {
  private coats: { material: THREE.MeshLambertMaterial; day: THREE.Color; night: THREE.Color }[] = [];
  constructor(readonly uniforms: SiteUniforms) {}

  card(day: string, night: string) {
    const material = hazy(new THREE.MeshLambertMaterial({ color: day }), this.uniforms);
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

const AWAY = "smoothstep(uRadius * 0.45, uRadius, distance(vSpot.xz, uFocus.xz))";

/** Fades a stock material into the sky far off, keeping three's own lights. */
function hazy(material: THREE.MeshLambertMaterial, uniforms: SiteUniforms) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSpot;").replace(
      "#include <project_vertex>",
      `#include <project_vertex>
      vec4 spot = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        spot = instanceMatrix * spot;
      #endif
      vSpot = (modelMatrix * spot).xyz;`
    );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uFocus, uPaper;\nuniform float uRadius;\nvarying vec3 vSpot;")
      .replace("#include <opaque_fragment>", `#include <opaque_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uPaper, ${AWAY});`);
  };
  return material;
}

/** Flat teal that ignores the light: survey lines and the drawn building. */
export function inkMaterial(uniforms: SiteUniforms, options: { opacity?: number } = {}) {
  const uStrength = { value: options.opacity ?? 1 };
  const material = new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uStrength },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec3 vSpot;
      void main() { vec4 w = modelMatrix * vec4(position, 1.0); vSpot = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uTeal, uFocus; uniform float uRadius, uStrength;
      varying vec3 vSpot;
      void main() {
        gl_FragColor = vec4(uTeal, uStrength * (1.0 - ${AWAY}));
        #include <colorspace_fragment>
      }`,
  });
  return { material, uStrength };
}

/** A lit screen showing part of a picture: `rect` is the part, in 0 to 1. */
export function screenMaterial(uniforms: SiteUniforms) {
  const own = {
    uMap: { value: null as THREE.Texture | null },
    uRect: { value: new THREE.Vector4(0, 0, 1, 1) },
    uReady: { value: 0 },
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
export function poolMaterial(uniforms: SiteUniforms, own: { uReady: { value: number } }) {
  return new THREE.ShaderMaterial({
    uniforms: { ...uniforms, ...own },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uTeal; uniform float uReady, uNight; varying vec2 vUv;
      void main() {
        float across = smoothstep(0.0, 0.42, vUv.x) * smoothstep(1.0, 0.58, vUv.x);
        vec3 light = mix(uTeal, vec3(1.0), 0.25) * across * vUv.y * vUv.y * uReady * uNight * 0.24;
        gl_FragColor = vec4(light, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}
