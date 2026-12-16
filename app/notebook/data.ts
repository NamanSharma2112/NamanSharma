import { FRAMES, PROJECTS } from "@/lib/work-frames";

/* ══ The notebook's contents ════════════════════════════════════════════
   Everything here is read from the work ring's own data, so the three
   prototypes show the real projects, their real screens and roles. The
   only things added are a stamp for each project (a hue and a motif) and
   the counts, which are counted, not made up. */

export type Motif = "cube" | "curve" | "ghost" | "bars" | "drop" | "spring" | "keys" | "sticker" | "nib" | "ring";

export type Entry = {
  n: number;
  name: string;
  role: string[];
  about: string;
  /* the first sentence of `about`, for places with room for one line */
  line: string;
  href?: string;
  shots: { id: string; title: string }[];
  hue: number;
  motif: Motif;
};

const LOOK: Record<string, { hue: number; motif: Motif }> = {
  Isomatric: { hue: 214, motif: "cube" },
  MotionKit: { hue: 268, motif: "curve" },
  "AI Control Center": { hue: 162, motif: "ghost" },
  ChurnRate: { hue: 6, motif: "bars" },
  CrudeIQ: { hue: 36, motif: "drop" },
  "Easing Lab": { hue: 322, motif: "spring" },
  Platen: { hue: 100, motif: "keys" },
  Peelpop: { hue: 240, motif: "sticker" },
  Writing: { hue: 48, motif: "nib" },
  "This site": { hue: 196, motif: "ring" },
};

const order = [...new Set(FRAMES.map((f) => f.project))];

export const ENTRIES: Entry[] = order.map((name, i) => {
  const p = PROJECTS[name]!;
  const first = p.about.split(/(?<=[.:])\s/)[0]!.replace(/:$/, ".");
  return {
    n: i + 1,
    name: p.name,
    role: p.role,
    about: p.about,
    line: first,
    href: p.href,
    shots: FRAMES.filter((f) => f.project === name).map((f) => ({ id: f.id, title: f.title })),
    ...LOOK[name]!,
  };
});

export const COUNTS = {
  projects: ENTRIES.length,
  screens: FRAMES.length,
  essays: FRAMES.filter((f) => f.project === "Writing" && f.id !== "write-index").length,
  roles: Object.entries(
    ENTRIES.flatMap((e) => e.role).reduce<Record<string, number>>((m, r) => ((m[r] = (m[r] ?? 0) + 1), m), {}),
  ).sort((a, b) => b[1] - a[1]),
};

export const shot = (id: string, thumb = false) => `/work/ring/${id}${thumb ? "-t" : ""}.webp`;
export const pad = (n: number) => String(n).padStart(2, "0");
