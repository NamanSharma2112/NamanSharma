import * as React from "react";
import { pad, type Entry, type Motif } from "./data";

/* ══ A postage stamp for a project ══════════════════════════════════════
   Paper with a perforated edge (holes bitten out by a mask, so it sits on
   any ground), a printed panel in the project's hue with its motif, the
   number and the name. Pure SVG: crisp at any size, nothing to load. */

const W = 120;
const H = 150;
const R = 4.2; /* the perforation's holes */
const STEP = 12;

function holes() {
  const c: [number, number][] = [];
  for (let x = 0; x <= W; x += STEP) c.push([x, 0], [x, H]);
  for (let y = STEP; y < H; y += STEP) c.push([0, y], [W, y]);
  return c;
}
const HOLES = holes();

const hsl = (h: number, s: number, l: number) => `hsl(${h} ${s}% ${l}%)`;

function MotifArt({ motif, ink, light }: { motif: Motif; ink: string; light: string }) {
  switch (motif) {
    case "cube":
      return (
        <g strokeLinejoin="round">
          <path d="M50 18 80 35 50 52 20 35Z" fill={light} />
          <path d="M20 35 50 52v34L20 69Z" fill={ink} opacity="0.75" />
          <path d="M80 35 50 52v34l30-17Z" fill={ink} />
          <path d="M50 52v34" stroke={light} strokeWidth="1" opacity="0.5" />
        </g>
      );
    case "curve":
      return (
        <g fill="none" strokeLinecap="round">
          <path d="M16 80H84M16 80V16" stroke={light} strokeWidth="1.5" opacity="0.45" />
          <path d="M16 80C40 80 42 18 84 18" stroke={light} strokeWidth="4" />
          <path d="M16 80 34 80M84 18 62 18" stroke={light} strokeWidth="1.2" strokeDasharray="2 3" opacity="0.7" />
          <circle cx="34" cy="80" r="4" fill={light} />
          <circle cx="62" cy="18" r="4" fill={light} />
        </g>
      );
    case "ghost":
      return (
        <g>
          <rect x="14" y="14" width="72" height="22" rx="11" fill={ink} />
          <circle cx="27" cy="25" r="5" fill={light} />
          <rect x="37" y="22" width="30" height="6" rx="3" fill={light} opacity="0.6" />
          <path d="M34 86V58a16 16 0 0 1 32 0v28l-6-5-5 5-5-5-5 5-5-5Z" fill={light} />
          <circle cx="44" cy="60" r="3" fill={ink} />
          <circle cx="56" cy="60" r="3" fill={ink} />
        </g>
      );
    case "bars":
      return (
        <g>
          {[62, 52, 56, 40, 30, 18].map((h, i) => (
            <rect key={i} x={14 + i * 12} y={86 - h} width="8" height={h} rx="1.5" fill={i > 3 ? light : ink} />
          ))}
          <path d="M16 22 44 34l14-6 26 24" stroke={light} strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="m76 52 8 0 0-8" stroke={light} strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    case "drop":
      return (
        <g>
          <path d="M50 12C50 12 24 44 24 62a26 26 0 0 0 52 0C76 44 50 12 50 12Z" fill={ink} />
          <path d="M38 60a12 12 0 0 0 10 14" stroke={light} strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M10 88h80" stroke={light} strokeWidth="2" opacity="0.5" />
        </g>
      );
    case "spring":
      return (
        <g fill="none" stroke={light} strokeLinecap="round" strokeLinejoin="round">
          <path d="M50 10v10l-22 7 44 9-44 9 44 9-44 9 44 9-22 6v10" strokeWidth="4" />
          <rect x="34" y="78" width="32" height="10" rx="3" fill={ink} stroke="none" />
        </g>
      );
    case "keys":
      /* a typewriter: the sheet in the platen, the carriage, two rows of keys */
      return (
        <g>
          <rect x="28" y="8" width="44" height="34" rx="1.5" fill={light} />
          <path d="M35 18h28M35 25h22M35 32h14" stroke={ink} strokeWidth="2" strokeLinecap="round" opacity="0.7" />
          <rect x="12" y="40" width="76" height="8" rx="4" fill={ink} />
          <rect x="16" y="52" width="68" height="36" rx="5" fill={ink} opacity="0.75" />
          {[22, 36, 50, 64, 78].map((x) => (
            <circle key={x} cx={x} cy="63" r="5" fill={light} />
          ))}
          {[29, 43, 57, 71].map((x) => (
            <circle key={x} cx={x} cy="78" r="5" fill={light} />
          ))}
        </g>
      );
    case "sticker":
      /* a die-cut blob with a face, one corner lifting off */
      return (
        <g>
          <path d="M50 12c23 0 38 15 38 36S74 86 50 86 12 71 12 50 27 12 50 12Z" fill={light} />
          <path d="M50 19c19 0 31 12 31 29S69 79 50 79 19 67 19 50 31 19 50 19Z" fill={ink} />
          <circle cx="40" cy="45" r="6.5" fill={light} />
          <circle cx="60" cy="45" r="6.5" fill={light} />
          <circle cx="41.5" cy="46" r="3" fill={ink} />
          <circle cx="61.5" cy="46" r="3" fill={ink} />
          <path d="M42 60q8 7 16 0" stroke={light} strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M66 82 84 66c-2 9-7 15-18 16Z" fill="#fff" opacity="0.92" />
        </g>
      );
    case "nib":
      return (
        <g>
          <path d="M50 10 74 44 58 86H42L26 44Z" fill={light} />
          <path d="M50 44v42" stroke={ink} strokeWidth="2.5" />
          <circle cx="50" cy="42" r="5" fill={ink} />
          <path d="M26 44h48" stroke={ink} strokeWidth="1.5" opacity="0.4" />
        </g>
      );
    case "ring":
      return (
        <g>
          {Array.from({ length: 14 }, (_, i) => {
            const a = (i / 14) * Math.PI * 2;
            return <rect key={i} x={50 + Math.cos(a) * 30 - 6} y={50 + Math.sin(a) * 30 - 4} width="12" height="8" rx="1.5" fill={i % 3 ? light : ink} transform={`rotate(${(a * 180) / Math.PI + 90} ${50 + Math.cos(a) * 30} ${50 + Math.sin(a) * 30})`} />;
          })}
          <circle cx="50" cy="50" r="8" fill={light} />
        </g>
      );
  }
}

export function Stamp({ entry, className, style }: { entry: Entry; className?: string; style?: React.CSSProperties }) {
  const id = React.useId().replace(/:/g, "");
  const h = entry.hue;
  const panel = hsl(h, 62, 40);
  const ink = hsl(h, 70, 22);
  const light = hsl(h, 90, 86);
  return (
    <svg className={className} style={style} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${entry.name} stamp`}>
      <defs>
        <mask id={`m${id}`}>
          <rect width={W} height={H} fill="#fff" />
          {HOLES.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={R} fill="#000" />
          ))}
        </mask>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={hsl(h, 66, 48)} />
          <stop offset="1" stopColor={panel} />
        </linearGradient>
      </defs>
      <g mask={`url(#m${id})`}>
        <rect width={W} height={H} fill="#f6f1e6" />
        <rect x="10" y="10" width={W - 20} height={H - 20} rx="2" fill={`url(#g${id})`} />
        <g transform="translate(10 18)">
          <MotifArt motif={entry.motif} ink={ink} light={light} />
        </g>
        <text x="16" y="25" fontSize="9" fontWeight="700" fill={light} fontFamily="var(--font-geist-mono), monospace">
          N°{pad(entry.n)}
        </text>
        <text x={W - 16} y="25" fontSize="9" fontWeight="700" fill={light} textAnchor="end" fontFamily="var(--font-geist-mono), monospace">
          26
        </text>
        <text x={W / 2} y={H - 20} fontSize={entry.name.length > 12 ? 8 : 10} fontWeight="700" fill="#fff" textAnchor="middle" letterSpacing="0.6" fontFamily="var(--font-geist-sans), sans-serif">
          {entry.name.toUpperCase()}
        </text>
      </g>
    </svg>
  );
}
