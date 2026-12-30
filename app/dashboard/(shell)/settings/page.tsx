import { isMissingTable } from "@/app/lib/settings";
import { createAdminClient } from "@/app/lib/supabase/admin";
import SettingsView from "./SettingsView";

export default async function SettingsPage() {
  const { data, error } = await createAdminClient()
    .from("site_settings")
    .select("meta_pixel_ids,tiktok_pixel_ids")
    .eq("id", 1)
    .maybeSingle();

  return (
    <SettingsView
      meta={(data?.meta_pixel_ids as string[]) ?? []}
      tiktok={(data?.tiktok_pixel_ids as string[]) ?? []}
      needsMigration={isMissingTable(error)}
    />
  );
}
