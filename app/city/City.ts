import * as THREE from "three";
import type { ExperienceOptions, ScreenRect } from "@/app/experience/Experience";
import { createLandmark, createPlot, type Landmark } from "./landmark";
import { cardMaterial, createCityUniforms, growingShadow, inkMaterial } from "./materials";
import { CELL, PLOT, SITES, planCity, type Box } from "./plan";

type Shot = { position: THREE.Vector3; look: THREE.Vector3; radius: number };

const damp = (a: number, b: number, lambda: number, dt: number) => a + (b - a) * (1 - Math.exp(-lambda * dt));
const ease = (t: number) => t * t * (3 - 2 * t);

/** A white architect's model of a city, seen from above. It answers to the
 * same calls as the hall, so the page can show either one. Like the hall it
 * draws only while something moves; the traffic then parks. */
export class City {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(24, 1, 4, 320);
  private uniforms = createCityUniforms();
  private sun = new THREE.DirectionalLight("#fff8ef", 1.75);
  private landmarks: Landmark[] = [];
  private landmarkGroup = new THREE.Group();
  private plot = createPlot(this.uniforms, PLOT);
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
  private clock = 0;
  private last = 0;
  private raf = 0;
  private visible = true;
  private disposed = false;
  private stale = false;
  private slow = 0;
  private measured = 0;
  private flight: { index: number; t: number; from: Shot; done: () => void } | null = null;
  private look = new THREE.Vector3();
  private tmp = new THREE.Vector3();
  private side = new THREE.Vector3();

  constructor(private options: ExperienceOptions) {
    const { canvas, quality } = options;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
      failIfMajorPerformanceCaveat: true,
    });
    this.renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.setClearColor("#ffffff");
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false; // only while the city is rising
    canvas.addEventListener("webglcontextlost", this.onLost);

    this.sun.position.set(-46, 74, 26);
    this.sun.target.position.set(6, 0, -14);
    this.sun.castShadow = true;
    const map = quality.name === "high" ? 4096 : 2048;
    this.sun.shadow.mapSize.set(map, map);
    Object.assign(this.sun.shadow.camera, { left: -58, right: 58, top: 52, bottom: -52, near: 10, far: 170 });
    this.sun.shadow.normalBias = 0.06;
    this.sun.shadow.radius = 3;
    this.scene.add(new THREE.HemisphereLight("#ffffff", "#cfe3e5", 2.35), this.sun, this.sun.target);
    this.build();
    this.scene.add(this.landmarkGroup, this.plot.group);
  }

  private build() {
    const { buildings, blocks, trees } = planCity();
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), cardMaterial(this.uniforms, { color: "#f1f6f6" }));
    ground.receiveShadow = true;
    this.scene.add(ground);

    const cube = new THREE.BoxGeometry(1, 1, 1);
    const curbs = instances(cube, cardMaterial(this.uniforms), blocks);
    curbs.receiveShadow = true;
    const houses = instances(cube.clone(), cardMaterial(this.uniforms, { grows: true, floors: true }), buildings);
    const crowns = instances(
      new THREE.IcosahedronGeometry(0.5, 1),
      cardMaterial(this.uniforms, { grows: true, color: "#a5e6e2" }),
      trees
    );
    for (const mesh of [houses, crowns]) {
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.customDepthMaterial = growingShadow(this.uniforms);
    }
    this.scene.add(curbs, houses, crowns, ...this.traffic());
  }

  /** Avenues drawn in teal, with small cars gliding along every street. */
  private traffic() {
    const lines: Box[] = [];
    const cars: Box[] = [];
    const lanes: number[] = [];
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = -8; i <= 8; i++) {
      const at = i * CELL + CELL / 2;
      for (const alongZ of [0, 1]) {
        // the long avenues keep clear of the words beside each landmark
        if (alongZ ? (i + 5) % 6 === 0 : i % 3 === 0) {
          lines.push({ x: alongZ ? at : 0, y: 0.03, z: alongZ ? -8 : at - 8, w: alongZ ? 0.06 : 150, h: 0.02, d: alongZ ? 150 : 0.06, delay: 0 });
        }
        for (let c = 0; c < 3; c++) {
          const way = c % 2 ? 1 : -1;
          const lane = at + way * 0.42;
          cars.push({ x: alongZ ? lane : 0, y: 0.16, z: alongZ ? 0 : lane - 8, w: alongZ ? 0.24 : 0.62, h: 0.2, d: alongZ ? 0.62 : 0.24, delay: 0 });
          lanes.push(random() * 128, way * (1.4 + random() * 1.6), alongZ, 0);
        }
      }
    }
    const streets = instances(new THREE.BoxGeometry(1, 1, 1), inkMaterial(this.uniforms, { opacity: 0.55 }).material, lines);
    const moving = instances(new THREE.BoxGeometry(1, 1, 1), inkMaterial(this.uniforms, { traffic: true }).material, cars);
    moving.geometry.setAttribute("aLane", new THREE.InstancedBufferAttribute(new Float32Array(lanes), 4));
    return [streets, moving];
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
    if (portrait !== this.portrait) this.buildLandmarks(portrait);
    this.composeShots();
    this.wake();
  };

  /** On phones each building is a tower showing the site's mobile design. */
  private buildLandmarks(portrait: boolean) {
    this.portrait = portrait;
    disposeTree(this.landmarkGroup);
    this.landmarkGroup.clear();
    const size = portrait ? { w: 3.5, h: 6.1 } : { w: 8.4, h: 3.95 };
    this.landmarks = SITES.slice(0, this.options.screens.length).map((site, i) => {
      const landmark = createLandmark(this.uniforms, site, size);
      this.landmarkGroup.add(landmark.group);
      const { wide, tall } = this.options.screens[i];
      this.loadTexture(portrait ? tall : wide, (texture) => landmark.setTexture(texture));
      return landmark;
    });
    this.renderer.shadowMap.needsUpdate = true;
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

    const stops = this.landmarks.map((landmark, i) => {
      const { w, h } = landmark.size;
      const share = portrait ? 0.6 : aspect < 1.3 ? 0.58 : 0.46;
      const distance = Math.max(w / (share * 2 * halfTan * aspect), h / ((portrait ? 0.42 : 0.6) * 2 * halfTan));
      const side = i % 2 ? -1 : 1;
      return shot(landmark.center, [side * 0.34, 0.42, 1], distance, portrait ? 0 : -side * 0.2, portrait ? 0.13 : 0, portrait ? 28 : 32);
    });

    const plot = new THREE.Vector3(PLOT.x, 3, PLOT.z);
    this.shots = [
      portrait
        ? shot(new THREE.Vector3(SITES[0].x, 4, SITES[0].z), [0.5, 0.62, 1], 92, 0, -0.16, 40)
        : shot(new THREE.Vector3(0, 0, -4), [0.62, 0.66, 1], 92, 0.2, -0.05, 50),
      ...stops,
      shot(plot, [0.5, 0.8, 1], 96, 0, -0.1, 44),
      shot(plot, [-0.7, 0.62, 1], 80, 0, -0.16, 40),
      shot(plot, [0.45, 0.46, 1], portrait ? 74 : 62, 0, portrait ? -0.2 : -0.23, portrait ? 26 : 34),
    ];
  }

  // ---------- input ----------

  setChapter(value: number) {
    if (Math.abs(value - this.targetChapter) < 0.0001) return;
    this.targetChapter = value;
    // Between the last project and the plot the canvas is covered.
    if (Math.abs(value - this.chapter) > 2.5) this.chapter = value;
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
      from: { position: this.camera.position.clone(), look: this.look.clone(), radius: this.uniforms.uRadius.value },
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
    this.energy = moving ? 1 : Math.max(0, this.energy - dt / 5);
    if (this.energy > 0 && !this.raf) this.raf = requestAnimationFrame(this.tick);
  };

  private update(dt: number) {
    const u = this.uniforms;
    this.clock += dt * ease(Math.min(1, this.energy * 1.6));
    u.uTime.value = this.clock;
    this.chapter = damp(this.chapter, this.targetChapter, 5.5, dt);
    this.pointer.x = damp(this.pointer.x, this.targetPointer.x, 3.2, dt);
    this.pointer.y = damp(this.pointer.y, this.targetPointer.y, 3.2, dt);

    // The opening: the city builds itself, from the middle outwards.
    const rising = u.uGrow.value < 1;
    if (rising) {
      u.uGrow.value = Math.min(1, u.uGrow.value + dt / 2.6);
      this.renderer.shadowMap.needsUpdate = true;
    }
    let moving =
      rising || Math.abs(this.chapter - this.targetChapter) > 0.0005 || this.pointer.distanceTo(this.targetPointer) > 0.002;
    for (const landmark of this.landmarks) moving = landmark.update(dt, u.uGrow.value) || moving;
    this.plot.draw(ease(THREE.MathUtils.clamp((this.chapter - 5) / 0.95, 0, 1)));

    if (this.flight) {
      this.fly(dt);
      return true;
    }

    const lastShot = this.shots.length - 1;
    const i = Math.min(Math.max(Math.floor(this.chapter), 0), lastShot - 1);
    const t = Math.min(Math.max(this.chapter - i, 0), 1);
    const a = this.shots[i];
    const b = this.shots[i + 1];
    this.camera.position.lerpVectors(a.position, b.position, t);
    this.look.lerpVectors(a.look, b.look, t);
    // Between two landmarks the view lifts, like a hop across the rooftops.
    const hop = Math.sin(Math.PI * t) * (i > 0 && i < 3 ? 9 : 0);
    this.camera.position.y += hop;
    this.camera.position.z += hop * 0.7;

    this.camera.lookAt(this.look);
    this.side.set(1, 0, 0).applyQuaternion(this.camera.quaternion);
    const reach = this.camera.position.distanceTo(this.look) * (this.portrait ? 0.09 : 0.055);
    this.camera.position.addScaledVector(this.side, this.pointer.x * reach);
    this.camera.position.y += this.pointer.y * reach * 0.6;
    for (const landmark of this.landmarks) {
      if (landmark.hover > 0.001) {
        this.tmp.subVectors(landmark.center, this.camera.position);
        this.camera.position.addScaledVector(this.tmp, ease(Math.min(landmark.hover, 1)) * 0.045);
      }
    }
    this.camera.lookAt(this.look);
    u.uFocus.value.copy(this.look).setY(0);
    u.uRadius.value = THREE.MathUtils.lerp(a.radius, b.radius, t) + hop;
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
    this.look.lerpVectors(flight.from.look, center, ease(Math.min(1, flight.t * 1.6)));
    this.camera.lookAt(this.look);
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

function instances(geometry: THREE.BufferGeometry, material: THREE.Material, boxes: Box[]) {
  geometry.setAttribute("aDelay", new THREE.InstancedBufferAttribute(new Float32Array(boxes.map((b) => b.delay)), 1));
  const mesh = new THREE.InstancedMesh(geometry, material, boxes.length);
  const o = new THREE.Object3D();
  boxes.forEach((b, i) => {
    o.position.set(b.x, b.y, b.z);
    o.scale.set(b.w, b.h, b.d);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.frustumCulled = false;
  return mesh;
}

function disposeTree(root: THREE.Object3D) {
  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    mesh.geometry?.dispose();
    (mesh.customDepthMaterial as THREE.Material | undefined)?.dispose();
    const material = mesh.material;
    if (Array.isArray(material)) material.forEach((m) => m.dispose());
    else material?.dispose();
  });
}
