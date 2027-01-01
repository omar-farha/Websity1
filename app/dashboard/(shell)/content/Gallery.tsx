"use client";

import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import { ArrowLeft, ArrowRight, Plus, X } from "lucide-react";
import { INK } from "@/app/dashboard/theme";

/** A picture already saved, or one waiting to be. */
export type Shot = { src: string; file?: File };
export const MOST = 12;

/** The other pictures on a project's own page, in order. */
export default function Gallery({ shots, onChange }: { shots: Shot[]; onChange: (shots: Shot[]) => void }) {
  const move = (from: number, to: number) => {
    const next = [...shots];
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(next);
  };
  return (
    <Box id="field-gallery">
      <Box sx={{ fontWeight: 700 }}>More pictures</Box>
      <Box sx={{ fontSize: 14, color: "text.secondary", mb: 1.5 }}>Shown on the project&apos;s own page. Any part of the website, from a laptop or a phone. Up to {MOST}.</Box>
      <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: "repeat(auto-fill, minmax(148px, 1fr))" }}>
        {shots.map((shot, i) => (
          <Box key={shot.src} sx={{ border: `2px solid ${INK}`, borderRadius: "12px", overflow: "hidden", bgcolor: "#fff" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={shot.src} alt={`Picture ${i + 1}`} style={{ display: "block", width: "100%", aspectRatio: "16/10", objectFit: "contain", background: "#dcebeb" }} />
            <Box sx={{ display: "flex", justifyContent: "space-between" }}>
              <IconButton aria-label={`Move picture ${i + 1} earlier`} disabled={i === 0} onClick={() => move(i, i - 1)} sx={{ width: 44, height: 44 }}><ArrowLeft size={18} /></IconButton>
              <IconButton aria-label={`Remove picture ${i + 1}`} onClick={() => onChange(shots.filter((other) => other !== shot))} sx={{ width: 44, height: 44 }}><X size={18} /></IconButton>
              <IconButton aria-label={`Move picture ${i + 1} later`} disabled={i === shots.length - 1} onClick={() => move(i, i + 1)} sx={{ width: 44, height: 44 }}><ArrowRight size={18} /></IconButton>
            </Box>
          </Box>
        ))}
        {shots.length < MOST && (
          <Box component="label" sx={{ position: "relative", display: "grid", placeItems: "center", alignContent: "center", gap: 0.5, minHeight: 138, border: "2px dashed #7d9196", borderRadius: "12px", fontWeight: 700, cursor: "pointer", "&:focus-within": { outline: "3px solid #0fc6c5" } }}>
            <Plus size={22} /> Add pictures
            <input
              type="file"
              multiple
              aria-label="Add pictures"
              accept="image/jpeg,image/png,image/webp,image/avif"
              style={{ position: "absolute", inset: 0, width: "100%", opacity: 0, cursor: "pointer" }}
              onChange={(e) => {
                const files = [...(e.target.files ?? [])];
                e.target.value = "";
                onChange([...shots, ...files.map((file) => ({ src: URL.createObjectURL(file), file }))].slice(0, MOST));
              }}
            />
          </Box>
        )}
      </Box>
    </Box>
  );
}
