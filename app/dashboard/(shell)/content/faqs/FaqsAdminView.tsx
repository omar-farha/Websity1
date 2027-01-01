"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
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
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import { FAQS_AR } from "@/app/lib/arabic";
import { Field } from "../Fields";
import { deleteFaq, reorderFaq, saveFaq, toggleFaqVisible } from "./actions";
import type { Faq } from "./types";

/** The Arabic the site shows for a question: typed here, or what ships with it. */
const arabicOf = (f: Faq) => ({ question: f.question_ar || FAQS_AR[f.question]?.question || "", answer: f.answer_ar || FAQS_AR[f.question]?.answer || "" });

export default function FaqsAdminView({
  faqs,
  ready,
  loadError,
}: {
  /** The database can hold Arabic questions. */
  ready: boolean;
  faqs: Faq[];
  loadError?: string;
}) {
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<Faq | null>(null);
  const [isPending, startTransition] = useTransition();

  const sorted = [...faqs].sort((a, b) => a.sort_order - b.sort_order);
  const items = sorted.map((f) => ({ id: f.id, sort_order: f.sort_order }));

  return (
    <Box sx={{ maxWidth: 1100, mx: "auto" }}>
      <Button component={Link} href="/dashboard/content" sx={{ mb: 1, minHeight: 44 }}>Back to website</Button>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
        <Box>
          <Typography variant="h5" fontWeight={700}>
            Questions
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Shown near the end of the homepage, in this order
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<Plus size={16} />} onClick={() => setAddOpen(true)}>
          Add question
        </Button>
      </Box>

      {loadError && <Alert severity="error" sx={{ mb: 2 }}>{loadError}</Alert>}

      <Stack spacing={1.5}>
        {sorted.map((f, index) => (
          <Card key={f.id} variant="outlined" sx={{ borderColor: "divider", opacity: f.is_visible ? 1 : 0.5 }}>
            <CardContent sx={{ display: "flex", gap: 2, alignItems: "center" }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography fontWeight={600} noWrap>
                    {f.question}
                  </Typography>
                  {!f.is_visible && <Chip label="Hidden" size="small" variant="outlined" />}
                </Stack>
                <Typography variant="body2" color="text.secondary" noWrap>
                  {f.answer}
                </Typography>
              </Box>
              <Stack direction="row" spacing={0.5}>
                <IconButton size="small" aria-label="Move up" disabled={isPending || index === 0} onClick={() => startTransition(() => reorderFaq(items, f.id, "up"))}>
                  <ArrowUp size={15} />
                </IconButton>
                <IconButton size="small" aria-label="Move down" disabled={isPending || index === sorted.length - 1} onClick={() => startTransition(() => reorderFaq(items, f.id, "down"))}>
                  <ArrowDown size={15} />
                </IconButton>
                <IconButton size="small" aria-label={f.is_visible ? "Hide" : "Show"} disabled={isPending} onClick={() => startTransition(() => toggleFaqVisible(f.id, !f.is_visible))}>
                  {f.is_visible ? <Eye size={15} /> : <EyeOff size={15} />}
                </IconButton>
                <IconButton size="small" aria-label="Edit" onClick={() => setEditing(f)}>
                  <Pencil size={15} />
                </IconButton>
                <IconButton
                  size="small"
                  aria-label="Delete"
                  color="error"
                  disabled={isPending}
                  onClick={() => {
                    if (confirm("Delete this question for good?")) startTransition(() => deleteFaq(f.id));
                  }}
                >
                  <Trash2 size={15} />
                </IconButton>
              </Stack>
            </CardContent>
          </Card>
        ))}
        {faqs.length === 0 && (
          <Box sx={{ border: "1px dashed", borderColor: "divider", borderRadius: "10px", py: 8, textAlign: "center" }}>
            <Typography color="text.secondary">No questions yet.</Typography>
          </Box>
        )}
      </Stack>

      {addOpen && <FaqFormDialog ready={ready} onClose={() => setAddOpen(false)} />}
      {editing && <FaqFormDialog ready={ready} faq={editing} onClose={() => setEditing(null)} />}
    </Box>
  );
}

function FaqFormDialog({ faq, ready, onClose }: { faq?: Faq; ready: boolean; onClose: () => void }) {
  const [error, setError] = useState<string | undefined>();
  const [isPending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await saveFaq(undefined, formData);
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
        {faq && <input type="hidden" name="id" value={faq.id} />}
        <DialogTitle>{faq ? "Edit question" : "Add question"}</DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 1 }}>
          <Field name="question" label="Question in English" defaultValue={faq?.question} required />
          <Field name="answer" label="Answer in English" lines={4} defaultValue={faq?.answer} required />
          {ready && <Field name="question_ar" label="Question in Arabic" dir="rtl" defaultValue={faq && arabicOf(faq).question} />}
          {ready && <Field name="answer_ar" label="Answer in Arabic" dir="rtl" lines={4} defaultValue={faq && arabicOf(faq).answer} />}
          <label style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 44 }}>
            <input type="checkbox" name="is_visible" defaultChecked={faq?.is_visible ?? true} /> Shown on the website
          </label>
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
