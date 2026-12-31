import ProjectPage, { projectMetadata, projectSlugs, type ProjectProps } from "@/app/components/work/ProjectPage";

export const generateStaticParams = projectSlugs;
export const generateMetadata = (props: ProjectProps) => projectMetadata("ar", props);

export default function Page({ params }: ProjectProps) {
  return <ProjectPage lang="ar" params={params} />;
}
