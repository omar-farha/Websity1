import { createClient } from "@/app/lib/supabase/server";

export type Faq = { id: string; question: string; answer: string };

/** Questions managed in the dashboard under Content. */
export async function getVisibleFaqs(): Promise<Faq[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("faqs")
    .select("id,question,answer")
    .eq("is_visible", true)
    .order("sort_order", { ascending: true });
  if (error) console.warn("Failed to load FAQs:", error.message);
  return data ?? [];
}
