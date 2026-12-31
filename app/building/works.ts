import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { inkMaterial, poolMaterial, screenMaterial, type SiteUniforms } from "./materials";

export type Rect = [x: number, y: number, w: number, h: number];
type Spec = [w: number, h: number, d: number, x: number, y: number, z: number];

/** Many boxes, one mesh, one draw call. */
export function boxes(material: THREE.Material, specs: Spec[], shadows = false) {
  const parts = specs.map(([w, h, d, x, y, z]) => new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  const mesh = new THREE.Mesh(mergeGeometries(parts), material);
  parts.forEach((p) => p.dispose());
  mesh.castShadow = mesh.receiveShadow = shadows;
  return mesh;
}

const line2 = (uniforms: SiteUniforms) => inkMaterial(uniforms, { opacity: 0.7 }).material;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => t * t * (3 - 2 * t);

/** The screen on the finished building: the shape of the cover pictures. */
export const SIGN = { w: 8.8, h: 4.05 };

/** A building in four states: staked out, drawn in teal, built, open. */
export function createWorks(uniforms: SiteUniforms, card: THREE.Material, paint: THREE.Material, glazing: THREE.Material) {
  const group = new THREE.Group();
  const w = 9.4;
  const d = 5;
  const storey = 1.15;
  const count = 6;
  const height = storey * count;
  group.add(boxes(card, [[w + 4, 0.2, d + 4, 0, 0.1, 0.4]], true));

  const { material: line, uStrength: uLine } = inkMaterial(uniforms);
  const t = 0.08;
  // four stakes and a string: the plot on day one
  const stakes = boxes(line, [
    ...[-1, 1].flatMap((x) => [-1, 1].map((z): Spec => [0.16, 1.1, 0.16, (x * w) / 2, 0.75, (z * d) / 2])),
    [w, t, t, 0, 0.8, d / 2],
    [w, t, t, 0, 0.8, -d / 2],
    [t, t, d, w / 2, 0.8, 0],
    [t, t, d, -w / 2, 0.8, 0],
  ]);
  group.add(stakes);

  const drawing = new THREE.Group();
  const { material: glass } = inkMaterial(uniforms, { opacity: 0.12 });
  const bars: Spec[] = [];
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) bars.push([t, height, t, x, height / 2, z]);
  for (let i = 0; i <= count; i++) {
    for (const z of [-d / 2, d / 2]) bars.push([w, t, t, 0, i * storey, z]);
    for (const x of [-w / 2, w / 2]) bars.push([t, t, d, x, i * storey, 0]);
  }
  drawing.add(boxes(line, bars));
  const slabs = Array.from({ length: count + 1 }, (_, i) => i * storey);
  drawing.add(boxes(glass, slabs.map((y) => [w, 0.02, d, 0, y, 0])));
  drawing.position.y = 0.24;
  group.add(drawing);

  const solid = new THREE.Group();
  const { material, uMap, uRect, uReady } = screenMaterial(uniforms);
  solid.add(boxes(card, [[w - 0.1, height, d - 0.1, 0, height / 2, 0], [w + 0.25, 0.22, d + 0.25, 0, height + 0.1, 0], [w * 0.34, 0.9, d * 0.4, w * 0.18, height + 0.55, -0.4]], true));
  // shop windows and a door along the street, rooms up both sides
  const rooms: Spec[] = [];
  for (const x of [-3.5, -2.1, 2.1, 3.5]) rooms.push([1.15, 1.05, 0.06, x, 0.78, d / 2]);
  rooms.push([1.7, 1.35, 0.06, 0, 0.72, d / 2]);
  for (let floor = 0; floor < count; floor++)
    for (const z of [-1.7, -0.57, 0.57, 1.7]) for (const x of [-1, 1]) rooms.push([0.06, 0.62, 0.72, (x * w) / 2 - x * 0.04, floor * storey + 0.62, z]);
  solid.add(boxes(glazing, rooms));
  solid.add(boxes(paint, [[w - 0.5, 0.1, 1, 0, 1.6, d / 2 + 0.4]], true));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(SIGN.w, SIGN.h), material);
  face.position.set(0, height - 0.35 - SIGN.h / 2, d / 2 + 0.03);
  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(w + 9, 11).rotateX(-Math.PI / 2).translate(0, 0.05, d / 2 + 5.5),
    poolMaterial(uniforms, { uReady })
  );
  solid.add(face, pool);
  solid.position.y = 0.24;
  solid.visible = false;
  group.add(solid);

  // A tower crane lifts the floors into place, and leaves with the builders.
  const crane = new THREE.Group();
  const mast = height + 5.2;
  const ribs = Array.from({ length: 11 }, (_, i): Spec => [0.62, 0.07, 0.62, 0, 0.5 + i * 1.02, 0]);
  crane.add(boxes(paint, [[1.9, 0.5, 1.9, 0, 0.25, 0], ...[-0.27, 0.27].flatMap((x) => [-0.27, 0.27].map((z): Spec => [0.09, mast, 0.09, x, mast / 2, z])), ...ribs], true));
  const arm = new THREE.Group();
  arm.add(
    boxes(paint, [[11.4, 0.12, 0.12, 4.2, 0.55, 0], [11.4, 0.12, 0.5, 4.2, 0, 0], ...Array.from({ length: 12 }, (_, i): Spec => [0.08, 0.55, 0.08, -1.2 + i * 0.96, 0.28, 0]), [0.9, 1, 0.9, 0, -0.3, 0], [0.12, 1.6, 0.12, 0, 1.1, 0]], true),
    boxes(card, [[1.3, 1, 0.9, -1.7, -0.35, 0]], true)
  );
  arm.position.y = mast;
  const hook = new THREE.Group();
  const cable = boxes(line2(uniforms), [[0.035, 1, 0.035, 0, -0.5, 0]]);
  hook.add(cable, boxes(card, [[2.6, 0.22, 1.6, 0, 0, 0]], true));
  hook.position.x = 7;
  arm.add(hook);
  crane.add(arm);
  crane.position.set(-w / 2 - 2.6, 0.2, -d / 2 - 0.4);
  // what is waiting on the ground
  const stock = boxes(
    paint,
    [[1.7, 0.35, 1, w / 2 + 3.4, 0.38, 2.2], [1.5, 0.35, 0.9, w / 2 + 3.5, 0.73, 2.25], [0.9, 0.7, 0.9, w / 2 + 3.2, 0.55, -0.6]],
    true
  );
  group.add(crane, stock);
  return {
    group,
    center: new THREE.Vector3(0, height / 2 + 0.4, 0),
    setPicture(texture: THREE.Texture, rect: Rect) {
      uMap.value = texture;
      uRect.value.set(...rect);
    },
    /** 0 staked out, 1 drawn, 2 built, 3 open. */
    show(at: number, time: number) {
      const leaving = ease(clamp01((at - 2.05) * 1.6));
      crane.position.y = 0.2 - leaving * (mast + 4);
      crane.visible = stock.visible = leaving < 0.99;
      stock.position.y = -leaving * 2;
      arm.rotation.y = -0.35 + Math.sin(at * 2.6 + time * 0.12) * 0.32;
      const drop = Math.max(0.8, mast - 0.2 - (1.5 + ease(clamp01(at - 1)) * (height + 0.4)));
      hook.position.y = -drop;
      cable.scale.y = drop;
      drawing.scale.y = Math.max(0.001, ease(clamp01(at)));
      const built = ease(clamp01(at - 1));
      solid.visible = built > 0.04;
      solid.scale.y = Math.max(0.001, built);
      // the drawing has done its job once the doors open
      uLine.value = 1 - clamp01((at - 1.7) * 1.2);
      drawing.visible = stakes.visible = uLine.value > 0.01;
      uReady.value = uMap.value ? ease(clamp01((at - 2) * 1.15)) : 0;
    },
  };
}
