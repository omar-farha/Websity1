import type { Project } from "./projects";
import type { Lang } from "./lang";
import { toWorkItem } from "./portfolio";
import { hasRealTestimonial } from "./projectDisplay";

export type Review = { quote: string; name: string; role: string; project: string };

/** What clients said, from the testimonial fields of each project in the
 * dashboard. Until one is filled in the live site shows no reviews at all;
 * while developing, clearly marked blanks show where they will go. */
export function reviewsOf(projects: Project[], lang: Lang): { reviews: Review[]; sample: boolean } {
  const blank =
    lang === "ar"
      ? { quote: "هنا هيتكتب كلام العميل بنفسه.", name: "اسم العميل", role: "شغله" }
      : { quote: "Your client's own words go here.", name: "Client name", role: "Role" };
  const reviews = projects
    .filter((p) => hasRealTestimonial(p.testimonial))
    .map((p) => ({ quote: p.testimonial.quote, name: p.testimonial.name, role: p.testimonial.role, project: toWorkItem(p, lang).name }));
  if (reviews.length || process.env.NODE_ENV === "production") return { reviews, sample: false };
  return { reviews: projects.slice(0, 3).map((p) => ({ ...blank, project: toWorkItem(p, lang).name })), sample: true };
}
