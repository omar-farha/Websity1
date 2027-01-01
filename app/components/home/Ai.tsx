import Versus from "@/app/components/site/Versus";
import type { Lang } from "@/app/lib/lang";

const T = {
  en: {
    fast: "AI made us faster.",
    you: "It didn’t make us you.",
    text: "Understanding your brand, your vision, and what makes you different? That’s where we come in. We don’t build websites from templates. We build them from identities.",
  },
  ar: {
    fast: "الـ AI خلّانا أسرع.",
    you: "بس ماخلّاناش إنت.",
    text: "إننا نفهم البراند بتاعك، ورؤيتك، وإيه اللي بيميّزك؟ ده شغلنا إحنا. مش بنبني مواقع من قوالب، بنبنيها من شخصيتك.",
  },
};

/** What we think of AI, in one look: two sides and our mark between them. */
export default function Ai({ lang }: { lang: Lang }) {
  const t = T[lang];
  return (
    <section id="difference" aria-labelledby="difference-title" className="bg-paper px-4 pb-16 md:px-10 md:pb-24">
      <div className="mx-auto max-w-[1500px]">
        <h2 id="difference-title" className="sides slab shout text-[clamp(2.1rem,4.1vw,4.4rem)]">
          <span className="sheet-ink">{t.fast} </span>
          <i className="sides-mark"><Versus /></i>
          <span className="sheet-teal">{t.you}</span>
        </h2>
        <p className="mx-auto mt-9 max-w-[62ch] text-center text-lg font-medium leading-snug md:text-2xl">{t.text}</p>
      </div>
    </section>
  );
}
