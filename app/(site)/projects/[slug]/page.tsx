import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CaseStudyView from "@/app/components/work/CaseStudyView";
import { CASE_STUDIES } from "@/app/lib/caseStudies";
import { shotsOf, toWorkItem } from "@/app/lib/portfolio";
import { getVisibleProjects } from "@/app/lib/projects";
import { optimizedImage } from "@/app/lib/site";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getVisibleProjects()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = (await getVisibleProjects()).find((p) => p.slug === slug);
  if (!project) return { title: "Project not found" };
  const item = toWorkItem(project);
  return {
    title: item.name === item.kind ? item.name : `${item.name}, ${item.kind}`,
    description: item.summary,
    alternates: { canonical: `/projects/${slug}` },
    openGraph: { images: [optimizedImage(item.image, 1200)] },
  };
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const projects = await getVisibleProjects();
  const index = projects.findIndex((p) => p.slug === slug);
  if (index === -1) notFound();

  const project = projects[index];
  const at = (step: number) => {
    const neighbour = projects[(index + step + projects.length) % projects.length];
    return neighbour === project ? null : toWorkItem(neighbour);
  };

  return (
    <CaseStudyView
      project={project}
      item={toWorkItem(project)}
      study={CASE_STUDIES[slug]}
      shots={shotsOf(project)}
      previous={at(-1)}
      next={at(1)}
    />
  );
}
