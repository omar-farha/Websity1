import Toy from "./Toys";
import ClientSigns from "@/app/components/site/ClientSigns";
import type { Lang } from "@/app/lib/lang";
import type { Review } from "@/app/lib/reviews";

type Texts = { lang: Lang };
const H2 = "shout text-[clamp(2.3rem,6vw,6rem)]";

export function Signs({ lang }: Texts) {
  return (
    <section id="after-tour" data-anchor aria-label={lang === "ar" ? "عملاءنا" : "Clients"} className="relative z-10 -mt-9 rounded-t-[36px] bg-paper pt-12 md:pt-16">
      <ClientSigns />
    </section>
  );
}

const SERVICES = {
  en: {
    title: "What we build",
    list: [
      ["Websites", "For companies, restaurants and people who need to be found and trusted."],
      ["Online stores", "Products, cart, checkout and cash on delivery, easy to run yourself."],
      ["Booking systems", "Customers pick a time and book; you see it all in one place."],
      ["Dashboards", "Orders, clients and content, managed without calling a developer."],
    ],
  },
  ar: {
    title: "بنعمل إيه؟",
    list: [
      ["مواقع", "للشركات والمطاعم والأشخاص اللي عايزين الناس تلاقيهم وتثق فيهم."],
      ["متاجر أونلاين", "منتجات وسلة وطلب ودفع عند الاستلام، وتديرها بنفسك بسهولة."],
      ["سيستمات حجز", "العميل يختار المعاد ويحجز، وإنت شايف كله في مكان واحد."],
      ["داشبورد", "الطلبات والعملاء والمحتوى تحت إيدك، من غير ما تكلم مبرمج."],
    ],
  },
};
const PANELS = ["sheet-teal", "sheet-ink", "sheet-ink", "sheet-teal"];

export function Services({ lang }: Texts) {
  const t = SERVICES[lang];
  return (
    <section id="services" data-anchor aria-labelledby="services-title" className="bg-paper px-4 pb-20 md:px-10 md:pb-28">
      <div className="mx-auto max-w-[1500px]">
        <h2 id="services-title" className={H2}>{t.title}</h2>
        <ul className="mt-10 grid gap-5 md:mt-14 md:grid-cols-2 md:gap-8">
          {t.list.map(([name, text], i) => (
            <li key={name} className={`slab relative grid gap-6 p-6 sm:grid-cols-[1fr_230px] md:min-h-[320px] md:p-8 ${PANELS[i]}`}>
              <div className="flex flex-col justify-between gap-6">
                <h3 className="shout text-[clamp(1.8rem,2.9vw,3rem)]">{name}</h3>
                <p className="max-w-[30ch] text-lg font-medium leading-snug">{text}</p>
              </div>
              <Toy kind={i} lang={lang} />
            </li>
          ))}
        </ul>
      </div>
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
