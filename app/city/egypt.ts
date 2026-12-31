import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { riverAt, type Layout } from "./plan";

/** A square pyramid standing on the ground. */
const pyramid = (base: number, height: number, x: number, y: number, z: number) =>
  new THREE.ConeGeometry(base / Math.SQRT2, height, 4, 1).rotateY(Math.PI / 4).toNonIndexed().translate(x, y + height / 2, z);

function mesh(parts: THREE.BufferGeometry[], material: THREE.Material, shadows = true) {
  const flat = parts.map((p) => (p.index ? p.toNonIndexed() : p));
  flat.forEach((p) => p.computeVertexNormals());
  const made = new THREE.Mesh(mergeGeometries(flat), material);
  made.castShadow = made.receiveShadow = shadows;
  return made;
}

/** Giza on the horizon, an obelisk, and feluccas on the river. The caps and
 * sails are the only parts in the logo's teal. */
export function egypt(layout: Layout, stone: THREE.Material, teal: THREE.Material) {
  const bodies: THREE.BufferGeometry[] = [];
  const caps: THREE.BufferGeometry[] = [];
  for (const { x, z, base, height } of layout.pyramids) {
    const cap = 0.16;
    // the casing stops short of the top, where the capstone sits
    const body = new THREE.CylinderGeometry((base * cap) / Math.SQRT2, base / Math.SQRT2, height * (1 - cap), 4, 1);
    bodies.push(body.rotateY(Math.PI / 4).translate(x, (height * (1 - cap)) / 2, z), new THREE.BoxGeometry(base + 3, 0.4, base + 3).translate(x, 0.2, z));
    caps.push(pyramid(base * cap, height * cap, x, height * (1 - cap), z));
  }
  const { x, z } = layout.obelisk;
  bodies.push(
    new THREE.BoxGeometry(4, 0.5, 4).translate(x, 0.35, z),
    new THREE.BoxGeometry(2.4, 0.9, 2.4).translate(x, 1, z),
    new THREE.CylinderGeometry(0.6, 1, 9, 4, 1).rotateY(Math.PI / 4).translate(x, 5.9, z)
  );
  caps.push(pyramid(0.85, 1.1, x, 10.4, z));

  const hulls: THREE.BufferGeometry[] = [];
  const sail = new THREE.Shape([new THREE.Vector2(-1.1, 0.6), new THREE.Vector2(1.3, 0.9), new THREE.Vector2(0.5, 5.2)]);
  for (const at of layout.boats) {
    const bx = riverAt(layout, at) + Math.sin(at) * 1.6;
    hulls.push(new THREE.BoxGeometry(1, 0.4, 3.2).translate(bx, 0.3, at));
    bodies.push(new THREE.ExtrudeGeometry(sail, { depth: 0.08, bevelEnabled: false }).rotateY(-0.5).translate(bx, 0.3, at));
  }
  return [mesh(bodies, stone), mesh([...caps, ...hulls], teal)];
}

/** One palm, a unit high, centred like the other instanced pieces. */
export function palm() {
  const parts: THREE.BufferGeometry[] = [new THREE.CylinderGeometry(0.03, 0.055, 0.84, 5).translate(0, -0.1, 0)];
  for (let i = 0; i < 9; i++) {
    const frond = new THREE.ConeGeometry(0.09, 0.52, 3, 1).scale(1, 1, 0.4).translate(0, 0.26, 0);
    parts.push(frond.rotateZ(i % 2 ? -1.72 : -1.3).translate(0, 0.32, 0).rotateY((i / 9) * Math.PI * 2));
  }
  parts.push(new THREE.ConeGeometry(0.05, 0.2, 4).translate(0, 0.38, 0));
  const flat = parts.map((p) => p.toNonIndexed());
  flat.forEach((p) => p.computeVertexNormals());
  return mergeGeometries(flat);
}
