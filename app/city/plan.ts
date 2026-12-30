// The model city, described once. One unit is roughly a storey; the streets
// run along x and z on a regular grid and the visitor looks north (-z).

export const CELL = 8;
export const BLOCK = 6.3;
const REACH = 9; // blocks in each direction

export type Site = { x: number; z: number };

/** Where the three project buildings stand, and the plot still for sale. */
export const SITES: Site[] = [
  { x: -8, z: 8 },
  { x: 16, z: -8 },
  { x: -8, z: -24 },
];
export const PLOT: Site = { x: 24, z: -40 };

export type Box = { x: number; y: number; z: number; w: number; h: number; d: number; delay: number };

/** A small repeatable random source, so every visitor sees the same city. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

/** How tall the city may be here: open squares in front of the landmarks. */
function ceiling(x: number, z: number) {
  let limit = 9;
  for (const site of [...SITES, PLOT]) {
    const dx = Math.abs(x - site.x);
    const dz = z - site.z; // positive is towards the visitor
    if (dx < 9 && Math.abs(dz) < 6) return 0;
    if (dx < 11 && dz > 0 && dz < 26) limit = Math.min(limit, 0.6 + dz * 0.05);
    else if (dx < 20 && dz > -4 && dz < 26) limit = Math.min(limit, 3.2);
    else if (dx < 14 && dz <= 0 && dz > -12) limit = Math.min(limit, 4.4);
  }
  return limit;
}

export function planCity() {
  const random = seeded(20261230);
  const buildings: Box[] = [];
  const blocks: Box[] = [];
  const trees: Box[] = [];
  for (let i = -REACH; i <= REACH; i++) {
    for (let k = -REACH - 2; k <= REACH - 3; k++) {
      const x = i * CELL;
      const z = k * CELL;
      const delay = Math.min(1, Math.hypot(x, z) / 80);
      blocks.push({ x, y: 0.06, z, w: BLOCK, h: 0.12, d: BLOCK, delay: 0 });
      const top = ceiling(x, z);
      if (top === 0) continue;
      if (top < 2 ? random() < 0.6 : random() < 0.08) {
        // a square with trees instead of houses
        for (let t = 0; t < 5; t++) {
          const s = 0.55 + random() * 0.5;
          trees.push({ x: x + (random() - 0.5) * 4.8, y: 0.12 + s * 0.6, z: z + (random() - 0.5) * 4.8, w: s, h: s * 1.2, d: s, delay });
        }
        continue;
      }
      // cut the block into one to four plots
      const splitX = random() < 0.7;
      const splitZ = random() < 0.6;
      const at = 0.35 + random() * 0.3;
      const columns = splitX ? [at, 1 - at] : [1];
      const rows = splitZ ? [1 - at, at] : [1];
      let px = x - BLOCK / 2;
      for (const c of columns) {
        let pz = z - BLOCK / 2;
        for (const r of rows) {
          const w = c * BLOCK - 0.5;
          const d = r * BLOCK - 0.5;
          const h = Math.max(0.35, top * (0.24 + Math.pow(random(), 1.7) * 0.76));
          const cx = px + (c * BLOCK) / 2;
          const cz = pz + (r * BLOCK) / 2;
          buildings.push({ x: cx, y: 0.12 + h / 2, z: cz, w, h, d, delay });
          // some step back at the top
          if (h > 1.6 && random() < 0.6) {
            const h2 = h * (0.12 + random() * 0.3);
            const k2 = 0.45 + random() * 0.3;
            buildings.push({ x: cx, y: 0.12 + h + h2 / 2, z: cz, w: w * k2, h: h2, d: d * k2, delay: Math.min(1, delay + 0.12) });
          }
          pz += r * BLOCK;
        }
        px += c * BLOCK;
      }
    }
  }
  return { buildings, blocks, trees };
}
