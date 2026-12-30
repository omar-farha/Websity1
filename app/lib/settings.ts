import { cache } from "react";
import { createClient } from "@/app/lib/supabase/server";

export type PixelIds = { meta: string[]; tiktok: string[] };

export const MAX_PIXELS = 5;
export const META_ID = /^\d{6,20}$/;
export const TIKTOK_ID = /^[A-Z0-9]{10,30}$/i;

/** PostgREST's answer when a migration hasn't been run yet. */
export function isMissingTable(error: { code?: string } | null) {
  return error?.code === "PGRST205" || error?.code === "42P01";
}

/** Read while pages are being built, then served from the static page. */
export const getPixelIds = cache(async (): Promise<PixelIds> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("site_settings")
    .select("meta_pixel_ids,tiktok_pixel_ids")
    .eq("id", 1)
    .maybeSingle();
  if (error && !isMissingTable(error)) console.warn("Failed to load site settings:", error.message);
  // Checked again here because these end up inside a script.
  return {
    meta: ((data?.meta_pixel_ids as string[]) ?? []).filter((id) => META_ID.test(id)).slice(0, MAX_PIXELS),
    tiktok: ((data?.tiktok_pixel_ids as string[]) ?? []).filter((id) => TIKTOK_ID.test(id)).slice(0, MAX_PIXELS),
  };
});
