import ClientSigns from "@/app/components/site/ClientSigns";
import type { ClientLogo } from "@/app/lib/clients";
import type { Lang } from "@/app/lib/lang";
import type { Review } from "@/app/lib/reviews";

type Texts = { lang: Lang };
const H2 = "shout text-[clamp(2.3rem,6vw,6rem)]";

export function Signs({ lang, logos }: Texts & { logos: ClientLogo[] }) {
  return (
    <section id="after-tour" data-anchor aria-label={lang === "ar" ? "عملاءنا" : "Clients"} className="relative z-10 -mt-9 rounded-t-[36px] bg-paper pt-12 md:pt-16">
      {logos.length > 0 && <ClientSigns logos={logos} />}
    </section>
  );
}

const REVIEWS = {
  en: { title: "In their words", sample: "Sample cards. Real reviews come from the dashboard, and only those reach the live site." },
  ar: { title: "بكلامهم هم", sample: "دي كروت فاضية. الآراء الحقيقية بتتكتب من الداشبورد، وهي بس اللي بتظهر على الموقع." },
};

export function Reviews({ lang, reviews, sample }: Texts & { reviews: Review[]; sample: boolean }) {
  if (!reviews.length) return null;
  const t = REVIEWS[lang];
  return (
    <section id="reviews" aria-labelledby="reviews-title" className="overflow-hidden bg-paper py-16 md:py-24">
      <div className="mx-auto max-w-[1580px] px-4 md:px-10">
        <h2 id="reviews-title" className={H2}>{t.title}</h2>
        {sample && <p className="mt-3 text-smoke">{t.sample}</p>}
        <ul className="no-scrollbar -mx-4 mt-10 flex snap-x snap-mandatory gap-6 overflow-x-auto px-4 pb-4 pt-3 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
          {reviews.slice(0, 6).map((r, i) => (
            <li key={i} className={`w-[82vw] shrink-0 snap-center md:w-auto ${i % 2 ? "rotate-1" : "-rotate-1"}`}>
              <figure className={`slab flex h-full min-h-[250px] flex-col justify-between p-6 md:p-8 ${i % 2 ? "sheet-ink" : "sheet-teal"}`}>
                <blockquote className="text-xl font-semibold leading-snug md:text-2xl" dir="auto">{r.quote}</blockquote>
                <figcaption className="mt-8">
                  <span className="wide block text-xl" dir="auto">{r.name}</span>
                  <span><bdi>{r.role}</bdi>{r.role && (lang === "ar" ? "، " : ", ")}<bdi>{r.project}</bdi></span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
