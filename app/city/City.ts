import * as THREE from "three";
import type { Quality } from "@/app/experience/quality";
import { boxes, coverRect, createLandmark, type Landmark, type Rect } from "./landmark";
import { Palette, createCityUniforms, growingShadow, inkMaterial, waterMaterial } from "./materials";
import { CELL, PLOT, TALL, TOWER, WIDE, WORKS, planCity, riverAt, seeded, type Box, type Layout } from "./plan";
import { createTower, createWorks } from "./works";

/** Where the camera stands along the page. The sections carry these numbers. */
export const BEAT = { hero: 0, project: 1, map: 4, services: 5, studio: 11, works: 12, finale: 16, contact: 17 } as const;
export const FEATURED = 3;

export type ScreenRect = { left: number; top: number; width: number; height: number };
export type CityOptions = {
  canvas: HTMLCanvasElement;
  quality: Quality;
  night: boolean;
  /** One picture with every project on it; `place` says where each one is. */
  sheet: { url: string; columns: number; rows: number; count: number; place: number[] };
  /** Sharp pictures for the featured projects. */
  featured: { wide: string; tall: string }[];
  /** Which project stands on each floor of the services tower. */
  floors: number[];
  /** The project that opens at the end of the building site. */
  showcase: number;
  onFrame?: (rects: ScreenRect[]) => void;
  onLost?: () => void;
};

type Shot = { position: THREE.Vector3; look: THREE.Vector3; radius: number };

const damp = (a: number, b: number, lambda: number, dt: number) => a + (b - a) * (1 - Math.exp(-lambda * dt));
const ease = (t: number) => t * t * (3 - 2 * t);

const SUN = { day: new THREE.Color("#fff8ec"), night: new THREE.Color("#8fd4e6") };
const SKY = { day: new THREE.Color("#f4fbff"), night: new THREE.Color("#5f8796") };
const EARTH = { day: new THREE.Color("#9fc4c4"), night: new THREE.Color("#12303a") };
// Painted card: mostly white, some sand, mist and aqua.
const TINTS = ["#ffffff", "#ffffff", "#f7fbfa", "#ffffff", "#e4f0f0", "#f3e6d2", "#c5e4e3", "#ffffff", "#eadfce", "#9fd3d3"].map((c) => new THREE.Color(c));
const LEAVES = ["#ffffff", "#d9f2e4", "#bfe6dc"].map((c) => new THREE.Color(c));

/** The studio's city, seen from above: every project is a building in it. It
 * draws only while something moves; left alone, the traffic parks. */
export class City {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(24, 1, 4, 420);
  private uniforms = createCityUniforms();
  private palette = new Palette(this.uniforms);
  private paint = {
    ground: this.palette.card("#c3dadb", "#0e1b22"),
    curb: this.palette.card("#e2ecea", "#1a2a32"),
    house: this.palette.card("#ffffff", "#2b3f48", { grows: true, floors: true }),
    leaf: this.palette.card("#4db6a0", "#0f5c58", { grows: true }),
    card: this.palette.card("#ffffff", "#30454e"),
  };
  private sun = new THREE.DirectionalLight();
  private sky = new THREE.HemisphereLight();
  private landmarks: Landmark[] = [];
  private town = new THREE.Group();
  private tower: ReturnType<typeof createTower>;
  private works = createWorks(this.uniforms, this.paint.card, WORKS, true);
  private plot = createWorks(this.uniforms, this.paint.card, PLOT, false);
  private shots: Shot[] = [];
  private pose: Shot = { position: new THREE.Vector3(), look: new THREE.Vector3(), radius: 0 };
  private portrait: boolean | null = null;
  private textures = new Map<string, THREE.Texture>();

  private width = 1;
  private height = 1;
  private scale = 1;
  private chapter = 0;
  private targetChapter = 0;
  private night: number;
  private targetNight: number;
  private pointer = new THREE.Vector2();
  private targetPointer = new THREE.Vector2();
  private energy = 1;
  private clock = 0;
  private last = 0;
  private raf = 0;
  private visible = true;
  private disposed = false;
  private stale = false;
  private slow = 0;
  private measured = 0;
  private flight: { index: number; t: number; from: Shot; done: () => void } | null = null;
  private want: Shot = { position: new THREE.Vector3(), look: new THREE.Vector3(), radius: 0 };
  private tmp = new THREE.Vector3();
  private side = new THREE.Vector3();

  constructor(private options: CityOptions) {
    const { canvas, quality } = options;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
      failIfMajorPerformanceCaveat: true,
    });
    this.renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false; // only while something rises
    canvas.addEventListener("webglcontextlost", this.onLost);

    this.sun.position.set(-28, 90, 36);
    this.sun.target.position.set(36, 0, -20);
    this.sun.castShadow = true;
    const map = quality.name === "high" ? 4096 : 2048;
    this.sun.shadow.mapSize.set(map, map);
    Object.assign(this.sun.shadow.camera, { left: -112, right: 112, top: 78, bottom: -78, near: 10, far: 240 });
    this.sun.shadow.normalBias = 0.09;
    this.sun.shadow.radius = 3;

    this.tower = createTower(this.uniforms, this.paint.card, TOWER, options.floors.length, { w: 8.6, h: 4.84 });
    this.scene.add(this.sky, this.sun, this.sun.target, this.town, this.tower.group, this.works.group, this.plot.group);
    this.night = this.targetNight = options.night ? 1 : 0;
    this.light();
  }

  private light() {
    const n = ease(this.night);
    this.palette.apply(n);
    this.renderer.setClearColor(this.uniforms.uPaper.value);
    this.sun.color.lerpColors(SUN.day, SUN.night, n);
    this.sun.intensity = THREE.MathUtils.lerp(2.05, 1.15, n);
    this.sky.color.lerpColors(SKY.day, SKY.night, n);
    this.sky.groundColor.lerpColors(EARTH.day, EARTH.night, n);
    this.sky.intensity = THREE.MathUtils.lerp(1.75, 1.7, n);
  }

  /** Streets, houses, river and projects, for this shape of screen. */
  private build(portrait: boolean) {
    this.portrait = portrait;
    disposeTree(this.town, false);
    this.town.clear();
    const layout = portrait ? TALL : WIDE;
    const { sheet, featured } = this.options;
    const { sites, buildings, blocks, trees } = planCity(layout, sheet.count);

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(620, 620).rotateX(-Math.PI / 2), this.paint.ground);
    ground.receiveShadow = true;
    const curbs = instances(new THREE.BoxGeometry(1, 1, 1), this.paint.curb, blocks);
    curbs.receiveShadow = true;
    const houses = instances(new THREE.BoxGeometry(1, 1, 1), this.paint.house, buildings, TINTS);
    const crowns = instances(new THREE.IcosahedronGeometry(0.5, 1), this.paint.leaf, trees, LEAVES);
    for (const mesh of [houses, crowns]) {
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.customDepthMaterial = growingShadow(this.uniforms);
    }
    this.town.add(ground, curbs, houses, crowns, this.river(layout), ...this.streets(layout));

    this.landmarks = sites.map((site, i) => {
      const close = i < FEATURED;
      const size = portrait ? (close ? { w: 4.7, h: 7.9 } : { w: 8.8, h: 4.95 }) : close ? { w: 10, h: 4.9 } : { w: 8.6, h: 4.5 };
      const landmark = createLandmark(this.uniforms, this.paint.card, site, size);
      this.town.add(landmark.group);
      if (close && featured[i]) {
        const url = portrait ? featured[i].tall : featured[i].wide;
        this.loadTexture(url, (texture) => landmark.setPicture(texture, coverRect(texture, size.w / size.h)));
      }
      return landmark;
    });
    this.loadTexture(sheet.url, (texture) => {
      this.landmarks.forEach((landmark, i) => {
        if (!landmark.ready && !(portrait && i < FEATURED)) landmark.setPicture(texture, this.tile(i, landmark.size.w / landmark.size.h));
      });
      this.options.floors.forEach((project, level) => this.tower.setPicture(level, texture, this.tile(project, 16 / 9)));
      this.works.setPicture(texture, this.tile(this.options.showcase, 1 / 0.58));
    });
    this.renderer.shadowMap.needsUpdate = true;
  }

  /** One project's place on the shared sheet, trimmed to a screen's shape. */
  private tile(index: number, ratio: number): Rect {
    const { columns, rows, place } = this.options.sheet;
    const spot = place[index];
    const cover = 16 / 9 / ratio;
    const w = cover > 1 ? 1 / cover : 1;
    const h = cover > 1 ? 1 : cover;
    // a hair inside the edge, so neighbours never bleed in
    const inset = 0.004;
    const x = (spot % columns) + (1 - w) / 2;
    const y = rows - 1 - Math.floor(spot / columns) + (1 - h);
    return [(x + inset) / columns, (y + inset) / rows, (w - inset * 2) / columns, (h - inset * 2) / rows];
  }

  private river(layout: Layout) {
    const steps = 60;
    const from = 90;
    const to = -170;
    const geometry = new THREE.PlaneGeometry(1, 1, 1, steps);
    const position = geometry.attributes.position;
    for (let i = 0; i <= steps; i++) {
      const z = from + ((to - from) * i) / steps;
      const x = riverAt(layout, z);
      position.setXYZ(i * 2, x - layout.river.half, 0.05, z);
      position.setXYZ(i * 2 + 1, x + layout.river.half, 0.05, z);
    }
    const material = waterMaterial(this.uniforms);
    material.side = THREE.DoubleSide;
    return new THREE.Mesh(geometry, material);
  }

  /** Avenues drawn in teal, bridges, and small cars gliding along the streets. */
  private streets(layout: Layout) {
    const lines: Box[] = [];
    const cars: Box[] = [];
    const lanes: number[] = [];
    const bridges: [number, number, number, number, number, number][] = [];
    const random = seeded(77);
    for (let i = -21; i <= 21; i++) {
      const at = i * CELL + CELL / 2;
      for (const alongZ of [0, 1]) {
        if (alongZ && (at < -88 || Math.abs(at - layout.river.x) < layout.river.half + layout.river.bend + 1.5)) continue;
        if (!alongZ && at > 72) continue;
        const crosses = !alongZ && i % 2 === 0;
        if (alongZ ? (i + 40) % 4 === 0 : crosses) {
          lines.push({ x: alongZ ? at : 40, y: 0.08, z: alongZ ? -30 : at, w: alongZ ? 0.09 : 280, h: 0.02, d: alongZ ? 200 : 0.09, delay: 0 });
        }
        if (crosses) {
          const x = riverAt(layout, at);
          const span = layout.river.half * 2 + 1.6;
          bridges.push([span, 0.16, 1.7, x, 0.02, at], [span, 0.3, 0.12, x, 0.2, at + 0.85], [span, 0.3, 0.12, x, 0.2, at - 0.85]);
        }
        if (!alongZ && !crosses) continue;
        for (let c = 0; c < 6; c++) {
          const way = c % 2 ? 1 : -1;
          const lane = at + way * 0.42;
          cars.push({ x: alongZ ? lane : 0, y: 0.24, z: alongZ ? 0 : lane, w: alongZ ? 0.3 : 0.72, h: 0.24, d: alongZ ? 0.72 : 0.3, delay: 0 });
          lanes.push(random() * 240, way * (1.4 + random() * 1.8), alongZ, random() < 0.35 ? 1 : 0);
        }
      }
    }
    const drawn = instances(new THREE.BoxGeometry(1, 1, 1), inkMaterial(this.uniforms, { opacity: 0.6 }).material, lines);
    const moving = instances(new THREE.BoxGeometry(1, 1, 1), inkMaterial(this.uniforms, { traffic: true }).material, cars);
    moving.geometry.setAttribute("aLane", new THREE.InstancedBufferAttribute(new Float32Array(lanes), 4));
    return [drawn, moving, boxes(this.paint.curb, bridges, true)];
  }

  async prepare() {
    this.resize();
    await this.renderer.compileAsync(this.scene, this.camera).catch(() => {});
    if (!this.disposed) this.wake();
  }

  // ---------- layout ----------

  resize = () => {
    this.stale = false;
    const { clientWidth, clientHeight } = this.options.canvas;
    if (!clientWidth || !clientHeight) return;
    this.width = clientWidth;
    this.height = clientHeight;
    const { quality } = this.options;
    const fit = Math.sqrt((quality.maxPixels * 1.35) / (clientWidth * clientHeight));
    this.renderer.setPixelRatio(Math.max(0.6, Math.min(window.devicePixelRatio || 1, 2, fit) * this.scale));
    this.renderer.setSize(clientWidth, clientHeight, false);
    this.camera.aspect = clientWidth / clientHeight;
    this.camera.updateProjectionMatrix();
    const portrait = this.camera.aspect < 0.85;
    if (portrait !== this.portrait) this.build(portrait);
    this.composeShots();
    this.wake();
  };

  private loadTexture(url: string, apply: (t: THREE.Texture) => void) {
    const cached = this.textures.get(url);
    if (cached) return apply(cached);
    new THREE.TextureLoader().load(
      url,
      (texture) => {
        if (this.disposed) return texture.dispose();
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
        this.textures.set(url, texture);
        apply(texture);
        this.wake();
      },
      undefined,
      () => console.warn("Building image unavailable:", url)
    );
  }

  private composeShots() {
    const portrait = this.portrait ?? false;
    const { aspect } = this.camera;
    const halfTan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    /** A camera `distance` away, with the subject moved within the frame. */
    const shot = (subject: THREE.Vector3, from: [number, number, number], distance: number, shiftX: number, shiftY: number, radius: number): Shot => {
      const back = new THREE.Vector3(...from).normalize();
      const right = new THREE.Vector3(0, 1, 0).cross(back).normalize();
      const up = back.clone().cross(right);
      const look = subject.clone();
      look.addScaledVector(right, -shiftX * 2 * halfTan * distance * aspect);
      look.addScaledVector(up, -shiftY * 2 * halfTan * distance);
      return { position: look.clone().addScaledVector(back, distance), look, radius };
    };
    /** Far enough away for something this size to fill part of the frame. */
    const fill = (w: number, h: number, shareX: number, shareY: number) =>
      Math.max(w / (shareX * 2 * halfTan * aspect), h / (shareY * 2 * halfTan));

    // Narrow windows step back until both sides of the ring are in view.
    const wide = Math.max(1, 1.72 / aspect);
    const hero = portrait
      ? shot(new THREE.Vector3(0, 0, -8), [0.03, 0.92, 1], 232 * Math.max(1, 0.47 / aspect), 0, 0.005, 210)
      : shot(new THREE.Vector3(0, 0, -17), [0.1, 0.84, 1], 147 * wide, 0, -0.03, 180);
    const map = portrait
      ? shot(new THREE.Vector3(0, 0, -8), [-0.05, 1.12, 1], 236 * Math.max(1, 0.47 / aspect), 0, 0, 210)
      : shot(new THREE.Vector3(0, 0, -21), [-0.16, 1.05, 1], 153 * wide, 0, -0.03, 185);
    const stops = Array.from({ length: FEATURED }, (_, i) => {
      const landmark = this.landmarks[i];
      if (!landmark) return hero;
      const { w, h } = landmark.size;
      const side = i % 2 ? -1 : 1;
      const distance = fill(w, h, portrait ? 0.6 : aspect < 1.3 ? 0.58 : 0.48, portrait ? 0.42 : 0.6);
      return shot(landmark.center, [side * 0.34, 0.42, 1], distance, portrait ? 0 : -side * 0.2, portrait ? 0.13 : 0, 74);
    });
    const floors = this.tower.levels.map((level, i) =>
      shot(
        level.center,
        [(i % 2 ? -1 : 1) * (portrait ? 0.3 : 0.42), i === 0 ? 0.36 : 0.2 + (i % 3) * 0.06, 1],
        fill(8.6, 4.84, portrait ? 0.82 : 0.44, 0.52),
        portrait ? 0 : 0.21,
        portrait ? 0.17 : 0,
        78
      )
    );
    const studio = shot(new THREE.Vector3(56, 0, -34), [0.55, 0.62, 1], 160, 0, 0, 150);
    const { center } = this.works;
    const site = (yaw: number, lift: number, share: number) =>
      shot(center, [yaw, lift, 1], fill(10.5, 8, portrait ? share * 1.75 : share, 0.62), portrait ? 0 : -0.2, portrait ? 0.15 : 0, 80);
    this.shots = [
      hero,
      ...stops,
      map,
      ...floors,
      studio,
      site(-0.62, 0.7, 0.42),
      site(-0.3, 0.5, 0.44),
      site(0.12, 0.4, 0.46),
      site(0.34, 0.3, 0.5),
      shot(this.plot.center, [-0.42, 0.5, 1], portrait ? 74 : 62, 0, portrait ? -0.17 : -0.2, 100),
      shot(new THREE.Vector3(60, 0, -34), [-0.5, 0.7, 1], portrait ? 170 : 150, 0, 0, 170),
    ];
    if (!this.pose.radius) this.setPose(hero);
  }

  private setPose(shot: Shot) {
    this.pose.position.copy(shot.position);
    this.pose.look.copy(shot.look);
    this.pose.radius = shot.radius;
  }

  // ---------- input ----------

  setChapter(value: number) {
    if (Math.abs(value - this.targetChapter) < 0.0001) return;
    this.targetChapter = value;
    this.wake();
  }

  setNight(night: boolean) {
    this.targetNight = night ? 1 : 0;
    this.wake();
  }

  setPointer(x: number, y: number) {
    this.targetPointer.set(x, y);
    this.wake();
  }

  setHover(index: number, on: boolean) {
    const landmark = this.landmarks[index];
    if (!landmark || landmark.hovered === on) return;
    landmark.hovered = on;
    this.wake();
  }

  setVisible(visible: boolean) {
    this.visible = visible;
    if (visible) this.wake();
  }

  /** Fly into a building's screen, then hand over to the page behind it. */
  enter(index: number, done: () => void) {
    if (!this.landmarks[index] || this.flight) return done();
    this.flight = {
      index,
      t: 0,
      from: { position: this.camera.position.clone(), look: this.pose.look.clone(), radius: this.pose.radius },
      done,
    };
    this.wake();
  }

  // ---------- loop ----------

  private wake() {
    this.energy = 1;
    if (this.raf || !this.visible || this.disposed) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    this.raf = 0;
    if (this.disposed || !this.visible) return;
    if (this.stale) this.resize();
    const elapsed = (now - this.last) / 1000;
    const dt = Math.min(elapsed, 0.05);
    this.last = now;
    const moving = this.update(dt);
    this.renderer.render(this.scene, this.camera);
    this.options.onFrame?.(this.landmarks.map((l) => this.project(l)));
    this.watchSpeed(elapsed);
    this.energy = moving ? 1 : Math.max(0, this.energy - dt / 12);
    if (this.energy > 0 && !this.raf) this.raf = requestAnimationFrame(this.tick);
  };

  private update(dt: number) {
    const u = this.uniforms;
    this.clock += dt * ease(Math.min(1, this.energy * 1.6));
    u.uTime.value = this.clock;
    // A menu jump crosses many scenes at once; what is built follows at once.
    if (Math.abs(this.targetChapter - this.chapter) > 2.2) this.chapter = this.targetChapter;
    this.chapter = damp(this.chapter, this.targetChapter, 5.5, dt);
    this.pointer.x = damp(this.pointer.x, this.targetPointer.x, 3.2, dt);
    this.pointer.y = damp(this.pointer.y, this.targetPointer.y, 3.2, dt);

    // The opening: the city builds itself, from the middle outwards.
    const rising = u.uGrow.value < 1;
    if (rising) {
      u.uGrow.value = Math.min(1, u.uGrow.value + dt / 2.6);
      this.renderer.shadowMap.needsUpdate = true;
    }
    const dusk = this.night !== this.targetNight;
    if (dusk) {
      const step = dt / 1.3;
      this.night = this.targetNight > this.night ? Math.min(1, this.night + step) : Math.max(0, this.night - step);
      this.light();
    }
    const travelling = Math.abs(this.chapter - this.targetChapter) > 0.0005;
    let moving = rising || dusk || travelling || this.pointer.distanceTo(this.targetPointer) > 0.002;
    for (const landmark of this.landmarks) moving = landmark.update(dt, u.uGrow.value) || moving;
    this.tower.show(this.chapter - BEAT.services);
    this.works.show(this.chapter - BEAT.works);
    this.plot.show(this.chapter - (BEAT.finale - 1));
    // The buildings on the site throw a shadow once they stand.
    if (travelling && this.chapter > BEAT.studio && this.chapter < BEAT.works + 3) this.renderer.shadowMap.needsUpdate = true;

    if (this.flight) {
      this.fly(dt);
      return true;
    }

    const lastShot = this.shots.length - 1;
    const i = Math.min(Math.max(Math.floor(this.targetChapter), 0), lastShot - 1);
    const t = Math.min(Math.max(this.targetChapter - i, 0), 1);
    const from = this.shots[i];
    const to = this.shots[i + 1];
    const { want, pose } = this;
    want.position.lerpVectors(from.position, to.position, t);
    want.look.lerpVectors(from.look, to.look, t);
    want.radius = THREE.MathUtils.lerp(from.radius, to.radius, t);
    // Between two projects the view lifts, like a hop across the rooftops.
    const hop = Math.sin(Math.PI * t) * (i > 0 && i < FEATURED ? 12 : 0);
    want.position.y += hop;
    want.position.z += hop * 0.7;
    const follow = 1 - Math.exp(-5.5 * dt);
    pose.position.lerp(want.position, follow);
    pose.look.lerp(want.look, follow);
    pose.radius += (want.radius - pose.radius) * follow;
    if (pose.position.distanceToSquared(want.position) > 0.0004) moving = true;

    this.camera.position.copy(pose.position);
    this.camera.lookAt(pose.look);
    this.side.set(1, 0, 0).applyQuaternion(this.camera.quaternion);
    // The mouse, a finger or a tilt leans the view; left alone it drifts a little.
    const reach = pose.position.distanceTo(pose.look) * (this.portrait ? 0.09 : 0.055);
    this.camera.position.addScaledVector(this.side, (this.pointer.x + Math.sin(this.clock * 0.22) * 0.35) * reach);
    this.camera.position.y += this.pointer.y * reach * 0.6;
    for (const landmark of this.landmarks) {
      if (landmark.hover > 0.001) {
        this.tmp.subVectors(landmark.center, this.camera.position);
        this.camera.position.addScaledVector(this.tmp, ease(Math.min(landmark.hover, 1)) * 0.03);
      }
    }
    this.camera.lookAt(pose.look);
    u.uFocus.value.copy(pose.look).setY(0);
    u.uRadius.value = pose.radius + hop;
    return moving;
  }

  private fly(dt: number) {
    const flight = this.flight;
    if (!flight) return;
    const { center } = this.landmarks[flight.index];
    flight.t = Math.min(1, flight.t + dt / 0.85);
    const k = ease(flight.t);
    this.tmp.copy(center);
    this.tmp.z += 7;
    this.camera.position.lerpVectors(flight.from.position, this.tmp, k);
    this.pose.look.lerpVectors(flight.from.look, center, ease(Math.min(1, flight.t * 1.6)));
    this.camera.lookAt(this.pose.look);
    if (flight.t >= 1) {
      this.flight = null;
      flight.done();
    }
  }

  private project(landmark: Landmark): ScreenRect {
    let l = Infinity;
    let r = -Infinity;
    let t = Infinity;
    let b = -Infinity;
    for (const corner of landmark.corners) {
      this.tmp.copy(corner).project(this.camera);
      if (this.tmp.z > 1) return { left: 0, top: 0, width: 0, height: 0 };
      const x = (this.tmp.x * 0.5 + 0.5) * this.width;
      const y = (0.5 - this.tmp.y * 0.5) * this.height;
      l = Math.min(l, x);
      r = Math.max(r, x);
      t = Math.min(t, y);
      b = Math.max(b, y);
    }
    return { left: l, top: t, width: r - l, height: b - t };
  }

  /** Trade sharpness for smoothness when frames keep arriving late. */
  private watchSpeed(elapsed: number) {
    if (this.uniforms.uGrow.value < 1 || elapsed > 0.25) return;
    this.measured++;
    if (elapsed > 1 / 42) this.slow++;
    if (this.measured < 60) return;
    if (this.slow > 26 && this.scale > 0.6) {
      this.scale *= 0.84;
      this.stale = true;
    }
    this.measured = this.slow = 0;
  }

  private onLost = (event: Event) => {
    event.preventDefault();
    this.options.onLost?.();
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.options.canvas.removeEventListener("webglcontextlost", this.onLost);
    disposeTree(this.scene);
    this.sun.shadow.map?.dispose();
    this.textures.forEach((texture) => texture.dispose());
    this.renderer.dispose();
  }
}

function instances(geometry: THREE.BufferGeometry, material: THREE.Material, boxes: Box[], tints?: THREE.Color[]) {
  geometry.setAttribute("aDelay", new THREE.InstancedBufferAttribute(new Float32Array(boxes.map((b) => b.delay)), 1));
  const mesh = new THREE.InstancedMesh(geometry, material, boxes.length);
  const o = new THREE.Object3D();
  boxes.forEach((b, i) => {
    o.position.set(b.x, b.y, b.z);
    o.scale.set(b.w, b.h, b.d);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    if (tints) mesh.setColorAt(i, tints[Math.floor((b.tint ?? 0) * tints.length)]);
  });
  mesh.frustumCulled = false;
  return mesh;
}

/** Painted materials are shared, so a rebuild keeps them. */
function disposeTree(root: THREE.Object3D, materials = true) {
  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    mesh.geometry?.dispose();
    (mesh.customDepthMaterial as THREE.Material | undefined)?.dispose();
    if (object instanceof THREE.InstancedMesh) object.dispose();
    const material = mesh.material;
    if (!materials && material instanceof THREE.MeshLambertMaterial) return;
    if (Array.isArray(material)) material.forEach((m) => m.dispose());
    else material?.dispose();
  });
}
