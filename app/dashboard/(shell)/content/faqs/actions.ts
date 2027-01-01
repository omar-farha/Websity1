"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/app/lib/supabase/admin";
import { nextSortOrder, swapSortOrder } from "../reorder";
import { requireAdmin } from "@/app/lib/requireAdmin";

export type FaqFormState = { error?: string } | undefined;

function str(value: FormDataEntryValue | null): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function revalidatePublic() {
  revalidatePath("/dashboard/content/faqs");
  revalidatePath("/dashboard/content");
  revalidatePath("/");
  revalidatePath("/ar");
}

export async function saveFaq(
  _prevState: FaqFormState,
  formData: FormData
): Promise<FaqFormState> {
  await requireAdmin();
  const question = str(formData.get("question"));
  const answer = str(formData.get("answer"));
  if (!question || !answer) {
    return { error: "Write the question and its answer in English." };
  }

  const id = str(formData.get("id"));
  const supabase = createAdminClient();

  const payload = {
    question,
    answer,
    is_visible: formData.get("is_visible") === "on",
    // the form only has these once migration 020 is in
    ...(formData.has("question_ar") ? { question_ar: str(formData.get("question_ar")), answer_ar: str(formData.get("answer_ar")) } : {}),
  };

  const { error } = id
    ? await supabase.from("faqs").update(payload).eq("id", id)
    : await supabase.from("faqs").insert({ ...payload, sort_order: await nextSortOrder("faqs") });

  if (error) {
    return { error: error.message };
  }

  revalidatePublic();
}

export async function deleteFaq(id: string) {
  await requireAdmin();
  const supabase = createAdminClient();
  await supabase.from("faqs").delete().eq("id", id);
  revalidatePublic();
}

export async function toggleFaqVisible(id: string, visible: boolean) {
  await requireAdmin();
  const supabase = createAdminClient();
  await supabase.from("faqs").update({ is_visible: visible }).eq("id", id);
  revalidatePublic();
}

export async function reorderFaq(
  items: { id: string; sort_order: number }[],
  id: string,
  direction: "up" | "down"
) {
  await requireAdmin();
  const changed = await swapSortOrder("faqs", items, id, direction);
  if (changed) revalidatePublic();
}
