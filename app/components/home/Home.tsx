import type { Lang } from "@/app/lib/lang";
import { toWorkItem, type WorkItem } from "@/app/lib/portfolio";
import { getVisibleProjects, type Project } from "@/app/lib/projects";
import { reviewsOf } from "@/app/lib/reviews";
import { tourOf } from "@/app/lib/tour";
import Contact from "./Contact";
import Deck from "./Deck";
import GoingUp from "./GoingUp";
import NotTemplates from "./NotTemplates";
import Rebrands, { type Rebrand } from "./Rebrands";
import { Reviews, Services, Signs } from "./Sections";
import Shelves from "./Shelves";

/** Brands that look nothing like each other, for the template to be rubbed off. */
const FACES = ["toma-restaurant-restaurant-website", "skincare-e-commerce-website", "fashion-store-e-commerce-website", "online-coaching-coaching-platform", "dried-fruits-e-commerce-website"];

/** Projects with a "before" picture in the dashboard. Until there is one the
 * live site shows no such section; while developing, a marked sample stands in. */
function rebrandsOf(projects: Project[], items: WorkItem[]): { items: Rebrand[]; sample: boolean } {
  const pairs = projects.flatMap((p, i) =>
    p.before_url ? [{ slug: p.slug, name: items[i].name, before: p.before_url, after: p.image_url, phone: p.phone_url }] : []
  );
  if (pairs.length || process.env.NODE_ENV === "production") return { items: pairs, sample: false };
  const i = Math.max(0, projects.findIndex((p) => p.slug === "skincare-e-commerce-website"));
  const p = projects[i];
  return { items: p ? [{ slug: p.slug, name: items[i].name, before: "/projects/before/tuana.webp", after: p.image_url, phone: p.phone_url }] : [], sample: true };
}

export default async function Home({ lang }: { lang: Lang }) {
  const projects = await getVisibleProjects();
  const items = projects.map((p) => toWorkItem(p, lang));
  const deck = tourOf(items, projects.filter((p) => p.featured).map((p) => p.slug));
  // the ones the opening already showed come last
  const shelved = [...items.filter((item) => !deck.includes(item)), ...deck];
  const rebrands = rebrandsOf(projects, items);
  const faces = FACES.flatMap((slug) => items.filter((item) => item.slug === slug));
  const shown = (faces.length ? faces : items.slice(0, 5)).map(({ slug, name, image }) => ({ slug, name, image }));

  return (
    <>
      <Deck lang={lang} items={deck} />
      <Signs lang={lang} />
      {items.length > 0 && <Shelves lang={lang} items={shelved} />}
      {rebrands.items.length > 0 && <Rebrands lang={lang} {...rebrands} />}
      {shown.length > 0 && <NotTemplates lang={lang} faces={shown} />}
      <Services lang={lang} />
      <GoingUp lang={lang} />
      <Reviews lang={lang} {...reviewsOf(projects, lang)} />
      <Contact lang={lang} />
    </>
  );
}
