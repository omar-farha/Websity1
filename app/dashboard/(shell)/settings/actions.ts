"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { DASHBOARD_SESSION_COOKIE, isValidSessionCookie } from "@/app/lib/dashboardAuth";
import { checkDashboardPassword, hashPassword } from "@/app/lib/dashboardPassword";
import { allowRequest } from "@/app/lib/rateLimit";
import { MAX_PIXELS, META_ID, TIKTOK_ID, isMissingTable } from "@/app/lib/settings";
import { createAdminClient } from "@/app/lib/supabase/admin";

export type SettingsState = { error?: string; success?: string } | undefined;

const NEEDS_MIGRATION =
  "The settings tables don't exist yet. Run supabase/migrations/018_site_settings.sql in the Supabase SQL editor, then try again.";

async function signedIn() {
  return isValidSessionCookie((await cookies()).get(DASHBOARD_SESSION_COOKIE)?.value);
}

function ids(formData: FormData, name: string) {
  const text = formData.get(name);
  return typeof text === "string" ? [...new Set(text.split(/[\s,]+/).filter(Boolean))] : [];
}

export async function savePixels(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  if (!(await signedIn())) return { error: "Your session has expired. Sign in again." };

  const meta = ids(formData, "meta");
  const tiktok = ids(formData, "tiktok");
  if (meta.length > MAX_PIXELS || tiktok.length > MAX_PIXELS) {
    return { error: `Use at most ${MAX_PIXELS} IDs per platform.` };
  }
  const badMeta = meta.find((id) => !META_ID.test(id));
  if (badMeta) return { error: `"${badMeta.slice(0, 40)}" isn't a Meta Pixel ID. They contain digits only.` };
  const badTiktok = tiktok.find((id) => !TIKTOK_ID.test(id));
  if (badTiktok) {
    return { error: `"${badTiktok.slice(0, 40)}" isn't a TikTok Pixel ID. They look like C4ABC123DEF456.` };
  }

  const { error } = await createAdminClient()
    .from("site_settings")
    .upsert({ id: 1, meta_pixel_ids: meta, tiktok_pixel_ids: tiktok, updated_at: new Date().toISOString() });
  if (error) return { error: isMissingTable(error) ? NEEDS_MIGRATION : error.message };

  revalidatePath("/", "layout");
  return { success: "Tracking pixels saved. They're live on the site now." };
}

export async function changePassword(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  if (!(await signedIn())) return { error: "Your session has expired. Sign in again." };
  if (!(await allowRequest("change-password", 5, 15 * 60_000))) {
    return { error: "Too many attempts. Wait 15 minutes and try again." };
  }

  const text = (name: string) => {
    const value = formData.get(name);
    return typeof value === "string" ? value : "";
  };
  const next = text("new_password");
  if (next.length < 8) return { error: "The new password needs at least 8 characters." };
  if (next.length > 200) return { error: "The new password is too long." };
  if (next !== text("confirm_password")) return { error: "The two new passwords don't match." };

  try {
    if (!(await checkDashboardPassword(text("current_password")))) {
      return { error: "The current password is incorrect." };
    }
  } catch {
    return { error: "The database couldn't be reached. Try again in a moment." };
  }

  const { error } = await createAdminClient()
    .from("dashboard_credentials")
    .upsert({ id: 1, password_hash: await hashPassword(next), updated_at: new Date().toISOString() });
  if (error) return { error: isMissingTable(error) ? NEEDS_MIGRATION : error.message };
  return { success: "Password changed. Use the new one next time you sign in." };
}
