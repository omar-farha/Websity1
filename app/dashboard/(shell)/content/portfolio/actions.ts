"use server";

import sharp from "sharp";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/app/lib/supabase/admin";
import { nextSortOrder, swapSortOrder } from "../reorder";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { isSection } from "@/app/lib/sections";

export type PortfolioFormState = { error?: string } | undefined;

function str(value: FormDataEntryValue | null): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function num(value: FormDataEntryValue | null): number | null {
  const s = str(value);
  if (s === null) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function list(value: FormDataEntryValue | null): string[] {
  const s = str(value);
  if (!s) return [];
  return s.split(",").map((x) => x.trim()).filter(Boolean);
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const MAX_UPLOAD = 4 * 1024 * 1024;

// Decides by the file's real contents, not its name, and stores a compressed
// copy no larger than any screen needs, plus a small one for phones and cards.
async function storePicture(value: FormDataEntryValue | null, width: number): Promise<{ url?: string; error?: string }> {
  if (!(value instanceof File) || value.size === 0) return {};
  if (value.size > MAX_UPLOAD) return { error: "That picture is too big. Keep each one under 4 MB." };
  const sizes: { end: string; body: Buffer }[] = [];
  try {
    const image = sharp(Buffer.from(await value.arrayBuffer()), { limitInputPixels: 80_000_000 }).rotate();
    const { format } = await image.metadata();
    if (!format || !["jpeg", "png", "webp", "heif"].includes(format)) throw new Error("not a picture");
    for (const [end, w, quality] of [["", width, 80], ["-small", Math.min(600, width), 76]] as const) {
      sizes.push({ end, body: await image.clone().resize({ width: w, height: w * 3, fit: "inside", withoutEnlargement: true }).webp({ quality }).toBuffer() });
    }
  } catch {
    return { error: "That file isn't a picture we can use. Upload a JPG, PNG, WebP or AVIF." };
  }
  const bucket = createAdminClient().storage.from("project-images");
  const name = `v2-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  for (const { end, body } of sizes) {
    const { error } = await bucket.upload(`${name}${end}.webp`, body, { contentType: "image/webp", cacheControl: "31536000" });
    if (error) return { error: `The picture couldn't be saved: ${error.message}` };
  }
  return { url: bucket.getPublicUrl(`${name}.webp`).data.publicUrl };
}

/** Answers from the database when migration 019 hasn't been run. */
const isMissingColumn = (error: { code?: string } | null) => error?.code === "PGRST204" || error?.code === "42703";

function revalidatePublic() {
  revalidatePath("/dashboard/content/portfolio");
  revalidatePath("/");
  revalidatePath("/work");
  revalidatePath("/ar");
  revalidatePath("/ar/work");
  revalidatePath("/ar/projects/[slug]", "page");
  // Every case study links to its neighbours, so all of them may change.
  revalidatePath("/(site)/projects/[slug]", "page");
}

export async function savePortfolioProject(
  _prevState: PortfolioFormState,
  formData: FormData
): Promise<PortfolioFormState> {
  await requireAdmin();
  const title = str(formData.get("title"));
  if (!title) {
    return { error: "Title is required." };
  }

  const id = str(formData.get("id"));
  const supabase = createAdminClient();

  const [laptop, phone, before] = await Promise.all([
    storePicture(formData.get("image"), 1600),
    storePicture(formData.get("mobile_image"), 640),
    storePicture(formData.get("before_image"), 1600),
  ]);
  const failed = laptop.error ?? phone.error ?? before.error;
  if (failed) return { error: failed };

  const imageUrl = laptop.url ?? str(formData.get("existing_image_url"));
  if (!imageUrl) {
    return { error: "Add a laptop picture." };
  }
  const section = str(formData.get("section"));
  const pictures = {
    ...(phone.url ? { mobile_image_url: phone.url } : formData.get("remove_mobile_image") ? { mobile_image_url: null } : {}),
    ...(before.url ? { before_image_url: before.url } : formData.get("remove_before_image") ? { before_image_url: null } : {}),
    section: isSection(section) ? section : null,
  };

  const slug = str(formData.get("slug")) || slugify(title);

  const payload = {
    slug,
    title,
    role: str(formData.get("role")) ?? "Design & Development",
    year: num(formData.get("year")) ?? new Date().getFullYear(),
    tagline: str(formData.get("tagline")) ?? "",
    description: str(formData.get("description")) ?? "",
    tags: list(formData.get("tags")),
    stack: list(formData.get("stack")),
    image_url: imageUrl,
    live_url: str(formData.get("live_url")),
    testimonial_name: str(formData.get("testimonial_name")) ?? "Client name",
    testimonial_role: str(formData.get("testimonial_role")) ?? "Role, Company",
    testimonial_rating: num(formData.get("testimonial_rating")) ?? 5,
    testimonial_quote:
      str(formData.get("testimonial_quote")) ?? "Add your client's testimonial here.",
    is_visible: formData.get("is_visible") === "on",
    featured: formData.get("featured") === "on",
  };

  const order = id ? null : await nextSortOrder("projects");
  const write = (values: object) =>
    id ? supabase.from("projects").update(values).eq("id", id) : supabase.from("projects").insert({ ...values, sort_order: order });

  let { error } = await write({ ...payload, ...pictures });
  if (isMissingColumn(error)) {
    if (phone.url || before.url || pictures.section) {
      return { error: "Phone pictures, before pictures and sections need one step first: run supabase/migrations/019_project_pictures.sql in Supabase." };
    }
    ({ error } = await write(payload));
  }

  if (error) {
    return { error: error.message };
  }

  revalidatePublic();
}

export async function deletePortfolioProject(id: string) {
  await requireAdmin();
  const supabase = createAdminClient();
  await supabase.from("projects").delete().eq("id", id);
  revalidatePublic();
}

export async function togglePortfolioVisible(id: string, visible: boolean) {
  await requireAdmin();
  const supabase = createAdminClient();
  await supabase.from("projects").update({ is_visible: visible }).eq("id", id);
  revalidatePublic();
}

export async function reorderPortfolio(
  items: { id: string; sort_order: number }[],
  id: string,
  direction: "up" | "down"
) {
  await requireAdmin();
  const changed = await swapSortOrder("projects", items, id, direction);
  if (changed) revalidatePublic();
}

/** Starred projects are the ones the homepage opens with. */
export async function toggleFeatured(id: string, featured: boolean) {
  await requireAdmin();
  await createAdminClient().from("projects").update({ featured }).eq("id", id);
  revalidatePublic();
}

export async function moveToTop(id: string) {
  await requireAdmin();
  const supabase = createAdminClient();
  const { data } = await supabase.from("projects").select("sort_order").order("sort_order", { ascending: true }).limit(1);
  await supabase.from("projects").update({ sort_order: (data?.[0]?.sort_order ?? 0) - 1 }).eq("id", id);
  revalidatePublic();
}
