import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { TILE, citySheet } from "@/app/lib/citySheet";
import { getVisibleProjects } from "@/app/lib/projects";
import { SITE_URL } from "@/app/lib/site";

// Made once per set of pictures, then served as a static file.
export const dynamic = "force-static";

const sources = async () => (await getVisibleProjects()).map((p) => p.image_url);

export async function generateStaticParams() {
  return [{ key: citySheet(await sources()).key }];
}

async function load(src: string) {
  if (src.startsWith("/")) {
    const file = path.join(process.cwd(), "public", path.normalize(src));
    const local = await readFile(file).catch(() => null);
    if (local) return local;
  }
  const response = await fetch(new URL(src, SITE_URL));
  if (!response.ok) throw new Error(`${response.status} for ${src}`);
  return Buffer.from(await response.arrayBuffer());
}

export async function GET(_: Request, { params }: { params: Promise<{ key: string }> }) {
  const images = await sources();
  const sheet = citySheet(images);
  if ((await params).key !== sheet.key) return new Response("Not found", { status: 404 });

  const { width, height } = TILE;
  const tiles = await Promise.all(
    images.map(async (src, i) => {
      try {
        const input = await sharp(await load(src)).resize(width, height, { fit: "cover", position: "top" }).toBuffer();
        return { input, left: (i % sheet.columns) * width, top: Math.floor(i / sheet.columns) * height };
      } catch (error) {
        console.error("City picture skipped:", src, error);
        return null;
      }
    })
  );
  const picture = await sharp({
    create: { width: width * sheet.columns, height: height * sheet.rows, channels: 3, background: "#0f5c5e" },
  })
    .composite(tiles.filter((t) => t !== null))
    .webp({ quality: 72 })
    .toBuffer();
  return new Response(new Uint8Array(picture), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
