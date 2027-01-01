"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import { SECTIONS, type Section } from "@/app/lib/sections";
import { Field, inputSx, Picture, Two } from "./Fields";
import { SECTION_AR } from "./names";
import { savePortfolioProject } from "./portfolio/actions";
import { shrink } from "./portfolio/shrink";
import type { Focus, SiteProject } from "./types";

const PICTURES = ["image", "mobile_image", "before_image", "logo"];

function Part({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Box component="fieldset" sx={{ border: 0, p: 0, m: 0, minWidth: 0, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 2 }}>
      <Box component="legend" sx={{ p: 0, mb: 1.5, fontSize: 17, fontWeight: 700, color: "primary.main" }}>{title}</Box>
      {children}
    </Box>
  );
}

const More = ({ title, open, id, children }: { title: string; open?: boolean; id?: string; children: React.ReactNode }) => (
  <Box component="details" id={id} open={open} sx={{ border: "1px solid", borderColor: "divider", borderRadius: "10px", px: 2, "&[open]": { pb: 2 } }}>
    <Box component="summary" sx={{ cursor: "pointer", py: 1.5, fontWeight: 700 }}>{title}</Box>
    <Box sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 2 }}>{children}</Box>
  </Box>
);

/** Everything about one project, in the order the site shows it. */
export default function ProjectDialog({
  project,
  section,
  focus,
  categories,
  ready,
  onClose,
  onSaved,
}: {
  project?: SiteProject;
  /** For a new project: the shelf whose button was pressed. */
  section?: Section;
  focus?: Focus;
  categories: string[];
  ready: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const form = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string>();
  const [saving, startSaving] = useTransition();
  const p = project;
  const tags = [...new Set([...categories, ...(p?.tags ?? [])])];

  useEffect(() => {
    if (!focus) return;
    const id = { before: "field-before_image", logo: "field-logo", review: "field-review" }[focus];
    const timer = setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: "center" }), 250);
    return () => clearTimeout(timer);
  }, [focus]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const data = new FormData(form.current!);
    setError(undefined);
    startSaving(async () => {
      try {
        // photos straight from a phone are more than one request may carry
        await Promise.all(
          PICTURES.map(async (name) => {
            const file = data.get(name);
            if (file instanceof File && file.size) data.set(name, await shrink(file));
          })
        );
        const result = await savePortfolioProject(undefined, data);
        if (result?.error) setError(result.error);
        else onSaved();
      } catch {
        setError("الحفظ ماكملش. اتأكد من النت وجرّب تاني.");
      }
    });
  };

  return (
    <Dialog open onClose={saving ? undefined : onClose} fullWidth maxWidth="md" aria-labelledby="project-form-title" slotProps={{ paper: { sx: { bgcolor: "#0b0f12" } } }}>
      <Box component="form" ref={form} onSubmit={submit} dir="rtl" sx={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
        <Box component="h2" id="project-form-title" sx={{ m: 0, px: 3, py: 2, fontSize: 21, borderBottom: "1px solid", borderColor: "divider" }}>
          {p ? <>تعديل <bdi>{p.ar.name}</bdi></> : "مشروع جديد"}
        </Box>
        <Box sx={{ overflowY: "auto", p: { xs: 2, sm: 3 }, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 4 }}>
          {p && <input type="hidden" name="id" value={p.id} />}

          <Part title="المشروع">
            <Two>
              <Field name="name" label="الاسم بالإنجليزي" dir="ltr" defaultValue={p?.en.name} required maxLength={80} placeholder="Toma" />
              {ready && <Field name="name_ar" label="الاسم بالعربي" defaultValue={p?.ar.name} maxLength={80} placeholder="كشري تومة" />}
              <Field name="kind" label="نوع الموقع بالإنجليزي" dir="ltr" defaultValue={p?.en.kind} maxLength={80} placeholder="Restaurant Website" />
              {ready && <Field name="kind_ar" label="نوع الموقع بالعربي" defaultValue={p?.ar.kind} maxLength={80} placeholder="موقع مطعم" />}
              <Field name="live_url" label="رابط الموقع" dir="ltr" defaultValue={p?.live} placeholder="https://" />
              <Box>
                <Box component="label" htmlFor="project-section" sx={{ display: "block", mb: 0.5, fontWeight: 600 }}>يظهر تحت</Box>
                <Box component="select" id="project-section" name="section" defaultValue={p?.section ?? section ?? "Brands"} sx={inputSx}>
                  {SECTIONS.map((name) => <option key={name} value={name}>{SECTION_AR[name]}</option>)}
                </Box>
              </Box>
            </Two>
          </Part>

          <Part title="الصور">
            <Picture name="image" shape="laptop" label="شاشة اللاب" hint="سكرين شوت من اللاب. أحسن مقاس 1600 × 1000." current={p?.laptop ?? null} removable={false} />
            <Picture name="mobile_image" shape="phone" label="شاشة الموبايل" hint="سكرين شوت من موبايلك. بتظهر جنب اللاب." current={p?.phone ?? null} removable={Boolean(p?.uploaded.phone)} />
            {ready && (
              <Picture name="logo" shape="round" label="لوجو العميل" hint="بيظهر في دايرة في شريط اللوجوهات. هنوسّطه لوحدنا." current={p?.logo ?? null} removable={Boolean(p?.uploaded.logo)} />
            )}
            <Picture name="before_image" shape="laptop" label="الموقع القديم (للريبراندنج بس)" hint="أول ما ترفعها المشروع يظهر في قسم «قبل وبعد»." current={p?.before ?? null} removable={Boolean(p?.before)} />
          </Part>

          <Part title="الكلام">
            <Two>
              <Field name="summary" lines={3} label="سطر عن المشروع بالإنجليزي" dir="ltr" defaultValue={p?.en.summary} maxLength={240} />
              {ready && <Field name="summary_ar" lines={3} label="سطر عن المشروع بالعربي" defaultValue={p?.ar.summary} maxLength={240} />}
            </Two>
          </Part>

          <Box id="field-review">
            <More title="رأي العميل" open={focus === "review" || Boolean(p?.review)}>
              <Field name="testimonial_quote" lines={3} label="كلامه بالظبط" dir="auto" defaultValue={p?.review?.quote} hint="من غير كلام هنا، الرأي مش هيظهر على الموقع." />
              <Two>
                <Field name="testimonial_name" label="اسمه" dir="auto" defaultValue={p?.review?.name} />
                <Field name="testimonial_role" label="شغله" dir="auto" defaultValue={p?.review?.role} placeholder="صاحب المطعم" />
              </Two>
            </More>
          </Box>

          <More title="تفاصيل صفحة المشروع">
            <Two>
              <Field name="description" lines={5} label="الشرح بالإنجليزي" dir="ltr" defaultValue={p?.en.description} />
              {ready && <Field name="description_ar" lines={5} label="الشرح بالعربي" defaultValue={p?.ar.description} />}
              <Field name="year" type="number" label="السنة" dir="ltr" defaultValue={p?.year ?? new Date().getFullYear()} min={2000} max={2100} />
              <Field name="role" label="دورنا" dir="ltr" defaultValue={p?.role ?? "Design & Development"} />
            </Two>
            <Field name="stack" label="معمول بـ (افصل بينهم بفاصلة)" dir="ltr" defaultValue={p?.stack} placeholder="Next.js, Supabase" />
            <Box>
              <Box sx={{ fontWeight: 600, mb: 0.5 }}>كلمات للبحث في صفحة كل المشاريع</Box>
              <Box sx={{ display: "flex", flexWrap: "wrap", columnGap: 2.5 }}>
                {tags.map((tag) => (
                  <Box component="label" key={tag} sx={{ display: "flex", alignItems: "center", gap: 1, minHeight: 40 }}>
                    <input type="checkbox" name="tag" value={tag} defaultChecked={p?.tags.includes(tag)} /> <bdi>{tag}</bdi>
                  </Box>
                ))}
              </Box>
            </Box>
          </More>

          <Box component="label" sx={{ display: "flex", alignItems: "center", gap: 1.5, minHeight: 44, fontWeight: 600 }}>
            <input type="checkbox" name="is_visible" defaultChecked={p?.visible ?? true} style={{ width: 20, height: 20 }} /> ظاهر على الموقع
          </Box>
        </Box>
        <Box sx={{ px: 3, py: 2, borderTop: "1px solid", borderColor: "divider", display: "grid", gap: 1.5 }}>
          {error && <Alert severity="error" role="alert">{error}</Alert>}
          <Box sx={{ display: "flex", gap: 1.5 }}>
            <Button type="submit" variant="contained" disabled={saving} sx={{ minHeight: 44, px: 4 }}>{saving ? "بيتحفظ…" : "احفظ"}</Button>
            <Button onClick={onClose} disabled={saving} sx={{ minHeight: 44 }}>إلغاء</Button>
          </Box>
        </Box>
      </Box>
    </Dialog>
  );
}
