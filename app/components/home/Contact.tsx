import { getCategoryNames } from "@/app/lib/categories";
import { getVisibleFaqs } from "@/app/lib/faqs";
import { INSTAGRAM_URL, LINKEDIN_URL, PHONE_DISPLAY, WHATSAPP_URL } from "@/app/lib/site";
import ContactForm from "./ContactForm";

export default async function Contact({ glass = false }: { glass?: boolean }) {
  const [categories, faqs] = await Promise.all([getCategoryNames(), getVisibleFaqs()]);

  return (
    <section id="contact" data-anchor className={`relative z-10 px-5 py-20 md:px-10 md:py-28 ${glass ? "pointer-events-auto" : "bg-mist"}`}>
      <div className={`mx-auto grid max-w-[1520px] gap-y-16 lg:grid-cols-[1fr_1.15fr] ${glass ? "gap-x-8 max-lg:gap-y-5" : "gap-x-20"}`}>
        <div className={glass ? "glass self-start p-6 md:p-10" : undefined}>
          <h2 className="wide text-[clamp(2.25rem,4.6vw,4.75rem)]">Tell us about your project</h2>
          <p className="mt-5 max-w-[42ch] text-lg leading-snug text-ink/80">
            Fill in the form and we&apos;ll get back to you. If you&apos;d rather talk now, message us.
          </p>
          <ul className="mt-6">
            <li>
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="link semi-wide inline-flex min-h-12 items-center text-xl"
              >
                WhatsApp&nbsp;<span dir="ltr">{PHONE_DISPLAY}</span>
              </a>
            </li>
            <li className="flex gap-7">
              <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="link inline-flex min-h-11 items-center">
                Instagram
              </a>
              <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer" className="link inline-flex min-h-11 items-center">
                LinkedIn
              </a>
            </li>
          </ul>

          {faqs.length > 0 && (
            <div className="mt-14 max-lg:hidden">
              <Faqs faqs={faqs} />
            </div>
          )}
        </div>

        <ContactForm categories={categories} />

        {faqs.length > 0 && (
          <div className={`lg:hidden ${glass ? "glass p-6" : ""}`}>
            <Faqs faqs={faqs} />
          </div>
        )}
      </div>
    </section>
  );
}

function Faqs({ faqs }: { faqs: { id: string; question: string; answer: string }[] }) {
  return (
    <>
      <h3 className="semi-wide text-2xl">Common questions</h3>
      <div className="mt-4">
        {faqs.map((faq) => (
          <details key={faq.id} className="group border-t border-line last:border-b">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-3 transition-colors hover:text-deep [&::-webkit-details-marker]:hidden">
              {faq.question}
              <span className="relative h-3.5 w-3.5 shrink-0 text-deep" aria-hidden>
                <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-current" />
                <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-current transition-transform group-open:scale-y-0" />
              </span>
            </summary>
            <p className="max-w-[60ch] pb-5 leading-relaxed text-ink/70">{faq.answer}</p>
          </details>
        ))}
      </div>
    </>
  );
}
