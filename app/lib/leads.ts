"use server";

import { createHash } from "node:crypto";
import { createClient } from "@/app/lib/supabase/server";
import { LEAD_LIMITS, type LeadField } from "./leadLimits";
import { allowRequest } from "./rateLimit";

export type LeadFormState = {
  error?: string;
  fields?: Partial<Record<LeadField, string>>;
  values?: Partial<Record<LeadField, string>>;
  success?: boolean;
  /** Identifies this enquiry, so a conversion is only ever counted once. */
  reference?: string;
};

const MISSING: Record<LeadField, string> = {
  name: "Enter your name.",
  phone: "Enter a phone number we can reach you on.",
  category: "Choose the closest match.",
  budget: "Enter a rough budget.",
  timeline: "Enter a rough timeline.",
  monthly_clients: "Enter a rough number, or 0 if you're just starting.",
};

/** The same enquiry sent twice in a day gets the same id, so the database's
 * primary key rejects double clicks and resubmits. */
function enquiryId(values: Record<LeadField, string>) {
  const day = new Date().toISOString().slice(0, 10);
  const h = createHash("sha256").update(JSON.stringify([day, values])).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

export async function submitLead(_prevState: LeadFormState, formData: FormData): Promise<LeadFormState> {
  const names = Object.keys(LEAD_LIMITS) as LeadField[];
  const values = Object.fromEntries(
    names.map((name) => {
      const value = formData.get(name);
      return [name, typeof value === "string" ? value.trim().slice(0, LEAD_LIMITS[name]) : ""];
    })
  ) as Record<LeadField, string>;

  if (formData.get("website")) return { success: true };

  const fields: LeadFormState["fields"] = {};
  for (const name of names) if (!values[name]) fields[name] = MISSING[name];
  // Accepts any script's digits, so Arabic keyboards work too.
  if (values.phone && (values.phone.match(/\p{Nd}/gu) ?? []).length < 7) {
    fields.phone = "That number looks too short. Include the area or country code.";
  }
  if (Object.keys(fields).length) {
    return { error: "A few answers still need attention.", fields, values };
  }

  if (!(await allowRequest("lead", 5, 10 * 60_000))) {
    return { error: "You've sent several messages already. Wait ten minutes, or message us on WhatsApp.", values };
  }

  const supabase = await createClient();
  const { data: validCategory } = await supabase
    .from("categories")
    .select("name")
    .eq("name", values.category)
    .maybeSingle();
  if (!validCategory) {
    return { error: "Choose a project type from the list.", fields: { category: MISSING.category }, values };
  }

  const id = enquiryId(values);
  const { error } = await supabase.from("leads").insert({ id, ...values });
  const duplicate = error?.code === "23505";
  if (error && !duplicate) {
    console.error("Failed to submit lead:", error.message);
    return { error: "Your message wasn't sent. Try again, or message us on WhatsApp.", values };
  }

  return { success: true, reference: id };
}
