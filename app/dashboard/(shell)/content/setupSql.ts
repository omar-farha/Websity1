/** Same as supabase/migrations/020_site_from_dashboard.sql, ready to copy from the dashboard. */
export const SETUP_SQL = `alter table projects
  add column if not exists logo_url text,
  add column if not exists summary text,
  add column if not exists name_ar text,
  add column if not exists kind_ar text,
  add column if not exists summary_ar text,
  add column if not exists description_ar text;

alter table faqs
  add column if not exists question_ar text,
  add column if not exists answer_ar text;`;

/** Where that SQL is pasted, for this project's own database. */
export const sqlEditor = () => {
  const ref = process.env.NEXT_PUBLIC_SUPABASE_URL?.match(/^https:\/\/([a-z0-9]+)\.supabase\.co/)?.[1];
  return ref ? `https://supabase.com/dashboard/project/${ref}/sql/new` : "https://supabase.com/dashboard";
};
