import { pickFeatured, toWorkItem } from "@/app/lib/portfolio";
import { getVisibleProjects } from "@/app/lib/projects";
import AllWorkStrip from "./AllWorkStrip";
import CityFinale from "./CityFinale";
import CityHero from "./CityHero";
import Contact from "./Contact";
import Journey from "./Journey";
import Services from "./Services";
import Studio from "./Studio";

/** The model-city homepage, a white architectural model of a web city. */
export default async function CityHome() {
  const projects = await getVisibleProjects();
  const items = projects.map(toWorkItem);
  const featured = pickFeatured(projects).map(toWorkItem);

  return (
    <div className="city">
      <Journey projects={featured} scene="city">
        <CityHero />
      </Journey>
      {items.length > 0 && <AllWorkStrip items={items} heading="Three stops so far." />}
      <Services scene="city" />
      {featured.length > 0 && <Studio items={items} showcase={featured.at(-1)!} />}
      <CityFinale />
      <Contact />
    </div>
  );
}
