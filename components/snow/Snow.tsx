"use client";

import * as React from "react";
import { startSnow } from "./engine";
import "./snow.css";

/* ══ The winter snow on the front page ══════════════════════════════════
   Only in season: from the first of December to the middle of January.
   It starts on by itself, except for anyone who has asked their system
   for less motion, and a small snowflake by the counter turns it off or
   on again, remembered on this browser. `?snow=1` shows it out of season
   (and `?snow=0` hides it), for trying it. The snow itself is in
   engine.ts. */

const KEY = "snow";

function inSeason(d = new Date()) {
  const m = d.getMonth();
  return m === 11 || (m === 0 && d.getDate() <= 15);
}

function read(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function write(v: string) {
  try {
    localStorage.setItem(KEY, v);
  } catch {
    /* private window: the choice lasts as long as the page */
  }
}

export function Snow() {
  const canvas = React.useRef<HTMLCanvasElement>(null);
  /* both off until the browser has been asked, so nothing flashes on load */
  const [season, setSeason] = React.useState(false);
  const [on, setOn] = React.useState(false);

  React.useEffect(() => {
    const q = new URLSearchParams(location.search).get("snow");
    const forced = q === "1" ? true : q === "0" ? false : null;
    const s = forced ?? inSeason();
    setSeason(s);
    if (!s) return;
    const saved = read();
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setOn(forced === true || (saved ? saved === "on" : !calm));
  }, []);

  React.useEffect(() => {
    if (!on || !canvas.current) return;
    return startSnow(canvas.current, {
      onSnowman: () => window.dispatchEvent(new CustomEvent("snow:snowman")),
    });
  }, [on]);

  if (!season) return null;
  return (
    <>
      {on && <canvas ref={canvas} className="snow" aria-hidden="true" />}
      <button
        type="button"
        className="snow-toggle"
        aria-pressed={on}
        aria-label={on ? "Stop the snow" : "Let it snow"}
        title={on ? "Stop the snow" : "Let it snow"}
        onClick={() =>
          setOn((v) => {
            write(v ? "off" : "on");
            return !v;
          })
        }
      >
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
          <path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" />
          <path d="m9.6 4.6 2.4 2 2.4-2M9.6 19.4l2.4-2 2.4 2M4.5 10.6l3.1-.6-1-3M19.5 13.4l-3.1.6 1 3M4.5 13.4l3.1.6-1 3M19.5 10.6l-3.1-.6 1-3" />
        </svg>
      </button>
    </>
  );
}
