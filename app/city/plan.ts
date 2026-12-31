// The model city, described once. One unit is roughly a storey; the streets
// run along x and z on a regular grid and the visitor looks north (-z).

export const CELL = 8;
export const BLOCK = 6.3;

export type Site = { x: number; z: number };
export type Box = { x: number; y: number; z: number; w: number; h: number; d: number; delay: number; tint?: number };

export type Layout = {
  /** One place per project; the first few are the ones scrolling visits. */
  sites: Site[];
  /** Half the width of the river, and where it runs. */
  river: { x: number; half: number; bend: number };
  pyramids: (Site & { base: number; height: number })[];
  obelisk: Site;
  boats: number[];
};

/** Projects the camera stops at stand in the first places. */
export const STOPS = 6;

const at = (list: [number, number][]) => list.map(([x, z]) => ({ x, z }));

/** Wide screens: projects ring the middle, where the headline stands. */
export const WIDE: Layout = {
  sites: at([
    [-32, -8], [32, -8], [-32, -32], [32, -32], [-16, 16], [16, 16],
    [-48, -8], [48, -8],
    [-32, 16], [32, 16], [-48, -32], [48, -32], [-56, -56], [56, -56],
    [-64, -8], [64, -8], [-64, -32], [64, -32], [-32, 32], [32, 32],
  ]),
  river: { x: 0, half: 4.2, bend: 2.6 },
  pyramids: [{ x: -26, z: -84, base: 38, height: 25 }, { x: 16, z: -90, base: 32, height: 21 }, { x: 44, z: -80, base: 17, height: 11 }],
  obelisk: { x: 0, z: 0 },
  boats: [22, -30, -52],
};

/** Phones: three columns, above and below the headline. */
export const TALL: Layout = {
  sites: at([
    [-16, 56], [16, 56], [0, 56], [-16, 24], [16, 24], [0, 24],
    [-16, -8], [0, -8], [16, -8], [-16, -32], [0, -32], [16, -32],
    [-16, -56], [0, -56], [16, -56], [-16, 80], [0, 80], [16, 80], [-16, 104], [16, 104],
  ]),
  river: { x: -30, half: 4.2, bend: 2.6 },
  pyramids: [{ x: -13, z: -92, base: 30, height: 25 }, { x: 14, z: -102, base: 24, height: 19 }],
  obelisk: { x: 8, z: 40 },
  boats: [30, -20, -60],
};

export const riverAt = (layout: Layout, z: number) => layout.river.x + Math.sin(z / 19) * layout.river.bend;

/** A small repeatable random source, so every visitor sees the same city. */
export function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

/** How tall the city may be here, so that nothing hides a project. */
function ceiling(layout: Layout, sites: Site[], x: number, z: number) {
  let limit = 7;
  // open desert around the pyramids, and a clear view of them
  for (const p of layout.pyramids) if (Math.abs(x - p.x) < p.base / 2 + 5 && z - p.z < p.base / 2 + 5) return 0;
  if (Math.hypot(x - layout.obelisk.x, z - layout.obelisk.z) < 9) return 0;
  sites.forEach((site, i) => {
    const close = i < STOPS; // seen from lower down, so more has to stay clear
    const dx = Math.abs(x - site.x);
    const dz = z - site.z; // positive is towards the visitor
    if (dx < 7 && Math.abs(dz) < 6) limit = 0;
    if (dx < 9 && dz > 0 && dz < 20) limit = Math.min(limit, close ? 0.5 + dz * 0.1 : Math.max(0.6, (dz - 5) * 0.42));
    else if (close && dx < 18 && dz > -4 && dz < 28) limit = Math.min(limit, 1.7);
  });
  return limit;
}

export function planCity(layout: Layout, count: number) {
  const random = seeded(20261230);
  const sites = layout.sites.slice(0, count);
  const buildings: Box[] = [];
  const blocks: Box[] = [];
  const trees: Box[] = [];
  const park = (x: number, z: number, n: number, spread: number, delay: number) => {
    for (let t = 0; t < n; t++) {
      const s = 0.6 + random() * 0.6;
      trees.push({ x: x + (random() - 0.5) * spread, y: 0.12 + s * 1.3, z: z + (random() - 0.5) * 4.8, w: s * 2.3, h: s * 2.6, d: s * 2.3, delay, tint: random() });
    }
  };

  for (let i = -11; i <= 11; i++) {
    for (let k = -16; k <= 9; k++) {
      const x = i * CELL;
      const z = k * CELL;
      const delay = Math.min(1, Math.hypot(x, z + 10) / 110);
      const bank = Math.abs(x - riverAt(layout, z)) - layout.river.half;
      if (bank < BLOCK / 2 + 0.2) {
        // the banks: trees along the water, wherever there is dry land left
        const side = Math.sign(x - layout.river.x) || 1;
        const shore = riverAt(layout, z) + side * (layout.river.half + 1.1);
        if (Math.abs(x - layout.river.x) > 1) park(shore, z, 3, 1, delay);
        continue;
      }
      blocks.push({ x, y: 0.06, z, w: BLOCK, h: 0.12, d: BLOCK, delay: 0 });
      const top = ceiling(layout, sites, x, z);
      if (top === 0) continue;
      if (top < 2 ? random() < 0.55 : random() < 0.1) {
        park(x, z, 6, 4.8, delay);
        continue;
      }
      // cut the block into one to four plots
      const splitX = random() < 0.7;
      const splitZ = random() < 0.6;
      const cut = 0.35 + random() * 0.3;
      const columns = splitX ? [cut, 1 - cut] : [1];
      const rows = splitZ ? [1 - cut, cut] : [1];
      let px = x - BLOCK / 2;
      for (const c of columns) {
        let pz = z - BLOCK / 2;
        for (const r of rows) {
          const w = c * BLOCK - 0.5;
          const d = r * BLOCK - 0.5;
          const h = Math.max(0.35, top * (0.24 + Math.pow(random(), 1.7) * 0.76));
          const cx = px + (c * BLOCK) / 2;
          const cz = pz + (r * BLOCK) / 2;
          const tint = random();
          buildings.push({ x: cx, y: 0.12 + h / 2, z: cz, w, h, d, delay, tint });
          // some step back at the top
          if (h > 1.6 && random() < 0.6) {
            const h2 = h * (0.12 + random() * 0.3);
            const k2 = 0.45 + random() * 0.3;
            buildings.push({ x: cx, y: 0.12 + h + h2 / 2, z: cz, w: w * k2, h: h2, d: d * k2, delay: Math.min(1, delay + 0.12), tint });
          }
          pz += r * BLOCK;
        }
        px += c * BLOCK;
      }
    }
  }
  return { sites, buildings, blocks, trees };
}
