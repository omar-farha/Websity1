"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Snackbar from "@mui/material/Snackbar";
import { ArrowDown, ArrowUp, ExternalLink, Eye, EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import { SECTIONS, type Section } from "@/app/lib/sections";
import { inputSx } from "./Fields";
import { deletePortfolioProject, moveInSection, setOpening, togglePortfolioVisible } from "./portfolio/actions";
import ProjectDialog from "./ProjectDialog";
import Setup from "./Setup";
import type { Focus, SiteProject } from "./types";

const wide = { fontWeight: 800, fontVariationSettings: '"wdth" 118', letterSpacing: "-0.02em" };

type Open = { project?: SiteProject; section?: Section; focus?: Focus };
type Said = { error?: string } | undefined | void;

/** The homepage from top to bottom, with what can be changed in each part. */
export default function SiteView({
  projects,
  opening,
  openingPicked,
  questions,
  categories,
  ready,
  editor,
  loadError,
}: {
  projects: SiteProject[];
  /** Ids of the projects the homepage opens with. */
  opening: string[];
  openingPicked: boolean;
  questions: number;
  categories: string[];
  ready: boolean;
  editor: string;
  loadError?: string;
}) {
  const [open, setOpen] = useState<Open | null>(null);
  const [said, setSaid] = useState<{ text: string; bad?: boolean } | null>(null);
  const [busy, start] = useTransition();
  const shown = projects.filter((p) => p.visible);

  /** Two projects can share a name; their kind tells them apart in a list. */
  const nameOf = (p: SiteProject) => (projects.some((other) => other !== p && other.en.name === p.en.name) ? `${p.en.name} (${p.en.kind})` : p.en.name);

  const run = (act: () => Promise<Said>, done: string) =>
    start(async () => {
      try {
        const result = await act();
        setSaid(result?.error ? { text: result.error, bad: true } : { text: done });
      } catch {
        setSaid({ text: "It didn't work. Check your connection and try again.", bad: true });
      }
    });

  const pickOpening = (slot: number, id: string) => {
    const next = [...opening];
    const other = next.indexOf(id);
    if (other >= 0) next[other] = next[slot]; // already in another place: the two swap
    next[slot] = id;
    run(() => setOpening(next), "The opening is changed on the website");
  };

  return (
    <Box sx={{ maxWidth: 1100, mx: "auto" }}>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, justifyContent: "space-between", alignItems: "center", mb: 3 }}>
        <Box>
          <Box component="h1" sx={{ m: 0, fontSize: 34, ...wide }}>Website</Box>
          <Box sx={{ color: "text.secondary" }}>In the same order as the homepage. Every change goes live right away.</Box>
        </Box>
        <Button variant="outlined" href="/" target="_blank" startIcon={<ExternalLink size={16} />} sx={{ minHeight: 44 }}>See the website</Button>
      </Box>

      {loadError && <Alert severity="error" sx={{ mb: 2 }}>{loadError}</Alert>}
      {!ready && <Setup editor={editor} />}

      <Part title="Opening" text={openingPicked ? "The three projects people scroll through first." : "The three projects people scroll through first. The website picked these; change any of them."}>
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" } }}>
          {opening.map((id, slot) => {
            const p = projects.find((project) => project.id === id)!;
            return (
              <Box key={slot} sx={{ border: "2px solid", borderColor: "divider", borderRadius: "14px", p: 1.5 }}>
                <Screens project={p} big />
                <Box component="label" htmlFor={`opening-${slot}`} sx={{ display: "block", mt: 1.5, mb: 0.5, fontWeight: 600 }}>
                  {["First", "Second", "Third"][slot]}
                </Box>
                <Box component="select" id={`opening-${slot}`} value={id} disabled={busy} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => pickOpening(slot, e.target.value)} sx={inputSx}>
                  {shown.map((project) => <option key={project.id} value={project.id}>{nameOf(project)}</option>)}
                </Box>
              </Box>
            );
          })}
        </Box>
      </Part>

      <Part title="Client logos" text="They move past under the opening. Press a circle to change its logo.">
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>
          {shown.map((p) => (
            <Box
              component="button"
              type="button"
              key={p.id}
              disabled={!ready}
              onClick={() => setOpen({ project: p, focus: "logo" })}
              title={nameOf(p)}
              aria-label={p.logo ? `Change the ${p.en.name} logo` : `Add a ${p.en.name} logo`}
              sx={{ width: 84, height: 84, p: 0, borderRadius: "50%", overflow: "hidden", cursor: ready ? "pointer" : "default", color: "text.secondary", bgcolor: "transparent", border: p.logo ? "2px solid #07191e" : "2px dashed #7d9196", font: "inherit", fontSize: 12, "&:focus-visible": { outline: "3px solid #0fc6c5" } }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p.logo ? <img src={p.logo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /> : <>+ {p.en.name}</>}
            </Box>
          ))}
        </Box>
      </Part>

      <Part title="Projects" text="Shown under each other by kind, in this order.">
        {SECTIONS.map((section) => {
          const list = projects.filter((p) => p.section === section);
          return (
            <Box key={section} sx={{ mb: 3, "&:last-child": { mb: 0 } }}>
              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1 }}>
                <Box component="h3" sx={{ m: 0, fontSize: 19, ...wide }}>{section} <Box component="span" sx={{ color: "text.secondary", fontWeight: 400 }}>({list.length})</Box></Box>
                <Button startIcon={<Plus size={16} />} onClick={() => setOpen({ section })} sx={{ minHeight: 44 }}>Add project</Button>
              </Box>
              <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 1 }}>
                {list.map((p, i) => (
                  <Box component="li" key={p.id} sx={{ display: "flex", flexWrap: { xs: "wrap", sm: "nowrap" }, alignItems: "center", gap: 2, p: 1.5, border: "2px solid", borderColor: "divider", borderRadius: "14px" }}>
                    <Box sx={{ width: 104, flexShrink: 0, opacity: p.visible ? 1 : 0.4 }}><Screens project={p} /></Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Box sx={{ fontWeight: 700, overflowWrap: "anywhere" }}>{p.en.name}</Box>
                      <Box sx={{ color: "text.secondary", fontSize: 14 }}>{p.en.kind}</Box>
                      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, mt: 0.5, fontSize: 12.5 }}>
                        {!p.visible && <Note strong>Hidden</Note>}
                        {opening.includes(p.id) && <Note>In the opening</Note>}
                        {p.before && <Note>Before and after</Note>}
                        {!p.phone && <Note strong>No phone picture</Note>}
                      </Box>
                    </Box>
                    <Box sx={{ display: "flex", width: { xs: "100%", sm: "auto" }, justifyContent: "space-between" }}>
                      <Act label={`Move ${p.en.name} up`} off={busy || i === 0} onClick={() => run(() => moveInSection(p.id, "up"), "Order changed")}><ArrowUp size={18} /></Act>
                      <Act label={`Move ${p.en.name} down`} off={busy || i === list.length - 1} onClick={() => run(() => moveInSection(p.id, "down"), "Order changed")}><ArrowDown size={18} /></Act>
                      <Act label={p.visible ? `Hide ${p.en.name}` : `Show ${p.en.name}`} off={busy} onClick={() => run(() => togglePortfolioVisible(p.id, !p.visible), p.visible ? "Hidden from the website" : "Shown on the website")}>
                        {p.visible ? <Eye size={18} /> : <EyeOff size={18} />}
                      </Act>
                      <Act label={`Delete ${p.en.name}`} off={busy} onClick={() => confirm(`Delete ${p.en.name} for good? It can't be brought back. To only take it off the website, hide it with the eye.`) && run(() => deletePortfolioProject(p.id), "Deleted")}>
                        <Trash2 size={18} color="#b3261e" />
                      </Act>
                      <Button variant="contained" startIcon={<Pencil size={16} />} onClick={() => setOpen({ project: p })} sx={{ minHeight: 44 }}>Edit</Button>
                    </Box>
                  </Box>
                ))}
              </Box>
            </Box>
          );
        })}
      </Part>

      <Picks
        title="Before and after"
        text="Shown on the website once it has at least one project."
        add="Pick a project and add its old website"
        on={projects.filter((p) => p.before)}
        off={shown.filter((p) => !p.before)}
        line={(p) => `${p.visible ? "" : "Hidden. "}Old website added`}
        nameOf={nameOf}
        onPick={(project) => setOpen({ project, focus: "before" })}
      />

      <Picks
        title="Client reviews"
        text="The first 6 are shown. The section stays hidden until there is a real one."
        add="Pick a project and write its review"
        on={projects.filter((p) => p.review)}
        off={shown.filter((p) => !p.review)}
        line={(p) => `“${p.review!.quote}” ${p.review!.name}`}
        nameOf={nameOf}
        onPick={(project) => setOpen({ project, focus: "review" })}
      />

      <Part title="End of the page" text="Questions and the contact form.">
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>
          <Button component={Link} href="/dashboard/content/faqs" variant="outlined" sx={{ minHeight: 44 }}>Questions ({questions})</Button>
          <Button component={Link} href="/dashboard/content/categories" variant="outlined" sx={{ minHeight: 44 }}>Project types in the form</Button>
          <Button component={Link} href="/dashboard/leads" variant="outlined" sx={{ minHeight: 44 }}>Messages</Button>
        </Box>
      </Part>

      <Box sx={{ color: "text.secondary", fontSize: 14, mb: 4 }}>The AI line, the building, and the section titles are part of the design and can&apos;t be changed here.</Box>

      {open && (
        <ProjectDialog
          {...open}
          categories={categories}
          ready={ready}
          onClose={() => setOpen(null)}
          onSaved={() => {
            setOpen(null);
            setSaid({ text: "Saved and live on the website" });
          }}
        />
      )}
      <Snackbar open={Boolean(said)} autoHideDuration={said?.bad ? 9000 : 3000} onClose={(_, why) => why !== "clickaway" && setSaid(null)} anchorOrigin={{ vertical: "bottom", horizontal: "center" }}>
        <Alert severity={said?.bad ? "error" : "success"} variant="filled" sx={{ gap: 1 }}>{said?.text}</Alert>
      </Snackbar>
    </Box>
  );
}

function Part({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <Box component="section" sx={{ mb: 4, p: { xs: 2, sm: 3 }, border: "2px solid #07191e", borderRadius: "22px", bgcolor: "#fff", boxShadow: "5px 5px 0 #07191e" }}>
      <Box component="h2" sx={{ m: 0, fontSize: 24, ...wide }}>{title}</Box>
      <Box sx={{ color: "text.secondary", mb: 2 }}>{text}</Box>
      {children}
    </Box>
  );
}

/** Projects that have something, and a list to give it to another one. */
function Picks({ title, text, add, on, off, line, nameOf, onPick }: { title: string; text: string; add: string; on: SiteProject[]; off: SiteProject[]; line: (p: SiteProject) => string; nameOf: (p: SiteProject) => string; onPick: (p: SiteProject) => void }) {
  return (
    <Part title={title} text={text}>
      {on.map((p) => (
        <Box key={p.id} sx={{ display: "flex", alignItems: "center", gap: 2, mb: 1, p: 1.5, border: "2px solid", borderColor: "divider", borderRadius: "14px" }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Box sx={{ fontWeight: 700 }}>{p.en.name}</Box>
            <Box sx={{ color: "text.secondary", fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{line(p)}</Box>
          </Box>
          <Button onClick={() => onPick(p)} sx={{ minHeight: 44 }}>Edit</Button>
        </Box>
      ))}
      <Box component="select" aria-label={add} value="" onChange={(e: React.ChangeEvent<HTMLSelectElement>) => { const p = off.find((project) => project.id === e.target.value); if (p) onPick(p); }} sx={{ ...inputSx, maxWidth: 420 }}>
        <option value="">+ {add}</option>
        {off.map((p) => <option key={p.id} value={p.id}>{nameOf(p)}</option>)}
      </Box>
    </Part>
  );
}

const Note = ({ strong, children }: { strong?: boolean; children: React.ReactNode }) => (
  <Box component="span" sx={{ px: 1, py: 0.25, borderRadius: "20px", bgcolor: strong ? "#ffe08a" : "#c5f1f0", color: "#07191e" }}>{children}</Box>
);

const Act = ({ label, off, onClick, children }: { label: string; off: boolean; onClick: () => void; children: React.ReactNode }) => (
  <IconButton aria-label={label} title={label} disabled={off} onClick={onClick} sx={{ width: 44, height: 44 }}>{children}</IconButton>
);

/** The project's laptop and phone pictures, as the site pairs them. */
function Screens({ project, big = false }: { project: SiteProject; big?: boolean }) {
  return (
    <Box sx={{ position: "relative", pb: big ? 1 : 0.5 }}>
      {/* eslint-disable @next/next/no-img-element */}
      <img src={project.laptop} alt="" loading="lazy" style={{ display: "block", width: "90%", aspectRatio: "16/10", objectFit: "cover", objectPosition: "top", borderRadius: 6, border: "2px solid #07191e" }} />
      {project.phone && <img src={project.phone} alt="" loading="lazy" style={{ position: "absolute", insetInlineEnd: 0, bottom: 0, width: "20%", aspectRatio: "39/84", objectFit: "cover", objectPosition: "top", borderRadius: 6, border: "2px solid #07191e" }} />}
    </Box>
  );
}
