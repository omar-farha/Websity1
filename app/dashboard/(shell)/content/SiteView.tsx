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
import { SECTION_AR } from "./names";
import { deletePortfolioProject, moveInSection, setOpening, togglePortfolioVisible } from "./portfolio/actions";
import ProjectDialog from "./ProjectDialog";
import Setup from "./Setup";
import type { Focus, SiteProject } from "./types";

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

  const run = (act: () => Promise<Said>, done: string) =>
    start(async () => {
      try {
        const result = await act();
        setSaid(result?.error ? { text: result.error, bad: true } : { text: done });
      } catch {
        setSaid({ text: "ماكملش. اتأكد من النت وجرّب تاني.", bad: true });
      }
    });

  const pickOpening = (slot: number, id: string) => {
    const next = [...opening];
    const other = next.indexOf(id);
    if (other >= 0) next[other] = next[slot]; // already in another place: the two swap
    next[slot] = id;
    run(() => setOpening(next), "اتغيّر الهيرو على الموقع");
  };

  return (
    <Box dir="rtl" lang="ar" sx={{ maxWidth: 1100, mx: "auto" }}>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, justifyContent: "space-between", alignItems: "center", mb: 3 }}>
        <Box>
          <Box component="h1" sx={{ m: 0, fontSize: 28 }}>الموقع</Box>
          <Box sx={{ color: "text.secondary" }}>مترتب زي الصفحة الرئيسية من فوق لتحت. أي تعديل بينزل على الموقع على طول.</Box>
        </Box>
        <Button variant="outlined" href="/ar" target="_blank" startIcon={<ExternalLink size={16} />} sx={{ minHeight: 44 }}>شوف الموقع</Button>
      </Box>

      {loadError && <Alert severity="error" sx={{ mb: 2 }}>{loadError}</Alert>}
      {!ready && <Setup editor={editor} />}

      <Part title="أول حاجة تظهر (الهيرو)" text={openingPicked ? "المشاريع التلاتة اللي بتظهر مع السكرول، بالترتيب." : "دي اختيارات الموقع لوحده. غيّر أي واحد فيهم وهيمشي على اختيارك."}>
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" } }}>
          {opening.map((id, slot) => {
            const p = projects.find((project) => project.id === id)!;
            return (
              <Box key={slot} sx={{ border: "1px solid", borderColor: "divider", borderRadius: "14px", p: 1.5 }}>
                <Screens project={p} big />
                <Box component="label" htmlFor={`opening-${slot}`} sx={{ display: "block", mt: 1.5, mb: 0.5, fontWeight: 600 }}>
                  {["الأول", "التاني", "التالت"][slot]}
                </Box>
                <Box component="select" id={`opening-${slot}`} value={id} disabled={busy} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => pickOpening(slot, e.target.value)} sx={inputSx}>
                  {shown.map((project) => <option key={project.id} value={project.id}>{project.ar.name}</option>)}
                </Box>
              </Box>
            );
          })}
        </Box>
      </Part>

      <Part title="لوجوهات العملاء" text="بتلف في دواير تحت الهيرو. دوس على أي دايرة تغيّر اللوجو.">
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>
          {shown.map((p) => (
            <Box
              component="button"
              type="button"
              key={p.id}
              disabled={!ready}
              onClick={() => setOpen({ project: p, focus: "logo" })}
              title={p.ar.name}
              aria-label={p.logo ? `غيّر لوجو ${p.ar.name}` : `ضيف لوجو ${p.ar.name}`}
              sx={{ width: 84, height: 84, p: 0, borderRadius: "50%", overflow: "hidden", cursor: ready ? "pointer" : "default", color: "text.secondary", bgcolor: "transparent", border: p.logo ? "2px solid rgba(255,255,255,.3)" : "2px dashed rgba(255,255,255,.35)", font: "inherit", fontSize: 12, "&:focus-visible": { outline: "3px solid #0fd8d7" } }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p.logo ? <img src={p.logo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /> : <>+ {p.ar.name}</>}
            </Box>
          ))}
        </Box>
      </Part>

      <Part title="المشاريع" text="كل نوع تحت التاني، بنفس الترتيب اللي هنا.">
        {SECTIONS.map((section) => {
          const list = projects.filter((p) => p.section === section);
          return (
            <Box key={section} sx={{ mb: 3, "&:last-child": { mb: 0 } }}>
              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1 }}>
                <Box component="h3" sx={{ m: 0, fontSize: 18 }}>{SECTION_AR[section]} <Box component="span" sx={{ color: "text.secondary", fontWeight: 400 }}>({list.length})</Box></Box>
                <Button startIcon={<Plus size={16} />} onClick={() => setOpen({ section })} sx={{ minHeight: 44 }}>ضيف مشروع</Button>
              </Box>
              <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 1 }}>
                {list.map((p, i) => (
                  <Box component="li" key={p.id} sx={{ display: "flex", flexWrap: { xs: "wrap", sm: "nowrap" }, alignItems: "center", gap: 2, p: 1.5, border: "1px solid", borderColor: "divider", borderRadius: "14px" }}>
                    <Box sx={{ width: 104, flexShrink: 0, opacity: p.visible ? 1 : 0.4 }}><Screens project={p} /></Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Box sx={{ fontWeight: 700, overflowWrap: "anywhere" }}><bdi>{p.ar.name}</bdi></Box>
                      <Box sx={{ color: "text.secondary", fontSize: 14 }}>{p.ar.kind}</Box>
                      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, mt: 0.5, fontSize: 12.5 }}>
                        {!p.visible && <Note strong>مخفي</Note>}
                        {opening.includes(p.id) && <Note>في الهيرو</Note>}
                        {p.before && <Note>قبل وبعد</Note>}
                        {!p.phone && <Note strong>ناقص صورة موبايل</Note>}
                      </Box>
                    </Box>
                    <Box sx={{ display: "flex", width: { xs: "100%", sm: "auto" }, justifyContent: "space-between" }}>
                      <Act label={`طلّع ${p.ar.name} لفوق`} off={busy || i === 0} onClick={() => run(() => moveInSection(p.id, "up"), "اتغيّر الترتيب")}><ArrowUp size={18} /></Act>
                      <Act label={`نزّل ${p.ar.name} لتحت`} off={busy || i === list.length - 1} onClick={() => run(() => moveInSection(p.id, "down"), "اتغيّر الترتيب")}><ArrowDown size={18} /></Act>
                      <Act label={p.visible ? `اخفي ${p.ar.name}` : `اظهر ${p.ar.name}`} off={busy} onClick={() => run(() => togglePortfolioVisible(p.id, !p.visible), p.visible ? "اتخفى من الموقع" : "ظهر على الموقع")}>
                        {p.visible ? <Eye size={18} /> : <EyeOff size={18} />}
                      </Act>
                      <Act label={`احذف ${p.ar.name}`} off={busy} onClick={() => confirm(`تحذف «${p.ar.name}» نهائي؟ مش هينفع يرجع. لو عايز تشيله من الموقع بس، اخفيه بالعين.`) && run(() => deletePortfolioProject(p.id), "اتحذف")}>
                        <Trash2 size={18} color="#ff7b7b" />
                      </Act>
                      <Button variant="contained" startIcon={<Pencil size={16} />} onClick={() => setOpen({ project: p })} sx={{ minHeight: 44 }}>عدّل</Button>
                    </Box>
                  </Box>
                ))}
              </Box>
            </Box>
          );
        })}
      </Part>

      <Picks
        title="قبل وبعد"
        text="القسم ده بيظهر على الموقع أول ما يبقى فيه مشروع واحد على الأقل."
        add="اختار مشروع وارفع صورة موقعه القديم"
        on={projects.filter((p) => p.before)}
        off={shown.filter((p) => !p.before)}
        line={(p) => `${p.visible ? "" : "مخفي. "}الموقع القديم مرفوع`}
        onPick={(project) => setOpen({ project, focus: "before" })}
      />

      <Picks
        title="آراء العملاء"
        text="بيظهر أول 6. القسم بيفضل مخفي لحد ما تكتب أول رأي حقيقي."
        add="اختار مشروع واكتب رأي صاحبه"
        on={projects.filter((p) => p.review)}
        off={shown.filter((p) => !p.review)}
        line={(p) => `«${p.review!.quote}» ${p.review!.name}`}
        onPick={(project) => setOpen({ project, focus: "review" })}
      />

      <Part title="آخر الصفحة" text="الأسئلة وفورم التواصل.">
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>
          <Button component={Link} href="/dashboard/content/faqs" variant="outlined" sx={{ minHeight: 44 }}>الأسئلة ({questions})</Button>
          <Button component={Link} href="/dashboard/content/categories" variant="outlined" sx={{ minHeight: 44 }}>اختيارات «نوع المشروع» في الفورم</Button>
          <Button component={Link} href="/dashboard/leads" variant="outlined" sx={{ minHeight: 44 }}>الرسايل اللي وصلت</Button>
        </Box>
      </Part>

      <Box sx={{ color: "text.secondary", fontSize: 14, mb: 4 }}>جملة الـ AI والعمارة وعناوين الأقسام ثابتة في التصميم، ومابتتعدلش من هنا.</Box>

      {open && (
        <ProjectDialog
          {...open}
          categories={categories}
          ready={ready}
          onClose={() => setOpen(null)}
          onSaved={() => {
            setOpen(null);
            setSaid({ text: "اتحفظ ونزل على الموقع" });
          }}
        />
      )}
      <Snackbar open={Boolean(said)} autoHideDuration={said?.bad ? 9000 : 3000} onClose={(_, why) => why !== "clickaway" && setSaid(null)} anchorOrigin={{ vertical: "bottom", horizontal: "center" }}>
        <Alert dir="rtl" severity={said?.bad ? "error" : "success"} variant="filled" sx={{ gap: 1 }}>{said?.text}</Alert>
      </Snackbar>
    </Box>
  );
}

function Part({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <Box component="section" sx={{ mb: 3, p: { xs: 2, sm: 3 }, border: "1px solid", borderColor: "divider", borderRadius: "18px", bgcolor: "rgba(255,255,255,.03)" }}>
      <Box component="h2" sx={{ m: 0, fontSize: 21 }}>{title}</Box>
      <Box sx={{ color: "text.secondary", mb: 2 }}>{text}</Box>
      {children}
    </Box>
  );
}

/** Projects that have something, and a list to give it to another one. */
function Picks({ title, text, add, on, off, line, onPick }: { title: string; text: string; add: string; on: SiteProject[]; off: SiteProject[]; line: (p: SiteProject) => string; onPick: (p: SiteProject) => void }) {
  return (
    <Part title={title} text={text}>
      {on.map((p) => (
        <Box key={p.id} sx={{ display: "flex", alignItems: "center", gap: 2, mb: 1, p: 1.5, border: "1px solid", borderColor: "divider", borderRadius: "14px" }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Box sx={{ fontWeight: 700 }}><bdi>{p.ar.name}</bdi></Box>
            <Box sx={{ color: "text.secondary", fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{line(p)}</Box>
          </Box>
          <Button onClick={() => onPick(p)} sx={{ minHeight: 44 }}>عدّل</Button>
        </Box>
      ))}
      <Box component="select" aria-label={add} value="" onChange={(e: React.ChangeEvent<HTMLSelectElement>) => { const p = off.find((project) => project.id === e.target.value); if (p) onPick(p); }} sx={{ ...inputSx, maxWidth: 420 }}>
        <option value="">+ {add}</option>
        {off.map((p) => <option key={p.id} value={p.id}>{p.ar.name}</option>)}
      </Box>
    </Part>
  );
}

const Note = ({ strong, children }: { strong?: boolean; children: React.ReactNode }) => (
  <Box component="span" sx={{ px: 1, py: 0.25, borderRadius: "20px", bgcolor: strong ? "rgba(255,176,46,.2)" : "rgba(15,216,215,.16)", color: strong ? "#ffc861" : "#5ff0ee" }}>{children}</Box>
);

const Act = ({ label, off, onClick, children }: { label: string; off: boolean; onClick: () => void; children: React.ReactNode }) => (
  <IconButton aria-label={label} title={label} disabled={off} onClick={onClick} sx={{ width: 44, height: 44 }}>{children}</IconButton>
);

/** The project's laptop and phone pictures, as the site pairs them. */
function Screens({ project, big = false }: { project: SiteProject; big?: boolean }) {
  return (
    <Box sx={{ position: "relative", pb: big ? 1 : 0.5 }}>
      {/* eslint-disable @next/next/no-img-element */}
      <img src={project.laptop} alt="" loading="lazy" style={{ display: "block", width: "90%", aspectRatio: "16/10", objectFit: "cover", objectPosition: "top", borderRadius: 6, border: "2px solid #26343a" }} />
      {project.phone && <img src={project.phone} alt="" loading="lazy" style={{ position: "absolute", insetInlineEnd: 0, bottom: 0, width: "20%", aspectRatio: "39/84", objectFit: "cover", objectPosition: "top", borderRadius: "20px", border: "2px solid #26343a" }} />}
    </Box>
  );
}
