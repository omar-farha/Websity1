import { createAdminClient } from "@/app/lib/supabase/admin";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { logoFor } from "@/app/lib/clients";
import { PROJECTS_AR } from "@/app/lib/arabic";
import { brandOf, shotsOf, toWorkItem } from "@/app/lib/portfolio";
import { hasRealTestimonial, splitTitle } from "@/app/lib/projectDisplay";
import { mapRow, type ProjectRow } from "@/app/lib/projects";
import { tourOf } from "@/app/lib/tour";
import { sqlEditor } from "./setupSql";
import SiteView from "./SiteView";
import type { SiteProject } from "./types";

type Row = ProjectRow & { id: string; is_visible: boolean };

/** What the site shows for a project right now, whether it was typed here or ships with the site. */
function toSiteProject(row: Row): SiteProject {
  const p = mapRow(row);
  const en = toWorkItem(p, "en");
  const ar = toWorkItem(p, "ar");
  const known = PROJECTS_AR[p.slug];
  return {
    id: row.id,
    slug: p.slug,
    visible: row.is_visible,
    section: p.section,
    laptop: p.image_url,
    phone: p.phone_url,
    before: p.before_url,
    logo: p.logo_url || logoFor(p.slug),
    uploaded: { phone: Boolean(row.mobile_image_url), logo: Boolean(p.logo_url) },
    gallery: shotsOf(p).map((shot) => shot.src),
    live: row.live_url ?? "",
    en: { name: brandOf(p.title), kind: splitTitle(p.title).kind ?? "", summary: en.summary, description: p.description },
    ar: { name: ar.name, kind: ar.kind, summary: p.ar.summary || known?.summary || "", description: p.ar.description || known?.description || "" },
    role: p.role,
    year: p.year,
    stack: p.stack.join(", "),
    tags: p.tags,
    review: hasRealTestimonial(p.testimonial) ? { name: p.testimonial.name, role: p.testimonial.role, quote: p.testimonial.quote } : null,
  };
}

export default async function WebsitePage() {
  await requireAdmin();
  const supabase = createAdminClient();
  const [{ data, error }, { data: categories }, { count }] = await Promise.all([
    supabase.from("projects").select("*").order("sort_order", { ascending: true }),
    supabase.from("categories").select("name").order("sort_order", { ascending: true }),
    supabase.from("faqs").select("id", { count: "exact", head: true }),
  ]);
  const rows = (data as Row[] | null) ?? [];
  const live = rows.filter((row) => row.is_visible);
  const featured = live.filter((row) => row.featured).map((row) => row.slug);
  const opening = tourOf(live.map((row) => toWorkItem(mapRow(row))), featured).map((item) => live.find((row) => row.slug === item.slug)!.id);

  return (
    <SiteView
      projects={rows.map(toSiteProject)}
      opening={opening}
      openingPicked={featured.length > 0}
      questions={count ?? 0}
      categories={(categories ?? []).map((c) => c.name as string)}
      ready={!rows.length || "logo_url" in rows[0]}
      editor={sqlEditor()}
      loadError={error?.message}
    />
  );
}
