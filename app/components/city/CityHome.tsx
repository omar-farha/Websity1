import { pickFeatured, toWorkItem, type WorkItem } from "@/app/lib/portfolio";
import { getVisibleProjects } from "@/app/lib/projects";
import { citySheet } from "@/app/lib/citySheet";
import { DAYLIGHT_SCRIPT } from "@/app/lib/daylightScript";
import Contact from "@/app/components/home/Contact";
import CityJourney from "./CityJourney";
import { CityFinale, CityHero, CityMap, CityProject, CityServices, CityStudio, SERVICES } from "./CitySections";

/** A real project for each floor of the services tower, none used twice. */
function pickFloors(items: WorkItem[]) {
  const left = new Set(items.map((_, i) => i));
  return SERVICES.map(({ match }) => {
    const text = (i: number) => `${items[i].types.join(" ")} ${items[i].kind} ${items[i].name} ${items[i].tags.join(" ")}`;
    const found = [...left].find((i) => match.test(text(i))) ?? [...left][0] ?? 0;
    left.delete(found);
    return found;
  });
}

/** The homepage as one city: the work is its buildings, the services are the
 * floors of a tower, and the process is a building going up. */
export default async function CityHome() {
  const all = await getVisibleProjects();
  const picked = pickFeatured(all);
  const items = [...picked, ...all.filter((p) => !picked.includes(p))].map(toWorkItem);
  const inPageOrder = all.map(toWorkItem);
  // The sheet keeps the dashboard's order; the city puts the featured first.
  const place = items.map((item) => inPageOrder.findIndex((p) => p.slug === item.slug));
  const floors = pickFloors(items);
  const showcase = Math.max(0, items.findIndex((item, i) => i > 2 && item.live && !floors.includes(i)));

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: DAYLIGHT_SCRIPT }} />
      <CityJourney
        projects={items.map((item) => ({ name: item.name, href: `/projects/${item.slug}` }))}
        sheet={{ ...citySheet(inPageOrder.map((p) => p.image)), place }}
        featured={items.slice(0, 3).map((p) => ({ wide: p.image, tall: p.mobileImage ?? p.image }))}
        floors={floors}
        showcase={showcase}
      >
        <CityHero />
        <section id="featured" aria-label="Featured projects" data-anchor className="!scroll-mt-0">
          {items.slice(0, 3).map((item, i) => (
            <CityProject key={item.slug} item={item} index={i} />
          ))}
        </section>
        <CityMap items={items} />
        <CityServices items={items} floors={floors} />
        <CityStudio items={items} showcase={items[showcase]} />
        <CityFinale />
        <div data-chapter={17}>
          <Contact glass />
        </div>
      </CityJourney>
    </>
  );
}
