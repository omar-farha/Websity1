"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { submitLead, type LeadFormState } from "@/app/lib/leads";
import { LEAD_LIMITS, type LeadField } from "@/app/lib/leadLimits";
import { trackLead } from "@/app/lib/track";
import type { Lang } from "@/app/lib/lang";
import { whatsapp } from "@/app/lib/site";

const FIELDS = [
  { name: "name", label: "Your name", type: "text", autoComplete: "name", half: true },
  { name: "phone", label: "Phone number", type: "tel", autoComplete: "tel", half: true },
  { name: "category", label: "What kind of project is this?" },
  { name: "budget", label: "Expected budget", type: "text", hint: "A rough range is fine.", half: true },
  { name: "timeline", label: "Expected timeline", type: "text", hint: "For example, 2 to 3 weeks.", half: true },
  { name: "monthly_clients", label: "Roughly how many clients do you handle per month?", type: "text" },
] as const;

const EN = {
  doneTitle: "Message sent",
  doneText: "We have your details and will contact you on the number you gave. Want an answer sooner?",
  whatsapp: "Message us on WhatsApp",
  choose: "Choose one",
  send: "Send message",
  sending: "Sending",
  hello: (name: string, left: number) => (left ? `${name ? `Hi ${name}, ` : ""}${left} to go` : "All set, send it"),
};
const AR: typeof EN = {
  doneTitle: "رسالتك وصلت",
  doneText: "بياناتك عندنا وهنكلمك على الرقم اللي كتبته. عايز رد أسرع؟",
  whatsapp: "كلمنا واتساب",
  choose: "اختار",
  send: "ابعت",
  sending: "بيتبعت",
  hello: (name, left) => (left ? `${name ? `أهلًا ${name}، ` : ""}فاضل ${left}` : "كله تمام، ابعت"),
};
const AR_FIELDS: Record<LeadField, { label: string; hint?: string; missing: string }> = {
  name: { label: "اسمك", missing: "اكتب اسمك." },
  phone: { label: "رقم موبايلك", missing: "اكتب رقم كامل نعرف نكلمك عليه." },
  category: { label: "مشروعك نوعه إيه؟", missing: "اختار أقرب حاجة لمشروعك." },
  budget: { label: "ميزانيتك تقريبًا", hint: "رقم تقريبي كفاية.", missing: "اكتب ميزانية تقريبية." },
  timeline: { label: "عايزه في قد إيه؟", hint: "مثلًا أسبوعين أو تلاتة.", missing: "اكتب مدة تقريبية." },
  monthly_clients: { label: "بييجيلك كام عميل في الشهر تقريبًا؟", missing: "اكتب رقم تقريبي، أو 0 لو لسه بتبدأ." },
};
// The names are the dashboard's own; one it adds later shows as written there.
const AR_CATEGORIES: Record<string, string> = {
  Brands: "براند",
  Celebrities: "شخصية عامة",
  Initiatives: "مبادرة",
  "Gym & Sportswear": "جيم ورياضة",
  Systems: "سيستم",
  Clinics: "عيادة",
  "School Projects": "مشروع دراسي",
  Companies: "شركة",
  Portfolio: "بورتفوليو",
};
function arabicError(state: LeadFormState) {
  if (state.fields) return "فيه كام خانة لسه محتاجة تتملي.";
  if (state.error?.startsWith("You've sent")) return "بعتّ كذا رسالة ورا بعض. استنى عشر دقايق أو كلمنا واتساب.";
  return "الرسالة ماتبعتتش. جرّب تاني أو كلمنا واتساب.";
}

export default function ContactForm({ categories, lang }: { categories: string[]; lang: Lang }) {
  const ar = lang === "ar";
  const t = ar ? AR : EN;
  const [state, action, pending] = useActionState<LeadFormState, FormData>(submitLead, {});
  const doneRef = useRef<HTMLHeadingElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [typed, setTyped] = useState({ name: "", left: FIELDS.length as number });
  const count = () => {
    const data = new FormData(formRef.current!);
    const has = (name: string) => String(data.get(name) ?? "").trim();
    setTyped({ name: has("name").split(" ")[0].slice(0, 14), left: FIELDS.filter((f) => !has(f.name)).length });
  };

  useEffect(() => {
    if (state.success) {
      doneRef.current?.focus();
      if (state.reference) trackLead(state.reference);
    } else if (state.fields) {
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    }
  }, [state]);

  if (state.success) {
    return (
      <div className="slab self-start bg-card p-7 md:p-12" role="status">
        <h3 ref={doneRef} tabIndex={-1} className="wide text-3xl outline-none md:text-5xl">
          {t.doneTitle}
        </h3>
        <p className="mt-5 max-w-[44ch] text-lg text-ink/80">
          {t.doneText}
        </p>
        <a href={whatsapp(lang)} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-7">
          {t.whatsapp}
        </a>
      </div>
    );
  }

  return (
    <form ref={formRef} action={action} onInput={count} className="slab relative self-start bg-card p-5 sm:p-8 md:p-10" noValidate>
      <p aria-hidden className="sticker absolute -top-5 end-5 rotate-2">
        <span key={typed.left} className="tick inline-block"><bdi>{t.hello(typed.name, typed.left)}</bdi></span>
      </p>
      <div className="grid gap-x-5 gap-y-6 sm:grid-cols-2">
        {FIELDS.map((field) => {
          const error = state.fields?.[field.name] && (ar ? AR_FIELDS[field.name].missing : state.fields[field.name]);
          const hint = ar ? AR_FIELDS[field.name].hint : "hint" in field ? field.hint : undefined;
          const props = {
            id: `lead-${field.name}`,
            name: field.name,
            required: true,
            defaultValue: state.values?.[field.name] ?? "",
            "aria-invalid": error ? (true as const) : undefined,
            "aria-describedby": error || hint ? `lead-${field.name}-note` : undefined,
            className: "field mt-2",
          };
          return (
            <div key={field.name} className={"half" in field ? "" : "sm:col-span-2"}>
              <label htmlFor={props.id} className="font-medium">
                {ar ? AR_FIELDS[field.name].label : field.label}
              </label>
              {field.name === "category" ? (
                // React resets selects after an action; the key re-applies the choice.
                <select key={props.defaultValue} {...props}>
                  <option value="" disabled>
                    {t.choose}
                  </option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {(ar && AR_CATEGORIES[c]) || c}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  {...props}
                  type={field.type}
                  dir={ar ? (field.name === "phone" ? "ltr" : "auto") : undefined}
                  autoComplete={"autoComplete" in field ? field.autoComplete : "off"}
                  maxLength={LEAD_LIMITS[field.name]}
                />
              )}
              {(error || hint) && (
                <p id={`lead-${field.name}-note`} className={`mt-1.5 text-sm ${error ? "text-alert" : "text-smoke"}`}>
                  {error ?? hint}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Left empty by people, filled in by bots. */}
      <div className="absolute h-px w-px overflow-hidden opacity-0" aria-hidden>
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div aria-live="polite">{state.error && <p className="mt-6 text-alert">{ar ? arabicError(state) : state.error}</p>}</div>

      <button type="submit" disabled={pending} className="btn btn-primary fill mt-7 w-full disabled:opacity-60" style={{ "--full": 1 - typed.left / FIELDS.length } as React.CSSProperties}>
        {pending ? t.sending : t.send}
      </button>
    </form>
  );
}
