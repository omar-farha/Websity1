import { createHash } from "node:crypto";

export const TILE = { width: 512, height: 288 };
const COLUMNS = 4;

/** All project pictures on one sheet, so the city loads one small image
 * instead of one per building. The key changes with the pictures, which lets
 * browsers keep each sheet for good. */
export function citySheet(images: string[]) {
  const key = createHash("sha1").update(images.join("|")).digest("hex").slice(0, 12);
  return {
    key,
    url: `/city-sheet/${key}`,
    columns: COLUMNS,
    rows: Math.max(1, Math.ceil(images.length / COLUMNS)),
    count: images.length,
  };
}
