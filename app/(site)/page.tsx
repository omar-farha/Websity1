import AllWorkStrip from "@/app/components/home/AllWorkStrip";
import Contact from "@/app/components/home/Contact";
import Finale from "@/app/components/home/Finale";
import Hero from "@/app/components/home/Hero";
import Journey from "@/app/components/home/Journey";
import Services from "@/app/components/home/Services";
import Studio from "@/app/components/home/Studio";
import { pickFeatured, toWorkItem } from "@/app/lib/portfolio";
import { getVisibleProjects } from "@/app/lib/projects";

export default async function Home() {
  const projects = await getVisibleProjects();
  const items = projects.map(toWorkItem);
  const featured = pickFeatured(projects).map(toWorkItem);

  return (
    <>
      <Journey projects={featured}>
        <Hero />
      </Journey>
      {items.length > 0 && <AllWorkStrip items={items} />}
      <Services />
      {featured.length > 0 && <Studio items={items} showcase={featured.at(-1)!} />}
      <Finale />
      <Contact />
    </>
  );
}
