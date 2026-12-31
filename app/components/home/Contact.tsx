import { getCategoryNames } from "@/app/lib/categories";
import { getVisibleFaqs } from "@/app/lib/faqs";
import { INSTAGRAM_URL, LINKEDIN_URL, PHONE_DISPLAY, whatsapp } from "@/app/lib/site";
import { FAQS_AR } from "@/app/lib/arabic";
import type { Lang } from "@/app/lib/lang";
import ContactForm from "./ContactForm";

const T = {
  en: {
    title: "Tell us about your project",
    text: "Fill in the form and we'll get back to you. If you'd rather talk now, message us.",
    whatsapp: "WhatsApp",
    instagram: "Instagram",
    linkedin: "LinkedIn",
    faqs: "Common questions",
  },
  ar: {
    title: "احكيلنا عن مشروعك",
    text: "املا الفورم وهنكلمك. مستعجل؟ ابعتلنا دلوقتي.",
    whatsapp: "واتساب",
    instagram: "إنستجرام",
    linkedin: "لينكدإن",
    faqs: "أسئلة بتتكرر",
  },
};

export default async function Contact({ lang }: { lang: Lang }) {
  const t = T[lang];
  const [categories, stored] = await Promise.all([getCategoryNames(), getVisibleFaqs()]);
  const faqs = lang === "ar" ? stored.map((faq) => ({ ...faq, ...FAQS_AR[faq.question] })) : stored;

  return (
    <section id="contact" data-anchor className="relative z-10 bg-mist px-5 py-20 md:px-10 md:py-28">
      <div className="mx-auto grid max-w-[1520px] gap-y-16 lg:grid-cols-[1fr_1.15fr] gap-x-20">
        <div>
          <h2 className="wide text-[clamp(2.25rem,4.6vw,4.75rem)]">{t.title}</h2>
          <p className="mt-5 max-w-[42ch] text-lg leading-snug text-ink/80">
            {t.text}
          </p>
          <ul className="mt-6">
            <li>
              <a
                href={whatsapp(lang)}
                target="_blank"
                rel="noopener noreferrer"
                className="link semi-wide inline-flex min-h-12 items-center text-xl"
              >
                {t.whatsapp}&nbsp;<span dir="ltr">{PHONE_DISPLAY}</span>
              </a>
            </li>
            <li className="flex gap-7">
              <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="link inline-flex min-h-11 items-center">
                {t.instagram}
              </a>
              <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer" className="link inline-flex min-h-11 items-center">
                {t.linkedin}
              </a>
            </li>
          </ul>

          {faqs.length > 0 && (
            <div className="mt-14 max-lg:hidden">
              <Faqs title={t.faqs} faqs={faqs} />
            </div>
          )}
        </div>

        <ContactForm categories={categories} lang={lang} />

        {faqs.length > 0 && (
          <div className="lg:hidden">
            <Faqs title={t.faqs} faqs={faqs} />
          </div>
        )}
      </div>
    </section>
  );
}

function Faqs({ title, faqs }: { title: string; faqs: { id: string; question: string; answer: string }[] }) {
  return (
    <>
      <h3 className="semi-wide text-2xl">{title}</h3>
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
            <p className="max-w-[60ch] pb-5 leading-relaxed text-ink/70" dir="auto">{faq.answer}</p>
          </details>
        ))}
      </div>
    </>
  );
}
