"use client";

/* DitherBook, ported from amicro (github.com/Subhan-code/Amicro--Micro-transitions-,
   src/components/dither-charts/DitherBook.tsx, MIT). Its CLI does not ship
   this component, so it is carried over by hand and reworked for this
   site: typed props, local pictures, no settings panel or remote paper
   texture, a "spread" layout where one screenshot runs across both pages,
   a riffle that waits until the book is seen, autoplay that pauses under
   the pointer, and reduced motion honoured. */

import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import "./dither-book.css";

export type BookPage = { src: string; title: string };

type Turn = { from: number; to: number; dir: 1 | -1; fast: boolean };

const mod = (i: number, n: number) => ((i % n) + n) % n;
const TURN = { duration: 0.5, ease: [0.33, 1, 0.68, 1] as const };
const RIFFLE = { duration: 0.14, ease: "linear" as const };

function Chevron({ dir }: { dir: 1 | -1 }) {
  return (
    <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={dir === 1 ? "m9 6 6 6-6 6" : "m15 6-6 6 6 6"} />
    </svg>
  );
}

/* One side of a sheet. In "pages" a picture fills each page; in "spread"
   one picture runs across both, so the left page shows its left half and
   the right page its right half, with the gutter running down the middle. */
function Face({ page, side, spread }: { page: BookPage; side: "left" | "right"; spread: boolean }) {
  return (
    <div className={`db-face db-face-${side}`} data-spread={spread ? "" : undefined}>
      <div className="db-pic">
        <img src={page.src} alt="" draggable={false} decoding="async" className={spread ? `db-img db-img-half db-img-${side}` : "db-img"} />
      </div>
      <div className={`db-crease db-crease-${side}`} />
    </div>
  );
}

export function DitherBook({
  pages,
  layout = "pages",
  live = true,
  riffle = 0,
  auto = 0,
  tilt = true,
  paper = "#141414",
  pad = 8,
  radius = 4,
  aspect = "16 / 10",
  label = "Picture book",
  onTurn,
  className,
}: {
  pages: BookPage[];
  /* "pages": a picture per page. "spread": a picture per spread. */
  layout?: "pages" | "spread";
  /* whether the book can be seen; the riffle and autoplay wait for it */
  live?: boolean;
  /* how many sheets to riffle through, fast, the first time it is seen */
  riffle?: number;
  /* ms between turns while seen and not under the pointer; 0 is off */
  auto?: number;
  tilt?: boolean;
  paper?: string;
  pad?: number;
  radius?: number;
  aspect?: string;
  label?: string;
  onTurn?: (index: number) => void;
  className?: string;
}) {
  const n = pages.length;
  const spread = layout === "spread";
  const still = useReducedMotion();
  const [at, setAt] = React.useState(0);
  const [turn, setTurn] = React.useState<Turn | null>(null);
  const [held, setHeld] = React.useState(false);
  const atRef = React.useRef(0);
  const turning = React.useRef(false);
  const riffleLeft = React.useRef(0);
  const riffled = React.useRef(false);
  const timer = React.useRef(0);
  const onTurnRef = React.useRef(onTurn);
  React.useEffect(() => {
    onTurnRef.current = onTurn;
  });

  const go = React.useCallback(
    (dir: 1 | -1, fast = false) => {
      if (turning.current) return;
      const from = atRef.current;
      const to = from + dir;
      atRef.current = to;
      setAt(to);
      onTurnRef.current?.(mod(to, n));
      if (still) return;
      turning.current = true;
      setTurn({ from, to, dir, fast });
    },
    [n, still],
  );

  const done = () => {
    turning.current = false;
    setTurn(null);
    if (riffleLeft.current > 0) {
      timer.current = window.setTimeout(() => {
        riffleLeft.current--;
        go(1, true);
      }, 30);
    }
  };

  /* Riffle once, the first time the book is seen. */
  React.useEffect(() => {
    if (!live || still || riffle <= 0 || riffled.current) return;
    timer.current = window.setTimeout(() => {
      riffled.current = true;
      riffleLeft.current = riffle - 1;
      go(1, true);
    }, 360);
    return () => window.clearTimeout(timer.current);
  }, [live, still, riffle, go]);

  /* Turn by itself while seen, never while somebody is looking closely. */
  React.useEffect(() => {
    if (!live || still || !auto || held) return;
    const id = window.setInterval(() => !document.hidden && riffleLeft.current === 0 && go(1), auto);
    return () => window.clearInterval(id);
  }, [live, still, auto, held, go]);

  /* Every picture asked for up front, so no page turns onto a blank. */
  React.useEffect(() => {
    pages.forEach((p) => {
      const img = new Image();
      img.src = p.src;
    });
  }, [pages]);

  React.useEffect(() => () => window.clearTimeout(timer.current), []);

  /* Which picture each surface shows. A sheet's right side belongs to
     spread k and its left side to spread k + 1; in "pages" spread k is
     page k - 1 on the left and page k on the right. */
  const leftOf = (k: number) => pages[mod(spread ? k : k - 1, n)];
  const rightOf = (k: number) => pages[mod(k, n)];

  const fwd = turn?.dir !== -1;
  const baseLeft = turn ? leftOf(fwd ? turn.from : turn.to) : leftOf(at);
  const baseRight = turn ? rightOf(fwd ? turn.to : turn.from) : rightOf(at);
  const motionT = turn?.fast ? RIFFLE : TURN;

  return (
    <div
      className={`db${className ? ` ${className}` : ""}`}
      role="group"
      aria-roledescription="book"
      aria-label={`${label}: ${rightOf(at).title}`}
      style={{ "--db-paper": paper, "--db-pad": `${pad}px`, "--db-radius": `${radius}px`, aspectRatio: aspect } as React.CSSProperties}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div className="db-body" data-tilt={tilt ? "" : undefined}>
        <button type="button" className="db-page db-page-left" aria-label="Previous page" onClick={() => go(-1)}>
          <Face page={baseLeft} side="left" spread={spread} />
          <span className="db-hint db-hint-left">
            <Chevron dir={-1} />
          </span>
        </button>
        <button type="button" className="db-page db-page-right" aria-label="Next page" onClick={() => go(1)}>
          <Face page={baseRight} side="right" spread={spread} />
          <span className="db-hint db-hint-right">
            <Chevron dir={1} />
          </span>
        </button>

        {turn && (
          <motion.div
            className="db-leaf"
            initial={{ rotateY: fwd ? 0 : -180 }}
            animate={{ rotateY: fwd ? -180 : 0 }}
            transition={motionT}
            onAnimationComplete={done}
            aria-hidden="true"
          >
            <div className="db-leaf-side db-leaf-front">
              <Face page={rightOf(fwd ? turn.from : turn.to)} side="right" spread={spread} />
              <motion.div className="db-shade db-shade-front" initial={{ opacity: fwd ? 0 : 0.4 }} animate={{ opacity: fwd ? 0.4 : 0 }} transition={motionT} />
            </div>
            <div className="db-leaf-side db-leaf-back">
              <Face page={leftOf(fwd ? turn.to : turn.from)} side="left" spread={spread} />
              <motion.div className="db-shade db-shade-back" initial={{ opacity: fwd ? 0.4 : 0 }} animate={{ opacity: fwd ? 0 : 0.4 }} transition={motionT} />
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
