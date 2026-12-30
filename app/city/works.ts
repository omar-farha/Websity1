import * as THREE from "three";
import { boxes, frame, type Rect } from "./landmark";
import { inkMaterial, poolMaterial, screenMaterial, type CityUniforms } from "./materials";
import type { Site } from "./plan";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => t * t * (3 - 2 * t);

export const FLOOR = 3.1;

/** The services: one tower, one floor each. The floor being read about lights
 * up and slides a screen out over the street. */
export function createTower(uniforms: CityUniforms, card: THREE.Material, site: Site, floors: number, size: { w: number; h: number }) {
  const group = new THREE.Group();
  const w = 9.5;
  const d = 7;
  const base = 1;
  group.add(
    boxes(
      card,
      [
        [w + 5, 0.2, d + 5, 0, 0.1, 0.6],
        [w + 2, 0.4, d + 2, 0, 0.4, 0.3],
        ...Array.from({ length: floors }, (_, i): [number, number, number, number, number, number][] => {
          const y = base + i * FLOOR;
          return [
            [w, 0.5, d, 0, y + 0.25, 0],
            [w - 0.9, FLOOR - 0.5, d - 0.9, 0, y + 0.5 + (FLOOR - 0.5) / 2, 0],
          ];
        }).flat(),
        [w, 0.5, d, 0, base + floors * FLOOR + 0.25, 0],
        [w * 0.35, 1.3, d * 0.4, w * 0.2, base + floors * FLOOR + 1.1, -0.6],
      ],
      true
    )
  );
  const levels = Array.from({ length: floors }, (_, i) => {
    const y = base + i * FLOOR;
    const { material: glow, uStrength } = inkMaterial(uniforms, { opacity: 0 });
    const band = boxes(glow, [[w - 0.8, FLOOR - 0.55, d - 0.8, 0, y + 0.5 + (FLOOR - 0.5) / 2, 0]]);
    const { material: arm, uStrength: uArm } = inkMaterial(uniforms, { opacity: 0 });
    const board = new THREE.Group();
    const { material, ...screen } = screenMaterial(uniforms);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(size.w, size.h), material);
    const back = boxes(card, [[size.w + 0.3, size.h + 0.3, 0.16, 0, 0, -0.1]]);
    board.add(face, back, boxes(arm, frame(size.w, size.h, 0.08, 0.02)));
    board.position.y = y + FLOOR / 2 + 0.2;
    group.add(band, board);
    return { board, screen, uStrength, uArm, center: new THREE.Vector3(site.x, board.position.y, site.z + d / 2 + 2.6) };
  });
  group.position.set(site.x, 0, site.z);
  return {
    group,
    levels,
    setPicture(level: number, texture: THREE.Texture, rect: Rect) {
      const { screen } = levels[level];
      screen.uMap.value = texture;
      screen.uRect.value.set(...rect);
      screen.uReady.value = 1;
    },
    /** `at` is the floor in view; fractions are on the way to the next. */
    show(at: number) {
      levels.forEach((level, i) => {
        const open = ease(clamp01(1.25 - Math.abs(at - i) * 1.9));
        level.board.visible = open > 0.002;
        level.board.position.z = d / 2 - 0.6 + open * 3.2;
        level.board.scale.setScalar(0.25 + open * 0.75);
        level.uStrength.value = open * 0.85;
        level.uArm.value = open;
      });
    },
  };
}

/** A building in four states: staked out, drawn in teal, built, open. With
 * `finish` off it stops at the drawing: the plot that is still free. */
export function createWorks(uniforms: CityUniforms, card: THREE.Material, site: Site, finish: boolean) {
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
    ...[-1, 1].flatMap((x) => [-1, 1].map((z): [number, number, number, number, number, number] => [0.16, 1.1, 0.16, (x * w) / 2, 0.75, (z * d) / 2])),
    [w, t, t, 0, 0.8, d / 2],
    [w, t, t, 0, 0.8, -d / 2],
    [t, t, d, w / 2, 0.8, 0],
    [t, t, d, -w / 2, 0.8, 0],
  ]);
  group.add(stakes);

  const drawing = new THREE.Group();
  const { material: glass } = inkMaterial(uniforms, { opacity: 0.12 });
  const bars: [number, number, number, number, number, number][] = [];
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
  const { material, uMap, uRect, uReady, uHover } = screenMaterial(uniforms);
  if (finish) {
    solid.add(boxes(card, [[w - 0.1, height, d - 0.1, 0, height / 2, 0], [w * 0.4, 0.7, d * 0.4, w * 0.15, height + 0.35, -0.4]], true));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.9, (w - 0.9) * 0.58), material);
    face.position.set(0, height / 2 + 0.3, d / 2 + 0.03);
    const pool = new THREE.Mesh(
      new THREE.PlaneGeometry(w + 9, 11).rotateX(-Math.PI / 2).translate(0, 0.05, d / 2 + 5.5),
      poolMaterial(uniforms, { uReady, uHover })
    );
    solid.add(face, pool);
    solid.position.y = 0.24;
    solid.visible = false;
    group.add(solid);
  }
  group.position.set(site.x, 0, site.z);
  return {
    group,
    center: new THREE.Vector3(site.x, height / 2 + 0.4, site.z),
    setPicture(texture: THREE.Texture, rect: Rect) {
      uMap.value = texture;
      uRect.value.set(...rect);
    },
    /** 0 staked out, 1 drawn, 2 built, 3 open. */
    show(at: number) {
      drawing.scale.y = Math.max(0.001, ease(clamp01(at)));
      if (!finish) return;
      const built = ease(clamp01(at - 1));
      solid.visible = built > 0.001;
      solid.scale.y = Math.max(0.001, built);
      // the drawing has done its job once the doors open
      uLine.value = 1 - clamp01((at - 1.7) * 1.2);
      drawing.visible = stakes.visible = uLine.value > 0.01;
      uReady.value = uMap.value ? ease(clamp01((at - 2) * 1.15)) : 0;
    },
  };
}
