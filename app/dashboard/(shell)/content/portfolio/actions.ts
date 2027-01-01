"use server";

import sharp from "sharp";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/app/lib/supabase/admin";
import { nextSortOrder } from "../reorder";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { isSection, sectionOf } from "@/app/lib/sections";
import { NO_SHOTS } from "@/app/lib/portfolio";
import { webAddress } from "@/app/lib/webAddress";
import { OPENING } from "@/app/lib/tour";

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

const MAX_GALLERY = 12;
const MAX_UPLOAD = 4 * 1024 * 1024;

// Decides by the file's real contents, not its name, and stores a compressed
// copy no larger than any screen needs, plus a small one for phones and cards.
async function storePicture(value: FormDataEntryValue | null, width: number, markTall = false): Promise<{ url?: string; error?: string }> {
  if (!(value instanceof File) || value.size === 0) return {};
  if (value.size > MAX_UPLOAD) return { error: "That picture is too big. Keep each one under 4 MB." };
  let tall = "";
  const sizes: { end: string; body: Buffer }[] = [];
  try {
    const image = sharp(Buffer.from(await value.arrayBuffer()), { limitInputPixels: 80_000_000 }).rotate();
    const { format, autoOrient } = await image.metadata();
    if (!format || !["jpeg", "png", "webp", "heif"].includes(format)) throw new Error("not a picture");
    if (markTall && autoOrient.height > autoOrient.width) tall = "-tall";
    for (const [end, w, quality] of [["", width, 80], ["-small", Math.min(600, width), 76]] as const) {
      sizes.push({ end, body: await image.clone().resize({ width: w, height: w * 3, fit: "inside", withoutEnlargement: true }).webp({ quality }).toBuffer() });
    }
  } catch {
    return { error: "That file isn't a picture we can use. Upload a JPG, PNG, WebP or AVIF." };
  }
  const bucket = createAdminClient().storage.from("project-images");
  const name = `v2-${Date.now()}-${Math.random().toString(36).slice(2)}${tall}`;
  for (const { end, body } of sizes) {
    const { error } = await bucket.upload(`${name}${end}.webp`, body, { contentType: "image/webp", cacheControl: "31536000" });
    if (error) return { error: `The picture couldn't be saved: ${error.message}` };
  }
  return { url: bucket.getPublicUrl(`${name}.webp`).data.publicUrl };
}

/** A client's logo in the middle of a square of its own background, so the
 * circle around it never cuts a corner. */
async function storeLogo(value: FormDataEntryValue | null): Promise<{ url?: string; error?: string }> {
  if (!(value instanceof File) || value.size === 0) return {};
  if (value.size > MAX_UPLOAD) return { error: "That logo is too big. Keep it under 4 MB." };
  let body: Buffer;
  try {
    const source = sharp(Buffer.from(await value.arrayBuffer()), { limitInputPixels: 80_000_000 });
    const { format } = await source.metadata();
    if (!format || !["jpeg", "png", "webp", "heif"].includes(format)) throw new Error("not a picture");
    const upright = await source.rotate().resize({ width: 800, height: 800, fit: "inside", withoutEnlargement: true }).ensureAlpha().png().toBuffer();
    const [r, g, b, alpha] = await sharp(upright).extract({ left: 0, top: 0, width: 1, height: 1 }).raw().toBuffer();
    const background = alpha < 128 ? { r: 255, g: 255, b: 255 } : { r, g, b };
    const logo = await sharp(upright).flatten({ background }).resize({ width: 226, height: 226, fit: "inside" }).toBuffer();
    body = await sharp({ create: { width: 320, height: 320, channels: 3, background } }).composite([{ input: logo }]).webp({ quality: 88 }).toBuffer();
  } catch {
    return { error: "The logo file isn't a picture we can use. Upload a JPG, PNG, WebP or AVIF." };
  }
  const bucket = createAdminClient().storage.from("project-images");
  const name = `logo-${Date.now()}-${Math.random().toString(36).slice(2)}.webp`;
  const { error } = await bucket.upload(name, body, { contentType: "image/webp", cacheControl: "31536000" });
  return error ? { error: `The logo couldn't be saved: ${error.message}` } : { url: bucket.getPublicUrl(name).data.publicUrl };
}

/** Answers from the database when migration 020, or 019 before it, hasn't been run. */
const isMissingColumn = (error: { code?: string } | null) => error?.code === "PGRST204" || error?.code === "42703";

function revalidatePublic() {
  revalidatePath("/dashboard/content");
  revalidatePath("/");
  revalidatePath("/work");
  revalidatePath("/ar");
  revalidatePath("/ar/work");
  revalidatePath("/ar/projects/[slug]", "page");
  // Every case study links to its neighbours, so all of them may change.
  revalidatePath("/(site)/projects/[slug]", "page");
}

/** One picture for a project's page. They arrive one at a time, because
 * together they are more than a request may carry. */
export async function saveGalleryPicture(formData: FormData): Promise<{ url?: string; error?: string }> {
  await requireAdmin();
  const stored = await storePicture(formData.get("picture"), 1600, true);
  return stored.url || stored.error ? stored : { error: "No picture arrived. Try again." };
}

/** Anything that isn't a web address is refused. */
function link(value: FormDataEntryValue | null): string | null | undefined {
  const text = str(value);
  if (!text) return null;
  return webAddress(text)?.href;
}

export async function savePortfolioProject(
  _prevState: PortfolioFormState,
  formData: FormData
): Promise<PortfolioFormState> {
  await requireAdmin();
  const text = (name: string, most = 4000) => str(formData.get(name))?.slice(0, most) ?? null;
  const name = text("name", 120);
  if (!name) return { error: "Write the project's name." };
  const kind = text("kind", 120);
  const liveUrl = link(formData.get("live_url"));
  if (liveUrl === undefined) return { error: "The website link isn't right. It should look like https://example.com" };

  const id = str(formData.get("id"));
  const supabase = createAdminClient();
  const { data: was } = id ? await supabase.from("projects").select("image_url,gallery_urls").eq("id", id).maybeSingle() : { data: null };
  if (id && !was) return { error: "That project no longer exists. Refresh the page." };

  const [laptop, phone, before, logo] = await Promise.all([
    storePicture(formData.get("image"), 1600),
    storePicture(formData.get("mobile_image"), 640),
    storePicture(formData.get("before_image"), 1600),
    storeLogo(formData.get("logo")),
  ]);
  const failed = laptop.error ?? phone.error ?? before.error ?? logo.error;
  if (failed) return { error: failed };
  const imageUrl = laptop.url ?? was?.image_url;
  if (!imageUrl) return { error: "Add a laptop picture: take it from the website or upload one." };

  const ours = supabase.storage.from("project-images").getPublicUrl("").data.publicUrl;
  const had: string[] = was?.gallery_urls ?? [];
  const gallery = [...new Set(formData.getAll("gallery").flatMap((src) => str(src) ?? []))]
    .filter((src) => src.startsWith(ours) || /^\/projects\/shots\/[\w-]+\.webp$/.test(src) || had.includes(src))
    .slice(0, MAX_GALLERY);

  const section = str(formData.get("section"));
  const summary = text("summary", 300);
  const payload: Record<string, unknown> = {
    title: kind ? `${name} — ${kind}` : name,
    role: text("role", 120) ?? "Design & Development",
    year: num(formData.get("year")) ?? new Date().getFullYear(),
    description: text("description") ?? "",
    tags: formData.getAll("tag").flatMap((tag) => str(tag) ?? []),
    stack: list(formData.get("stack")),
    image_url: imageUrl,
    live_url: liveUrl,
    gallery_urls: gallery.length ? gallery : [NO_SHOTS],
    testimonial_name: text("testimonial_name", 120) ?? "",
    testimonial_role: text("testimonial_role", 120) ?? "",
    testimonial_quote: text("testimonial_quote", 800) ?? "",
    is_visible: formData.get("is_visible") === "on",
    section: isSection(section) ? section : null,
    ...(phone.url ? { mobile_image_url: phone.url } : formData.get("remove_mobile_image") ? { mobile_image_url: null } : {}),
    ...(before.url ? { before_image_url: before.url } : formData.get("remove_before_image") ? { before_image_url: null } : {}),
    ...(logo.url ? { logo_url: logo.url } : formData.get("remove_logo") ? { logo_url: null } : {}),
    tagline: summary ?? "",
  };
  // the form only has these once migration 020 is in
  if (formData.has("name_ar")) {
    payload.summary = summary;
    for (const field of ["name_ar", "kind_ar", "summary_ar", "description_ar"]) payload[field] = text(field);
  }

  const { error } = id
    ? await supabase.from("projects").update(payload).eq("id", id)
    : await supabase.from("projects").insert({
        ...payload,
        // an Arabic name has no letters a link can use
        slug: slugify(String(payload.title)) || `project-${Date.now().toString(36)}`,
        testimonial_rating: 5,
        sort_order: await nextSortOrder("projects"),
      });

  if (isMissingColumn(error)) return { error: "The database is missing a step. Refresh the page and follow the steps at the top." };
  if (error?.code === "23505") return { error: "Another project has the same name and type. Change one of them." };
  if (error) return { error: `Not saved: ${error.message}` };

  revalidatePublic();
}

/** Undefined when the change is saved, so the page can say which it was. */
const outcome = (error: { message: string } | null): PortfolioFormState => {
  if (error) return { error: `Not saved: ${error.message}` };
  revalidatePublic();
};

export async function deletePortfolioProject(id: string) {
  await requireAdmin();
  const { error } = await createAdminClient().from("projects").delete().eq("id", id);
  return outcome(error);
}

export async function togglePortfolioVisible(id: string, visible: boolean) {
  await requireAdmin();
  const { error } = await createAdminClient().from("projects").update({ is_visible: visible }).eq("id", id);
  return outcome(error);
}

/** Changes places with the neighbour on the same shelf. */
export async function moveInSection(id: string, direction: "up" | "down") {
  await requireAdmin();
  const supabase = createAdminClient();
  const { data, error } = await supabase.from("projects").select("*").order("sort_order", { ascending: true });
  if (error) return outcome(error);
  const moved = data.find((p) => p.id === id);
  if (!moved) return { error: "That project no longer exists. Refresh the page." };
  const shelf = data.filter((p) => sectionOf(p) === sectionOf(moved));
  const other = shelf[shelf.indexOf(moved) + (direction === "up" ? -1 : 1)];
  if (!other) return;
  const first = await supabase.from("projects").update({ sort_order: other.sort_order }).eq("id", moved.id);
  const second = await supabase.from("projects").update({ sort_order: moved.sort_order }).eq("id", other.id);
  return outcome(first.error ?? second.error);
}

/** The projects the homepage opens with, in this order. They trade their own
 * places in the list among themselves, so nothing else moves. */
export async function setOpening(ids: string[]) {
  await requireAdmin();
  const supabase = createAdminClient();
  const { data, error } = await supabase.from("projects").select("id,sort_order,featured").eq("is_visible", true);
  if (error) return outcome(error);
  const wanted = [...new Set(ids)].slice(0, OPENING).flatMap((id) => data.filter((p) => p.id === id));
  if (!wanted.length) return { error: "Pick a project that is shown on the website." };
  const places = wanted.map((p) => p.sort_order as number).sort((a, b) => a - b);
  const results = await Promise.all([
    supabase.from("projects").update({ featured: false }).eq("featured", true).not("id", "in", `(${wanted.map((p) => p.id).join(",")})`),
    ...wanted.map((p, i) => supabase.from("projects").update({ featured: true, sort_order: places[i] }).eq("id", p.id)),
  ]);
  return outcome(results.find((r) => r.error)?.error ?? null);
}
