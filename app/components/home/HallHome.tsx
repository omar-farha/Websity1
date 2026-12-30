import { pickFeatured, toWorkItem } from "@/app/lib/portfolio";
import { getVisibleProjects } from "@/app/lib/projects";
import AllWorkStrip from "./AllWorkStrip";
import Contact from "./Contact";
import Finale from "./Finale";
import Hero from "./Hero";
import Journey from "./Journey";
import Services from "./Services";
import Studio from "./Studio";

/** The hall homepage, in white or in its original black. */
export default async function HallHome({ black = false }: { black?: boolean }) {
  const projects = await getVisibleProjects();
  const items = projects.map(toWorkItem);
  const featured = pickFeatured(projects).map(toWorkItem);
  const scene = black ? "hall-black" : "hall";

  return (
    <div className={black ? "black" : undefined}>
      <Journey projects={featured} scene={scene}>
        <Hero />
      </Journey>
      {items.length > 0 && <AllWorkStrip items={items} />}
      <Services scene={scene} />
      {featured.length > 0 && <Studio items={items} showcase={featured.at(-1)!} />}
      <Finale black={black} />
      <Contact />
    </div>
  );
}
