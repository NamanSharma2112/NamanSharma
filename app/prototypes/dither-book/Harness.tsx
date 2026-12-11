"use client";

import * as React from "react";
import Link from "next/link";
import { useLive } from "@/components/chapters/useLive";
import { FRAMES, PROJECTS, type Frame } from "@/lib/work-frames";
import { Picker } from "../Picker";
import { Front, contact, intro } from "../Front";
import { DitherBook, type BookPage } from "./DitherBook";
import "./harness.css";

const shot = (f: Frame): BookPage => ({ src: `/work/ring/${f.id}.webp`, title: f.title });
const byId = (id: string) => FRAMES.find((f) => f.id === id)!;

/* one shot from each project, the one that says it best */
const HEROES = ["iso-home", "mk-home", "acc-card", "churn-hero", "oil-overview", "ease-compare", "write-index", "site-intro"].map(byId);
const ISO = FRAMES.filter((f) => f.project === "Isomatric");
const PROJECT_NAMES = [...new Set(FRAMES.map((f) => f.project))];

/* ── 1 · Chapter ─────────────────────────────────────────────────────────
   The work gets a chapter of its own between hello and contact: a big
   book, one screenshot across each spread, riffling through every project
   when the chapter arrives. */
function BookChapter() {
  const ref = React.useRef<HTMLDivElement>(null);
  const live = useLive(ref);
  const [i, setI] = React.useState(0);
  const f = HEROES[i];
  const pages = React.useMemo(() => HEROES.map(shot), []);
  return (
    <>
      <h2 className="ln name">Selected work</h2>
      <div ref={ref} className="ln book-row">
        <DitherBook pages={pages} layout="spread" live={live} riffle={pages.length} tilt={false} onTurn={setI} label="Selected work" />
      </div>
      <p className="ln book-cap">
        <span className="book-proj">{f.project}</span> ·{" "}
        {f.href ? (
          <a href={f.href} target={f.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">
            {f.title}
          </a>
        ) : (
          f.title
        )}
        <span className="book-of">
          {i + 1} / {HEROES.length}
        </span>
      </p>
      <p className="ln hint">
        Click a page to turn it, or see <Link href="/work">everything</Link>.
      </p>
    </>
  );
}

/* ── 2 · Desk ───────────────────────────────────────────────────────────
   A small sketchbook of Isomatric's figures lying beside the intro, cream
   paper, a little askew, turning by itself. Decoration first: it says
   "I make things" before a word is read. */
function DeskBook() {
  const ref = React.useRef<HTMLDivElement>(null);
  const live = useLive(ref);
  const [i, setI] = React.useState(0);
  const pages = React.useMemo(() => ISO.map(shot), []);
  return (
    <div ref={ref} className="desk" aria-hidden={false}>
      <div className="ln desk-in">
        <div className="desk-book">
          <DitherBook pages={pages} layout="pages" live={live} riffle={pages.length} auto={2800} paper="#d6d1c6" pad={10} radius={3} aspect="16 / 11" label="Isomatric sketchbook" onTurn={setI} />
        </div>
        <p className="desk-cap">
          Isomatric · {ISO[i].title}
        </p>
      </div>
    </div>
  );
}

/* ── 3 · Case file ──────────────────────────────────────────────────────
   A project page you read: pick a project, and its own shots are a book
   you turn slowly, each spread captioned and counted, with the what and
   the role underneath. */
function CaseFile() {
  const [proj, setProj] = React.useState("Isomatric");
  const [i, setI] = React.useState(0);
  const shots = React.useMemo(() => FRAMES.filter((f) => f.project === proj), [proj]);
  const pages = React.useMemo(() => shots.map(shot), [shots]);
  const info = PROJECTS[proj];
  return (
    <main className="page">
      <div className="col">
        <p className="crumb">
          <Link href="/work">Work</Link> / {proj}
        </p>
        <h1 className="name">{info.name}</h1>
        <p>{info.about}</p>
        <ul className="case-tabs" role="tablist" aria-label="Projects">
          {PROJECT_NAMES.map((p) => (
            <li key={p}>
              <button
                type="button"
                role="tab"
                aria-selected={p === proj}
                onClick={() => {
                  setProj(p);
                  setI(0);
                }}
              >
                {p}
              </button>
            </li>
          ))}
        </ul>
        <div className="case-book">
          <DitherBook key={proj} pages={pages} layout="spread" riffle={pages.length} tilt={false} onTurn={setI} label={info.name} />
        </div>
        <p className="case-cap">
          <span className="book-of">
            {i + 1} / {shots.length}
          </span>{" "}
          {shots[i]?.title}
        </p>
        <p className="quiet">{info.role.join(" · ")}</p>
        {info.href && (
          <p>
            <a href={info.href} target={info.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">
              Open {info.name}
            </a>
          </p>
        )}
      </div>
    </main>
  );
}

const NAMES = ["Chapter", "Desk", "Case file"];

export function Harness() {
  return (
    <Picker
      names={NAMES}
      render={(v) =>
        v === 0 ? (
          <Front chapters={[intro(), { label: "Work", content: <BookChapter /> }, contact()]} />
        ) : v === 1 ? (
          <Front chapters={[intro(<DeskBook />), contact()]} />
        ) : (
          <CaseFile />
        )
      }
    />
  );
}
