import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CaseStudyView from "./CaseStudyView";
import { PROJECTS_AR } from "@/app/lib/arabic";
import { CASE_STUDIES } from "@/app/lib/caseStudies";
import { alternates, type Lang } from "@/app/lib/lang";
import { shotsOf, toWorkItem } from "@/app/lib/portfolio";
import { getVisibleProjects } from "@/app/lib/projects";

export type ProjectProps = { params: Promise<{ slug: string }> };

export async function projectSlugs() {
  return (await getVisibleProjects()).map(({ slug }) => ({ slug }));
}

export async function projectMetadata(lang: Lang, { params }: ProjectProps): Promise<Metadata> {
  const { slug } = await params;
  const project = (await getVisibleProjects()).find((p) => p.slug === slug);
  if (!project) return { title: lang === "ar" ? "المشروع مش موجود" : "Project not found" };
  const item = toWorkItem(project, lang);
  return {
    title: item.name === item.kind ? item.name : `${item.name}${lang === "ar" ? "،" : ","} ${item.kind}`,
    description: item.summary,
    alternates: alternates(lang, `/projects/${slug}`),
    openGraph: { images: [item.image] },
  };
}

export default async function ProjectPage({ lang, params }: ProjectProps & { lang: Lang }) {
  const { slug } = await params;
  const projects = await getVisibleProjects();
  const index = projects.findIndex((p) => p.slug === slug);
  if (index === -1) notFound();

  const project = projects[index];
  const at = (step: number) => {
    const neighbour = projects[(index + step + projects.length) % projects.length];
    return neighbour === project ? null : toWorkItem(neighbour, lang);
  };

  return (
    <CaseStudyView
      lang={lang}
      project={project}
      item={toWorkItem(project, lang)}
      study={(lang === "ar" && PROJECTS_AR[slug]) || CASE_STUDIES[slug]}
      shots={shotsOf(project, lang)}
      previous={at(-1)}
      next={at(1)}
    />
  );
}
