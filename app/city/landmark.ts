import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { inkMaterial, poolMaterial, screenMaterial, type CityUniforms } from "./materials";
import type { Site } from "./plan";

export type Rect = [x: number, y: number, w: number, h: number];
export type Landmark = ReturnType<typeof createLandmark>;

type BoxSpec = [w: number, h: number, d: number, x: number, y: number, z: number];

/** Many boxes, one mesh: every building costs a handful of draw calls. */
export function boxes(material: THREE.Material, specs: BoxSpec[], shadows = false) {
  const parts = specs.map(([w, h, d, x, y, z]) => new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  const mesh = new THREE.Mesh(mergeGeometries(parts), material);
  parts.forEach((p) => p.dispose());
  mesh.castShadow = mesh.receiveShadow = shadows;
  return mesh;
}

/** The strip of light around a screen, centred on the origin. */
export const frame = (w: number, h: number, t: number, z = 0): BoxSpec[] => [
  [w + t * 2, t, 0.04, 0, h / 2 + t / 2, z],
  [w + t * 2, t, 0.04, 0, -h / 2 - t / 2, z],
  [t, h, 0.04, -w / 2 - t / 2, 0, z],
  [t, h, 0.04, w / 2 + t / 2, 0, z],
];

/** The part of a picture that fills a screen, kept to its top edge. */
export function coverRect(texture: THREE.Texture, ratio: number): Rect {
  const image = texture.image as { width: number; height: number };
  const cover = image.width / image.height / ratio;
  const w = cover > 1 ? 1 / cover : 1;
  const h = cover > 1 ? 1 : cover;
  return [(1 - w) / 2, 1 - h, w, h];
}

/** One project: a building whose front is the client's website. */
export function createLandmark(uniforms: CityUniforms, card: THREE.Material, site: Site, size: { w: number; h: number }) {
  const { w, h } = size;
  const depth = 2.2;
  const foot = 0.9;
  const group = new THREE.Group();
  const { material: ink, uStrength } = inkMaterial(uniforms, { opacity: 0.9 });
  const top = foot + h + 0.5;
  const front = depth / 2 + 0.03;
  const middle = foot + h / 2 + 0.1;

  // square, steps, tower, and a smaller wing behind so it reads as a building
  group.add(
    boxes(
      card,
      [
        [w + 2.6, 0.2, 7.2, 0, 0.1, 0.9],
        [w + 1.5, 0.3, depth + 2.2, 0, 0.35, 0.3],
        [w + 0.6, top - 0.5, depth, 0, 0.5 + (top - 0.5) / 2, 0],
        [w * 0.55, top * 0.62, 2.4, -w * 0.14, top * 0.31, -depth / 2 - 1.2],
        // a temple cornice, and a pylon at each side
        [w + 1.5, 0.35, depth + 0.7, 0, top + 0.17, 0],
        [0.9, top + 0.9, depth + 0.5, -w / 2 - 0.75, (top + 0.9) / 2, 0],
        [0.9, top + 0.9, depth + 0.5, w / 2 + 0.75, (top + 0.9) / 2, 0],
      ],
      true
    ),
    boxes(ink, [[w + 2.9, 0.05, 7.5, 0, 0.13, 0.9]])
  );

  const { material, uMap, uRect, uReady, uHover } = screenMaterial(uniforms);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  screen.position.set(0, middle, front);
  const { material: rim, uStrength: uRim } = inkMaterial(uniforms, { opacity: 0.8 });
  const edge = boxes(rim, frame(w, h, 0.09));
  edge.position.copy(screen.position);
  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(w + 9, 11).rotateX(-Math.PI / 2).translate(0, 0, 5.5),
    poolMaterial(uniforms, { uReady, uHover })
  );
  pool.position.set(0, 0.23, depth / 2);
  group.add(screen, edge, pool);

  group.position.set(site.x, 0, site.z);
  group.updateMatrixWorld(true);
  const center = new THREE.Vector3(site.x, middle, site.z + front);
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([x, y]) => new THREE.Vector3(center.x + (x * w) / 2, center.y + (y * h) / 2, center.z));

  let hover = 0;
  return {
    group,
    center,
    corners,
    size,
    hovered: false,
    setPicture(texture: THREE.Texture, rect: Rect) {
      uRect.value.set(...rect);
      uMap.value = texture;
    },
    get ready() {
      return uMap.value !== null;
    },
    /** Returns true while something is still easing. */
    update(dt: number, grow: number) {
      const target = this.hovered ? 1 : 0;
      hover += (target - hover) * (1 - Math.exp(-dt * 6));
      const wanted = uMap.value && grow > 0.6 ? 1 : 0;
      uReady.value += (wanted - uReady.value) * (1 - Math.exp(-dt * 3.2));
      if (wanted - uReady.value < 0.004) uReady.value = wanted;
      uHover.value = hover;
      uRim.value = 0.75 + hover * 0.25;
      uStrength.value = 0.4 + hover * 0.6;
      const rise = 1 - Math.pow(1 - Math.min(1, Math.max(0, grow * 1.7 - 0.35)), 3);
      group.scale.y = Math.max(rise, 0.001);
      return Math.abs(target - hover) > 0.002 || uReady.value !== wanted;
    },
    get hover() {
      return hover;
    },
  };
}
