"use client";

import * as React from "react";
import { ALBUMS, CRATES, PHOTOS, type Album, type Crate } from "@/lib/playground";
import { setActivity } from "@/lib/island";
import { Cover, PhotoArt } from "./Art";
import { Turntable } from "./Turntable";

/* ══ The playground ═════════════════════════════════════════════════════
   Crates on the floor. The first is records: open it and the sleeves are
   laid out; pick one and it goes on the turntable. The second is photos:
   open it and the prints are laid out; pick one and it is held up to the
   light. The third is kept for later.

   Where you are is one small piece of state, a path down the crates; the
   back button and Escape go one step up it. */

type View = { at: "crates" } | { at: "records" } | { at: "player"; album: Album } | { at: "photos"; open: number | null };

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

      {/* a key per view, so each one enters on its own */}
      <section key={view.at === "player" ? `player-${view.album.id}` : view.at} className="pg-view">
        {view.at === "crates" && <Crates onOpen={(c) => c.kind !== "soon" && setView(c.kind === "records" ? { at: "records" } : { at: "photos", open: null })} />}
        {view.at === "records" && <Sleeves onPick={(album) => setView({ at: "player", album })} />}
        {view.at === "player" && <Turntable album={view.album} />}
        {view.at === "photos" && <Prints open={view.open} onOpen={(open) => setView({ at: "photos", open })} />}
      </section>
    </div>
  );
}

/* ── the crates ───────────────────────────────────────────────────────── */

function Crates({ onOpen }: { onOpen: (c: Crate) => void }) {
  return (
    <ul className="crates">
      {CRATES.map((c, i) => {
        const soon = c.kind === "soon";
        const count = c.kind === "records" ? `${ALBUMS.length} albums` : c.kind === "photos" ? `${PHOTOS.length} photos` : "soon";
        return (
          <li key={c.id} style={{ "--crate": c.color, "--i": i } as React.CSSProperties}>
            <button type="button" className="crate" disabled={soon} aria-label={soon ? `${c.name} — not open yet` : `Open ${c.name}, ${count}`} onClick={() => onOpen(c)}>
              <span className="crate-box">
                {/* what is in it, peeking over the rim */}
                <span className="crate-load" aria-hidden="true">
                  {c.kind === "records" &&
                    ALBUMS.slice(0, 5).map((a, k) => (
                      <span key={a.id} className="crate-sleeve" style={{ "--k": k } as React.CSSProperties}>
                        <Cover album={a} className="crate-art" />
                      </span>
                    ))}
                  {c.kind === "photos" &&
                    PHOTOS.slice(0, 4).map((p, k) => (
                      <span key={p.id} className="crate-print" style={{ "--k": k } as React.CSSProperties}>
                        <PhotoArt photo={p} className="crate-art" />
                      </span>
                    ))}
                  {soon && <span className="crate-tarp" />}
                </span>
                <span className="crate-front" />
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

/* ── the sleeves ──────────────────────────────────────────────────────── */

function Sleeves({ onPick }: { onPick: (a: Album) => void }) {
  return (
    <ul className="sleeves">
      {ALBUMS.map((a, i) => (
        <li key={a.id} style={{ "--hue": a.hue, "--i": i } as React.CSSProperties}>
          <button type="button" className="sleeve" onClick={() => onPick(a)} aria-label={`${a.title} by ${a.artist}`}>
            <span className="sleeve-disc" aria-hidden="true" />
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

function Prints({ open, onOpen }: { open: number | null; onOpen: (i: number | null) => void }) {
  React.useEffect(() => {
    if (open === null) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") onOpen((open + 1) % PHOTOS.length);
      else if (e.key === "ArrowLeft") onOpen((open - 1 + PHOTOS.length) % PHOTOS.length);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [open, onOpen]);

  return (
    <>
      <ul className="prints">
        {PHOTOS.map((p, i) => (
          <li key={p.id} style={{ "--i": i, "--tilt": `${((p.seed % 7) - 3) * 0.8}deg` } as React.CSSProperties}>
            <button type="button" className="print" onClick={() => onOpen(i)} aria-label={`${p.title}, ${p.place}`}>
              <PhotoArt photo={p} className="print-art" />
              <span className="print-cap">{p.title}</span>
            </button>
          </li>
        ))}
      </ul>
      {open !== null && (
        <div className="light" role="dialog" aria-modal="true" aria-label={PHOTOS[open]!.title} onClick={() => onOpen(null)}>
          <figure key={open} className="light-print" onClick={(e) => e.stopPropagation()}>
            <PhotoArt photo={PHOTOS[open]!} className="light-art" />
            <figcaption>
              <strong>{PHOTOS[open]!.title}</strong>
              <span>
                {PHOTOS[open]!.place} · {open + 1} / {PHOTOS.length}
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
