-- Lets the dashboard edit everything the website shows: each client's round
-- logo, the one-line summary, and the Arabic side of projects and questions.
-- Run once in the Supabase SQL editor. Until then the site keeps the texts and
-- logos that ship with it, and the dashboard says what is missing.

alter table projects
  add column if not exists logo_url text,
  add column if not exists summary text,
  add column if not exists name_ar text,
  add column if not exists kind_ar text,
  add column if not exists summary_ar text,
  add column if not exists description_ar text;

alter table faqs
  add column if not exists question_ar text,
  add column if not exists answer_ar text;
