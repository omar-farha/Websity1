import ProjectPage, { projectMetadata, projectSlugs, type ProjectProps } from "@/app/components/work/ProjectPage";

export const generateStaticParams = projectSlugs;
export const generateMetadata = (props: ProjectProps) => projectMetadata("en", props);

export default function Page({ params }: ProjectProps) {
  return <ProjectPage lang="en" params={params} />;
}
