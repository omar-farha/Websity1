import * as THREE from "three";
import { COMMON, OUTPUT, type SharedUniforms } from "./shaders";

/** Dust that wraps around the camera, so a few hundred points fill 170m. */
export function createDust(shared: SharedUniforms, count: number) {
  const base = new Float32Array(count * 3);
  for (let i = 0; i < base.length; i++) base[i] = Math.random();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(base, 3));
  const material = new THREE.ShaderMaterial({
    uniforms: { ...shared, uScale: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uTime, uScale;
      varying float vA;
      void main() {
        vec3 box = vec3(12.0, 6.0, 26.0);
        vec3 drift = vec3(sin(uTime * 0.11 + position.y * 40.0) * 0.5, uTime * 0.045 * (0.4 + position.x), uTime * 0.09);
        vec3 origin = vec3(cameraPosition.x, 3.0, cameraPosition.z - 12.0);
        vec3 p = mod(position * box + drift - origin, box) - box * 0.5 + origin;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        float d = -mv.z;
        vA = smoothstep(0.6, 2.5, d) * smoothstep(24.0, 9.0, d) * (0.25 + 0.75 * fract(position.x * 91.7));
        gl_PointSize = uScale * (0.6 + fract(position.z * 57.3) * 1.5) / max(d, 0.5);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uCyan;
      varying float vA;
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;
        gl_FragColor = vec4(mix(uCyan, vec3(1.0), 0.35), pow(max(1.0 - r, 0.0), 2.0) * vA * 0.42);
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return points;
}

/** Light falling through the open bays, built from thin stacked slices. */
export function createShafts(
  shared: SharedUniforms,
  recesses: { x: number; y: number; z: number; size: number }[],
  slices: number
) {
  const geometry = new THREE.PlaneGeometry(1, 1);
  geometry.translate(0.5, 0, 0); // grows away from the opening
  const material = new THREE.ShaderMaterial({
    uniforms: shared,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vP;
      void main() {
        vUv = uv;
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vP = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      varying vec2 vUv;
      varying vec3 vP;
      void main() {
        float across = smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.7, vUv.y);
        float along = pow(max(1.0 - vUv.x, 0.0), 1.6) * smoothstep(0.0, 0.03, vUv.x);
        float smoke = 0.5 + 0.8 * noise(vec2(vP.x * 0.7 - uTime * 0.05, vP.y * 0.8 + vP.z * 0.6 + uTime * 0.07));
        float d = distance(cameraPosition, vP);
        float fade = smoothstep(1.5, 6.0, d) * exp(-d * 0.045);
        gl_FragColor = vec4(mix(uTeal, uCyan, 0.3) * across * along * smoke * fade * ${(0.13 / slices).toFixed(4)}, 1.0);
        ${OUTPUT}
      }`,
  });
  const mesh = new THREE.InstancedMesh(geometry, material, recesses.length * slices);
  const o = new THREE.Object3D();
  let i = 0;
  for (const r of recesses) {
    for (let s = 0; s < slices; s++) {
      o.position.set(r.x, r.y, r.z + ((s + 0.5) / slices - 0.5) * 3.8);
      o.rotation.set(0, 0, Math.PI + 0.52);
      o.scale.set(r.y * 2.5, r.size * 0.95, 1);
      o.updateMatrix();
      mesh.setMatrixAt(i++, o.matrix);
    }
  }
  mesh.frustumCulled = false;
  return mesh;
}
