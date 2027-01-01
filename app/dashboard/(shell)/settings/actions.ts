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
  "فيه خطوة ناقصة: شغّل supabase/migrations/018_site_settings.sql في Supabase وجرّب تاني.";

async function signedIn() {
  return isValidSessionCookie((await cookies()).get(DASHBOARD_SESSION_COOKIE)?.value);
}

function ids(formData: FormData, name: string) {
  const text = formData.get(name);
  return typeof text === "string" ? [...new Set(text.split(/[\s,]+/).filter(Boolean))] : [];
}

export async function savePixels(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  if (!(await signedIn())) return { error: "لازم تسجّل دخول من جديد." };

  const meta = ids(formData, "meta");
  const tiktok = ids(formData, "tiktok");
  if (meta.length > MAX_PIXELS || tiktok.length > MAX_PIXELS) {
    return { error: `أقصى عدد ${MAX_PIXELS} أرقام لكل منصة.` };
  }
  const badMeta = meta.find((id) => !META_ID.test(id));
  if (badMeta) return { error: `«${badMeta.slice(0, 40)}» مش رقم بيكسل ميتا. لازم يبقى أرقام بس.` };
  const badTiktok = tiktok.find((id) => !TIKTOK_ID.test(id));
  if (badTiktok) {
    return { error: `«${badTiktok.slice(0, 40)}» مش رقم بيكسل تيك توك. شكله بيبقى زي C4ABC123DEF456.` };
  }

  const { error } = await createAdminClient()
    .from("site_settings")
    .upsert({ id: 1, meta_pixel_ids: meta, tiktok_pixel_ids: tiktok, updated_at: new Date().toISOString() });
  if (error) return { error: isMissingTable(error) ? NEEDS_MIGRATION : error.message };

  revalidatePath("/", "layout");
  return { success: "اتحفظ وشغال على الموقع دلوقتي." };
}

export async function changePassword(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  if (!(await signedIn())) return { error: "لازم تسجّل دخول من جديد." };
  if (!(await allowRequest("change-password", 5, 15 * 60_000))) {
    return { error: "جرّبت كتير. استنى 15 دقيقة وجرّب تاني." };
  }

  const text = (name: string) => {
    const value = formData.get(name);
    return typeof value === "string" ? value : "";
  };
  const next = text("new_password");
  if (next.length < 8) return { error: "الباسورد الجديد لازم 8 حروف على الأقل." };
  if (next.length > 200) return { error: "الباسورد الجديد طويل أوي." };
  if (next !== text("confirm_password")) return { error: "الباسورد الجديد مش زي بعضه في الخانتين." };

  try {
    if (!(await checkDashboardPassword(text("current_password")))) {
      return { error: "الباسورد الحالي غلط." };
    }
  } catch {
    return { error: "ماعرفناش نوصل لقاعدة البيانات. جرّب كمان شوية." };
  }

  const { error } = await createAdminClient()
    .from("dashboard_credentials")
    .upsert({ id: 1, password_hash: await hashPassword(next), updated_at: new Date().toISOString() });
  if (error) return { error: isMissingTable(error) ? NEEDS_MIGRATION : error.message };
  return { success: "الباسورد اتغيّر. ادخل بالجديد المرة الجاية." };
}
