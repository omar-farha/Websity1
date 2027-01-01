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
    <Box sx={{ border: "2px solid #07191e", boxShadow: "4px 4px 0 #07191e", borderRadius: "18px", p: 2.5, mb: 3, bgcolor: "#ffe08a" }}>
      <Box component="h2" sx={{ m: 0, fontSize: 18 }}>One setup step left</Box>
      <Box component="p" sx={{ my: 1, }}>
        Until it is done you can&apos;t upload logos or edit the Arabic texts. Everything else works. You only do this once.
      </Box>
      <Box component="ol" sx={{ m: 0, mb: 2, ps: 0, paddingInlineStart: 2.5, lineHeight: 2 }}>
        <li>Press Copy code.</li>
        <li>Press Open Supabase and paste the code.</li>
        <li>Press Run there, then come back and refresh this page.</li>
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
          {copied ? "Copied" : "Copy code"}
        </Button>
        <Button variant="outlined" href={editor} target="_blank" rel="noopener noreferrer" startIcon={<ExternalLink size={16} />} sx={{ minHeight: 44 }}>
          Open Supabase
        </Button>
      </Box>
    </Box>
  );
}
