import Link from "next/link";
import { display, hand } from "@/app/notebook/type";
import "./passport-sticker.css";

/* ══ A sticker of the notebook ══════════════════════════════════════════
   Stuck to the side of the front page: the passport itself, small, cut out
   with a white border the way a sticker is — the same leather, the same
   dotted N, a postcard tucked behind it and a name tag poking out, and
   the shadow of a leaf moving over it, as on the desk it lies on. It
   slaps down a moment after the page arrives, and lifts a little toward
   whoever points at it. */

const DOTS = (() => {
  const out: { x: number; y: number; r: number }[] = [];
  for (let y = 0; y < 14; y++) {
    for (let x = 0; x < 14; x++) {
      const cx = 6 + x * 6.8 + (y % 2) * 3.4;
      const cy = 6 + y * 6.8;
      out.push({ x: cx, y: cy, r: 2.7 - (Math.hypot(cx - 50, cy - 50) / 70) * 0.9 });
    }
  }
  return out;
})();

export function PassportSticker() {
  return (
    <Link href="/notebook" className={`pst ${display.variable} ${hand.variable}`} aria-label="Open my notebook: the work, kept as a passport">
      <span className="pst-sticker" aria-hidden="true">
        <span className="pst-card">
          <span className="pst-sky" />
          <span className="pst-hi">Greetings from</span>
        </span>
        <span className="pst-book">
          <span className="pst-grain" />
          <span className="pst-spine" />
          <span className="pst-stitch" />
          <span className="pst-title">
            Portfolio
            <br />
            Passport
          </span>
          <svg className="pst-mark" viewBox="0 0 100 100">
            <defs>
              <linearGradient id="pst-g" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#b9b2ff" />
                <stop offset="0.55" stopColor="#c9d8ff" />
                <stop offset="1" stopColor="#bdf3df" />
              </linearGradient>
              <mask id="pst-m">
                <path d="M14 22a10 10 0 0 1 17-7l38 48V22a10 10 0 0 1 20 0v56a10 10 0 0 1-17 7L34 37v41a10 10 0 0 1-20 0Z" fill="#fff" />
              </mask>
            </defs>
            <g mask="url(#pst-m)" fill="url(#pst-g)">
              {DOTS.map((d, i) => (
                <circle key={i} cx={d.x} cy={d.y} r={d.r} />
              ))}
            </g>
          </svg>
          <span className="pst-name">Naman Sharma</span>
          <span className="pst-leaves" />
        </span>
        <span className="pst-tag">
          <b>Hello</b>
          <i>Naman</i>
        </span>
      </span>
      <span className="pst-note" aria-hidden="true">
        my notebook <span className="pst-arrow">→</span>
      </span>
    </Link>
  );
}
