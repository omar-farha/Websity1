import * as THREE from "three";
import { cardMaterial, inkMaterial, type CityUniforms } from "./materials";
import type { Site } from "./plan";

export type Landmark = ReturnType<typeof createLandmark>;

/** One project: a building whose front is the client's website. */
export function createLandmark(uniforms: CityUniforms, site: Site, size: { w: number; h: number }) {
  const { w, h } = size;
  const depth = 2.2;
  const foot = 0.9;
  const group = new THREE.Group();
  const card = cardMaterial(uniforms);
  const { material: ink, uStrength } = inkMaterial(uniforms, { opacity: 0.9 });

  const box = (bw: number, bh: number, bd: number, x: number, y: number, z: number, material: THREE.Material = card) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = material === card;
    return mesh;
  };

  // square, steps, tower, and a smaller wing behind so it reads as a building
  const top = foot + h + 0.5;
  group.add(
    box(w + 3.4, 0.2, 7.4, 0, 0.1, 0.9),
    box(w + 1.5, 0.3, depth + 2.2, 0, 0.35, 0.3),
    box(w + 0.6, top - 0.5, depth, 0, 0.5 + (top - 0.5) / 2, 0),
    box(w * 0.55, top * 0.62, 2.4, -w * 0.14, top * 0.31, -depth / 2 - 1.2),
    box(w * 0.3, 0.5, 1.1, w * 0.18, top + 0.25, -0.2)
  );
  const outline = box(w + 3.7, 0.05, 7.7, 0, 0.13, 0.9, ink);
  group.add(outline);

  const front = depth / 2 + 0.03;
  const middle = foot + h / 2 + 0.1;
  const uMap = { value: null as THREE.Texture | null };
  const uCover = { value: new THREE.Vector2(1, 1) };
  const uReady = { value: 0 };
  const uHover = { value: 0 };
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.ShaderMaterial({
      uniforms: { ...uniforms, uMap, uCover, uReady, uHover },
      vertexShader: /* glsl */ `
        varying vec2 vUv; varying vec3 vSpot;
        void main() {
          vUv = uv;
          vec4 p = modelMatrix * vec4(position, 1.0);
          vSpot = p.xyz;
          gl_Position = projectionMatrix * viewMatrix * p;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap; uniform vec2 uCover; uniform float uReady, uRadius, uHover; uniform vec3 uFocus;
        varying vec2 vUv; varying vec3 vSpot;
        void main() {
          vec2 uv = vec2((vUv.x - 0.5) * uCover.x + 0.5, 1.0 - (1.0 - vUv.y) * uCover.y);
          // the screen is unrolled from the top when its picture arrives
          float shown = step(1.0 - vUv.y, uReady * 1.02);
          vec3 c = mix(vec3(0.86, 0.95, 0.95), texture2D(uMap, uv).rgb, shown);
          float away = smoothstep(uRadius * 0.5, uRadius, distance(vSpot.xz, uFocus.xz));
          gl_FragColor = vec4(mix(c, vec3(1.0), away), 1.0);
          #include <colorspace_fragment>
        }`,
    })
  );
  screen.position.set(0, middle, front);
  group.add(screen);

  // the line of light around the screen
  const edge = 0.07;
  const { material: rim, uStrength: uRim } = inkMaterial(uniforms, { opacity: 0.8 });
  group.add(
    box(w + edge * 2, edge, 0.04, 0, middle + h / 2 + edge / 2, front, rim),
    box(w + edge * 2, edge, 0.04, 0, middle - h / 2 - edge / 2, front, rim),
    box(edge, h, 0.04, -w / 2 - edge / 2, middle, front, rim),
    box(edge, h, 0.04, w / 2 + edge / 2, middle, front, rim)
  );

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
    setTexture(texture: THREE.Texture) {
      const image = texture.image as { width: number; height: number };
      const cover = image.width / image.height / (w / h);
      uCover.value.set(cover > 1 ? 1 / cover : 1, cover > 1 ? 1 : cover);
      uMap.value = texture;
    },
    /** Returns true while something is still easing. */
    update(dt: number, grow: number) {
      const target = this.hovered ? 1 : 0;
      hover += (target - hover) * (1 - Math.exp(-dt * 6));
      const wanted = uMap.value && grow > 0.7 ? 1 : 0;
      uReady.value += (wanted - uReady.value) * (1 - Math.exp(-dt * 3.2));
      if (wanted - uReady.value < 0.004) uReady.value = wanted;
      uHover.value = hover;
      uRim.value = 0.75 + hover * 0.25;
      uStrength.value = 0.35 + hover * 0.65;
      const rise = 1 - Math.pow(1 - Math.min(1, Math.max(0, grow * 1.7 - 0.35)), 3);
      group.scale.y = Math.max(rise, 0.001);
      return Math.abs(target - hover) > 0.002 || uReady.value !== wanted;
    },
    get hover() {
      return hover;
    },
  };
}

/** The empty plot at the end: staked out in teal, a building already drawn. */
export function createPlot(uniforms: CityUniforms, site: Site) {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(12, 0.2, 9), cardMaterial(uniforms));
  base.position.y = 0.1;
  base.receiveShadow = base.castShadow = true;
  group.add(base);

  const drawing = new THREE.Group();
  const { material: line } = inkMaterial(uniforms);
  const { material: glass } = inkMaterial(uniforms, { opacity: 0.1 });
  const { material: floor } = inkMaterial(uniforms, { opacity: 0.16 });
  const w = 8.4;
  const d = 5;
  const storey = 1.15;
  const count = 6;
  const bar = (sx: number, sy: number, sz: number, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), line);
    mesh.position.set(x, y, z);
    drawing.add(mesh);
  };
  const t = 0.07;
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) bar(t, storey * count, t, x, (storey * count) / 2, z);
  for (let i = 0; i <= count; i++) {
    const y = i * storey;
    for (const z of [-d / 2, d / 2]) bar(w, t, t, 0, y, z);
    for (const x of [-w / 2, w / 2]) bar(t, t, d, x, y, 0);
    const slab = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), floor);
    slab.position.y = y;
    drawing.add(slab);
  }
  const hull = new THREE.Mesh(new THREE.BoxGeometry(w, storey * count, d), glass);
  hull.position.y = (storey * count) / 2;
  drawing.add(hull);
  drawing.position.y = 0.24;
  group.add(drawing);
  group.position.set(site.x, 0, site.z);
  return {
    group,
    /** 0 is bare ground, 1 the whole building drawn. */
    draw(amount: number) {
      drawing.scale.y = Math.max(0.001, amount);
    },
  };
}
