"use client";

import * as React from "react";
import type { Album } from "@/lib/playground";
import { Cover } from "./Art";
import { FAST, useDeck } from "./useDeck";

/* ══ The turntable ══════════════════════════════════════════════════════
   A plinth in the album's own colour, a record on the platter with the
   cover as its label, a tonearm, a power knob and a 33/45 switch; beside
   it, the album, its tracks, and what is playing.

   Everything that moves is driven from one loop off the deck's own clock:
   the record turns at 33⅓ or 45 and spins up and down with the sound;
   the tonearm swings onto the record when it plays, travels inward as the
   track goes on, and swings back to its rest when it stops; the progress
   bar moves with it. The record's shine stays still while the record
   turns under it, which is what makes it look like a record and not a
   picture of one. */

/* tonearm angles, degrees: at rest off the record, at the outer groove,
   at the inner */
const REST = -4;
const OUTER = 17;
const INNER = 33;
/* turns per second at 33⅓ */
const RPS = 100 / 3 / 60;

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/* the spring curve the whole playground moves on: quick off the mark, a
   long soft landing */
const SPRING = "cubic-bezier(0.16, 1, 0.3, 1)";

export function Turntable({ album, from }: { album: Album; from?: DOMRect | null }) {
  const deck = useDeck(album);
  const fly = React.useRef<HTMLDivElement>(null);
  const { state } = deck;
  const record = React.useRef<HTMLDivElement>(null);
  const arm = React.useRef<HTMLDivElement>(null);
  const bar = React.useRef<HTMLDivElement>(null);
  const clock = React.useRef<HTMLSpanElement>(null);
  const live = React.useRef({ state, deck });
  React.useLayoutEffect(() => {
    live.current = { state, deck };
  });

  /* ── the one loop ───────────────────────────────────────────────────── */
  React.useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let prev = performance.now();
    let angle = 0;
    let armAt = REST;
    let armV = 0;
    let shown = "";
    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - prev) / 1000);
      prev = t;
      const { state: s, deck: d } = live.current;
      const { pos, rate } = d.sample();
      /* the record turns as fast as the deck says it is going */
      if (!still) angle = (angle + rate * RPS * 360 * dt) % 360;
      if (record.current) record.current.style.transform = `rotate(${angle.toFixed(2)}deg)`;
      /* the arm: to the groove while playing, at the place the track has
         reached; home otherwise — on a soft spring, so it swings and settles */
      const frac = s.duration ? Math.min(1, pos / s.duration) : 0;
      const target = s.playing ? OUTER + (INNER - OUTER) * frac : REST;
      if (still) armAt = target;
      else {
        armV += (-38 * (armAt - target) - 11 * armV) * dt;
        armAt += armV * dt;
      }
      if (arm.current) arm.current.style.transform = `rotate(${armAt.toFixed(2)}deg)`;
      if (bar.current) bar.current.style.transform = `scaleX(${frac.toFixed(4)})`;
      const txt = fmt(pos);
      if (clock.current && txt !== shown) {
        clock.current.textContent = txt;
        shown = txt;
      }
      /* the end of a side: on to the next track, or stop after the last */
      if (s.playing && !s.loading && pos >= s.duration - 0.03) {
        if (s.track < album.tracks.length - 1) d.go(s.track + 1);
        else d.pause();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [album.tracks.length]);

  /* space plays and pauses; the arrows change track */
  React.useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input, textarea, [contenteditable]")) return;
      if (e.key === " ") {
        e.preventDefault();
        live.current.deck.toggle();
      } else if (e.key === "ArrowRight") live.current.deck.go(live.current.state.track + 1);
      else if (e.key === "ArrowLeft") live.current.deck.go(live.current.state.track - 1);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);

  /* taken out of its sleeve in the grid, the record travels from there to
     the platter (its last place, inverted, played forward); once it lands
     the needle goes down by itself, as a click put it there */
  React.useLayoutEffect(() => {
    const el = fly.current;
    if (!el || !from) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let t = 0;
    if (!still) {
      const r = el.getBoundingClientRect();
      const s = from.width / (r.width * 0.94);
      const dx = from.left + from.width / 2 - (r.left + r.width / 2);
      const dy = from.top + from.height / 2 - (r.top + r.height / 2);
      el.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${s})` }, { transform: "none" }], { duration: 800, easing: SPRING, fill: "backwards" });
    }
    t = window.setTimeout(() => live.current.deck.play(), still ? 200 : 820);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const track = album.tracks[state.track]!;
  const list = React.useRef<HTMLOListElement>(null);
  React.useEffect(() => {
    list.current?.querySelector<HTMLElement>(`[data-i="${state.track}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [state.track]);

  return (
    <div className="deck" style={{ "--hue": album.hue } as React.CSSProperties}>
      {/* ── the machine ─────────────────────────────────────────────── */}
      <div className="tt" data-on={state.power || undefined} data-playing={state.playing || undefined}>
        <div className="tt-plate">
          <strong>{album.title}</strong>
          <span>{album.artist}</span>
        </div>

        <div className="tt-platter">
          <div className="tt-mat" />
          {/* the record, which flies here from the sleeve it was taken out of */}
          <div ref={fly} className="tt-fly">
            <div ref={record} className="tt-record">
              <div className="tt-grooves" />
              <div className="tt-label">
                <Cover album={album} className="tt-cover" />
              </div>
            </div>
          </div>
          {/* the light on the vinyl, which does not turn */}
          <div className="tt-shine" />
          <div className="tt-spindle" />
        </div>

        <div className="tt-arm-base" />
        <div ref={arm} className="tt-arm" aria-hidden="true">
          <svg viewBox="0 0 120 400" className="tt-arm-svg">
            {/* the arm: from the pivot down, a bend, to the head */}
            <path d="M60 40 L60 250 Q60 300 30 340" stroke="currentColor" strokeWidth="7" fill="none" strokeLinecap="round" />
            <rect x="8" y="330" width="36" height="22" rx="4" transform="rotate(32 26 341)" fill="currentColor" />
            <circle cx="60" cy="40" r="18" fill="currentColor" />
            <rect x="50" y="0" width="20" height="26" rx="5" fill="currentColor" opacity="0.8" />
          </svg>
        </div>

        <div className="tt-power">
          <span className="tt-power-off">off</span>
          <span className="tt-power-on">on</span>
          <button
            type="button"
            className="tt-knob"
            aria-pressed={state.power}
            aria-label={state.power ? "Power off" : "Power on"}
            onClick={() => deck.setPower(!state.power)}
          >
            <span className="tt-knob-dot" />
          </button>
        </div>

        <button
          type="button"
          className="tt-speed"
          data-fast={state.speed === 45 || undefined}
          aria-label={`Speed ${state.speed === 45 ? 45 : "33⅓"} rpm; switch to ${state.speed === 45 ? "33⅓" : 45}`}
          onClick={() => deck.setSpeed(state.speed === 45 ? 33 : 45)}
        >
          <span className="tt-speed-33">33</span>
          <span className="tt-speed-45">45</span>
          <span className="tt-speed-track">
            <span className="tt-speed-thumb" />
          </span>
        </button>
      </div>

      {/* ── the album, its tracks, and what is playing ──────────────── */}
      <aside className="deck-side">
        <p className="deck-artist">{album.artist}</p>
        <h2 className="deck-title">{album.title}</h2>
        <ol ref={list} className="deck-tracks">
          {album.tracks.map((t, i) => (
            <li key={t.title} data-i={i}>
              <button type="button" data-on={i === state.track || undefined} onClick={() => deck.play(i)}>
                <span className="deck-n">{i === state.track && state.playing ? <Bars /> : i + 1}</span>
                <span className="deck-name">{t.title}</span>
                <span className="deck-len">{t.src ? "" : "0:30"}</span>
              </button>
            </li>
          ))}
        </ol>
        <div className="deck-now">
          <p className="deck-label">{state.loading ? "Dropping the needle…" : "Now playing"}</p>
          <p className="deck-track">{track.title}</p>
          <div
            className="deck-bar"
            role="slider"
            tabIndex={0}
            aria-label="Seek"
            aria-valuemin={0}
            aria-valuemax={Math.round(state.duration)}
            aria-valuenow={0}
            onPointerDown={(e) => {
              const b = e.currentTarget.getBoundingClientRect();
              deck.seek(Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)));
            }}
          >
            <div ref={bar} className="deck-fill" />
          </div>
          <div className="deck-times">
            <span ref={clock}>0:00</span>
            <span>{fmt(state.duration / (state.speed === 45 ? FAST : 1))}</span>
          </div>
          <div className="deck-buttons">
            <button type="button" aria-label="Previous track" onClick={() => deck.go(state.track - 1)}>
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                <path d="M6 5h2v14H6zM20 5v14L9 12z" fill="currentColor" />
              </svg>
            </button>
            <button type="button" className="deck-play" aria-label={state.playing ? "Pause" : "Play"} onClick={deck.toggle}>
              {state.playing ? (
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                  <path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                  <path d="M8 5v14l11-7z" fill="currentColor" />
                </svg>
              )}
            </button>
            <button type="button" aria-label="Next track" onClick={() => deck.go(state.track + 1)}>
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                <path d="M16 5h2v14h-2zM4 5v14l11-7z" fill="currentColor" />
              </svg>
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}

/* three bars that bounce beside the track that is playing */
function Bars() {
  return (
    <span className="deck-bars" aria-label="playing">
      <i />
      <i />
      <i />
    </span>
  );
}
