import * as THREE from "three";
import { BAY, CHAMBER_Z, DOOR_Z, GALLERY_Z, START_Z, sectionAt } from "../experience/space";
import { COMMON, OUTPUT, type SharedUniforms } from "./shaders";

type Box = { p: [number, number, number]; s: [number, number, number]; r?: number };

/** Satin black stone and metal. `frame` adds the light tucked inside a
 * doorway's reveal, which only that doorway's own geometry can see. */
export function createStoneMaterial(shared: SharedUniforms, frame?: Record<string, THREE.IUniform>) {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, ...(frame ?? {}) },
    defines: frame ? { FRAME: 1 } : {},
    vertexShader: /* glsl */ `
      varying vec3 vP, vN, vL, vLN;
      void main() {
        vec4 local = vec4(position, 1.0);
        vec3 n = normal;
        #ifdef USE_INSTANCING
          local = instanceMatrix * local;
          mat3 im = mat3(instanceMatrix);
          n = im * (n / vec3(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2])));
        #endif
        vec4 w = modelMatrix * local;
        vP = w.xyz;
        vL = local.xyz;
        vLN = n;
        vN = mat3(modelMatrix) * n;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      varying vec3 vP, vN, vL, vLN;
      #ifdef FRAME
        uniform vec2 uHalf;
        uniform float uRingZ, uRing;
      #endif
      void main() {
        vec3 N = normalize(vN);
        vec3 V = normalize(cameraPosition - vP);
        // Honed stone: broad tonal drift and fine horizontal brushing.
        float along = abs(N.x) > abs(N.z) ? vP.z : vP.x;
        float drift = noise(vec2(along * 0.55, vP.y * 0.8)) * 0.6 + noise(vec2(along * 2.3, vP.y * 9.0)) * 0.4;
        float rough = mix(0.22, 0.6, drift);
        vec3 light = hallLight(vP, N, V, rough, mix(1.5, 0.5, drift));
        vec3 albedo = mix(vec3(0.26, 0.29, 0.30), vec3(0.40, 0.44, 0.46), drift);
        vec3 c = albedo * light;
        float rim = pow(1.0 - max(dot(N, V), 0.0), 4.0);
        c += uTeal * rim * 0.012;
        #ifdef FRAME
          vec2 a = abs(vL.xy);
          vec2 e = a - uHalf;
          vec2 q = e.x > e.y ? vec2(uHalf.x, min(a.y, uHalf.y)) : vec2(min(a.x, uHalf.x), uHalf.y);
          vec3 l = vec3(q * sign(vL.xy), uRingZ) - vL;
          float d = length(l);
          float nl = max(dot(normalize(vLN), l / d), 0.0);
          c += mix(uTeal, uCyan, 0.25) * uRing * nl * 0.12 / (d * d * 3.0 + d * 0.5 + 0.07);
        #endif
        gl_FragColor = vec4(atmosphere(c, vP, 1.0), 1.0);
        ${OUTPUT}
      }`,
  });
}

/** Glowing strips. Instance colour carries brightness; a slow pulse travels
 * along each line toward the end of the hall. */
export function createLightMaterial(shared: SharedUniforms, power?: THREE.IUniform<number>) {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, uPower: power ?? { value: 1 } },
    vertexShader: /* glsl */ `
      varying vec3 vP;
      varying float vI;
      void main() {
        vec4 local = vec4(position, 1.0);
        vI = 1.0;
        #ifdef USE_INSTANCING
          local = instanceMatrix * local;
          vI = instanceColor.r;
        #endif
        vec4 w = modelMatrix * local;
        vP = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform float uPower;
      varying vec3 vP;
      varying float vI;
      void main() {
        float pulse = pow(0.5 + 0.5 * sin(vP.z * 0.16 + uTime * 0.7), 6.0);
        vec3 c = mix(uTeal, uCyan, 0.35 + pulse * 0.5) * vI * uPower * (1.15 + pulse * 0.9);
        gl_FragColor = vec4(atmosphere(c, vP, 0.82), 1.0);
        ${OUTPUT}
      }`,
  });
}

function instanced(boxes: Box[], material: THREE.Material, brightness?: number[]) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, boxes.length);
  const o = new THREE.Object3D();
  const color = new THREE.Color();
  boxes.forEach((b, i) => {
    o.position.set(...b.p);
    o.scale.set(...b.s);
    o.rotation.set(0, 0, b.r ?? 0);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    if (brightness) mesh.setColorAt(i, color.setRGB(brightness[i], 0, 0));
  });
  mesh.frustumCulled = false;
  return mesh;
}

/** Ribs, wall slabs and light lines — the whole building in two draw calls. */
export function buildArchitecture(shared: SharedUniforms) {
  const stone: Box[] = [];
  const lights: Box[] = [];
  const brightness: number[] = [];
  const recesses: { x: number; y: number; z: number; size: number }[] = [];
  const line = (b: Box, i: number) => {
    lights.push(b);
    brightness.push(i);
  };

  let bay = 0;
  for (let z = START_Z; z > DOOR_Z - 6; z -= BAY, bay++) {
    const { halfWidth: w, height: h, shoulder: s, inset } = sectionAt(z - BAY / 2);
    const mid = z - BAY / 2;
    const k = w / 4.2; // members get heavier as the hall gets bigger
    const rib = 0.34 * Math.sqrt(k);
    const lean = Math.atan2(inset, h - s);
    const leanLength = Math.hypot(inset, h - s);

    for (const side of [-1, 1]) {
      // rib: post, leaning shoulder
      stone.push({ p: [side * w, s / 2, z], s: [rib * 1.7, s, rib] });
      stone.push({
        p: [side * (w - inset / 2), (s + h) / 2, z],
        s: [rib * 1.7, leanLength + rib, rib],
        r: side * lean,
      });
      // wall slabs between ribs; every third bay on the right is left open
      const open = side === 1 && bay % 3 === 1 && z > CHAMBER_Z;
      const gap = 0.1;
      if (open) {
        const slot = s * 0.42;
        stone.push({ p: [w + 0.35, slot / 2, mid], s: [0.3, slot, BAY - gap] });
        recesses.push({ x: w + 0.3, y: (slot + s) / 2, z: mid, size: s - slot });
        line({ p: [w + 0.5, slot + 0.04, mid], s: [0.05, 0.05, BAY - rib - 0.2] }, 0.9);
      } else {
        // two courses with a shadow gap, the upper one stepped back
        const split = s * (bay % 2 ? 0.36 : 0.58);
        stone.push({ p: [side * (w + 0.22), split / 2 + 0.12, mid], s: [0.3, split - 0.12, BAY - gap] });
        stone.push({ p: [side * (w + 0.4), (split + s) / 2 + 0.03, mid], s: [0.3, s - split - 0.06, BAY - gap] });
      }
      stone.push({
        p: [side * (w - inset / 2 + 0.3), (s + h) / 2 + 0.2, mid],
        s: [0.24, leanLength, BAY - gap],
        r: side * lean,
      });
      // line at the foot of the wall
      line({ p: [side * (w - 0.02), 0.07, mid], s: [0.05, 0.05, BAY - rib * 1.1] }, side < 0 ? 1 : 0.75);
    }
    // ceiling beam and slab
    stone.push({ p: [0, h, z], s: [(w - inset) * 2 + rib, rib * 1.6, rib] });
    stone.push({ p: [0, h + 0.35, mid], s: [(w - inset) * 2 + 0.6, 0.2, BAY - 0.1] });

    // the left wall carries a continuous line at its shoulder
    if (z > CHAMBER_Z) line({ p: [-w + 0.05, s, mid], s: [0.045, 0.045, BAY - rib * 1.1] }, 0.85);

    // floor inlay: a single off-centre line that leads through the corridor,
    // crossed where it meets every fourth rib and carried up the right wall
    if (z > GALLERY_Z) {
      line({ p: [1.55, 0.008, mid], s: [0.028, 0.01, BAY] }, 0.8);
      if (bay % 4 === 2) {
        line({ p: [(1.55 + w) / 2, 0.008, z - 0.3], s: [w - 1.55, 0.01, 0.028] }, 0.7);
        // not beside the opening view, where it would run through the menu
        if (z < 0) line({ p: [w - 0.33, s / 2, z - 0.05], s: [0.03, s, 0.03] }, 0.85);
      }
    }
  }

  // the wall the last doorway stands in
  stone.push({ p: [0, 13, DOOR_Z - 1.2], s: [44, 27, 0.6] });

  const group = new THREE.Group();
  group.add(instanced(stone, createStoneMaterial(shared)));
  group.add(instanced(lights, createLightMaterial(shared), brightness));
  return { group, recesses };
}
