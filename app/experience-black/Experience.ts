import * as THREE from "three";
import type { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { buildArchitecture } from "./architecture";
import { createDust, createShafts } from "./atmosphere";
import { createFloor } from "./floor";
import { createLastDoor, createPortal, type Portal } from "./portal";
import type { Quality } from "./quality";
import { createSharedUniforms } from "./shaders";
import { CHAMBER_Z, DOOR_Z, GALLERY_Z, PORTAL_SPOTS } from "../experience/space";

type Shot = { position: THREE.Vector3; look: THREE.Vector3 };

/** Rectangle of a doorway's screen, in CSS pixels. */
export type ScreenRect = { left: number; top: number; width: number; height: number };

export type ExperienceOptions = {
  canvas: HTMLCanvasElement;
  quality: Quality;
  /** Landscape and portrait screens for each doorway. */
  screens: { wide: string; tall: string }[];
  onFrame?: (rects: ScreenRect[]) => void;
  onLost?: () => void;
};

// Chapters of the walk, in order. Scroll maps to a number along this list.
export const CHAPTERS = { hero: 0, portals: 1, leave: 4, doorFar: 5, doorNear: 6 } as const;

const damp = (a: number, b: number, lambda: number, dt: number) => a + (b - a) * (1 - Math.exp(-lambda * dt));
const ease = (t: number) => t * t * (3 - 2 * t);

/** Owns the renderer, the hall and the camera. It draws only while something
 * is moving: a few seconds after the last input the dust settles and the loop
 * stops until the next scroll, pointer move or hover. */
export class Experience {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(46, 1, 0.1, 260);
  private shared = createSharedUniforms();
  private floor: ReturnType<typeof createFloor>;
  private dust: THREE.Points;
  private portals: Portal[] = [];
  private portalGroup = new THREE.Group();
  private composer: EffectComposer | null = null;
  private shots: Shot[] = [];
  private portrait: boolean | null = null;
  private textures = new Map<string, THREE.Texture>();

  private width = 1;
  private height = 1;
  private scale = 1;
  private chapter = 0;
  private targetChapter = 0;
  private pointer = new THREE.Vector2();
  private targetPointer = new THREE.Vector2();
  private energy = 1;
  private intro = 0;
  private clock = 0;
  private last = 0;
  private raf = 0;
  private visible = true;
  private disposed = false;
  private flight: { portal: Portal; t: number; from: Shot; done: () => void } | null = null;
  private stale = false;
  private slow = 0;
  private measured = 0;

  private look = new THREE.Vector3();
  private tmp = new THREE.Vector3();
  private side = new THREE.Vector3();

  constructor(private options: ExperienceOptions) {
    const { canvas, quality } = options;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !quality.bloom,
      alpha: false,
      stencil: false,
      powerPreference: "high-performance",
      failIfMajorPerformanceCaveat: true,
    });
    // Checking shaders stalls the page while they compile; only useful in development.
    this.renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.setClearColor("#05090C");
    canvas.addEventListener("webglcontextlost", this.onLost);

    const { group, recesses } = buildArchitecture(this.shared);
    this.floor = createFloor(this.shared, quality.mirror);
    this.dust = createDust(this.shared, quality.dust);
    this.scene.add(
      group,
      this.floor.mesh,
      createShafts(this.shared, recesses, quality.shaftSlices),
      this.dust,
      this.portalGroup,
      createLastDoor(this.shared, DOOR_Z, { w: 9, h: 14 })
    );
  }

  /** Compile and size everything before the first visible frame. */
  async prepare() {
    if (this.options.quality.bloom) await this.setupBloom();
    if (this.disposed) return;
    this.resize();
    await this.renderer.compileAsync(this.scene, this.camera).catch(() => {});
    if (this.disposed) return;
    this.wake();
  }

  private async setupBloom() {
    const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }] = await Promise.all([
      import("three/examples/jsm/postprocessing/EffectComposer.js"),
      import("three/examples/jsm/postprocessing/RenderPass.js"),
      import("three/examples/jsm/postprocessing/UnrealBloomPass.js"),
      import("three/examples/jsm/postprocessing/OutputPass.js"),
    ]);
    if (this.disposed) return;
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(this.renderer, target);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.75, 0.82));
    this.composer.addPass(new OutputPass());
  }

  // ---------- layout ----------

  resize = () => {
    this.stale = false;
    const { clientWidth, clientHeight } = this.options.canvas;
    if (!clientWidth || !clientHeight) return;
    this.width = clientWidth;
    this.height = clientHeight;
    const { quality } = this.options;
    const fit = Math.sqrt(quality.maxPixels / (clientWidth * clientHeight));
    const dpr = Math.max(0.6, Math.min(window.devicePixelRatio || 1, quality.maxDpr, fit) * this.scale);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(clientWidth, clientHeight, false);
    this.composer?.setPixelRatio(dpr);
    this.composer?.setSize(clientWidth, clientHeight);
    this.floor.resize(clientWidth * dpr, clientHeight * dpr);
    (this.dust.material as THREE.ShaderMaterial).uniforms.uScale.value = clientHeight * dpr * 0.022;

    this.camera.aspect = clientWidth / clientHeight;
    const portrait = this.camera.aspect < 0.85;
    this.camera.fov = portrait ? 58 : 46;
    this.camera.updateProjectionMatrix();
    if (portrait !== this.portrait) this.buildPortals(portrait);
    this.composeShots();
    this.wake();
  };

  /** Phones get tall doorways showing each site's own mobile design. */
  private buildPortals(portrait: boolean) {
    this.portrait = portrait;
    disposeTree(this.portalGroup);
    this.portalGroup.clear();
    const size = portrait ? { w: 3.1, h: 5.1 } : { w: 6.6, h: 3.08 };
    this.portals = PORTAL_SPOTS.slice(0, this.options.screens.length).map((spot, i) => {
      const placed = portrait ? { x: spot.x * 0.42, z: spot.z, turn: spot.turn * 0.6 } : spot;
      const portal = createPortal(this.shared, i, placed, size);
      this.portalGroup.add(portal.group);
      const { wide, tall } = this.options.screens[i];
      this.loadTexture(portrait ? tall : wide, (texture) => portal.setTexture(texture));
      return portal;
    });
  }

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
      () => console.warn("Doorway image unavailable:", url)
    );
  }

  private composeShots() {
    const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    const portrait = this.portrait ?? false;
    const halfTan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));

    const stops = this.portals.map((portal): Shot => {
      const [w, h] = portal.outer;
      const share = portrait ? 0.8 : this.camera.aspect < 1.3 ? 0.62 : 0.55;
      const distance = Math.max(w / (share * 2 * halfTan * this.camera.aspect), h / ((portrait ? 0.62 : 0.74) * 2 * halfTan));
      const visibleW = 2 * halfTan * distance * this.camera.aspect;
      const visibleH = 2 * halfTan * distance;
      const right = v(portal.normal.z, 0, -portal.normal.x);
      const side = portal.center.x < 0 ? 1 : -1;
      const look = portal.center.clone();
      if (portrait) look.y -= visibleH * 0.13;
      else look.addScaledVector(right, side * visibleW * 0.2);
      const position = look.clone().addScaledVector(portal.normal, distance).addScaledVector(right, side * distance * 0.12);
      position.y = portrait ? 2.6 : 2.1;
      return { position, look };
    });

    this.shots = [
      portrait
        ? { position: v(0.3, 1.5, 8), look: v(0, 3.1, -14) }
        : { position: v(1.15, 1.35, 8), look: v(-0.35, 2.75, -14) },
      ...stops,
      { position: v(0, 2.4, CHAMBER_Z + 10), look: v(0, 6, DOOR_Z) },
      { position: v(0, 2.0, CHAMBER_Z + 6), look: v(0, portrait ? 6.4 : 7.4, DOOR_Z) },
      { position: v(0, 3.0, DOOR_Z + (portrait ? 27 : 21)), look: v(0, portrait ? 6.6 : 7.6, DOOR_Z) },
    ];
  }

  // ---------- input ----------

  setChapter(value: number) {
    if (Math.abs(value - this.targetChapter) < 0.0001) return;
    this.targetChapter = value;
    // Between the gallery and the finale the canvas is covered; cut, don't fly.
    if (Math.abs(value - this.chapter) > 2.5) this.chapter = value;
    this.wake();
  }

  setPointer(x: number, y: number) {
    this.targetPointer.set(x, y);
    this.wake();
  }

  setHover(index: number, on: boolean) {
    if (!this.portals[index]) return;
    this.portals[index].hovered = on;
    this.wake();
  }

  setVisible(visible: boolean) {
    this.visible = visible;
    if (visible) this.wake();
  }

  /** Walk through a doorway, then hand over to the page behind it. */
  enter(index: number, done: () => void) {
    const portal = this.portals[index];
    if (!portal || this.flight) return done();
    portal.hovered = true;
    this.flight = {
      portal,
      t: 0,
      from: { position: this.camera.position.clone(), look: this.look.clone() },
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
    // Resizing clears the canvas, so it has to happen right before a draw.
    if (this.stale) this.resize();
    const elapsed = (now - this.last) / 1000;
    const dt = Math.min(elapsed, 0.05);
    this.last = now;

    const moving = this.update(dt);
    if (this.composer) this.composer.render(dt);
    else this.renderer.render(this.scene, this.camera);
    this.options.onFrame?.(this.portals.map((p) => this.project(p)));
    this.watchSpeed(elapsed);

    // Without input the air slowly comes to rest, then so does the loop.
    this.energy = moving ? 1 : Math.max(0, this.energy - dt / 5);
    if (this.energy > 0 && !this.raf) this.raf = requestAnimationFrame(this.tick);
  };

  private update(dt: number) {
    this.clock += dt * ease(Math.min(1, this.energy * 1.6));
    this.shared.uTime.value = this.clock;
    this.intro = Math.min(1, this.intro + dt / 2.4);
    this.chapter = damp(this.chapter, this.targetChapter, 5.5, dt);
    this.pointer.x = damp(this.pointer.x, this.targetPointer.x, 3.2, dt);
    this.pointer.y = damp(this.pointer.y, this.targetPointer.y, 3.2, dt);
    let moving =
      this.intro < 1 ||
      Math.abs(this.chapter - this.targetChapter) > 0.0005 ||
      this.pointer.distanceTo(this.targetPointer) > 0.002;
    for (const portal of this.portals) moving = portal.update(dt) || moving;

    if (this.flight) {
      this.fly(dt);
      return true;
    }

    const last = this.shots.length - 1;
    const i = Math.min(Math.max(Math.floor(this.chapter), 0), last - 1);
    const t = Math.min(Math.max(this.chapter - i, 0), 1);
    const a = this.shots[i];
    const b = this.shots[i + 1];
    this.camera.position.lerpVectors(a.position, b.position, t);
    // Look ahead on the way in, settle on the doorway late.
    this.look.lerpVectors(a.look, b.look, i === 0 ? ease(t) * t : ease(t));

    // The opening move: a slow drift forward from further back in the dark.
    const settle = Math.pow(1 - this.intro, 3) * Math.max(0, 1 - this.chapter * 2);
    this.camera.position.z += settle * 5;
    this.camera.position.y += settle * 0.5;

    this.side.set(1, 0, 0).applyQuaternion(this.camera.quaternion);
    // A narrow screen shows less of the hall, so the same step reads smaller.
    const sway = this.portrait ? 2.4 : 1;
    this.camera.position.addScaledVector(this.side, this.pointer.x * 0.28 * sway);
    this.camera.position.y += this.pointer.y * 0.14 * sway;

    for (const portal of this.portals) {
      if (portal.hover > 0.001) {
        this.tmp.subVectors(portal.center, this.camera.position).normalize();
        this.camera.position.addScaledVector(this.tmp, ease(Math.min(portal.hover, 1)) * 0.55);
        this.look.lerp(portal.center, portal.hover * 0.07);
      }
    }
    this.camera.lookAt(this.look);
    this.light();
    return moving;
  }

  private fly(dt: number) {
    const flight = this.flight;
    if (!flight) return;
    flight.t = Math.min(1, flight.t + dt / 0.85);
    const k = flight.t * flight.t * (2.2 - 1.2 * flight.t);
    this.tmp.copy(flight.portal.center).addScaledVector(flight.portal.normal, 0.9);
    this.camera.position.lerpVectors(flight.from.position, this.tmp, k);
    this.look.lerpVectors(flight.from.look, flight.portal.center, ease(Math.min(1, flight.t * 1.8)));
    this.camera.lookAt(this.look);
    this.light();
    if (flight.t >= 1) {
      this.flight = null;
      flight.done();
    }
  }

  /** The glow ahead belongs to the gallery first, then to the last doorway. */
  private light() {
    const z = this.camera.position.z;
    const k = THREE.MathUtils.smoothstep(-z, -GALLERY_Z - 16, -GALLERY_Z + 14);
    this.shared.uGlowPos.value.set(0, THREE.MathUtils.lerp(3.6, 8, k), THREE.MathUtils.lerp(GALLERY_Z - 12, DOOR_Z + 2, k));
    this.shared.uGlowPower.value = THREE.MathUtils.lerp(1.25, 1.0, k);
    this.shared.uFogDensity.value = THREE.MathUtils.lerp(0.026, 0.016, k);
  }

  private project(portal: Portal): ScreenRect {
    let l = Infinity;
    let r = -Infinity;
    let t = Infinity;
    let b = -Infinity;
    for (const corner of portal.corners) {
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
    if (this.intro < 0.5 || elapsed > 0.25) return;
    this.measured++;
    if (elapsed > 1 / 42) this.slow++;
    if (this.measured < 60) return;
    if (this.slow > 26) {
      if (this.scale > 0.75) this.scale *= 0.84;
      else if (this.composer) {
        this.composer.dispose();
        this.composer = null;
      } else this.floor.setMirror(false);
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
    this.textures.forEach((texture) => texture.dispose());
    this.floor.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
  }
}

function disposeTree(root: THREE.Object3D) {
  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    mesh.geometry?.dispose();
    const material = mesh.material;
    if (Array.isArray(material)) material.forEach((m) => m.dispose());
    else material?.dispose();
  });
}
