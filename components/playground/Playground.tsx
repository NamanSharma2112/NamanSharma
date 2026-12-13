"use client";

import * as React from "react";
import { ALBUMS, CRATES, PHOTOS, seeded, type Album, type Crate, type Photo } from "@/lib/playground";
import { setActivity } from "@/lib/island";
import { Cover, PhotoArt } from "./Art";
import { Turntable } from "./Turntable";

/* ══ The playground ═════════════════════════════════════════════════════
   Crates on the floor, real boxes in 3D that turn to face the pointer.
   Pick one up and the others fall back; its walls drop away, what is in
   it rises out and straightens, and then flies out into a grid — each
   sleeve from where it stood in the crate to its own place. Point at a
   sleeve and it swings open like a door with the record sliding out;
   the rest dim. Take one and its sleeve swings fully open, everything
   else goes, and the record flies from the sleeve onto the turntable,
   which plays it.

   Everything moves on one curve, a spring's: quick off the mark, a long
   soft landing. Where you are is one small piece of state, a path down
   the crates; the back button and Escape go one step up it. */

const SPRING = "cubic-bezier(0.16, 1, 0.3, 1)";

type View =
  | { at: "crates" }
  | { at: "records"; from?: Map<string, DOMRect> }
  | { at: "player"; album: Album; from?: DOMRect }
  | { at: "photos"; open: number | null; from?: Map<string, DOMRect> };

const still = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Playground() {
  const [view, setView] = React.useState<View>({ at: "crates" });

  const up = React.useCallback(() => {
    setView((v) => {
      if (v.at === "player") return { at: "records" };
      if (v.at === "photos" && v.open !== null) return { at: "photos", open: null };
      return { at: "crates" };
    });
  }, []);

  React.useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") up();
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [up]);

  /* the island says where in the playground you are */
  React.useEffect(() => {
    if (view.at === "player") setActivity({ label: view.album.title, detail: view.album.artist });
    else if (view.at === "records") setActivity({ label: "Records", detail: `${ALBUMS.length} albums` });
    else if (view.at === "photos") setActivity({ label: "Photos", detail: view.open === null ? `${PHOTOS.length}` : `${view.open + 1} / ${PHOTOS.length}` });
    else setActivity(null);
  }, [view]);
  React.useEffect(() => () => setActivity(null), []);

  const title = view.at === "crates" ? "Playground" : view.at === "records" ? "Records" : view.at === "player" ? "Now spinning" : "Photos";

  return (
    <div className="pg" data-at={view.at}>
      <header className="pg-head">
        {view.at !== "crates" && (
          <button type="button" className="pg-back" onClick={up}>
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <path d="M10 3 5 8l5 5" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {view.at === "player" ? "back to records" : view.at === "photos" && view.open !== null ? "back to photos" : "back to crates"}
          </button>
        )}
        <h1 key={title} className="pg-title">
          {title}
        </h1>
        {view.at === "crates" && <p className="pg-sub">Things I keep around. Pull out a crate.</p>}
      </header>

      <section key={view.at === "player" ? `player-${view.album.id}` : view.at} className="pg-view">
        {view.at === "crates" && <Crates onOpen={(c, from) => setView(c.kind === "records" ? { at: "records", from } : { at: "photos", open: null, from })} />}
        {view.at === "records" && <Sleeves from={view.from} onPick={(album, from) => setView({ at: "player", album, from })} />}
        {view.at === "player" && <Turntable album={view.album} from={view.from} />}
        {view.at === "photos" && <Prints from={view.from} open={view.open} onOpen={(open) => setView({ at: "photos", open })} />}
      </section>
    </div>
  );
}

/* ── the crates ───────────────────────────────────────────────────────── */

/* what is in each crate, back to front; the first album or photo stands
   at the front, and behind the real ones a few plain sleeves fill it out */
type Item = { key: string; flip?: string; node: React.ReactNode };

function load(c: Crate): Item[] {
  if (c.kind === "soon") return [];
  const r = seeded(c.kind === "records" ? 5 : 9);
  const fillers: Item[] = Array.from({ length: 7 }, (_, i) => {
    const h = Math.floor(r() * 360);
    return {
      key: `f${i}`,
      node: <span className="c3-filler" style={{ "--fh": h, "--fl": 30 + Math.floor(r() * 30) } as React.CSSProperties} />,
    };
  });
  const real: Item[] =
    c.kind === "records"
      ? ALBUMS.map((a) => ({ key: a.id, flip: a.id, node: <Cover album={a} className="c3-art" /> }))
      : PHOTOS.map((p) => ({
          key: p.id,
          flip: p.id,
          node: (
            <span className="c3-print">
              <PhotoArt photo={p} className="c3-art" />
            </span>
          ),
        }));
  return [...fillers, ...real.reverse()];
}

function Crates({ onOpen }: { onOpen: (c: Crate, from: Map<string, DOMRect>) => void }) {
  const [picked, setPicked] = React.useState<string | null>(null);
  const tilts = React.useRef<(HTMLSpanElement | null)[]>([]);
  const loads = React.useMemo(() => CRATES.map(load), []);

  /* each crate turns to face the pointer: the further the pointer is to
     one side of it, the more of that side it shows */
  React.useEffect(() => {
    if (still() || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const move = (e: PointerEvent) => {
      tilts.current.forEach((el) => {
        if (!el || el.dataset.picked !== undefined) return;
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const ry = Math.max(-1, Math.min(1, (cx - e.clientX) / (innerWidth * 0.5))) * 37;
        const rx = -20 + Math.max(-1, Math.min(1, (e.clientY - cy) / (innerHeight * 0.5))) * 9;
        el.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      });
    };
    addEventListener("pointermove", move);
    return () => removeEventListener("pointermove", move);
  }, []);

  const pick = (c: Crate, i: number) => {
    if (c.kind === "soon" || picked) return;
    const el = tilts.current[i];
    if (el) {
      el.dataset.picked = "";
      el.style.transform = "rotateX(-6deg) rotateY(0deg)";
    }
    setPicked(c.id);
    /* the walls drop and the load rises; then it is handed on, with where
       each thing in it stood, so each can fly from there to the grid */
    window.setTimeout(
      () => {
        const from = new Map<string, DOMRect>();
        document.querySelectorAll<HTMLElement>(`[data-crate="${c.id}"] [data-flip]`).forEach((n) => from.set(n.dataset.flip!, n.getBoundingClientRect()));
        onOpen(c, from);
      },
      still() ? 0 : 640,
    );
  };

  return (
    <ul className="crates" data-picking={picked ? "" : undefined}>
      {CRATES.map((c, i) => {
        const soon = c.kind === "soon";
        const items = loads[i]!;
        const count = c.kind === "records" ? `${ALBUMS.length} albums` : c.kind === "photos" ? `${PHOTOS.length} photos` : "not yet";
        return (
          <li key={c.id} data-crate={c.id} data-picked={picked === c.id || undefined} data-dim={(picked && picked !== c.id) || undefined} style={{ "--base": soon ? `color-mix(in oklab, ${c.color} 35%, #2c2c2c)` : c.color } as React.CSSProperties}>
            <button type="button" className="crate" disabled={soon} aria-label={soon ? `${c.name} — not open yet` : `Open ${c.name}, ${count}`} onClick={() => pick(c, i)}>
              <span className="crate-stage">
                <span
                  ref={(el) => {
                    tilts.current[i] = el;
                  }}
                  className="crate-tilt"
                >
                  <span className="c3" style={{ "--n": items.length } as React.CSSProperties}>
                    <span className="c3-load">
                      {items.map((it, k) => (
                        <span key={it.key} className="c3-item" data-flip={it.flip} style={{ "--k": k } as React.CSSProperties}>
                          {it.node}
                        </span>
                      ))}
                      {soon && <span className="c3-tarp" />}
                    </span>
                    <Box />
                    <Box inner />
                  </span>
                </span>
              </span>
              <span className="crate-name">{c.name}</span>
              <span className="crate-count">{count}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/* the box: four walls with holes, and a floor. Drawn twice: the outside,
   and inside it a hair smaller and darker, so the walls have a thickness
   and the inside reads as the inside */
function Box({ inner }: { inner?: boolean }) {
  return (
    <span className={inner ? "c3-box c3-inner" : "c3-box"} aria-hidden="true">
      <span className="c3-face c3-front" />
      <span className="c3-face c3-back" />
      <span className="c3-face c3-side c3-left" />
      <span className="c3-face c3-side c3-right" />
      <span className="c3-face c3-bottom" />
    </span>
  );
}

/* ── flying from one place to another ─────────────────────────────────── */

/* each element marked data-flip starts where its namesake was and settles
   into its own place, one a moment after another */
function useFlyIn(root: React.RefObject<HTMLElement | null>, from: Map<string, DOMRect> | undefined) {
  React.useLayoutEffect(() => {
    const el = root.current;
    if (!el || !from || from.size === 0 || still()) return;
    el.querySelectorAll<HTMLElement>("[data-flip]").forEach((n, i) => {
      const a = from.get(n.dataset.flip!);
      if (!a) return;
      const b = n.getBoundingClientRect();
      const dx = a.left + a.width / 2 - (b.left + b.width / 2);
      const dy = a.top + a.height / 2 - (b.top + b.height / 2);
      const s = a.width / b.width;
      n.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${s})` }, { transform: "none" }], { duration: 760, delay: i * 28, easing: SPRING, fill: "backwards" });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/* ── the sleeves ──────────────────────────────────────────────────────── */

function Sleeves({ from, onPick }: { from?: Map<string, DOMRect>; onPick: (a: Album, from: DOMRect) => void }) {
  const root = React.useRef<HTMLUListElement>(null);
  const [open, setOpen] = React.useState<string | null>(null);
  useFlyIn(root, from);

  const pick = (a: Album, e: React.MouseEvent<HTMLButtonElement>) => {
    if (open) return;
    setOpen(a.id);
    const disc = e.currentTarget.querySelector<HTMLElement>(".sleeve-disc")!;
    /* the sleeve swings fully open and the rest go; then the record leaves */
    window.setTimeout(() => onPick(a, disc.getBoundingClientRect()), still() ? 0 : 300);
  };

  return (
    <ul ref={root} className="sleeves" data-flown={from && from.size ? "" : undefined} data-has-open={open ? "" : undefined}>
      {ALBUMS.map((a, i) => (
        <li key={a.id} data-open={open === a.id || undefined} style={{ "--hue": a.hue, "--i": i } as React.CSSProperties}>
          <button type="button" className="sleeve" data-flip={a.id} onClick={(e) => pick(a, e)} aria-label={`${a.title} by ${a.artist}`}>
            <span className="sleeve-rec" aria-hidden="true">
              <span className="sleeve-disc">
                <span className="sleeve-label">
                  <Cover album={a} className="sleeve-label-art" />
                </span>
              </span>
            </span>
            <Cover album={a} className="sleeve-art" />
          </button>
          <p className="sleeve-title">{a.title}</p>
          <p className="sleeve-artist">
            {a.artist} · {a.year}
          </p>
        </li>
      ))}
    </ul>
  );
}

/* ── the prints ───────────────────────────────────────────────────────── */

function Prints({ from, open, onOpen }: { from?: Map<string, DOMRect>; open: number | null; onOpen: (i: number | null) => void }) {
  const root = React.useRef<HTMLUListElement>(null);
  useFlyIn(root, from);
  React.useEffect(() => {
    if (open === null) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") onOpen((open + 1) % PHOTOS.length);
      else if (e.key === "ArrowLeft") onOpen((open - 1 + PHOTOS.length) % PHOTOS.length);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [open, onOpen]);

  const photo = (i: number): Photo => PHOTOS[i]!;
  return (
    <>
      <ul ref={root} className="prints" data-flown={from && from.size ? "" : undefined}>
        {PHOTOS.map((p, i) => (
          <li key={p.id} style={{ "--i": i, "--tilt": `${((p.seed % 7) - 3) * 0.8}deg` } as React.CSSProperties}>
            <button type="button" className="print" data-flip={p.id} onClick={() => onOpen(i)} aria-label={`${p.title}, ${p.place}`}>
              <PhotoArt photo={p} className="print-art" />
              <span className="print-cap">{p.title}</span>
            </button>
          </li>
        ))}
      </ul>
      {open !== null && (
        <div className="light" role="dialog" aria-modal="true" aria-label={photo(open).title} onClick={() => onOpen(null)}>
          <figure key={open} className="light-print" onClick={(e) => e.stopPropagation()}>
            <PhotoArt photo={photo(open)} className="light-art" />
            <figcaption>
              <strong>{photo(open).title}</strong>
              <span>
                {photo(open).place} · {open + 1} / {PHOTOS.length}
              </span>
            </figcaption>
          </figure>
          <button type="button" className="light-nav light-prev" aria-label="Previous photo" onClick={(e) => (e.stopPropagation(), onOpen((open - 1 + PHOTOS.length) % PHOTOS.length))}>
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path d="M10 3 5 8l5 5" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button type="button" className="light-nav light-next" aria-label="Next photo" onClick={(e) => (e.stopPropagation(), onOpen((open + 1) % PHOTOS.length))}>
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path d="m6 3 5 5-5 5" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      )}
    </>
  );
}
