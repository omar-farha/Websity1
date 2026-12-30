import * as THREE from "three";
import { createLightMaterial, createStoneMaterial } from "./architecture";
import { COMMON, OUTPUT, type SharedUniforms } from "./shaders";
import type { PortalSpot } from "../experience/space";

function outline(target: THREE.Shape | THREE.Path, w: number, h: number, cut: number) {
  const x = w / 2;
  const y = h / 2;
  target.moveTo(-x + cut, -y);
  target.lineTo(x - cut, -y);
  target.lineTo(x, -y + cut);
  target.lineTo(x, y - cut);
  target.lineTo(x - cut, y);
  target.lineTo(-x + cut, y);
  target.lineTo(-x, y - cut);
  target.lineTo(-x, -y + cut);
  target.closePath();
}

/** A rectangular ring with cut corners and real thickness. */
function ring(outer: [number, number], inner: [number, number], cut: number, depth: number, bevel = 0) {
  const shape = new THREE.Shape();
  outline(shape, outer[0], outer[1], cut);
  const hole = new THREE.Path();
  outline(hole, inner[0], inner[1], Math.max(cut - (outer[0] - inner[0]) / 2, 0.001));
  shape.holes.push(hole);
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 1,
    curveSegments: 1,
  });
}

export type Portal = ReturnType<typeof createPortal>;

/** One doorway: a stepped stone frame around a recessed, live-looking screen. */
export function createPortal(shared: SharedUniforms, index: number, spot: PortalSpot, size: { w: number; h: number }) {
  const { w, h } = size;
  const group = new THREE.Group();
  const outer: [number, number] = [w + 1.5, h + 1.5];
  const lip: [number, number] = [w + 0.7, h + 0.7];

  const uRing = { value: 1 };
  const frameUniforms = {
    uHalf: { value: new THREE.Vector2(lip[0] / 2, lip[1] / 2) },
    uRingZ: { value: 0.62 },
    uRing,
  };
  const stone = createStoneMaterial(shared, frameUniforms);
  const glow = createLightMaterial(shared, uRing);

  const plinth = 0.34;
  const body = new THREE.Group();
  body.position.y = plinth + outer[1] / 2;
  body.add(
    new THREE.Mesh(ring(outer, lip, 0.42, 1.35, 0.04), stone),
    new THREE.Mesh(ring([lip[0] + 0.1, lip[1] + 0.1], [w, h], 0.04, 0.36), stone),
    new THREE.Mesh(ring([lip[0] - 0.01, lip[1] - 0.01], [lip[0] - 0.09, lip[1] - 0.09], 0.04, 0.05).translate(0, 0, 0.6), glow),
    new THREE.Mesh(new THREE.BoxGeometry(outer[0] - 0.5, outer[1] - 0.5, 0.4).translate(0, 0, -0.24), stone)
  );

  const screen = new THREE.ShaderMaterial({
    uniforms: {
      ...shared,
      uMap: { value: null as THREE.Texture | null },
      uReady: { value: 0 },
      uHover: { value: 0 },
      uCover: { value: new THREE.Vector2(1, 1) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vP;
      void main() {
        vUv = uv;
        vec4 p = modelMatrix * vec4(position, 1.0);
        vP = p.xyz;
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform sampler2D uMap;
      uniform float uReady, uHover;
      uniform vec2 uCover;
      varying vec2 vUv; varying vec3 vP;
      void main() {
        vec2 uv = vec2((vUv.x - 0.5) * uCover.x + 0.5, 1.0 - (1.0 - vUv.y) * uCover.y);
        vec3 idle = uTeal * (0.03 + 0.05 * vUv.y);
        vec3 c = mix(idle, texture2D(uMap, uv).rgb, uReady);
        vec2 e = min(vUv, 1.0 - vUv);
        float shade = smoothstep(0.0, 0.05, e.x) * smoothstep(0.0, 0.09, e.y);
        c *= mix(0.55, 1.0, shade) * mix(0.72, 0.94, uHover);
        gl_FragColor = vec4(atmosphere(c, vP, 0.7), 1.0);
        ${OUTPUT}
      }`,
  });
  body.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, 0, 0.02), screen));
  group.add(body);

  // two shallow steps, the lower one floating on a line of light
  const stepStone = createStoneMaterial(shared);
  group.add(
    new THREE.Mesh(new THREE.BoxGeometry(outer[0] + 0.7, plinth / 2, 2.5).translate(0, plinth * 0.75, 0.75), stepStone),
    new THREE.Mesh(new THREE.BoxGeometry(outer[0] + 1.7, plinth / 2, 3.6).translate(0, plinth * 0.25 + 0.03, 0.95), stepStone),
    new THREE.Mesh(new THREE.BoxGeometry(outer[0] + 1.5, 0.025, 0.03).translate(0, 0.03, 2.72), glow)
  );

  group.position.set(spot.x, 0, spot.z);
  group.rotation.y = spot.turn;
  group.updateMatrixWorld(true);

  const center = new THREE.Vector3(0, plinth + outer[1] / 2, 0.02).applyMatrix4(group.matrixWorld);
  const normal = new THREE.Vector3(Math.sin(spot.turn), 0, Math.cos(spot.turn));
  shared.uPortalPos.value[index].set(center.x, center.y, center.z, 1);
  shared.uPortalNormal.value[index].copy(normal);

  let hover = 0;
  let ready = 0;
  const corners = [
    [-w / 2, -h / 2],
    [w / 2, -h / 2],
    [w / 2, h / 2],
    [-w / 2, h / 2],
  ].map(([x, y]) => new THREE.Vector3(x, y, 0.02).add(body.position).applyMatrix4(group.matrixWorld));

  return {
    group,
    center,
    normal,
    corners,
    outer,
    hovered: false,
    setTexture(texture: THREE.Texture) {
      const image = texture.image as { width: number; height: number };
      const cover = image.width / image.height / (w / h); // >1: image is wider
      screen.uniforms.uCover.value.set(cover > 1 ? 1 / cover : 1, cover > 1 ? 1 : cover);
      screen.uniforms.uMap.value = texture;
      shared.uPortalColor.value[index].copy(averageColor(texture.image as CanvasImageSource));
    },
    /** Returns true while something is still easing. */
    update(dt: number) {
      const k = 1 - Math.exp(-dt * 6);
      const target = this.hovered ? 1 : 0;
      hover += (target - hover) * k;
      const readyTarget = screen.uniforms.uMap.value ? 1 : 0;
      ready += (readyTarget - ready) * (1 - Math.exp(-dt * 3));
      screen.uniforms.uHover.value = hover;
      screen.uniforms.uReady.value = ready;
      uRing.value = 0.85 + hover * 0.95;
      shared.uPortalPos.value[index].w = 0.35 + ready * 0.65 + hover * 0.7;
      return Math.abs(target - hover) > 0.002 || Math.abs(readyTarget - ready) > 0.002;
    },
    get hover() {
      return hover;
    },
  };
}

/** The colour a screen throws into the room, pulled toward the house teal. */
function averageColor(image: CanvasImageSource) {
  const teal = new THREE.Color("#0FC6C5");
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 4;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return teal;
    ctx.drawImage(image, 0, 0, 4, 4);
    const d = ctx.getImageData(0, 0, 4, 4).data;
    const sum = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) sum[c] += d[i + c] / 16 / 255;
    return new THREE.Color().setRGB(sum[0], sum[1], sum[2], THREE.SRGBColorSpace).lerp(teal, 0.55);
  } catch {
    return teal;
  }
}

/** The last doorway: nothing in it yet but light. */
export function createLastDoor(shared: SharedUniforms, z: number, size: { w: number; h: number }) {
  const { w, h } = size;
  const group = new THREE.Group();
  const uRing = { value: 1.5 };
  const stone = createStoneMaterial(shared, {
    uHalf: { value: new THREE.Vector2(w / 2 + 0.6, h / 2 + 0.6) },
    uRingZ: { value: 1.4 },
    uRing: { value: 5.5 },
  });
  const glow = createLightMaterial(shared, uRing);
  const body = new THREE.Group();
  body.position.y = h / 2 + 1.2;
  body.add(
    new THREE.Mesh(ring([w + 5, h + 4.2], [w + 1.2, h + 1.2], 1.2, 3.2, 0.08), stone),
    new THREE.Mesh(ring([w + 1.4, h + 1.4], [w, h], 0.05, 1), stone),
    new THREE.Mesh(ring([w + 1.18, h + 1.18], [w + 0.94, h + 0.94], 0.05, 0.08).translate(0, 0, 1.4), glow)
  );
  const light = new THREE.ShaderMaterial({
    uniforms: shared,
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vP;
      void main() {
        vUv = uv;
        vec4 p = modelMatrix * vec4(position, 1.0);
        vP = p.xyz;
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      varying vec2 vUv; varying vec3 vP;
      void main() {
        vec2 p = vUv - 0.5;
        float edge = 0.5 - max(abs(p.x), abs(p.y));
        float smoke = noise(vec2(p.x * 5.0 + uTime * 0.03, p.y * 3.0 - uTime * 0.05)) * 0.6
                    + noise(vec2(p.x * 13.0 - uTime * 0.04, p.y * 7.0 - uTime * 0.08)) * 0.4;
        float horizon = exp(-pow((vUv.y - 0.12) * 3.2, 2.0));
        float veil = 0.018 + 0.17 * horizon + 0.42 * exp(-edge * 26.0);
        vec3 c = mix(uTeal, uCyan, horizon * 0.6) * veil * (0.55 + smoke * 0.75);
        // Seen from the far end of the hall it is a beacon; up close, a dim room.
        c *= 1.0 + smoothstep(35.0, 110.0, distance(cameraPosition, vP)) * 5.0;
        gl_FragColor = vec4(atmosphere(c, vP, 0.25), 1.0);
        ${OUTPUT}
      }`,
  });
  body.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, 0, 0.05), light));
  group.add(body);

  const steps = createStoneMaterial(shared);
  for (let i = 0; i < 4; i++) {
    const rise = 0.3;
    group.add(
      new THREE.Mesh(
        new THREE.BoxGeometry(w + 6 + i * 2.2, rise, 5 + i * 2.4).translate(0, 1.2 - rise * (i + 0.5), 2.2 + i * 0.6),
        steps
      ),
      new THREE.Mesh(
        new THREE.BoxGeometry(w + 5.9 + i * 2.2, 0.03, 0.04).translate(0, 1.2 - rise * (i + 1) + 0.03, 4.72 + i * 1.8),
        glow
      )
    );
  }
  group.position.z = z;
  return group;
}
