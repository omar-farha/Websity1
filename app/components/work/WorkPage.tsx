import WorkBrowser from "./WorkBrowser";
import { TYPES_AR } from "@/app/lib/arabic";
import type { Lang } from "@/app/lib/lang";
import { toWorkItem } from "@/app/lib/portfolio";
import { getVisibleProjects } from "@/app/lib/projects";

export default async function WorkPage({ lang }: { lang: Lang }) {
  const items = (await getVisibleProjects()).map((p) => toWorkItem(p, lang));
  const ar = lang === "ar";

  return (
    <div className="px-5 pb-24 pt-32 md:px-10 md:pb-36 md:pt-40">
      <div className="mx-auto max-w-[1520px]">
        <h1 className="shout text-[clamp(2.75rem,8vw,8.5rem)]">{ar ? "كل المشاريع" : "All projects"}</h1>
        {items.length > 0 ? (
          <WorkBrowser lang={lang} items={items} typeNames={ar ? TYPES_AR : {}} />
        ) : (
          <p className="mt-8 max-w-[46ch] text-lg text-ink/75">
            {ar
              ? "المشاريع ماظهرتش. اعمل تحديث للصفحة، أو كلمنا ونبعتلك شغلنا."
              : "The portfolio couldn't be loaded. Refresh the page, or message us and we'll send you our work."}
          </p>
        )}
      </div>
    </div>
  );
}
