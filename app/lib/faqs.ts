import { FAQS_AR } from "./arabic";
import type { Lang } from "./lang";
import { createClient } from "@/app/lib/supabase/server";

export type Faq = { id: string; question: string; answer: string };
type Row = Faq & { question_ar?: string | null; answer_ar?: string | null };

/** Questions managed in the dashboard. Arabic falls back to the texts that
 * ship with the site, then to the English. */
export async function getVisibleFaqs(lang: Lang): Promise<Faq[]> {
  const supabase = await createClient();
  const read = (columns: string) =>
    supabase.from("faqs").select(columns).eq("is_visible", true).order("sort_order", { ascending: true });
  let { data, error } = await read("id,question,answer,question_ar,answer_ar");
  // 42703: migration 020 hasn't been run yet
  if (error?.code === "42703") ({ data, error } = await read("id,question,answer"));
  if (error) console.warn("Failed to load FAQs:", error.message);
  return ((data ?? []) as unknown as Row[]).map(({ id, question, answer, question_ar, answer_ar }) =>
    lang === "ar"
      ? { id, question: question_ar || FAQS_AR[question]?.question || question, answer: answer_ar || FAQS_AR[question]?.answer || answer }
      : { id, question, answer }
  );
}
