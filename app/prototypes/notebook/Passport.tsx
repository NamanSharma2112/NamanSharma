"use client";

import * as React from "react";
import Link from "next/link";
import { COUNTS, ENTRIES, pad, shot, type Entry } from "./data";
import { Stamp } from "./Stamp";
import { hand } from "./fonts";
import "./passport.css";

/* ══ Passport: the notebook as an object ════════════════════════════════
   A closed booklet on the desk. It leans toward the pointer on a spring.
   Open it and the cover swings round its spine; each further page turns
   the same way, and as a project's page lands its stamp is pressed onto
   it. From the contents page a project is one click away: the leaves in
   between turn one after another, like riffling through to it.

   Leaves, each a right page on its front and a left page on its back:
     cover               / contents
     the year in pages   / project 1, about
     project 1, pictured / project 2, about
     …
     project 8, pictured / the last page */

const FLIP = 720;
const RIFFLE = 70;

export function Passport() {
  const N = ENTRIES.length + 2;
  const [turned, setTurned] = React.useState(0);
  const [moving, setMoving] = React.useState<{ from: number; to: number } | null>(null);
  const timer = React.useRef(0);

  const go = React.useCallback(
    (to: number) => {
      const t = Math.max(0, Math.min(N, to));
      setTurned((from) => {
        if (from === t) return from;
        setMoving({ from, to: t });
        clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setMoving(null), FLIP + Math.abs(t - from) * RIFFLE + 60);
        return t;
      });
    },
    [N],
  );
  React.useEffect(() => () => clearTimeout(timer.current), []);

  /* the book leans toward the pointer, on a spring — decoration, so only
     for a fine pointer and never with reduced motion */
  const tilt = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const el = tilt.current;
    if (!el || !matchMedia("(hover: hover) and (pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const aim = { x: 0, y: 0 };
    const s = { x: 0, y: 0, vx: 0, vy: 0 };
    let raf = 0;
    let prev = performance.now();
    const move = (e: PointerEvent) => {
      aim.x = (e.clientX / innerWidth - 0.5) * 2;
      aim.y = (e.clientY / innerHeight - 0.5) * 2;
    };
    const tick = (t: number) => {
      const dt = Math.min(0.032, (t - prev) / 1000);
      prev = t;
      s.vx += (120 * (aim.x - s.x) - 16 * s.vx) * dt;
      s.vy += (120 * (aim.y - s.y) - 16 * s.vy) * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      el.style.transform = `rotateX(${(-s.y * 5).toFixed(2)}deg) rotateY(${(s.x * 7).toFixed(2)}deg)`;
      raf = requestAnimationFrame(tick);
    };
    addEventListener("pointermove", move);
    raf = requestAnimationFrame(tick);
    return () => {
      removeEventListener("pointermove", move);
      cancelAnimationFrame(raf);
    };
  }, []);

  const leaves: { key: string; front: React.ReactNode; back: React.ReactNode }[] = [
    { key: "cover", front: <Cover />, back: <Contents go={go} /> },
    { key: "year", front: <Year />, back: <About entry={ENTRIES[0]!} /> },
    ...ENTRIES.map((e, i) => ({
      key: e.name,
      front: <Pictured entry={e} />,
      back: i < ENTRIES.length - 1 ? <About entry={ENTRIES[i + 1]!} /> : <Last go={go} />,
    })),
  ];

  const state = turned === 0 ? "closed" : turned === N ? "end" : "open";
  const label =
    turned === 0 ? "Closed" : turned === 1 ? "Contents" : turned === N ? "The last page" : ENTRIES[turned - 2]!.name;

  return (
    <div className={`pp ${hand.variable}`} data-state={state}>
      <div className="pp-desk">
        <div ref={tilt} className="pp-tilt">
          <div className="pp-book">
            <div className="pp-edge pp-edge-l" aria-hidden="true" />
            <div className="pp-edge pp-edge-r" aria-hidden="true" />
            {leaves.map((leaf, i) => {
              const isTurned = i < turned;
              /* at rest the unturned stack top-down on the right and the
                 turned on the left; a turning leaf rides over both */
              let z = isTurned ? i + 1 : N - i;
              let delay = 0;
              if (moving) {
                const lo = Math.min(moving.from, moving.to);
                const hi = Math.max(moving.from, moving.to);
                if (i >= lo && i < hi) {
                  const k = moving.to > moving.from ? i - lo : hi - 1 - i;
                  z = N + 2 + k;
                  delay = k * RIFFLE;
                }
              }
              return (
                <div
                  key={leaf.key}
                  className="pp-leaf"
                  data-turned={isTurned || undefined}
                  data-shown={i === turned || undefined}
                  data-cover={i === 0 || undefined}
                  style={{ zIndex: z, transitionDelay: `${delay}ms` }}
                  onClick={(e) => {
                    if ((e.target as HTMLElement).closest("a, button")) return;
                    go(isTurned ? i : i + 1);
                  }}
                >
                  <div className="pp-face pp-front">{leaf.front}</div>
                  <div className="pp-face pp-back">{leaf.back}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="pp-bar">
        <button type="button" className="pp-btn" onClick={() => go(turned - 1)} disabled={turned === 0} aria-label="Previous page">
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path d="M10 3 5 8l5 5" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <span className="pp-where" aria-live="polite">
          {label}
        </span>
        {turned === 0 ? (
          <button type="button" className="pp-btn pp-wide" onClick={() => go(1)}>
            Open it
          </button>
        ) : turned === N ? (
          <button type="button" className="pp-btn pp-wide" onClick={() => go(0)}>
            Close it
          </button>
        ) : (
          <button type="button" className="pp-btn" onClick={() => go(turned + 1)} aria-label="Next page">
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <path d="m6 3 5 5-5 5" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}

/* ── the pages ────────────────────────────────────────────────────────── */

function Cover() {
  return (
    <div className="pp-cover">
      <span className="pp-strap" aria-hidden="true" />
      <p className="pp-cover-top">
        <span>Naman Sharma</span>
        <span>Vol. 01</span>
      </p>
      <h2 className="pp-cover-title">
        Builder
        <br />
        Notebook
      </h2>
      <DotMark />
      <p className="pp-cover-foot">Everything I made, kept</p>
    </div>
  );
}

/* the cover's mark: an N set in dots, debossed */
function DotMark() {
  const on = (x: number, y: number) => x === 0 || x === 6 || x === y;
  return (
    <svg className="pp-mark" viewBox="0 0 70 70" aria-hidden="true">
      {Array.from({ length: 7 }, (_, y) =>
        Array.from({ length: 7 }, (_, x) => <circle key={`${x}-${y}`} cx={5 + x * 10} cy={5 + y * 10} r={on(x, y) ? 3.6 : 1.4} opacity={on(x, y) ? 1 : 0.35} />),
      )}
    </svg>
  );
}

function Contents({ go }: { go: (to: number) => void }) {
  return (
    <div className="pp-paper pp-lined">
      <p className="pp-kicker">This notebook belongs to</p>
      <p className="pp-owner">Naman Sharma</p>
      <p className="pp-note">design engineer — if found, please open</p>
      <ol className="pp-toc">
        {ENTRIES.map((e, i) => (
          <li key={e.name}>
            <button type="button" onClick={() => go(i + 2)}>
              <span className="pp-toc-n">{pad(e.n)}</span>
              <span className="pp-toc-name">{e.name}</span>
              <span className="pp-toc-dots" aria-hidden="true" />
              <span className="pp-toc-p">p. {(i + 2) * 2 - 1}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Year() {
  return (
    <div className="pp-paper pp-dots">
      <p className="pp-kicker">The year in pages</p>
      <div className="pp-stats">
        <p>
          <strong>{COUNTS.projects}</strong> projects
        </p>
        <p>
          <strong>{COUNTS.screens}</strong> screens
        </p>
        <p>
          <strong>{COUNTS.essays}</strong> essays
        </p>
      </div>
      <p className="pp-kicker pp-gap">What I did on them</p>
      <ul className="pp-roles">
        {COUNTS.roles.map(([r, n]) => (
          <li key={r}>
            <span>{r}</span>
            <span className="pp-tally" aria-label={`${n}`}>
              {Array.from({ length: n }, (_, i) => (
                <i key={i} />
              ))}
            </span>
          </li>
        ))}
      </ul>
      <p className="pp-scrawl">turn the page →</p>
    </div>
  );
}

function About({ entry }: { entry: Entry }) {
  return (
    <div className="pp-paper pp-lined" style={{ "--hue": entry.hue } as React.CSSProperties}>
      <p className="pp-kicker">
        N°{pad(entry.n)} · {entry.shots.length} {entry.shots.length === 1 ? "screen" : "screens"}
      </p>
      <h3 className="pp-name">{entry.name}</h3>
      <ul className="pp-chips">
        {entry.role.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      <p className="pp-about">{entry.about}</p>
      {entry.href && (
        <a className="pp-visit" href={entry.href} target={entry.href.startsWith("/") ? undefined : "_blank"} rel="noreferrer">
          Visit {entry.name}
          <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
            <path d="M5 11 11 5M6 5h5v5" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      )}
    </div>
  );
}

function Pictured({ entry }: { entry: Entry }) {
  const [a, b] = entry.shots;
  return (
    <div className="pp-paper pp-plain" style={{ "--hue": entry.hue } as React.CSSProperties}>
      {a && (
        <figure className="pp-photo pp-photo-a">
          <img src={shot(a.id)} alt={`${entry.name}: ${a.title}`} loading="lazy" decoding="async" />
          <figcaption>{a.title}</figcaption>
          <span className="pp-tape" aria-hidden="true" />
        </figure>
      )}
      {b && (
        <figure className="pp-photo pp-photo-b">
          <img src={shot(b.id, true)} alt={`${entry.name}: ${b.title}`} loading="lazy" decoding="async" />
          <figcaption>{b.title}</figcaption>
          <span className="pp-tape" aria-hidden="true" />
        </figure>
      )}
      <div className="pp-stamp-slot">
        <Stamp entry={entry} className="pp-stamp" />
        <span className="pp-ink" aria-hidden="true" />
      </div>
      <p className="pp-folio">{pad(entry.n)}</p>
    </div>
  );
}

function Last({ go }: { go: (to: number) => void }) {
  return (
    <div className="pp-paper pp-lined">
      <p className="pp-kicker">The last page, for now</p>
      <p className="pp-owner">More pages soon.</p>
      <p className="pp-about">Every project in here is on the work ring too, at full size, and the writing has a shelf of its own.</p>
      <div className="pp-links">
        <Link href="/work">See the work</Link>
        <Link href="/blog">Read the writing</Link>
        <button type="button" onClick={() => go(0)}>
          Close the notebook
        </button>
      </div>
    </div>
  );
}
