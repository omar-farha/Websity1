"use client";

import { useEffect, useId, useState } from "react";
import Box from "@mui/material/Box";

export const inputSx = {
  width: "100%",
  minHeight: 44,
  px: 1.5,
  py: 1,
  border: "2px solid #7d9196",
  borderRadius: "12px",
  bgcolor: "#fff",
  color: "#07191e",
  font: "inherit",
  "&:focus-visible": { outline: "3px solid #0fc6c5", outlineOffset: 1 },
} as const;

/** A label above its box, which reads well in both directions. */
export function Field({
  label,
  hint,
  lines,
  ...input
}: { label: string; hint?: string; lines?: number } & React.ComponentProps<"input">) {
  const id = useId();
  return (
    <Box sx={{ minWidth: 0 }}>
      <Box component="label" htmlFor={id} sx={{ display: "block", mb: 0.5, fontWeight: 600 }}>
        {label}
      </Box>
      <Box component={lines ? "textarea" : "input"} id={id} rows={lines} {...(input as object)} sx={{ ...inputSx, resize: "vertical" }} />
      {hint && <Box sx={{ mt: 0.5, fontSize: 14, color: "text.secondary" }}>{hint}</Box>}
    </Box>
  );
}

export function Two({ children }: { children: React.ReactNode }) {
  return <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } }}>{children}</Box>;
}

/** Choose a picture and see it in the shape the site gives it. */
export function Picture({
  name,
  label,
  hint,
  shape,
  current,
  removable,
}: {
  name: string;
  label: string;
  hint: string;
  shape: "laptop" | "phone" | "round";
  current: string | null;
  removable: boolean;
}) {
  const id = useId();
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => () => void (picked && URL.revokeObjectURL(picked)), [picked]);
  const shown = picked ?? current;
  return (
    <Box id={`field-${name}`} sx={{ display: "flex", gap: 2, alignItems: "center", border: "2px solid", borderColor: "divider", borderRadius: "14px", p: 1.5 }}>
      <Box sx={{ width: { xs: 84, sm: 112 }, flexShrink: 0, display: "grid", placeItems: "center" }}>
        <Box
          sx={{
            height: shape === "laptop" ? { xs: 52, sm: 70 } : 84,
            aspectRatio: shape === "laptop" ? "16/10" : shape === "phone" ? "39/84" : "1",
            borderRadius: shape === "round" ? "50%" : "6px",
            overflow: "hidden",
            bgcolor: "#dcebeb",
            border: shown ? "2px solid #07191e" : "2px dashed #7d9196",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {shown && <img src={shown} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top" }} />}
        </Box>
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Box sx={{ fontWeight: 600 }}>{label}</Box>
        <Box sx={{ fontSize: 14, color: "text.secondary", mb: 1 }}>{hint}</Box>
        {/* the browser's own button follows the computer's language, so ours sits over it */}
        <Box
          component="label"
          htmlFor={id}
          sx={{ position: "relative", display: "inline-flex", alignItems: "center", minHeight: 44, px: 2, border: "2px solid #07191e", borderRadius: "999px", bgcolor: "#fff", fontWeight: 700, cursor: "pointer", "&:focus-within": { outline: "3px solid #0fc6c5", outlineOffset: 2 } }}
        >
          {shown ? "Change" : "Upload"}
          <input
            id={id}
            type="file"
            name={name}
            aria-label={label}
            accept="image/jpeg,image/png,image/webp,image/avif"
            style={{ position: "absolute", inset: 0, width: "100%", opacity: 0, cursor: "pointer" }}
            onChange={(e) => setPicked(e.target.files?.[0] ? URL.createObjectURL(e.target.files[0]) : null)}
          />
        </Box>
        {removable && !picked && (
          <Box component="label" sx={{ display: "flex", alignItems: "center", gap: 1, minHeight: 36 }}>
            <input type="checkbox" name={`remove_${name}`} /> Remove this picture
          </Box>
        )}
      </Box>
    </Box>
  );
}
