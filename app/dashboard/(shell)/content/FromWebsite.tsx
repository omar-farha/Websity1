"use client";

import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { Camera } from "lucide-react";
import { webAddress } from "@/app/lib/webAddress";
import { INK, TEAL } from "@/app/dashboard/theme";

type Screen = "laptop" | "phone";
type Set = { pictures: string[]; error?: string; busy: boolean };
const EMPTY: Set = { pictures: [], busy: false };
const SCREENS: Screen[] = ["laptop", "phone"];

/** The picture as a file, so it is checked and saved like an uploaded one. */
async function toFile(picture: string, name: string) {
  const blob = await (await fetch(picture)).blob();
  return new File([blob], `${name}.webp`, { type: blob.type });
}

/** Takes the laptop and phone pictures from the live website, and offers other moments of it. */
export default function FromWebsite({
  link,
  auto,
  onUse,
  onAdd,
}: {
  link: string;
  /** Start by itself as soon as the link is complete. */
  auto: boolean;
  onUse: (screen: Screen, picture: File) => void;
  onAdd: (picture: File) => void;
}) {
  const [sets, setSets] = useState<Record<Screen, Set>>({ laptop: EMPTY, phone: EMPTY });
  const [used, setUsed] = useState<Partial<Record<Screen, string>>>({});
  const [added, setAdded] = useState<string[]>([]);
  const round = useRef(0);
  const tried = useRef("");
  const url = webAddress(link.trim())?.href;
  const busy = sets.laptop.busy || sets.phone.busy;

  const choose = async (screen: Screen, picture: string) => {
    setUsed((was) => ({ ...was, [screen]: picture }));
    onUse(screen, await toFile(picture, screen));
  };

  const take = (from: string) => {
    const mine = ++round.current;
    tried.current = from;
    setAdded([]);
    for (const screen of SCREENS) {
      setSets((was) => ({ ...was, [screen]: { pictures: [], busy: true } }));
      (async (): Promise<Set> => {
        try {
          const answer = await fetch("/dashboard/capture", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ url: from, screen }),
          });
          const { pictures = [], error } = await answer.json();
          return { pictures, error, busy: false };
        } catch {
          return { pictures: [], error: "The website took too long. Try again, or upload the picture yourself.", busy: false };
        }
      })().then((set) => {
        if (mine !== round.current) return;
        setSets((was) => ({ ...was, [screen]: set }));
        if (set.pictures[0]) void choose(screen, set.pictures[0]);
      });
    }
  };

  // leaving the form, or starting again, makes earlier answers worthless
  useEffect(() => () => void round.current++, []);

  useEffect(() => {
    if (!auto || !url || tried.current) return;
    const timer = setTimeout(() => take(url), 1200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, url]);

  return (
    <Box sx={{ p: 2, border: `2px solid ${INK}`, borderRadius: "16px", bgcolor: "#dcf5f4" }}>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, alignItems: "center", justifyContent: "space-between" }}>
        <Box sx={{ flex: "1 1 260px" }}>
          <Box sx={{ fontWeight: 700 }}>Take the pictures from the website</Box>
          <Box sx={{ fontSize: 14, color: "text.secondary" }} role="status">
            {busy ? "Opening the website and waiting for its intro to finish. This takes up to a minute." : url ? "Laptop and phone, after any intro has finished." : "Write the website link above first."}
          </Box>
        </Box>
        <Button variant="contained" startIcon={<Camera size={18} />} disabled={!url || busy} onClick={() => url && take(url)} sx={{ minHeight: 44 }}>
          {busy ? "Taking pictures…" : sets.laptop.pictures.length || sets.phone.pictures.length ? "Take them again" : "Take pictures"}
        </Button>
      </Box>

      {SCREENS.map((screen) => {
        const { pictures, error } = sets[screen];
        if (error) return <Box key={screen} role="alert" sx={{ mt: 1.5, color: "error.main" }}>{screen === "laptop" ? "Laptop" : "Phone"}: {error}</Box>;
        if (!pictures.length) return null;
        return (
          <Box key={screen} sx={{ mt: 2 }}>
            <Box sx={{ fontSize: 14, mb: 1 }}>{screen === "laptop" ? "Laptop: pick the main picture, and add any others to the project page." : "Phone: pick the main picture, and add any others to the project page."}</Box>
            <Box sx={{ display: "flex", gap: 1.5, overflowX: "auto", pb: 1 }}>
              {pictures.map((picture, i) => {
                const main = used[screen] === picture;
                const on = added.includes(picture);
                return (
                  <Box key={i} sx={{ flexShrink: 0, width: screen === "laptop" ? 196 : 116 }}>
                    <Box
                      component="button"
                      type="button"
                      aria-pressed={main}
                      aria-label={`Use ${screen} picture ${i + 1} as the main one`}
                      onClick={() => void choose(screen, picture)}
                      sx={{ position: "relative", display: "block", width: "100%", aspectRatio: screen === "laptop" ? "16/10" : "39/84", p: 0, overflow: "hidden", cursor: "pointer", border: `2px solid ${INK}`, borderRadius: "10px", outline: main ? `4px solid ${TEAL}` : "none", outlineOffset: "-6px", bgcolor: "#fff", font: "inherit" }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={picture} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top", display: "block" }} />
                      {main && <Box component="span" sx={{ position: "absolute", left: 8, bottom: 8, px: 1, borderRadius: "20px", bgcolor: TEAL, color: INK, fontSize: 13, fontWeight: 700 }}>Main</Box>}
                    </Box>
                    <Button
                      size="small"
                      disabled={on}
                      onClick={async () => {
                        setAdded((was) => [...was, picture]);
                        onAdd(await toFile(picture, `${screen}-${i + 1}`));
                      }}
                      sx={{ width: "100%", minHeight: 44 }}
                    >
                      {on ? "Added" : "Add to page"}
                    </Button>
                  </Box>
                );
              })}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}
