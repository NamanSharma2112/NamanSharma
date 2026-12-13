"use client";

import * as React from "react";
import Link from "next/link";
import { COUNTS, ENTRIES, pad, shot, type Entry } from "./data";
import { Stamp } from "./Stamp";
import { Sun } from "./Sun";
import { makeCurl, step, type Curl } from "./curl";
import { prime, rustle } from "./sound";
import { FONTS } from "./fonts";
import "./notebook.css";

/* ══ The notebook ═══════════════════════════════════════════════════════
   A passport of the work, lying on a cutting mat in the sun. Shadows of
   leaves move over everything. Open it and the cover swings round its
   spine and the book slides over so the spread sits in the middle. Pages
   turn the same way, by a tap, an arrow key, or by taking hold of a page
   and dragging it over: let go past halfway, or with a flick, and it
   carries on; otherwise it falls back. Jump from the contents or the
   tabs and the leaves in between riffle over one after another.

   Leaves, each a right page on its front and a left page on its back:
     cover               / who (inside the cover)
     eight, stamped      / what I made
     what I made, cont.  / project 1
     project 1, pictured / project 2
     …
     project 8, pictured / what it took
     what it took, cont. / the last page
   and under them all, the inside of the back cover. */

/* the gap between one leaf and the next in a pile, so no two ever lie in
   the same plane and flicker through each other */
const Z = 0.7;

type Ctx = { at: number; go: (to: number) => void; wall: boolean; setWall: (open: boolean) => void };
const Book = React.createContext<Ctx>({ at: 0, go: () => {}, wall: false, setWall: () => {} });

/* where each part starts, for the tabs and the contents */
const AT = { who: 1, made: 2, work: 3, took: 3 + ENTRIES.length, end: 4 + ENTRIES.length };

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Notebook() {
  const leaves = React.useMemo(
    () => [
      { key: "cover", front: <Cover />, back: <Who /> },
      { key: "stamped", front: <Stamped />, back: <MadeLeft /> },
      { key: "made", front: <MadeRight />, back: <About entry={ENTRIES[0]!} /> },
      ...ENTRIES.map((e, i) => ({
        key: e.name,
        front: <Pictured entry={e} />,
        back: i < ENTRIES.length - 1 ? <About entry={ENTRIES[i + 1]!} /> : <TookLeft />,
      })),
      { key: "took", front: <TookRight />, back: <Last /> },
    ],
    [],
  );
  const N = leaves.length;

  const [at, setAt] = React.useState(0);
  const [wall, setWall] = React.useState(false);
  /* on a phone a spread does not fit: one page at a time, the book slid
     to show the left or the right one */
  const [narrow, setNarrow] = React.useState(false);
  const [side, setSide] = React.useState<"l" | "r">("r");
  /* the leaves in the air: each is drawn by its curl, and hidden itself */
  const [flying, setFlying] = React.useState<Set<number>>(() => new Set());
  const live = React.useRef({ at, side, narrow, wall });
  React.useLayoutEffect(() => {
    live.current = { at, side, narrow, wall };
  });

  /* pages that have been open once: their stamps are pressed in then, and
     stay */
  const [inked, setInked] = React.useState<Set<number>>(() => new Set());
  React.useEffect(() => {
    if (flying.size) return;
    setInked((s) => (s.has(at) ? s : new Set(s).add(at)));
  }, [at, flying]);

  React.useEffect(prime, []);

  React.useEffect(() => {
    const m = matchMedia("(max-width: 720px)");
    const set = () => setNarrow(m.matches);
    set();
    m.addEventListener("change", set);
    return () => m.removeEventListener("change", set);
  }, []);

  /* ── turning ── */
  const book = React.useRef<HTMLDivElement>(null);
  const host = React.useRef<HTMLDivElement>(null);
  const els = React.useRef<(HTMLDivElement | null)[]>([]);
  const curls = React.useRef(new Map<number, Curl>());
  const raf = React.useRef(0);
  const last = React.useRef(0);

  /* how far above the desk a leaf lies: the top of each pile highest */
  const zOf = React.useCallback((i: number, turned: boolean) => (turned ? i + 1 : N - i) * Z, [N]);

  const loop = React.useCallback(() => {
    if (raf.current) return;
    last.current = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last.current) / 1000);
      last.current = now;
      const landed: Curl[] = [];
      curls.current.forEach((c) => {
        if (step(c, now, dt)) landed.push(c);
      });
      if (landed.length) {
        landed.forEach((c) => curls.current.delete(c.i));
        setFlying((s) => {
          const n = new Set(s);
          landed.forEach((c) => n.delete(c.i));
          return n;
        });
        /* the page is drawn in place under its copy before the copy goes */
        requestAnimationFrame(() => requestAnimationFrame(() => landed.forEach((c) => c.root.remove())));
      }
      raf.current = curls.current.size ? requestAnimationFrame(tick) : 0;
    };
    raf.current = requestAnimationFrame(tick);
  }, []);
  React.useEffect(() => () => cancelAnimationFrame(raf.current), []);

  /* lift a leaf into the air, or take hold of the one already there */
  const lift = React.useCallback(
    (i: number, strips: number) => {
      let c = curls.current.get(i);
      if (c) return c;
      const el = els.current[i];
      if (!el || !host.current) return null;
      const q = i < live.current.at ? 1 : 0;
      c = makeCurl(el, host.current, i, strips, i === 0, zOf(i, false), zOf(i, true), q);
      curls.current.set(i, c);
      setFlying((s) => new Set(s).add(i));
      return c;
    },
    [zOf],
  );

  const go = React.useCallback(
    (to: number, toSide: "l" | "r" = "l") => {
      const t = Math.max(0, Math.min(N, to));
      const from = live.current.at;
      setWall(false);
      setSide(t === 0 ? "r" : toSide);
      if (from === t) return;
      if (!still()) {
        /* every leaf between here and there goes over, one just after
           another; more of them, and each goes quicker */
        const n = Math.abs(t - from);
        const ids = t > from ? Array.from({ length: n }, (_, k) => from + k) : Array.from({ length: n }, (_, k) => from - 1 - k);
        const now = performance.now();
        ids.forEach((i, k) => {
          const c = lift(i, n > 2 ? 5 : 14);
          if (!c) return;
          c.mode = "tween";
          c.q0 = c.q;
          c.target = t > from ? 1 : 0;
          c.t0 = now + k * (n > 2 ? 70 : 110);
          c.dur = (i === 0 ? 1050 : n > 2 ? 640 : 920) * Math.max(0.35, Math.abs(c.target - c.q0));
          /* a rustle for each page; a riffle is a run of quieter ones */
          if (k < 6) rustle(c.dur, k * (n > 2 ? 70 : 110), n > 2 ? 0.6 : i === 0 ? 0.7 : 1);
        });
        loop();
      }
      live.current.at = t;
      setAt(t);
    },
    [N, lift, loop],
  );

  /* forward and back, page by page; on a phone, the right page of a
     spread first, then over to the next */
  const next = React.useCallback(() => {
    const { at: a, side: s, narrow: n } = live.current;
    if (n && a > 0 && s === "l") return setSide("r");
    if (a < N) go(a + 1, "l");
  }, [N, go]);
  const prev = React.useCallback(() => {
    const { at: a, side: s, narrow: n } = live.current;
    if (n && a > 0 && s === "r") return setSide("l");
    if (a > 0) go(a - 1, "r");
  }, [go]);

  React.useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === "Escape") {
        if (live.current.wall) setWall(false);
        else go(0);
      } else if (e.key === "Home") go(0);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [next, prev, go]);

  /* the book leans toward the pointer, on a spring: decoration, so only
     with a fine pointer and never with reduced motion */
  const tilt = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const el = tilt.current;
    if (!el || !matchMedia("(hover: hover) and (pointer: fine)").matches || still()) return;
    const aim = { x: 0, y: 0 };
    const s = { x: 0, y: 0, vx: 0, vy: 0 };
    let id = 0;
    let prevT = performance.now();
    const move = (e: PointerEvent) => {
      aim.x = (e.clientX / innerWidth - 0.5) * 2;
      aim.y = (e.clientY / innerHeight - 0.5) * 2;
    };
    const tick = (t: number) => {
      const dt = Math.min(0.032, (t - prevT) / 1000);
      prevT = t;
      s.vx += (90 * (aim.x - s.x) - 15 * s.vx) * dt;
      s.vy += (90 * (aim.y - s.y) - 15 * s.vy) * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      el.style.transform = `rotateX(${(-s.y * 3.2).toFixed(2)}deg) rotateY(${(s.x * 4.5).toFixed(2)}deg)`;
      id = requestAnimationFrame(tick);
    };
    addEventListener("pointermove", move);
    id = requestAnimationFrame(tick);
    return () => {
      removeEventListener("pointermove", move);
      cancelAnimationFrame(id);
    };
  }, []);

  /* taking hold of a page: its edge follows the pointer round the spine,
     and on letting go it either carries on over or falls back, by where
     it is and how fast it was going */
  const drag = React.useRef<{ id: number; x0: number; dir: 1 | -1; leaf: number; on: boolean; p: number; v: number; lx: number; lt: number } | null>(null);
  const dragged = React.useRef(false);

  const down = (e: React.PointerEvent) => {
    if (drag.current || e.button !== 0 || still()) return;
    if ((e.target as HTMLElement).closest("a, button, .nb-flap")) return;
    const a = live.current.at;
    const r = book.current!.getBoundingClientRect();
    const dir: 1 | -1 = e.clientX > r.left + r.width / 2 ? 1 : -1;
    if ((dir === 1 && a >= N) || (dir === -1 && a <= 0)) return;
    const leaf = dir === 1 ? a : a - 1;
    if (curls.current.has(leaf)) return;
    drag.current = { id: e.pointerId, x0: e.clientX, dir, leaf, on: false, p: 0, v: 0, lx: e.clientX, lt: e.timeStamp };
    dragged.current = false;
  };
  const moveDrag = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x0;
    if (!d.on) {
      if (Math.abs(dx) < 8) return;
      if (!lift(d.leaf, 14)) return void (drag.current = null);
      d.on = true;
      dragged.current = true;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      setWall(false);
      loop();
    }
    const c = curls.current.get(d.leaf);
    if (!c) return;
    const w = book.current!.getBoundingClientRect().width / 2;
    d.p = Math.max(0, Math.min(1, (d.dir === 1 ? -dx : dx) / (w * 1.6)));
    const dt = Math.max(1, e.timeStamp - d.lt);
    d.v = 0.75 * d.v + 0.25 * ((e.clientX - d.lx) / dt);
    d.lx = e.clientX;
    d.lt = e.timeStamp;
    c.mode = "held";
    const q = d.dir === 1 ? d.p : 1 - d.p;
    c.v = (q - c.q) / Math.max(0.008, dt / 1000);
    c.q = q;
  };
  const up = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.on) return;
    const c = curls.current.get(d.leaf);
    /* a flick toward the turn finishes it; a flick back cancels it */
    const flick = d.dir === 1 ? -d.v : d.v;
    const done = flick > 0.35 || (d.p > 0.5 && flick > -0.25);
    if (c) {
      const w = book.current!.getBoundingClientRect().width / 2;
      c.mode = "spring";
      c.v = (-d.v * 1000) / (w * 1.6);
      c.target = d.dir === 1 ? (done ? 1 : 0) : done ? 0 : 1;
    }
    if (done) {
      rustle(560, 0, 0.8);
      const t = live.current.at + d.dir;
      live.current.at = t;
      setWall(false);
      setSide(d.dir === 1 ? "l" : "r");
      setAt(t);
    }
  };

  const state = at === 0 ? "closed" : "open";
  /* the pages on the left are under the cover until it has come all the
     way over: none of them show while it is still in the air */
  const shut = at === 0 || flying.has(0);
  const label =
    at === 0
      ? "Naman Sharma — notebook"
      : at === AT.who
        ? "Who"
        : at === AT.made
          ? "What I made"
          : at >= AT.work && at < AT.took
            ? ENTRIES[at - AT.work]!.name
            : at === AT.took
              ? "What it took"
              : "The last page";

  const ctx = React.useMemo<Ctx>(() => ({ at, go: (t) => go(t), wall, setWall }), [at, go, wall]);
  const remaining = N - at;

  return (
    <Book.Provider value={ctx}>
      <div className={`nb ${FONTS}`} data-state={state} data-shut={shut || undefined} data-wall={wall || undefined} data-narrow={narrow || undefined} data-side={side}>
        <Mat />

        <Link href="/" className="nb-home" aria-label="Back to the site">
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path d="M13 8H3m4-4L3 8l4 4" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>

        <div className="nb-stage">
          <div ref={tilt} className="nb-tilt">
            <div ref={book} className="nb-book" onPointerDown={down} onPointerMove={moveDrag} onPointerUp={up} onPointerCancel={up}>
              {/* the back cover, the page glued inside it, and what is
                  tucked behind it */}
              <Tucked />
              <div className="nb-board" aria-hidden="true" />
              <div className="nb-block nb-block-r" style={{ "--n": remaining } as React.CSSProperties} aria-hidden="true" />
              <div className="nb-block nb-block-l" style={{ "--n": Math.max(0, at - 1) } as React.CSSProperties} aria-hidden="true" />
              <div className="nb-under">
                <Colophon />
              </div>
              <Tabs />

              {leaves.map((leaf, i) => {
                const turned = i < at;
                return (
                  <div
                    key={leaf.key}
                    ref={(el) => {
                      els.current[i] = el;
                    }}
                    className="nb-leaf"
                    data-turned={turned || undefined}
                    data-cover={i === 0 || undefined}
                    data-flying={flying.has(i) || undefined}
                    data-inked={inked.has(i) || undefined}
                    style={{ "--z": `${zOf(i, turned)}px` } as React.CSSProperties}
                    onClick={(e) => {
                      if (dragged.current) return void (dragged.current = false);
                      if ((e.target as HTMLElement).closest("a, button, .nb-flap")) return;
                      if (turned) prev();
                      else next();
                    }}
                  >
                    <div className="nb-face nb-front">{leaf.front}</div>
                    <div className="nb-face nb-back">{leaf.back}</div>
                  </div>
                );
              })}
              <div ref={host} className="nb-curls" />
            </div>
          </div>
        </div>

        <Sun />

        <nav className="nb-bar" aria-label="Pages">
          <button type="button" className="nb-btn" onClick={prev} disabled={at === 0} aria-label="Previous page">
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <path d="M10 3 5 8l5 5" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <span className="nb-where" aria-live="polite">
            {label}
          </span>
          {at === 0 ? (
            <button type="button" className="nb-btn nb-wide" onClick={() => go(1)}>
              Open
            </button>
          ) : at === N && (!narrow || side === "r") ? (
            <button type="button" className="nb-btn nb-wide" onClick={() => go(0)}>
              Close
            </button>
          ) : (
            <button type="button" className="nb-btn" onClick={next} aria-label="Next page">
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                <path d="m6 3 5 5-5 5" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}
        </nav>
      </div>
    </Book.Provider>
  );
}

/* ── the desk ─────────────────────────────────────────────────────────── */

/* a self-healing cutting mat: a grid with its numbers along the edges */
function Mat() {
  return (
    <div className="nb-mat" aria-hidden="true">
      <div className="nb-grid" />
      {(["t", "b"] as const).map((e) => (
        <div key={e} className={`nb-rule nb-rule-${e}`}>
          {Array.from({ length: 40 }, (_, i) => (
            <span key={i} style={{ "--i": i + 1 } as React.CSSProperties}>
              {i + 1}
            </span>
          ))}
        </div>
      ))}
      {(["l", "r"] as const).map((e) => (
        <div key={e} className={`nb-rule nb-rule-${e}`}>
          {Array.from({ length: 24 }, (_, i) => (
            <span key={i} style={{ "--i": i + 1 } as React.CSSProperties}>
              {i + 1}
            </span>
          ))}
        </div>
      ))}
      <p className="nb-maker">namansharma.com · self-healing</p>
    </div>
  );
}

/* tucked behind the back cover: a postcard, a ticket, a sticker */
function Tucked() {
  return (
    <div className="nb-tucked" aria-hidden="true">
      <div className="nb-postcard">
        <span className="nb-postcard-sky" />
        <span className="nb-postcard-hi">Greetings from</span>
      </div>
      <div className="nb-ticket">
        <span>ADMIT ONE</span>
        <b>N° 0008</b>
      </div>
      <div className="nb-badge">
        <svg viewBox="0 0 100 100">
          <defs>
            <path id="nb-badge-arc" d="M50 50m-34 0a34 34 0 1 1 68 0a34 34 0 1 1-68 0" />
          </defs>
          <circle cx="50" cy="50" r="48" fill="#fff" />
          <circle cx="50" cy="50" r="43" fill="#ff6b4a" />
          <text fontSize="11" fontWeight="700" letterSpacing="2.2" fill="#fff">
            <textPath href="#nb-badge-arc">MADE WITH CARE · MADE WITH CARE ·</textPath>
          </text>
          <path d="M50 36l3.6 9.4 10 .5-7.8 6.3 2.7 9.7L50 56.4l-8.5 5.5 2.7-9.7-7.8-6.3 10-.5Z" fill="#fff6d6" />
        </svg>
      </div>
    </div>
  );
}

/* index tabs on the edge of the block, one for each part */
function Tabs() {
  const { at, go } = React.useContext(Book);
  const tabs: [string, number, string][] = [
    ["Who", AT.who, "#e9e4d6"],
    ["Made", AT.made, "#f4777b"],
    ["Work", AT.work, "#8fb4ff"],
    ["Took", AT.took, "#f5d35a"],
    ["End", AT.end, "#cfe8d6"],
  ];
  return (
    <div className="nb-tabs">
      {tabs.map(([name, t, color], i) => (
        <button
          key={name}
          type="button"
          className="nb-tab"
          data-here={(at >= t && (tabs[i + 1] ? at < tabs[i + 1]![1] : true)) || undefined}
          style={{ "--tab": color, "--k": i } as React.CSSProperties}
          onClick={() => go(t)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

/* ── the cover ────────────────────────────────────────────────────────── */

function Cover() {
  return (
    <div className="nb-cover">
      <span className="nb-leather" aria-hidden="true" />
      <span className="nb-spine" aria-hidden="true" />
      <span className="nb-stitch" aria-hidden="true" />
      <p className="nb-cover-top">
        <span>Notebook</span>
        <span>2026</span>
      </p>
      <h1 className="nb-cover-title">
        Portfolio
        <br />
        Passport
      </h1>
      <DotMark />
      <p className="nb-cover-foot">Naman Sharma</p>
      <span className="nb-sheen" aria-hidden="true" />
    </div>
  );
}

/* the mark: an N built of two rounded slabs, printed in a halftone that
   runs from lavender to mint, pressed into the leather */
function DotMark() {
  const id = React.useId().replace(/:/g, "");
  const dots: React.ReactNode[] = [];
  const S = 24;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const cx = 4 + x * 4 + (y % 2) * 2;
      const cy = 4 + y * 4;
      const d = Math.hypot(cx - 50, cy - 50) / 70;
      dots.push(<circle key={`${x}-${y}`} cx={cx} cy={cy} r={1.75 - d * 0.6} />);
    }
  }
  return (
    <svg className="nb-mark" viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#b9b2ff" />
          <stop offset="0.55" stopColor="#c9d8ff" />
          <stop offset="1" stopColor="#bdf3df" />
        </linearGradient>
        <mask id={`${id}m`}>
          <path d="M14 22a10 10 0 0 1 17-7l38 48V22a10 10 0 0 1 20 0v56a10 10 0 0 1-17 7L34 37v41a10 10 0 0 1-20 0Z" fill="#fff" />
        </mask>
      </defs>
      <g mask={`url(#${id}m)`}>
        <g fill="rgba(0,0,0,.45)" transform="translate(.6 1)">{dots}</g>
        <g fill={`url(#${id}g)`}>{dots}</g>
      </g>
    </svg>
  );
}

/* ── the pages ────────────────────────────────────────────────────────── */

function Page({
  side,
  tone = "paper",
  kick,
  label,
  className,
  style,
  children,
}: {
  side: "l" | "r";
  tone?: "paper" | "pink" | "yellow" | "hue";
  kick?: string;
  label?: string;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  return (
    <div className={`nb-page nb-page-${side} nb-tone-${tone}${className ? ` ${className}` : ""}`} style={style}>
      {kick && (
        <p className="nb-kick">
          <b>№ {kick}</b>
          {label}
        </p>
      )}
      {children}
    </div>
  );
}

/* letters set in dots, standing one above another down the edge */
const GLYPHS: Record<string, string> = {
  N: "10001110011010110011100011000110001",
  A: "01110100011000111111100011000110001",
  M: "10001110111010110101100011000110001",
  S: "01111100001000001110000010000111110",
  H: "10001100011000111111100011000110001",
  R: "11110100011000111110101001001010001",
  " ": "00000000000000000000000000000000000",
};
function DotWord({ word, className }: { word: string; className?: string }) {
  const letters = word.toUpperCase().split("");
  const H = letters.length * 9;
  return (
    <svg className={className} viewBox={`0 0 5 ${H}`} aria-hidden="true">
      {letters.map((l, i) =>
        (GLYPHS[l] ?? GLYPHS[" "]!).split("").map((on, k) => (
          <circle key={`${i}-${k}`} cx={(k % 5) + 0.5} cy={i * 9 + Math.floor(k / 5) + 0.5} r={on === "1" ? 0.36 : 0.16} opacity={on === "1" ? 1 : 0.35} />
        )),
      )}
    </svg>
  );
}

/* the portrait, set as a halftone in one ink: each dot as big as that
   part of the photo is dark. It prints itself in, top to bottom, the
   first time the page is open. */
function Halftone({ src, active }: { src: string; active: boolean }) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  const dots = React.useRef<{ x: number; y: number; r: number }[] | null>(null);
  const shown = React.useRef(false);

  const paint = React.useCallback((upto: number) => {
    const c = ref.current;
    const d = dots.current;
    if (!c || !d) return;
    const g = c.getContext("2d")!;
    g.clearRect(0, 0, c.width, c.height);
    g.fillStyle = "#3a48e0";
    const max = c.height * upto;
    for (const p of d) {
      if (p.y - p.r > max) continue;
      g.beginPath();
      g.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      g.fill();
    }
  }, []);

  React.useEffect(() => {
    const c = ref.current!;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const size = Math.max(120, Math.round(c.clientWidth * dpr));
    c.width = size;
    c.height = size;
    const N = 54;
    const off = document.createElement("canvas");
    off.width = N;
    off.height = N;
    const o = off.getContext("2d", { willReadFrequently: true })!;
    const build = (img: HTMLImageElement | null) => {
      o.fillStyle = "#fff";
      o.fillRect(0, 0, N, N);
      if (img) {
        const s = img.width * 0.62;
        o.drawImage(img, (img.width - s) / 2, img.height * 0.06, s, s, 0, 0, N, N);
      } else {
        o.fillStyle = "#000";
        o.font = `700 ${N * 0.5}px sans-serif`;
        o.textAlign = "center";
        o.textBaseline = "middle";
        o.fillText("NS", N / 2, N / 2 + 2);
      }
      let px: Uint8ClampedArray;
      try {
        px = o.getImageData(0, 0, N, N).data;
      } catch {
        return build(null);
      }
      const cell = size / N;
      const out: { x: number; y: number; r: number }[] = [];
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
          const i = (y * N + x) * 4;
          const lum = (0.299 * px[i]! + 0.587 * px[i + 1]! + 0.114 * px[i + 2]!) / 255;
          let v = Math.max(0, Math.min(1, (1 - lum - 0.18) * 1.55));
          /* a soft oval around the face; the street behind falls away */
          const dx = (x - N / 2) / (N * 0.46);
          const dy = (y - N * 0.5) / (N * 0.56);
          const fade = Math.max(0, Math.min(1, (1 - Math.hypot(dx, dy)) * 3));
          v *= fade;
          if (v < 0.04) continue;
          out.push({ x: (x + 0.5) * cell, y: (y + 0.5) * cell, r: cell * 0.56 * Math.sqrt(v) });
        }
      }
      dots.current = out;
      paint(shown.current ? 1 : 0);
    };
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => build(img);
    img.onerror = () => build(null);
    img.src = src;
  }, [src, paint]);

  React.useEffect(() => {
    if (!active || shown.current) return;
    shown.current = true;
    if (still()) return paint(1);
    let raf = 0;
    const t0 = performance.now() + 380;
    const tick = (t: number) => {
      const k = Math.max(0, Math.min(1, (t - t0) / 900));
      paint(1 - Math.pow(1 - k, 3));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, paint]);

  return <canvas ref={ref} className="nb-halftone" role="img" aria-label="Portrait of Naman Sharma, printed as a halftone" />;
}

/* inside the front cover: who this belongs to */
function Who() {
  const { at } = React.useContext(Book);
  return (
    <div className="nb-inside">
      <Page side="l" kick="01" label="Who">
        <div className="nb-id">
          <div className="nb-photo">
            <Halftone src="https://avatars.githubusercontent.com/NamanSharma2112?s=240" active={at === AT.who} />
          </div>
          <dl className="nb-facts">
            <div>
              <dt>Projects</dt>
              <dd>{COUNTS.projects}</dd>
            </div>
            <div>
              <dt>Screens</dt>
              <dd>{COUNTS.screens}</dd>
            </div>
            <div>
              <dt>Essays</dt>
              <dd>{COUNTS.essays}</dd>
            </div>
          </dl>
        </div>
        <h2 className="nb-holder">Naman Sharma</h2>
        <p className="nb-holder-role">Design engineer. Builds for the web and cares how an interface feels.</p>
        <p className="nb-mrz">
          <span>P&lt;NS&lt;&lt;NAMAN&lt;&lt;SHARMA&lt;&lt;DESIGN&lt;ENGINEER&lt;&lt;&lt;&lt;&lt;&lt;&lt;</span>
          <span>
            NS2026&lt;&lt;{pad(COUNTS.projects)}P&lt;&lt;{pad(COUNTS.screens)}S&lt;&lt;{pad(COUNTS.essays)}E&lt;&lt;OPEN&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;26
          </span>
        </p>
      </Page>
    </div>
  );
}

/* eight projects, each a stamp; a stamp opens its pages */
function Stamped() {
  const { go } = React.useContext(Book);
  return (
    <Page side="r" className="nb-stamped">
      <h2 className="nb-big">{ENTRIES.length} projects, stamped</h2>
      <p className="nb-lede">One for every place the work has been. Press one to go there.</p>
      <ol className="nb-stamps">
        {ENTRIES.map((e, i) => (
          <li key={e.name} style={{ "--k": i, "--r": `${((i * 37) % 9) - 4}deg` } as React.CSSProperties}>
            <button type="button" onClick={() => go(AT.work + i)} aria-label={`Go to ${e.name}`}>
              <Stamp entry={e} className="nb-stamp" />
            </button>
          </li>
        ))}
      </ol>
      <DotWord word="NAMAN SHARMA" className="nb-dotword" />
      <div className="nb-tag" aria-hidden="true">
        <span className="nb-tag-hello">Hello</span>
        <span className="nb-tag-my">my name is</span>
        <span className="nb-tag-name">Naman</span>
        <span className="nb-tag-foot">Design engineer · class of 2026</span>
      </div>
    </Page>
  );
}

function MadeLeft() {
  return (
    <Page side="l" tone="pink" kick="02" label="What I made">
      <p className="nb-giant">{COUNTS.screens}</p>
      <p className="nb-giant-says">screens shipped.</p>
      <p className="nb-giant-foot">across {COUNTS.projects} projects and a site to keep them in</p>
    </Page>
  );
}

function MadeRight() {
  const { wall, setWall, go } = React.useContext(Book);
  const thumbs = ENTRIES.flatMap((e, i) => e.shots.map((s) => ({ ...s, entry: e, i })));
  return (
    <Page side="r" tone="pink" className="nb-made">
      <span className="nb-stitches" aria-hidden="true" />
      <div className="nb-tally">
        <span className="nb-tally-rule" />
        <p className="nb-tally-n">{COUNTS.projects}</p>
        <p className="nb-tally-w">projects</p>
        <p className="nb-tally-n nb-tally-n2">{COUNTS.essays}</p>
        <p className="nb-tally-w">essays</p>
      </div>
      <div className="nb-flap" data-open={wall || undefined}>
        <div className="nb-flap-face nb-flap-front">
          <p className="nb-wall-year">2026</p>
          <ul className="nb-wall">
            {thumbs.map((t, k) => (
              <li key={t.id} style={{ "--k": k, "--hue": t.entry.hue } as React.CSSProperties}>
                <button type="button" onClick={() => go(AT.work + t.i)} aria-label={`${t.entry.name}: ${t.title}`} tabIndex={wall ? 0 : -1}>
                  <img src={shot(t.id, true)} alt="" loading="lazy" decoding="async" />
                </button>
              </li>
            ))}
          </ul>
          <p className="nb-wall-foot">
            <span>One square, one screen</span>
            <button type="button" onClick={() => setWall(false)} tabIndex={wall ? 0 : -1}>
              Fold it back
            </button>
          </p>
        </div>
        <button type="button" className="nb-flap-face nb-flap-back" onClick={() => setWall(true)} aria-expanded={wall} aria-label="Open the wall of screens" tabIndex={wall ? -1 : 0}>
          <span className="nb-flap-title">The wall</span>
          <span className="nb-flap-says">Every square is a screen I shipped.</span>
          <span className="nb-flap-open">Open me →</span>
        </button>
      </div>
    </Page>
  );
}

function About({ entry }: { entry: Entry }) {
  return (
    <Page side="l" tone="hue" kick={pad(entry.n)} label="Project" style={{ "--hue": entry.hue } as React.CSSProperties}>
      <h2 className="nb-name">{entry.name}</h2>
      <ul className="nb-roles">
        {entry.role.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      <p className="nb-about">{entry.about}</p>
      {entry.href && (
        <a className="nb-visit" href={entry.href} target={entry.href.startsWith("/") ? undefined : "_blank"} rel="noreferrer">
          go see it →
        </a>
      )}
      <p className="nb-folio">{pad(entry.n * 2 + 3)}</p>
    </Page>
  );
}

function Pictured({ entry }: { entry: Entry }) {
  const [a, b] = entry.shots;
  return (
    <Page side="r" className="nb-pictured" style={{ "--hue": entry.hue } as React.CSSProperties}>
      {a && (
        <figure className="nb-print nb-print-a">
          <img src={shot(a.id)} alt={`${entry.name}: ${a.title}`} loading="lazy" decoding="async" />
          <figcaption>{a.title}</figcaption>
          <span className="nb-tape" aria-hidden="true" />
        </figure>
      )}
      {b && (
        <figure className="nb-print nb-print-b">
          <img src={shot(b.id, true)} alt={`${entry.name}: ${b.title}`} loading="lazy" decoding="async" />
          <figcaption>{b.title}</figcaption>
          <span className="nb-tape" aria-hidden="true" />
        </figure>
      )}
      <div className="nb-stamp-slot">
        <Stamp entry={entry} className="nb-stamp" />
        <span className="nb-ink" aria-hidden="true" />
      </div>
      <DotWord word="NAMAN SHARMA" className="nb-dotword" />
      <p className="nb-folio">{pad(entry.n * 2 + 4)}</p>
    </Page>
  );
}

const VISA = ["#cfe9dd", "#f6d0d2", "#dcd8f2", "#f3e7b5", "#d3e6f7", "#f7dcc6"];

function TookLeft() {
  return (
    <Page side="l" tone="yellow" kick="04" label="What it took">
      <p className="nb-giant nb-giant-s">{COUNTS.roles.length}</p>
      <p className="nb-giant-says">
        hats worn.
        <br />
        One person under them.
      </p>
      <div className="nb-scrap" aria-hidden="true">
        <span>&amp; a great many easing curves</span>
      </div>
      <p className="nb-took-foot">
        <b>{COUNTS.roles.reduce((n, [, k]) => n + k, 0)}</b>
        <span>times one of them was needed, across {COUNTS.projects} projects.</span>
      </p>
    </Page>
  );
}

function TookRight() {
  return (
    <Page side="r" className="nb-took">
      <h2 className="nb-serif-title">What each one asked of me</h2>
      <p className="nb-mono-sub">Visas, stamped by the work</p>
      <ul className="nb-visas">
        {COUNTS.roles.slice(0, 6).map(([role, n], i) => (
          <li key={role} style={{ "--visa": VISA[i % VISA.length], "--k": i, "--r": `${((i * 53) % 7) - 3}deg` } as React.CSSProperties}>
            <span className="nb-visa-top">Visa 2026</span>
            <span className="nb-visa-role">{role}</span>
            <span className="nb-visa-n">
              × {n} {n === 1 ? "project" : "projects"}
            </span>
          </li>
        ))}
      </ul>
      <p className="nb-took-note">Every project here needed more than one of them.</p>
      <div className="nb-shipped" aria-hidden="true">
        <span className="nb-shipped-top">Shipped</span>
        <span className="nb-shipped-n">{COUNTS.projects}</span>
        <span className="nb-shipped-bot">projects</span>
      </div>
      <DotWord word="NAMAN SHARMA" className="nb-dotword" />
    </Page>
  );
}

function Last() {
  const { go } = React.useContext(Book);
  return (
    <Page side="l" kick="05" label="For now">
      <h2 className="nb-serif-title nb-last-title">More pages soon.</h2>
      <p className="nb-about">Every project in here is on the work ring too, at full size, and the writing has a shelf of its own.</p>
      <div className="nb-links">
        <Link href="/work">See the work →</Link>
        <Link href="/blog">Read the writing →</Link>
        <button type="button" onClick={() => go(0)}>
          Close the notebook
        </button>
      </div>
      <p className="nb-sign">— N.</p>
    </Page>
  );
}

/* inside the back cover */
function Colophon() {
  return (
    <Page side="r" className="nb-colophon">
      <p className="nb-mono-sub">If found, please return to</p>
      <p className="nb-return">namansharma.com</p>
      <span className="nb-barcode" aria-hidden="true" />
      <p className="nb-colo">Set in Anton, Instrument Serif, Space Mono and a hand. Printed on the web, 2026. Every screen in here is real.</p>
    </Page>
  );
}
