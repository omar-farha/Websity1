import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { DOOR_Z, START_Z } from "../experience/space";
import { COMMON, OUTPUT, type SharedUniforms } from "./shaders";

/** Polished black floor. The hall is mirrored into a small texture and read
 * back with a vertical smear, so reflections stretch like they do on stone. */
export function createFloor(shared: SharedUniforms, resolution: number) {
  const length = START_Z - DOOR_Z + 40;
  const geometry = new THREE.PlaneGeometry(70, length);
  const uMirror = { value: 1 };

  const floor = new Reflector(geometry, {
    textureWidth: 16,
    textureHeight: 16,
    clipBias: 0.002,
    multisample: 0,
    shader: {
      name: "HallFloor",
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
      vertexShader: /* glsl */ `
        uniform mat4 textureMatrix;
        varying vec4 vUv4;
        varying vec3 vP;
        void main() {
          vUv4 = textureMatrix * vec4(position, 1.0);
          vec4 w = modelMatrix * vec4(position, 1.0);
          vP = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */ `
        ${COMMON}
        uniform sampler2D tDiffuse;
        uniform float uMirror;
        varying vec4 vUv4;
        varying vec3 vP;
        void main() {
          vec3 V = normalize(cameraPosition - vP);
          float dist = length(cameraPosition - vP);
          float wear = noise(vP.xz * 0.45) * 0.65 + noise(vP.xz * 2.1) * 0.35;

          vec2 slab = vec2(2.6, 5.0);
          vec2 cell = abs(fract(vP.xz / slab + 0.5) - 0.5) * slab;
          float px = 0.006 + dist * 0.0012;
          float seam = 1.0 - smoothstep(0.004, 0.004 + px, min(cell.x, cell.y));

          float fresnel = 0.16 + 0.84 * pow(1.0 - max(V.y, 0.0), 3.2);
          vec2 uv = vUv4.xy / vUv4.w;
          uv.x += (noise(vP.xz * vec2(5.0, 1.4)) - 0.5) * 0.004;
          float smear = mix(0.004, 0.016, wear);
          vec3 mirror = vec3(0.0);
          float total = 0.0;
          for (int i = -4; i <= 4; i++) {
            float f = float(i);
            float w = exp(-f * f * 0.12);
            mirror += texture2D(tDiffuse, uv + vec2(f * smear * 0.12, f * smear)).rgb * w;
            total += w;
          }
          mirror = min(mirror / total, vec3(1.4));

          vec3 c = vec3(0.05, 0.06, 0.065) * hallLight(vP, vec3(0.0, 1.0, 0.0), V, 0.5, uMirror > 0.5 ? 0.0 : 9.0);
          c += mirror * uMirror * fresnel * mix(0.95, 0.5, wear);
          c *= 1.0 - seam * 0.55;
          gl_FragColor = vec4(atmosphere(c, vP, 0.92), 1.0);
          ${OUTPUT}
        }`,
    },
  });

  const material = floor.material as THREE.ShaderMaterial;
  Object.assign(material.uniforms, shared, { uMirror });
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = (START_Z + DOOR_Z) / 2;
  floor.frustumCulled = false;

  const reflect = floor.onBeforeRender;
  return {
    mesh: floor,
    resize(width: number, height: number) {
      floor.getRenderTarget().setSize(
        Math.max(64, Math.round(width * resolution)),
        Math.max(64, Math.round(height * resolution))
      );
    },
    /** Weak GPUs keep the analytic streaks and drop the mirrored pass. */
    setMirror(on: boolean) {
      uMirror.value = on ? 1 : 0;
      floor.onBeforeRender = on ? reflect : () => {};
    },
    dispose() {
      floor.dispose();
      geometry.dispose();
    },
  };
}
