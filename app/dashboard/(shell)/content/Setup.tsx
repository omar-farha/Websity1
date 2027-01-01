"use client";

import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { Copy, ExternalLink } from "lucide-react";
import { SETUP_SQL } from "./setupSql";

/** Shown until the database has the columns the new site needs. */
export default function Setup({ editor }: { editor: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Box sx={{ border: "2px solid #ffb02e", borderRadius: "14px", p: 2.5, mb: 3, bgcolor: "rgba(255,176,46,.08)" }}>
      <Box component="h2" sx={{ m: 0, fontSize: 18 }}>خطوة واحدة ناقصة، بتتعمل مرة واحدة بس</Box>
      <Box component="p" sx={{ my: 1, color: "text.secondary" }}>
        من غيرها مش هتقدر ترفع لوجوهات أو تعدّل الكلام العربي. الباقي شغال عادي.
      </Box>
      <Box component="ol" sx={{ m: 0, mb: 2, ps: 0, paddingInlineStart: 2.5, lineHeight: 2 }}>
        <li>دوس «انسخ الكود».</li>
        <li>افتح Supabase من الزرار التاني، والصق الكود.</li>
        <li>دوس <bdi>Run</bdi>، وارجع هنا واعمل تحديث للصفحة.</li>
      </Box>
      <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap" }}>
        <Button
          variant="contained"
          startIcon={<Copy size={16} />}
          onClick={async () => {
            await navigator.clipboard.writeText(SETUP_SQL);
            setCopied(true);
          }}
          sx={{ minHeight: 44 }}
        >
          {copied ? "اتنسخ" : "انسخ الكود"}
        </Button>
        <Button variant="outlined" href={editor} target="_blank" rel="noopener noreferrer" startIcon={<ExternalLink size={16} />} sx={{ minHeight: 44 }}>
          افتح Supabase
        </Button>
      </Box>
    </Box>
  );
}
