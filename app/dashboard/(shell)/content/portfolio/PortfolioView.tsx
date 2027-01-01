"use client";

import { useEffect, useState, useTransition } from "react";
import Image from "next/image";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import InputLabel from "@mui/material/InputLabel";
import FormControl from "@mui/material/FormControl";
import MenuItem from "@mui/material/MenuItem";
import Checkbox from "@mui/material/Checkbox";
import ListItemText from "@mui/material/ListItemText";
import OutlinedInput from "@mui/material/OutlinedInput";
import Select, { type SelectChangeEvent } from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import FormControlLabel from "@mui/material/FormControlLabel";
import { ArrowDown, ArrowUp, ArrowUpToLine, Eye, EyeOff, Pencil, Plus, Star, Trash2 } from "lucide-react";
import {
  deletePortfolioProject,
  moveToTop,
  reorderPortfolio,
  savePortfolioProject,
  toggleFeatured,
  togglePortfolioVisible,
} from "./actions";
import { coverFor, phoneFor } from "@/app/lib/covers";
import { SECTIONS, sectionOf } from "@/app/lib/sections";
import { OPENING } from "@/app/lib/tour";
import { shrink } from "./shrink";
import type { PortfolioProject } from "./types";

export default function PortfolioView({
  projects,
  categories,
  loadError,
}: {
  projects: PortfolioProject[];
  categories: string[];
  loadError?: string;
}) {
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<PortfolioProject | null>(null);
  const [isPending, startTransition] = useTransition();

  const sorted = [...projects].sort((a, b) => a.sort_order - b.sort_order);
  const starred = sorted.filter((p) => p.featured && p.is_visible);
  const needsMigration = projects.length > 0 && !("mobile_image_url" in projects[0]);
  const items = sorted.map((p) => ({ id: p.id, sort_order: p.sort_order }));

  return (
    <Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
        <Box>
          <Typography variant="h5" fontWeight={700}>
            Portfolio
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {projects.length} {projects.length === 1 ? "project" : "projects"} — shown on the public site
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<Plus size={16} />} onClick={() => setAddOpen(true)}>
          Add project
        </Button>
      </Box>

      {loadError && <Alert severity="error" sx={{ mb: 2 }}>{loadError}</Alert>}

      {needsMigration && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          To save phone pictures, before pictures and sections, run <b>supabase/migrations/019_project_pictures.sql</b> once in
          Supabase (SQL Editor, paste, Run).
        </Alert>
      )}
      <Alert severity="info" icon={<Star size={18} />} sx={{ mb: 2 }}>
        {starred.length === 0
          ? `Star the projects you want the homepage to open with, up to ${OPENING}. Until you star one, the site picks them.`
          : starred.length > OPENING
            ? `You starred ${starred.length} projects. The homepage opens with the first ${OPENING} of them in this list.`
            : `The homepage opens with your ${starred.length} starred ${starred.length === 1 ? "project" : "projects"}, in the order of this list.`}{" "}
        The list&apos;s order is the site&apos;s order.
      </Alert>

      <Stack spacing={2}>
        {sorted.map((p, index) => (
          <Card key={p.id} variant="outlined" sx={{ borderColor: "divider", opacity: p.is_visible ? 1 : 0.5 }}>
            <CardContent sx={{ display: "flex", gap: 2, alignItems: "center", flexWrap: { xs: "wrap", md: "nowrap" } }}>
              <Box sx={{ position: "relative", width: 96, height: 64, flexShrink: 0, borderRadius: 1, overflow: "hidden", bgcolor: "black" }}>
                <Image src={coverFor(p.image_url)} alt={p.title} fill sizes="96px" style={{ objectFit: "cover" }} />
              </Box>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography fontWeight={600} noWrap>
                    {p.title}
                  </Typography>
                  {starred.slice(0, OPENING).includes(p) && (
                    <Chip icon={<Star size={12} />} label={`Opening ${starred.indexOf(p) + 1}`} size="small" color="warning" />
                  )}
                  <Chip label={sectionOf(p)} size="small" variant="outlined" />
                  {!p.is_visible && <Chip label="Hidden" size="small" variant="outlined" />}
                </Stack>
                <Typography variant="body2" color="text.secondary" noWrap>
                  {p.tagline}
                </Typography>
              </Box>
              <Stack direction="row" spacing={0.5} alignItems="center">
                <IconButton
                  size="small"
                  disabled={isPending}
                  color={p.featured ? "warning" : "default"}
                  aria-pressed={p.featured}
                  aria-label={p.featured ? "Remove from the homepage opening" : "Show in the homepage opening"}
                  title={p.featured ? "Remove from the homepage opening" : "Show in the homepage opening"}
                  onClick={() => startTransition(() => toggleFeatured(p.id, !p.featured))}
                >
                  <Star size={15} fill={p.featured ? "currentColor" : "none"} />
                </IconButton>
                <IconButton
                  size="small"
                  disabled={isPending || index === 0}
                  aria-label="Move to the top"
                  title="Move to the top"
                  onClick={() => startTransition(() => moveToTop(p.id))}
                >
                  <ArrowUpToLine size={15} />
                </IconButton>
                <IconButton
                  size="small"
                  aria-label="Move up"
                  disabled={isPending || index === 0}
                  onClick={() => startTransition(() => reorderPortfolio(items, p.id, "up"))}
                >
                  <ArrowUp size={15} />
                </IconButton>
                <IconButton
                  size="small"
                  aria-label="Move down"
                  disabled={isPending || index === sorted.length - 1}
                  onClick={() => startTransition(() => reorderPortfolio(items, p.id, "down"))}
                >
                  <ArrowDown size={15} />
                </IconButton>
                <IconButton
                  size="small"
                  disabled={isPending}
                  onClick={() => startTransition(() => togglePortfolioVisible(p.id, !p.is_visible))}
                  title={p.is_visible ? "Hide from site" : "Show on site"}
                >
                  {p.is_visible ? <Eye size={15} /> : <EyeOff size={15} />}
                </IconButton>
                <IconButton size="small" aria-label={`Edit ${p.title}`} onClick={() => setEditing(p)}>
                  <Pencil size={15} />
                </IconButton>
                <IconButton
                  size="small"
                  color="error"
                  disabled={isPending}
                  onClick={() => {
                    if (confirm(`Delete "${p.title}"? This can't be undone.`)) {
                      startTransition(() => deletePortfolioProject(p.id));
                    }
                  }}
                >
                  <Trash2 size={15} />
                </IconButton>
              </Stack>
            </CardContent>
          </Card>
        ))}
        {projects.length === 0 && (
          <Box sx={{ border: "1px dashed", borderColor: "divider", borderRadius: 2, py: 8, textAlign: "center" }}>
            <Typography color="text.secondary">No portfolio projects yet.</Typography>
          </Box>
        )}
      </Stack>

      {addOpen && <PortfolioFormDialog categories={categories} onClose={() => setAddOpen(false)} />}
      {editing && <PortfolioFormDialog categories={categories} project={editing} onClose={() => setEditing(null)} />}
    </Box>
  );
}

const PICTURES = ["image", "mobile_image", "before_image"];

function PictureField({
  name,
  label,
  hint,
  ratio,
  current,
  removable = false,
}: {
  name: string;
  label: string;
  hint: string;
  ratio: string;
  current?: string | null;
  removable?: boolean;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => () => void (picked && URL.revokeObjectURL(picked)), [picked]);
  const shown = picked ?? current;
  return (
    <Box sx={{ display: "flex", gap: 2, alignItems: "center", border: "1px solid", borderColor: "divider", borderRadius: 2, p: 1.5 }}>
      <Box sx={{ width: 96, display: "grid", placeItems: "center", flexShrink: 0 }}>
        <Box sx={{ height: 60, aspectRatio: ratio, borderRadius: 1, overflow: "hidden", bgcolor: "action.hover" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {shown && <img src={shown} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top" }} />}
        </Box>
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography component="label" htmlFor={`picture-${name}`} variant="body2" fontWeight={600}>
          {label}
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 0.5 }}>
          {hint}
        </Typography>
        <input
          id={`picture-${name}`}
          type="file"
          name={name}
          accept="image/jpeg,image/png,image/webp,image/avif"
          style={{ maxWidth: "100%" }}
          onChange={(e) => setPicked(e.target.files?.[0] ? URL.createObjectURL(e.target.files[0]) : null)}
        />
        {removable && !picked && <FormControlLabel control={<Checkbox name={`remove_${name}`} size="small" />} label="Remove this picture" />}
      </Box>
    </Box>
  );
}

function PortfolioFormDialog({
  project,
  categories: allCategories,
  onClose,
}: {
  project?: PortfolioProject;
  categories: string[];
  onClose: () => void;
}) {
  const [error, setError] = useState<string | undefined>();
  const [isPending, startTransition] = useTransition();
  const [categories, setCategories] = useState<string[]>(
    () => project?.tags.filter((t) => allCategories.includes(t)) ?? []
  );

  function handleCategoriesChange(e: SelectChangeEvent<string[]>) {
    const value = e.target.value;
    setCategories(typeof value === "string" ? value.split(",") : value);
  }

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      // three photos straight from a phone are more than one request may carry
      await Promise.all(PICTURES.map(async (name) => {
        const file = formData.get(name);
        if (file instanceof File && file.size) formData.set(name, await shrink(file));
      }));
      const result = await savePortfolioProject(undefined, formData);
      if (result?.error) {
        setError(result.error);
      } else {
        onClose();
      }
    });
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <form action={handleSubmit}>
        {project && <input type="hidden" name="id" value={project.id} />}
        {project && <input type="hidden" name="existing_image_url" value={project.image_url} />}
        <DialogTitle>{project ? "Edit project" : "Add project"}</DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 1 }}>
          <TextField name="title" label="Title" defaultValue={project?.title} required autoFocus fullWidth size="small" />
          <TextField
            name="slug"
            label="URL slug (leave blank to auto-generate)"
            defaultValue={project?.slug}
            fullWidth
            size="small"
          />
          <TextField name="tagline" label="Tagline (one line)" defaultValue={project?.tagline} fullWidth size="small" />
          <TextField
            name="description"
            label="Full description"
            defaultValue={project?.description}
            fullWidth
            size="small"
            multiline
            minRows={3}
          />
          <Stack direction="row" spacing={2}>
            <TextField name="role" label="Role" defaultValue={project?.role ?? "Design & Development"} fullWidth size="small" />
            <TextField name="year" label="Year" type="number" defaultValue={project?.year ?? new Date().getFullYear()} fullWidth size="small" />
          </Stack>
          <FormControl fullWidth size="small">
            <InputLabel id="portfolio-categories-label">Categories (shown as filters on the site)</InputLabel>
            <Select
              labelId="portfolio-categories-label"
              multiple
              value={categories}
              onChange={handleCategoriesChange}
              input={<OutlinedInput label="Categories (shown as filters on the site)" />}
              renderValue={(selected) => selected.join(", ")}
            >
              {allCategories.map((category) => (
                <MenuItem key={category} value={category}>
                  <Checkbox checked={categories.includes(category)} size="small" />
                  <ListItemText primary={category} />
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <input type="hidden" name="tags" value={categories.join(",")} />
          <TextField name="stack" label="Tech stack (comma separated)" defaultValue={project?.stack.join(", ")} fullWidth size="small" />
          <TextField name="live_url" label="Live site URL" defaultValue={project?.live_url ?? ""} fullWidth size="small" />

          <TextField select name="section" label="Homepage section" defaultValue={project?.section ?? ""} fullWidth size="small">
            <MenuItem value="">Choose for me{project ? ` (${sectionOf({ ...project, section: null })})` : ""}</MenuItem>
            {SECTIONS.map((name) => (
              <MenuItem key={name} value={name}>
                {name}
              </MenuItem>
            ))}
          </TextField>

          <Typography variant="subtitle2" sx={{ mt: 1 }}>
            Pictures
          </Typography>
          <PictureField name="image" label="Laptop" hint="Shown in a laptop. Best at 1600 × 1000." ratio="16/10" current={project && coverFor(project.image_url)} />
          <PictureField
            name="mobile_image"
            label="Phone"
            hint="Shown in a phone beside the laptop. A screenshot from your phone works."
            ratio="39/84"
            current={project?.mobile_image_url || (project && phoneFor(project.slug))}
            removable={Boolean(project?.mobile_image_url)}
          />
          <PictureField
            name="before_image"
            label="Before (rebrands only)"
            hint="The client's old website. Adding it puts this project in the before and after section."
            ratio="16/10"
            current={project?.before_image_url}
            removable={Boolean(project?.before_image_url)}
          />

          <Typography variant="subtitle2" sx={{ mt: 1 }}>
            Testimonial
          </Typography>
          <TextField name="testimonial_name" label="Client name" defaultValue={project?.testimonial_name ?? ""} fullWidth size="small" />
          <TextField name="testimonial_role" label="Client role / company" defaultValue={project?.testimonial_role ?? ""} fullWidth size="small" />
          <TextField
            name="testimonial_rating"
            label="Rating (1-5)"
            type="number"
            slotProps={{ htmlInput: { min: 1, max: 5 } }}
            defaultValue={project?.testimonial_rating ?? 5}
            fullWidth
            size="small"
          />
          <TextField
            name="testimonial_quote"
            label="Quote"
            defaultValue={project?.testimonial_quote ?? ""}
            fullWidth
            size="small"
            multiline
            minRows={2}
          />

          <Stack direction="row" spacing={2}>
            <FormControlLabel
              control={<Switch name="is_visible" defaultChecked={project?.is_visible ?? true} />}
              label="Visible on site"
            />
            <FormControlLabel
              control={<Switch name="featured" defaultChecked={project?.featured ?? false} />}
              label="Open the homepage with it"
            />
          </Stack>

          {error && (
            <Typography variant="body2" color="error">
              {error}
            </Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={isPending}>
            {isPending ? "Saving…" : "Save"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
