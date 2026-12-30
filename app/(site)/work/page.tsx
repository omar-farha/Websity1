import type { Metadata } from "next";
import WorkBrowser from "@/app/components/work/WorkBrowser";
import { toWorkItem } from "@/app/lib/portfolio";
import { getVisibleProjects } from "@/app/lib/projects";

export const metadata: Metadata = {
  title: "All projects",
  description: "Every website, online store and platform in the Websity portfolio, with links to the live sites.",
  alternates: { canonical: "/work" },
};

export default async function WorkPage() {
  const items = (await getVisibleProjects()).map(toWorkItem);

  return (
    <div className="px-5 pb-24 pt-32 md:px-10 md:pb-36 md:pt-40">
      <div className="mx-auto max-w-[1520px]">
        <h1 className="wide text-[clamp(2.75rem,8vw,8.5rem)]">All projects</h1>
        {items.length > 0 ? (
          <WorkBrowser items={items} />
        ) : (
          <p className="mt-8 max-w-[46ch] text-lg text-bone/75">
            The portfolio couldn&apos;t be loaded. Refresh the page, or message us and we&apos;ll send you our work.
          </p>
        )}
      </div>
    </div>
  );
}
