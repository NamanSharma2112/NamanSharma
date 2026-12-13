"use client";

import * as React from "react";
import { COUNTS, ENTRIES, pad, shot, type Entry } from "./data";
import { Stamp } from "./Stamp";
import "./story.css";

/* ══ Story: the notebook as something told ══════════════════════════════
   A year in review, told a card at a time, the way the phone tells one:
   bars along the top fill as each card plays, a tap on the right goes on,
   a tap on the left goes back, and holding a finger down pauses it (the
   card gives a little under the press). It pauses itself when the tab is
   hidden, too. Each card's words come in one by one out of a blur; each
   project's stamp is pressed down, its screen wiped up from below. It
   ends on the notebook itself, with a horizon of colour coming up behind
   it, and stays there. */

type Slide = { key: string; ms: number; hue: number; node: React.ReactNode };

const HOLD = 180;

export function Story() {
  const slides = React.useMemo<Slide[]>(
    () => [
      { key: "pause", ms: 3200, hue: 220, node: <Pause /> },
      { key: "built", ms: 3600, hue: 30, node: <Built /> },
      { key: "count", ms: 4200, hue: 214, node: <Count /> },
      ...ENTRIES.map((e) => ({ key: e.name, ms: 5200, hue: e.hue, node: <Project entry={e} /> })),
      { key: "roles", ms: 5200, hue: 268, node: <Roles /> },
      { key: "end", ms: Infinity, hue: 200, node: <End /> },
    ],
    [],
  );
  const [at, setAt] = React.useState(0);
  const [held, setHeld] = React.useState(false);
  const [round, setRound] = React.useState(0);
  const fills = React.useRef<(HTMLSpanElement | null)[]>([]);
  const clock = React.useRef({ elapsed: 0, paused: false });

  const go = React.useCallback(
    (i: number) => {
      const j = Math.max(0, Math.min(slides.length - 1, i));
      clock.current.elapsed = 0;
      setAt(j);
    },
    [slides.length],
  );

  /* the clock: the bar for this card fills at constant speed, so linear */
  React.useEffect(() => {
    let raf = 0;
    let prev = performance.now();
    const tick = (t: number) => {
      const dt = t - prev;
      prev = t;
      const c = clock.current;
      if (!c.paused && !document.hidden) c.elapsed += dt;
      const ms = slides[at]!.ms;
      fills.current.forEach((f, i) => {
        if (!f) return;
        const v = i < at ? 1 : i > at ? 0 : Number.isFinite(ms) ? Math.min(1, c.elapsed / ms) : 1;
        f.style.transform = `scaleX(${v.toFixed(4)})`;
      });
      if (Number.isFinite(ms) && c.elapsed >= ms) {
        go(at + 1);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [at, slides, go]);

  /* tap to step, hold to pause */
  const press = React.useRef({ t: 0, timer: 0, id: -1 });
  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("a, button") || press.current.id >= 0) return;
    press.current.id = e.pointerId;
    press.current.t = e.timeStamp;
    press.current.timer = window.setTimeout(() => {
      clock.current.paused = true;
      setHeld(true);
    }, HOLD);
  };
  const onUp = (e: React.PointerEvent) => {
    if (press.current.id !== e.pointerId) return;
    press.current.id = -1;
    clearTimeout(press.current.timer);
    if (clock.current.paused && held) {
      clock.current.paused = false;
      setHeld(false);
      return;
    }
    if (e.timeStamp - press.current.t < HOLD + 40) {
      const r = e.currentTarget.getBoundingClientRect();
      go((e.clientX - r.left) / r.width < 0.3 ? at - 1 : at + 1);
    }
  };
  React.useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === " " && !(e.target as HTMLElement).closest("input, textarea, button, a")) {
        e.preventDefault();
        clock.current.paused = !clock.current.paused;
        setHeld(clock.current.paused);
      }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);

  const s = slides[at]!;
  return (
    <div className="st">
      <div
        className="st-card"
        data-held={held || undefined}
        onPointerDown={onDown}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onContextMenu={(e) => e.preventDefault()}
        style={{ "--hue": s.hue } as React.CSSProperties}
      >
        <div className="st-bars" aria-hidden="true">
          {slides.map((x, i) => (
            <span key={x.key} className="st-bar">
              <span
                ref={(el) => {
                  fills.current[i] = el;
                }}
                className="st-fill"
              />
            </span>
          ))}
        </div>
        <p className="st-by">
          <span className="st-dot" aria-hidden="true" />
          Naman Sharma · Builder Notebook
          {held && <span className="st-paused">paused</span>}
        </p>
        {/* a key per card, so each one plays from its start */}
        <section key={`${s.key}-${round}`} className="st-slide" aria-live="polite">
          <div className="st-glow" aria-hidden="true" />
          {s.key === "end" ? <End onReplay={() => (setRound((r) => r + 1), go(0))} /> : s.node}
        </section>
      </div>
      <p className="st-help">Tap the right side to go on, the left to go back · hold to pause</p>
    </div>
  );
}

/* words that arrive one at a time, out of a blur */
function Words({ text, from = 0, step = 90, className }: { text: string; from?: number; step?: number; className?: string }) {
  return (
    <span className={className}>
      {text.split(" ").map((w, i) => (
        <React.Fragment key={i}>
          {i > 0 && " "}
          <span className="st-word" style={{ animationDelay: `${from + i * step}ms` }}>
            {w}
          </span>
        </React.Fragment>
      ))}
    </span>
  );
}

function Pause() {
  return (
    <div className="st-center">
      <p className="st-say">
        <Words text="Quick pause" step={420} />
      </p>
      <p className="st-pill st-pop" style={{ animationDelay: "1100ms" }}>
        on your scroll.
      </p>
      <p className="st-say st-quiet">
        <Words text="this is everything I made" from={1900} step={110} />
      </p>
    </div>
  );
}

function Built() {
  const words: [string, number, number, string?][] = [
    ["I", 22, 30],
    ["built", 64, 26, "st-accent"],
    ["all", 72, 50],
    ["this", 30, 58],
    ["year?", 46, 74],
  ];
  return (
    <div className="st-scatter">
      {words.map(([w, x, y, c], i) => (
        <span key={w} className={`st-big st-word ${c ?? ""}`} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 380}ms` }}>
          {w}
        </span>
      ))}
    </div>
  );
}

function Count() {
  const n = React.useRef<HTMLSpanElement>(null);
  React.useEffect(() => {
    const el = n.current!;
    const to = COUNTS.projects;
    const t0 = performance.now() + 250;
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.max(0, Math.min(1, (t - t0) / 1100));
      const e = 1 - Math.pow(1 - k, 3);
      el.textContent = String(Math.round(e * to));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className="st-center">
      <p className="st-kicker st-word">This year</p>
      <p className="st-huge st-word" style={{ animationDelay: "120ms" }}>
        <span ref={n}>0</span>
      </p>
      <p className="st-say st-word" style={{ animationDelay: "300ms" }}>
        things I made
      </p>
      <p className="st-sub st-word" style={{ animationDelay: "1500ms" }}>
        {COUNTS.screens} screens · {COUNTS.essays} essays · every one in here
      </p>
    </div>
  );
}

function Project({ entry }: { entry: Entry }) {
  const a = entry.shots[0]!;
  return (
    <div className="st-project">
      <p className="st-kicker st-word">
        N°{pad(entry.n)} of {pad(ENTRIES.length)}
      </p>
      <div className="st-every">
        <span className="st-word" style={{ animationDelay: "80ms" }}>
          every
        </span>
        <Stamp entry={entry} className="st-stamp" />
        <span className="st-word" style={{ animationDelay: "640ms" }}>
          build.
        </span>
      </div>
      <h2 className="st-name">
        <Words text={entry.name} from={900} step={110} />
      </h2>
      <p className="st-line st-word" style={{ animationDelay: "1300ms" }}>
        {entry.line}
      </p>
      <p className="st-roles st-word" style={{ animationDelay: "1500ms" }}>
        {entry.role.join(" · ")}
      </p>
      <figure className="st-shot">
        <img src={shot(a.id)} alt={`${entry.name}: ${a.title}`} />
      </figure>
    </div>
  );
}

function Roles() {
  const max = COUNTS.roles[0]![1];
  return (
    <div className="st-center st-left">
      <p className="st-kicker st-word">What I did on them</p>
      <ul className="st-rolelist">
        {COUNTS.roles.map(([r, n], i) => (
          <li key={r}>
            <span className="st-word" style={{ animationDelay: `${200 + i * 90}ms` }}>
              {r}
            </span>
            <span className="st-track">
              <span className="st-grow" style={{ transform: `scaleX(${n / max})`, animationDelay: `${320 + i * 90}ms` }} />
            </span>
            <span className="st-n st-word" style={{ animationDelay: `${520 + i * 90}ms` }}>
              {n}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function End({ onReplay }: { onReplay?: () => void }) {
  return (
    <div className="st-end">
      <p className="st-sub st-word">If you lost count…</p>
      <p className="st-say st-word" style={{ animationDelay: "500ms" }}>
        I kept it.
      </p>
      <div className="st-book-wrap st-pop" style={{ animationDelay: "900ms" }}>
        <div className="st-book">
          <Stamp entry={ENTRIES[3]!} className="st-peek st-peek-a" />
          <Stamp entry={ENTRIES[0]!} className="st-peek st-peek-b" />
          <div className="st-cover">
            <span>Naman Sharma</span>
            <strong>
              Builder
              <br />
              Notebook
            </strong>
            <em>2026</em>
          </div>
        </div>
      </div>
      <div className="st-actions st-word" style={{ animationDelay: "1500ms" }}>
        <a className="st-btn st-btn-ink" href="/work">
          See the work
        </a>
        <button type="button" className="st-btn" onClick={onReplay}>
          Watch again
        </button>
      </div>
      <div className="st-horizon" aria-hidden="true">
        <span className="st-arc st-arc-glow" />
        <span className="st-arc" />
      </div>
    </div>
  );
}
