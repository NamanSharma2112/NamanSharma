"use client";

import * as React from "react";
import { COUNTS, ENTRIES, shot, type Entry } from "./data";
import { Stamp } from "./Stamp";
import { hand } from "./fonts";
import "./stickers.css";

/* ══ Sticker book: the notebook as a desk to play on ════════════════════
   One open spiral notebook, its page covered in stickers: a stamp for
   each project, a few counts, a name tag. Every sticker can be picked up,
   dragged and thrown — it leaves the hand with the speed it was moving,
   slides to a stop, and is pulled back softly if it is thrown off the
   page. Tap a stamp to read about the project; the card grows out of the
   stamp you tapped. Tidy lines them up; scatter throws them back.

   Positions live in refs and are written straight to each sticker's
   transform, so a drag never re-renders React. */

type Kind = { t: "stamp"; entry: Entry } | { t: "count"; big: string; small: string; hue: number } | { t: "tag" } | { t: "label"; text: string; hue: number };

const STICKERS: Kind[] = [
  { t: "tag" },
  ...ENTRIES.map((entry) => ({ t: "stamp" as const, entry })),
  { t: "count", big: String(COUNTS.projects), small: "projects", hue: 214 },
  { t: "count", big: String(COUNTS.screens), small: "screens", hue: 322 },
  { t: "count", big: String(COUNTS.essays), small: "essays", hue: 36 },
  { t: "label", text: "design engineer", hue: 162 },
];

/* where each lands first, as a fraction of the page, and its lean */
const START: [number, number, number][] = [
  [0.06, 0.3, -6],
  [0.27, 0.16, 7],
  [0.43, 0.26, -9],
  [0.6, 0.12, 5],
  [0.77, 0.24, -4],
  [0.19, 0.55, -3],
  [0.37, 0.62, 10],
  [0.55, 0.52, -7],
  [0.72, 0.6, 4],
  [0.88, 0.08, 12],
  [0.9, 0.48, -10],
  [0.05, 0.75, 8],
  [0.84, 0.82, -5],
];

type Body = { x: number; y: number; r: number; vx: number; vy: number; vr: number; w: number; h: number; lean: number; aim: { x: number; y: number; r: number; at: number } | null };

export function Stickers() {
  const board = React.useRef<HTMLDivElement>(null);
  const els = React.useRef<(HTMLDivElement | null)[]>([]);
  const bodies = React.useRef<Body[]>([]);
  const wake = React.useRef<() => void>(() => {});
  const [open, setOpen] = React.useState<{ i: number; from: DOMRect } | null>(null);
  const [closing, setClosing] = React.useState(false);

  /* ── the physics: one loop, awake only while something moves ───────── */
  React.useLayoutEffect(() => {
    const b = board.current!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const W = () => b.clientWidth;
    const H = () => b.clientHeight;
    const TOP = 56; /* the spiral */
    bodies.current = STICKERS.map((_, i) => {
      const el = els.current[i]!;
      const [fx, fy, lean] = START[i]!;
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      return { x: fx * (W() - w), y: TOP + fy * (H() - TOP - h), r: lean, vx: 0, vy: 0, vr: 0, w, h, lean, aim: null };
    });
    const draw = (i: number) => {
      const s = bodies.current[i]!;
      els.current[i]!.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) rotate(${s.r.toFixed(2)}deg)`;
    };
    bodies.current.forEach((_, i) => draw(i));

    let raf = 0;
    let prev = 0;
    let held = -1;
    const tick = (t: number) => {
      const dt = Math.min(1 / 30, (t - prev) / 1000 || 1 / 60);
      prev = t;
      let busy = false;
      bodies.current.forEach((s, i) => {
        if (i === held) return;
        let ax = 0;
        let ay = 0;
        if (s.aim && t >= s.aim.at) {
          /* pulled to a place: a spring, just short of bouncing */
          ax = 190 * (s.aim.x - s.x) - 24 * s.vx;
          ay = 190 * (s.aim.y - s.y) - 24 * s.vy;
          s.vr += (190 * (s.aim.r - s.r) - 22 * s.vr) * dt;
        } else if (!s.aim) {
          /* sliding on paper: friction; off the page, a soft pull back */
          const f = Math.exp(-5 * dt);
          s.vx *= f;
          s.vy *= f;
          const minX = 0;
          const maxX = W() - s.w;
          const minY = TOP;
          const maxY = H() - s.h;
          if (s.x < minX) ax += 260 * (minX - s.x) - 20 * s.vx;
          if (s.x > maxX) ax += 260 * (maxX - s.x) - 20 * s.vx;
          if (s.y < minY) ay += 260 * (minY - s.y) - 20 * s.vy;
          if (s.y > maxY) ay += 260 * (maxY - s.y) - 20 * s.vy;
          /* it settles back to its own lean */
          s.vr += (90 * (s.lean - s.r) - 14 * s.vr) * dt;
        }
        s.vx += ax * dt;
        s.vy += ay * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.r += s.vr * dt;
        if (s.aim && t >= s.aim.at && Math.hypot(s.aim.x - s.x, s.aim.y - s.y) < 0.4 && Math.hypot(s.vx, s.vy) < 4) {
          s.x = s.aim.x;
          s.y = s.aim.y;
          s.lean = s.aim.r;
          s.aim = null;
        }
        const moving = Math.hypot(s.vx, s.vy) > 2 || Math.abs(s.vr) > 0.5 || Math.abs(s.lean - s.r) > 0.05 || !!s.aim;
        const out = s.x < -0.5 || s.y < TOP - 0.5 || s.x > W() - s.w + 0.5 || s.y > H() - s.h + 0.5;
        if (moving || out) busy = true;
        draw(i);
      });
      raf = busy || held >= 0 ? requestAnimationFrame(tick) : 0;
    };
    wake.current = () => {
      if (!raf) {
        prev = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };

    /* ── picking up, dragging, throwing ──────────────────────────────── */
    let z = 20;
    let grab = { dx: 0, dy: 0, x0: 0, y0: 0, t0: 0, moved: 0 };
    let trail: { x: number; y: number; t: number }[] = [];
    const down = (e: PointerEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>(".sk-sticker");
      if (!el || held >= 0 || e.button > 0) return; /* one hand at a time */
      const i = els.current.indexOf(el as HTMLDivElement);
      if (i < 0) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      held = i;
      const s = bodies.current[i]!;
      s.aim = null;
      s.vx = s.vy = 0;
      const p = b.getBoundingClientRect();
      grab = { dx: e.clientX - p.left - s.x, dy: e.clientY - p.top - s.y, x0: e.clientX, y0: e.clientY, t0: e.timeStamp, moved: 0 };
      trail = [{ x: e.clientX, y: e.clientY, t: e.timeStamp }];
      el.style.zIndex = String(++z);
      el.dataset.lift = "";
      wake.current();
    };
    const move = (e: PointerEvent) => {
      if (held < 0) return;
      const s = bodies.current[held]!;
      const p = b.getBoundingClientRect();
      let x = e.clientX - p.left - grab.dx;
      let y = e.clientY - p.top - grab.dy;
      /* past the page's edge it follows less and less */
      const rub = (v: number, lo: number, hi: number) => (v < lo ? lo - Math.sqrt(lo - v) * 4 : v > hi ? hi + Math.sqrt(v - hi) * 4 : v);
      x = rub(x, 0, W() - s.w);
      y = rub(y, TOP, H() - s.h);
      grab.moved = Math.max(grab.moved, Math.hypot(e.clientX - grab.x0, e.clientY - grab.y0));
      trail.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
      while (trail.length > 2 && e.timeStamp - trail[0]!.t > 90) trail.shift();
      const f = trail[0]!;
      const span = Math.max(8, e.timeStamp - f.t) / 1000;
      const vx = (e.clientX - f.x) / span;
      /* held, it swings with the hand */
      s.r += ((s.lean + Math.max(-14, Math.min(14, vx * 0.012))) - s.r) * 0.25;
      s.x = x;
      s.y = y;
      draw(held);
    };
    const up = (e: PointerEvent) => {
      if (held < 0) return;
      const i = held;
      const s = bodies.current[i]!;
      const el = els.current[i]!;
      delete el.dataset.lift;
      held = -1;
      if (grab.moved < 5 && e.timeStamp - grab.t0 < 400) {
        const k = STICKERS[i]!;
        if (k.t === "stamp") setOpen({ i, from: el.getBoundingClientRect() });
        else s.vr += 220 * (Math.random() > 0.5 ? 1 : -1); /* a flick: it wobbles */
      } else if (!still) {
        const f = trail[0]!;
        const span = Math.max(16, e.timeStamp - f.t) / 1000;
        s.vx = Math.max(-3200, Math.min(3200, (e.clientX - f.x) / span));
        s.vy = Math.max(-3200, Math.min(3200, (e.clientY - f.y) / span));
        s.lean = s.r;
      }
      wake.current();
    };
    b.addEventListener("pointerdown", down);
    b.addEventListener("pointermove", move);
    b.addEventListener("pointerup", up);
    b.addEventListener("pointercancel", up);
    const ro = new ResizeObserver(() => wake.current());
    ro.observe(b);
    return () => {
      cancelAnimationFrame(raf);
      b.removeEventListener("pointerdown", down);
      b.removeEventListener("pointermove", move);
      b.removeEventListener("pointerup", up);
      b.removeEventListener("pointercancel", up);
      ro.disconnect();
    };
  }, []);

  /* everything to a place, one after another */
  const arrange = (tidy: boolean) => {
    const b = board.current!;
    const W = b.clientWidth;
    const H = b.clientHeight;
    const now = performance.now();
    const cols = W < 640 ? 3 : 5;
    const order = bodies.current.map((_, i) => i);
    let row = 0;
    let col = 0;
    let rowH = 0;
    /* below the title */
    let y = W < 640 ? 118 : 132;
    order.forEach((i, k) => {
      const s = bodies.current[i]!;
      if (tidy) {
        const cw = (W - 48) / cols;
        if (col === cols) {
          col = 0;
          row++;
          y += rowH + 18;
          rowH = 0;
        }
        rowH = Math.max(rowH, s.h);
        s.aim = { x: 24 + col * cw + (cw - s.w) / 2, y: Math.min(H - s.h - 8, y), r: k % 2 ? 1.5 : -1.5, at: now + k * 35 };
        col++;
      } else {
        s.aim = { x: Math.random() * (W - s.w), y: 60 + Math.random() * (H - 60 - s.h), r: (Math.random() - 0.5) * 24, at: now + k * 25 };
      }
    });
    wake.current();
  };

  const close = React.useCallback(() => {
    setClosing(true);
    window.setTimeout(() => {
      setOpen(null);
      setClosing(false);
    }, 150);
  }, []);
  React.useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [open, close]);

  return (
    <div className={`sk ${hand.variable}`}>
      <div ref={board} className="sk-board">
        <div className="sk-spiral" aria-hidden="true" />
        <p className="sk-title">
          Naman&rsquo;s sticker book
          <span>everything I made this year, stuck in</span>
        </p>
        <p className="sk-hint" aria-hidden="true">
          drag them, throw them — tap a stamp to read it
        </p>
        {STICKERS.map((k, i) => (
          <div
            key={i}
            ref={(el) => {
              els.current[i] = el;
            }}
            className="sk-sticker"
            data-kind={k.t}
            style={{ "--i": i } as React.CSSProperties}
            role={k.t === "stamp" ? "button" : undefined}
            tabIndex={k.t === "stamp" ? 0 : undefined}
            aria-label={k.t === "stamp" ? `${k.entry.name} — open` : undefined}
            onKeyDown={(e) => {
              if (k.t === "stamp" && (e.key === "Enter" || e.key === " ")) {
                e.preventDefault();
                setOpen({ i, from: e.currentTarget.getBoundingClientRect() });
              }
            }}
          >
            <div className="sk-inner">
              <StickerFace k={k} />
            </div>
          </div>
        ))}
        {open && <Card entry={(STICKERS[open.i] as { entry: Entry }).entry} from={open.from} board={board} closing={closing} onClose={close} />}
      </div>
      <div className="sk-tools">
        <button type="button" className="sk-btn" onClick={() => arrange(true)}>
          Tidy up
        </button>
        <button type="button" className="sk-btn" onClick={() => arrange(false)}>
          Scatter
        </button>
      </div>
    </div>
  );
}

function StickerFace({ k }: { k: Kind }) {
  switch (k.t) {
    case "stamp":
      return <Stamp entry={k.entry} className="sk-stamp" />;
    case "count":
      return (
        <span className="sk-count" style={{ "--hue": k.hue } as React.CSSProperties}>
          <strong>{k.big}</strong>
          <span>{k.small}</span>
        </span>
      );
    case "label":
      return (
        <span className="sk-label" style={{ "--hue": k.hue } as React.CSSProperties}>
          {k.text}
        </span>
      );
    case "tag":
      return (
        <span className="sk-tag">
          <span className="sk-tag-top">
            <strong>Hello</strong>my name is
          </span>
          <span className="sk-tag-name">Naman</span>
        </span>
      );
  }
}

/* the card about a project: it grows out of the stamp that was tapped */
function Card({ entry, from, board, closing, onClose }: { entry: Entry; from: DOMRect; board: React.RefObject<HTMLDivElement | null>; closing: boolean; onClose: () => void }) {
  const card = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const c = card.current!;
    const r = c.getBoundingClientRect();
    /* the card's own box, before its entrance scale, from its offset */
    const w = c.offsetWidth;
    const h = c.offsetHeight;
    const left = r.left + r.width / 2 - w / 2;
    const top = r.top + r.height / 2 - h / 2;
    c.style.transformOrigin = `${from.left + from.width / 2 - left}px ${from.top + from.height / 2 - top}px`;
  }, [from]);
  React.useEffect(() => {
    card.current?.focus({ preventScroll: true });
  }, []);
  void board;
  const [a, b] = entry.shots;
  return (
    <div className="sk-veil" data-closing={closing || undefined} onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={card} className="sk-card" tabIndex={-1} role="dialog" aria-modal="true" aria-label={entry.name} style={{ "--hue": entry.hue } as React.CSSProperties}>
        <div className="sk-card-shots">
          {a && <img src={shot(a.id)} alt={`${entry.name}: ${a.title}`} />}
          {b && <img src={shot(b.id, true)} alt={`${entry.name}: ${b.title}`} className="sk-card-second" />}
        </div>
        <div className="sk-card-body">
          <Stamp entry={entry} className="sk-card-stamp" />
          <p className="sk-card-kicker">
            {entry.role.join(" · ")} · {entry.shots.length} screens
          </p>
          <h3>{entry.name}</h3>
          <p className="sk-card-about">{entry.about}</p>
          <div className="sk-card-row">
            {entry.href && (
              <a className="sk-btn sk-btn-ink" href={entry.href} target={entry.href.startsWith("/") ? undefined : "_blank"} rel="noreferrer">
                Visit {entry.name} ↗
              </a>
            )}
            <button type="button" className="sk-btn sk-card-close" onClick={onClose}>
              Stick it back
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
