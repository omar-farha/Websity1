"use client";

import { useActionState, useEffect, useRef } from "react";
import { submitLead, type LeadFormState } from "@/app/lib/leads";
import { LEAD_LIMITS } from "@/app/lib/leadLimits";
import { trackLead } from "@/app/lib/track";
import { WHATSAPP_URL } from "@/app/lib/site";

const FIELDS = [
  { name: "name", label: "Your name", type: "text", autoComplete: "name", half: true },
  { name: "phone", label: "Phone number", type: "tel", autoComplete: "tel", half: true },
  { name: "category", label: "What kind of project is this?" },
  { name: "budget", label: "Expected budget", type: "text", hint: "A rough range is fine.", half: true },
  { name: "timeline", label: "Expected timeline", type: "text", hint: "For example, 2 to 3 weeks.", half: true },
  { name: "monthly_clients", label: "Roughly how many clients do you handle per month?", type: "text" },
] as const;

export default function ContactForm({ categories }: { categories: string[] }) {
  const [state, action, pending] = useActionState<LeadFormState, FormData>(submitLead, {});
  const doneRef = useRef<HTMLHeadingElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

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
      <div className="cut cut-lg self-start bg-paper p-7 md:p-12" role="status">
        <h3 ref={doneRef} tabIndex={-1} className="wide text-3xl outline-none md:text-5xl">
          Message sent
        </h3>
        <p className="mt-5 max-w-[44ch] text-lg text-ink/80">
          We have your details and will contact you on the number you gave. Want an answer sooner?
        </p>
        <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="btn btn-primary cut mt-7">
          Message us on WhatsApp
        </a>
      </div>
    );
  }

  return (
    <form ref={formRef} action={action} className="cut cut-lg self-start bg-paper p-5 sm:p-8 md:p-10" noValidate>
      <div className="grid gap-x-5 gap-y-6 sm:grid-cols-2">
        {FIELDS.map((field) => {
          const error = state.fields?.[field.name];
          const hint = "hint" in field ? field.hint : undefined;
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
                {field.label}
              </label>
              {field.name === "category" ? (
                // React resets selects after an action; the key re-applies the choice.
                <select key={props.defaultValue} {...props}>
                  <option value="" disabled>
                    Choose one
                  </option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  {...props}
                  type={field.type}
                  autoComplete={"autoComplete" in field ? field.autoComplete : "off"}
                  maxLength={LEAD_LIMITS[field.name]}
                />
              )}
              {(error || hint) && (
                <p id={`lead-${field.name}-note`} className={`mt-1.5 text-sm ${error ? "text-[#b3261e]" : "text-smoke"}`}>
                  {error ?? hint}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Left empty by people, filled in by bots. */}
      <div className="absolute -left-[9999px]" aria-hidden>
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div aria-live="polite">{state.error && <p className="mt-6 text-[#b3261e]">{state.error}</p>}</div>

      <button type="submit" disabled={pending} className="btn btn-primary cut mt-7 w-full disabled:opacity-60">
        {pending ? "Sending" : "Send message"}
      </button>
    </form>
  );
}
