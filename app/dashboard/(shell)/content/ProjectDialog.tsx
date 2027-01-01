"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import { SECTIONS, type Section } from "@/app/lib/sections";
import FromWebsite from "./FromWebsite";
import Gallery, { MOST, type Shot } from "./Gallery";
import { Field, inputSx, Picture, Two } from "./Fields";
import { saveGalleryPicture, savePortfolioProject } from "./portfolio/actions";
import { shrink } from "./portfolio/shrink";
import type { Focus, SiteProject } from "./types";

const PICTURES = ["image", "mobile_image", "before_image", "logo"];

function Part({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Box component="fieldset" sx={{ border: 0, p: 0, m: 0, minWidth: 0, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 2 }}>
      <Box component="legend" sx={{ p: 0, mb: 1.5, fontSize: 20, fontWeight: 800, fontVariationSettings: '"wdth" 115' }}>{title}</Box>
      {children}
    </Box>
  );
}

const More = ({ title, open, id, children }: { title: string; open?: boolean; id?: string; children: React.ReactNode }) => (
  <Box component="details" id={id} open={open} sx={{ border: "2px solid", borderColor: "divider", borderRadius: "14px", px: 2, "&[open]": { pb: 2 } }}>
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
  const [live, setLive] = useState(project?.live ?? "");
  const [shots, setShots] = useState<Shot[]>(() => (project?.gallery ?? []).map((src) => ({ src })));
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

  /** Puts a picture in a field as if it had been chosen there. */
  const give = (name: string, file: File) => {
    const input = form.current?.elements.namedItem(name);
    if (!(input instanceof HTMLInputElement)) return;
    const held = new DataTransfer();
    held.items.add(file);
    input.files = held.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  };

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
        // one at a time, and remembered, so a second try doesn't send them again
        const kept = [...shots];
        for (const [i, shot] of kept.entries()) {
          if (!shot.file) continue;
          const one = new FormData();
          one.set("picture", await shrink(shot.file));
          const { url, error } = await saveGalleryPicture(one);
          if (!url) return setError(error);
          kept[i] = { src: url };
          setShots([...kept]);
        }
        for (const { src } of kept) data.append("gallery", src);
        const result = await savePortfolioProject(undefined, data);
        if (result?.error) setError(result.error);
        else onSaved();
      } catch {
        setError("It wasn't saved. Check your connection and try again.");
      }
    });
  };

  return (
    <Dialog open onClose={saving ? undefined : onClose} fullWidth maxWidth="md" aria-labelledby="project-form-title">
      <Box component="form" ref={form} onSubmit={submit} sx={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
        <Box component="h2" id="project-form-title" sx={{ m: 0, px: 3, py: 2, fontSize: 24, fontWeight: 800, fontVariationSettings: '"wdth" 118', borderBottom: "2px solid #07191e" }}>
          {p ? `Edit ${p.en.name}` : "New project"}
        </Box>
        <Box sx={{ overflowY: "auto", p: { xs: 2, sm: 3 }, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 4 }}>
          {p && <input type="hidden" name="id" value={p.id} />}

          <Part title="Project">
            <Two>
              <Field name="name" label="Name" defaultValue={p?.en.name} required maxLength={80} placeholder="Toma" />
              {ready && <Field name="name_ar" label="Name in Arabic" dir="rtl" defaultValue={p?.ar.name} maxLength={80} placeholder="كشري تومة" />}
              <Field name="kind" label="Type of website" defaultValue={p?.en.kind} maxLength={80} placeholder="Restaurant Website" />
              {ready && <Field name="kind_ar" label="Type in Arabic" dir="rtl" defaultValue={p?.ar.kind} maxLength={80} placeholder="موقع مطعم" />}
              <Field name="live_url" label="Website link" value={live} onChange={(e) => setLive(e.target.value)} inputMode="url" placeholder="https://" />
              <Box>
                <Box component="label" htmlFor="project-section" sx={{ display: "block", mb: 0.5, fontWeight: 600 }}>Shown under</Box>
                <Box component="select" id="project-section" name="section" defaultValue={p?.section ?? section ?? "Brands"} sx={inputSx}>
                  {SECTIONS.map((name) => <option key={name} value={name}>{name}</option>)}
                </Box>
              </Box>
            </Two>
          </Part>

          <Part title="Pictures">
            <FromWebsite
              link={live}
              auto={!p}
              onUse={(screen, file) => give(screen === "laptop" ? "image" : "mobile_image", file)}
              onAdd={(file) => setShots((was) => [...was, { src: URL.createObjectURL(file), file }].slice(0, MOST))}
            />
            <Picture name="image" shape="laptop" label="Laptop" hint="Taken from the website, or your own screenshot. Best at 1600 × 1000." current={p?.laptop ?? null} removable={false} />
            <Picture name="mobile_image" shape="phone" label="Phone" hint="Shown beside the laptop." current={p?.phone ?? null} removable={Boolean(p?.uploaded.phone)} />
            {ready && (
              <Picture name="logo" shape="round" label="Client logo" hint="Shown in a circle in the logos row. We center it for you." current={p?.logo ?? null} removable={Boolean(p?.uploaded.logo)} />
            )}
            <Picture name="before_image" shape="laptop" label="Old website (rebrands only)" hint="Adding it puts the project in Before and after." current={p?.before ?? null} removable={Boolean(p?.before)} />
            <Gallery shots={shots} onChange={setShots} />
          </Part>

          <Part title="Text">
            <Two>
              <Field name="summary" lines={3} label="One line about it" defaultValue={p?.en.summary} maxLength={240} />
              {ready && <Field name="summary_ar" lines={3} label="One line in Arabic" dir="rtl" defaultValue={p?.ar.summary} maxLength={240} />}
            </Two>
          </Part>

          <Box id="field-review">
            <More title="Client review" open={focus === "review" || Boolean(p?.review)}>
              <Field name="testimonial_quote" lines={3} label="Their exact words" dir="auto" defaultValue={p?.review?.quote} hint="Left empty, no review is shown." />
              <Two>
                <Field name="testimonial_name" label="Name" dir="auto" defaultValue={p?.review?.name} />
                <Field name="testimonial_role" label="Who they are" dir="auto" defaultValue={p?.review?.role} placeholder="Restaurant owner" />
              </Two>
            </More>
          </Box>

          <More title="Project page details">
            <Two>
              <Field name="description" lines={5} label="Description" defaultValue={p?.en.description} />
              {ready && <Field name="description_ar" lines={5} label="Description in Arabic" dir="rtl" defaultValue={p?.ar.description} />}
              <Field name="year" type="number" label="Year" defaultValue={p?.year ?? new Date().getFullYear()} min={2000} max={2100} />
              <Field name="role" label="Our role" defaultValue={p?.role ?? "Design & Development"} />
            </Two>
            <Field name="stack" label="Built with (separate with commas)" defaultValue={p?.stack} placeholder="Next.js, Supabase" />
            <Box>
              <Box sx={{ fontWeight: 600, mb: 0.5 }}>Search words on the All projects page</Box>
              <Box sx={{ display: "flex", flexWrap: "wrap", columnGap: 2.5 }}>
                {tags.map((tag) => (
                  <Box component="label" key={tag} sx={{ display: "flex", alignItems: "center", gap: 1, minHeight: 44 }}>
                    <input type="checkbox" name="tag" value={tag} defaultChecked={p?.tags.includes(tag)} /> {tag}
                  </Box>
                ))}
              </Box>
            </Box>
          </More>

          <Box component="label" sx={{ display: "flex", alignItems: "center", gap: 1.5, minHeight: 44, fontWeight: 600 }}>
            <input type="checkbox" name="is_visible" defaultChecked={p?.visible ?? true} style={{ width: 20, height: 20 }} /> Shown on the website
          </Box>
        </Box>
        <Box sx={{ px: 3, py: 2, borderTop: "2px solid #07191e", display: "grid", gap: 1.5 }}>
          {error && <Alert severity="error" role="alert">{error}</Alert>}
          <Box sx={{ display: "flex", gap: 1.5 }}>
            <Button type="submit" variant="contained" disabled={saving} sx={{ minHeight: 44, px: 4 }}>{saving ? "Saving…" : "Save"}</Button>
            <Button onClick={onClose} disabled={saving} sx={{ minHeight: 44 }}>Cancel</Button>
          </Box>
        </Box>
      </Box>
    </Dialog>
  );
}
