import * as THREE from "three";
import type { Quality } from "@/app/lib/quality";
import { Palette, createUniforms, inkMaterial } from "./materials";
import { SIGN, boxes, createWorks } from "./works";

export type BuildingOptions = {
  canvas: HTMLCanvasElement;
  quality: Quality;
  night: boolean;
  /** Where the words are: the building stands on the other side. */
  words: "left" | "right";
  /** The website on the finished building. */
  picture: string;
  onLost: () => void;
};
type Shot = { position: THREE.Vector3; look: THREE.Vector3 };

const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
const ease = (t: number) => t * t * (3 - 2 * t);
const tone = (day: string, night: string) => ({ day: new THREE.Color(day), night: new THREE.Color(night) });
const SUN = tone("#fff8ec", "#8fd4e6");
const SKY = tone("#f4fbff", "#5f8796");
const EARTH = tone("#9fc4c4", "#12303a");

/** A plot of land on which a website goes up like a building, moved by the
 * scroll. It draws only while something moves. */
export class Building {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(24, 1, 4, 420);
  private uniforms = createUniforms();
  private palette = new Palette(this.uniforms);
  private sun = new THREE.DirectionalLight();
  private sky = new THREE.HemisphereLight();
  private works;
  private texture: THREE.Texture | null = null;
  private shots: Shot[] = [];
  private pose: Shot | null = null;
  private step = 0;
  private targetStep = 0;
  private night: number;
  private targetNight: number;
  private pointer = new THREE.Vector2();
  private targetPointer = new THREE.Vector2();
  private want = new THREE.Vector3();
  private energy = 1;
  private clock = 0;
  private last = 0;
  private raf = 0;
  private visible = false;
  private disposed = false;
  private scale = 1;
  private stale = false;
  private slow = 0;
  private measured = 0;

  constructor(private options: BuildingOptions) {
    const { canvas, quality } = options;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
    this.renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    canvas.addEventListener("webglcontextlost", this.onLost);

    this.sun.position.set(-32, 45, 28);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.setScalar(quality.name === "high" ? 2048 : 1024);
    Object.assign(this.sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 10, far: 120 });
    this.sun.shadow.normalBias = 0.06;
    this.sun.shadow.radius = 3;

    const { palette, uniforms } = this;
    this.works = createWorks(uniforms, palette.card("#ffffff", "#30454e"), palette.card("#f2b84b", "#a8762a"), palette.card("#8fc3c8", "#f0c274"));
    this.scene.add(this.sky, this.sun, this.works.group, ...this.ground());
    this.night = this.targetNight = options.night ? 1 : 0;
    this.light();
    this.loadPicture();
  }

  /** Open ground around the plot: survey lines and a few trees. */
  private ground() {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), this.palette.card("#c3dadb", "#0e1b22"));
    plane.receiveShadow = true;
    const lines = Array.from({ length: 27 }, (_, i) => (i - 13) * 4).flatMap((at): [number, number, number, number, number, number][] => [
      [0.05, 0.02, 108, at, 0.04, 0],
      [108, 0.02, 0.05, 0, 0.04, at],
    ]);
    let seed = 5;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const spots = Array.from({ length: 26 }, () => {
      const turn = random() * Math.PI * 2;
      const away = 13 + random() * 16;
      return { x: Math.cos(turn) * away, z: Math.sin(turn) * away - 6, size: 1.5 + random() * 1.3 };
    }).filter((t) => t.z < 2 || Math.abs(t.x) > 13);
    const trees = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 1), this.palette.card("#4db6a0", "#0f5c58"), spots.length);
    const o = new THREE.Object3D();
    spots.forEach(({ x, z, size }, i) => {
      o.position.set(x, size / 2 + 0.1, z);
      o.scale.set(size, size * 1.1, size);
      o.updateMatrix();
      trees.setMatrixAt(i, o.matrix);
    });
    trees.castShadow = true;
    trees.frustumCulled = false;
    return [plane, boxes(inkMaterial(this.uniforms, { opacity: 0.22 }).material, lines), trees];
  }

  private loadPicture() {
    if (!this.options.picture) return;
    new THREE.TextureLoader().load(
      this.options.picture,
      (texture) => {
        if (this.disposed) return texture.dispose();
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
        this.texture = texture;
        // fills the screen, kept to the top edge of the picture
        const image = texture.image as { width: number; height: number };
        const cover = image.width / image.height / (SIGN.w / SIGN.h);
        const [w, h] = cover > 1 ? [1 / cover, 1] : [1, cover];
        this.works.setPicture(texture, [(1 - w) / 2, 1 - h, w, h]);
        this.renderer.initTexture(texture);
        this.wake();
      },
      undefined,
      () => console.warn("Building picture unavailable:", this.options.picture)
    );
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

  async prepare() {
    this.resize();
    await this.renderer.compileAsync(this.scene, this.camera).catch(() => {});
    if (this.disposed) return;
    // Drawn once before anyone sees it, so arriving does not stutter.
    this.works.show(2, 0);
    this.renderer.render(this.scene, this.camera);
    this.works.show(this.step, 0);
    this.renderer.render(this.scene, this.camera);
    this.wake();
  }

  resize = () => {
    this.stale = false;
    const { clientWidth: w, clientHeight: h } = this.options.canvas;
    if (!w || !h) return;
    const fit = Math.sqrt(this.options.quality.maxPixels / (w * h));
    this.renderer.setPixelRatio(Math.max(0.6, Math.min(window.devicePixelRatio || 1, 2, fit) * this.scale));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.compose();
    this.wake();
  };

  /** One camera position for each stage, circling as the building rises. */
  private compose() {
    const { aspect } = this.camera;
    const portrait = aspect < 0.85;
    const half = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const side = this.options.words === "right" ? -0.19 : 0.19;
    const shot = (yaw: number, lift: number, share: number): Shot => {
      const distance = Math.max(11.5 / ((portrait ? share * 1.75 : share) * 2 * half * aspect), 8 / (0.55 * 2 * half));
      const back = new THREE.Vector3(yaw, lift, 1).normalize();
      const right = new THREE.Vector3(0, 1, 0).cross(back).normalize();
      const up = back.clone().cross(right);
      const look = this.works.center
        .clone()
        .addScaledVector(right, -(portrait ? 0 : side) * 2 * half * distance * aspect)
        .addScaledVector(up, -(portrait ? 0.14 : -0.06) * 2 * half * distance);
      return { position: look.clone().addScaledVector(back, distance), look };
    };
    this.shots = [shot(-0.62, 0.7, 0.42), shot(-0.3, 0.5, 0.44), shot(0.12, 0.4, 0.46), shot(0.34, 0.3, 0.5)];
    const now = this.shots[Math.round(this.targetStep)];
    this.pose ??= { position: now.position.clone(), look: now.look.clone() };
  }

  /** 0 staked out, 1 drawn, 2 built, 3 open. */
  setStep(value: number) {
    if (Math.abs(value - this.targetStep) < 0.0001) return;
    this.targetStep = value;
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
  setVisible(visible: boolean) {
    if (visible === this.visible) return;
    this.visible = visible;
    if (visible) this.wake();
  }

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
    const elapsed = Math.max(0, now - this.last) / 1000; // a first frame can be stamped early
    const dt = Math.min(elapsed, 0.05);
    this.last = now;
    const moving = this.update(dt);
    this.renderer.render(this.scene, this.camera);
    this.watchSpeed(elapsed);
    this.energy = moving ? 1 : Math.max(0, this.energy - dt / 8);
    if (this.energy > 0 && !this.raf) this.raf = requestAnimationFrame(this.tick);
  };

  private update(dt: number) {
    const { pose, pointer, targetPointer, camera, want } = this;
    if (!pose) return false;
    this.clock += dt * ease(Math.min(1, this.energy * 1.6));
    this.step = damp(this.step, this.targetStep, 5.5, dt);
    pointer.x = damp(pointer.x, targetPointer.x, 3.2, dt);
    pointer.y = damp(pointer.y, targetPointer.y, 3.2, dt);
    const dusk = this.night !== this.targetNight;
    if (dusk) {
      const by = dt / 1.3;
      this.night = this.targetNight > this.night ? Math.min(1, this.night + by) : Math.max(0, this.night - by);
      this.light();
    }
    this.works.show(this.step, this.clock);

    const i = Math.min(2, Math.max(0, Math.floor(this.targetStep)));
    const t = Math.min(1, Math.max(0, this.targetStep - i));
    const follow = 1 - Math.exp(-5.5 * dt);
    pose.position.lerp(want.lerpVectors(this.shots[i].position, this.shots[i + 1].position, t), follow);
    const travelling = pose.position.distanceToSquared(want) > 0.0004;
    pose.look.lerp(want.lerpVectors(this.shots[i].look, this.shots[i + 1].look, t), follow);

    // The mouse or a finger leans the view; left alone it drifts a little.
    const reach = pose.position.distanceTo(pose.look) * (camera.aspect < 0.85 ? 0.09 : 0.055);
    camera.position.copy(pose.position);
    camera.lookAt(pose.look);
    want.set(1, 0, 0).applyQuaternion(camera.quaternion);
    camera.position.addScaledVector(want, (pointer.x + Math.sin(this.clock * 0.22) * 0.35) * reach);
    camera.position.y += pointer.y * reach * 0.6;
    camera.lookAt(pose.look);
    this.uniforms.uFocus.value.copy(pose.look).setY(0);
    return dusk || travelling || Math.abs(this.step - this.targetStep) > 0.0005 || pointer.distanceTo(targetPointer) > 0.002;
  }

  /** Trade sharpness for smoothness when frames keep arriving late. */
  private watchSpeed(elapsed: number) {
    if (elapsed > 0.25) return;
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
    this.options.onLost();
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.options.canvas.removeEventListener("webglcontextlost", this.onLost);
    this.scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      mesh.geometry?.dispose();
      if (object instanceof THREE.InstancedMesh) object.dispose();
      if (mesh.material) [mesh.material].flat().forEach((m) => m.dispose());
    });
    this.sun.shadow.map?.dispose();
    this.texture?.dispose();
    this.renderer.dispose();
  }
}
