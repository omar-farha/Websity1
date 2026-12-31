import CityStage from "@/app/components/city/CityStage";
import { citySheet } from "@/app/lib/citySheet";
import type { Lang } from "@/app/lib/lang";
import { toWorkItem, type WorkItem } from "@/app/lib/portfolio";
import { getVisibleProjects } from "@/app/lib/projects";
import { reviewsOf } from "@/app/lib/reviews";
import { tourOf } from "@/app/lib/tour";
import BuildingSite from "./BuildingSite";
import Contact from "./Contact";
import { Hero, Reviews, Signs, Work } from "./Sections";

/** Shown large below the opening, and on the building: not stops on the tour. */
const SHEETS = ["online-coaching-coaching-platform", "luxury-perfume-e-commerce-website", "skincare-e-commerce-website"];
const SHOWCASE = "dried-fruits-e-commerce-website";

/** The city opens the page; below it everything is an ordinary scroll. */
export default async function Home({ lang }: { lang: Lang }) {
  const projects = await getVisibleProjects();
  const items = projects.map((p) => toWorkItem(p, lang));
  const tour = tourOf(items, projects.filter((p) => p.featured).map((p) => p.slug));
  const toured = new Set(tour.map((item) => item.slug));
  const city = [...tour, ...items.filter((item) => !toured.has(item.slug))];
  const bySlug = (slug: string) => items.filter((item) => item.slug === slug);
  const fresh = (item: WorkItem) => !toured.has(item.slug);
  const sheets = [...new Set([...SHEETS.flatMap(bySlug).filter(fresh), ...items.filter(fresh)])].slice(0, 3);
  const showcase = bySlug(SHOWCASE)[0] ?? items.find((item) => item.live);

  return (
    <>
      {tour.length > 0 ? (
        <CityStage lang={lang} items={city} stops={tour.length} sheet={citySheet(items.map((item) => item.image))} place={city.map((item) => items.indexOf(item))}>
          <Hero lang={lang} />
        </CityStage>
      ) : (
        <div className="city-still h-svh min-h-[600px]">
          <Hero lang={lang} />
        </div>
      )}
      <Signs lang={lang} />
      {sheets.length > 0 && <Work lang={lang} items={sheets} count={items.length} />}
      <BuildingSite lang={lang} picture={showcase?.image ?? ""} live={showcase?.live ?? null} />
      <Reviews lang={lang} {...reviewsOf(projects, lang)} />
      <Contact lang={lang} />
    </>
  );
}
