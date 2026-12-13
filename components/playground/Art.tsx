import * as React from "react";
import { seeded, seedOf, type Album, type Photo } from "@/lib/playground";

/* ══ Generated covers and photos ════════════════════════════════════════
   Stand-ins until real ones are added: an album without a `cover` gets a
   sleeve in its own hue, in one of six patterns, with its title set on
   it; a photo without a `src` gets a landscape at some hour of the day.
   Both are SVG, drawn from a seed, so they are the same every time and
   cost nothing to load. */

const hsl = (h: number, s: number, l: number) => `hsl(${((h % 360) + 360) % 360} ${s}% ${l}%)`;

export function Cover({ album, className }: { album: Album; className?: string }) {
  if (album.cover) return <img className={className} src={album.cover} alt="" draggable={false} />;
  const r = seeded(seedOf(album.id));
  const h = album.hue;
  const id = `c-${album.id}`;
  const bg = hsl(h, 55, 18);
  const a = hsl(h, 80, 62);
  const b = hsl(h + 40, 75, 70);
  const c = hsl(h - 30, 70, 45);
  let body: React.ReactNode = null;
  switch (album.art) {
    case "sun":
      body = (
        <>
          <circle cx="100" cy={92 + r() * 20} r="58" fill={`url(#${id}-g)`} />
          {Array.from({ length: 7 }, (_, i) => (
            <rect key={i} x="0" y={118 + i * 11} width="200" height={3 + i * 0.9} fill={bg} />
          ))}
        </>
      );
      break;
    case "waves":
      body = Array.from({ length: 9 }, (_, i) => (
        <path
          key={i}
          d={`M0 ${60 + i * 16} C 50 ${44 + i * 16 + r() * 20}, 120 ${76 + i * 16 - r() * 20}, 200 ${58 + i * 16}`}
          stroke={i % 2 ? a : b}
          strokeOpacity={0.35 + (i / 9) * 0.65}
          strokeWidth={5}
          fill="none"
        />
      ));
      break;
    case "grid":
      body = Array.from({ length: 64 }, (_, i) => {
        const x = (i % 8) * 24 + 16;
        const y = Math.floor(i / 8) * 24 + 16;
        const on = r() < 0.55;
        return <circle key={i} cx={x} cy={y} r={on ? 4 + r() * 6 : 2.2} fill={on ? (r() < 0.3 ? b : a) : c} fillOpacity={on ? 1 : 0.5} />;
      });
      break;
    case "rings":
      body = Array.from({ length: 8 }, (_, i) => (
        <circle key={i} cx={70 + r() * 60} cy={70 + r() * 60} r={18 + i * 13} stroke={i % 3 === 0 ? b : a} strokeOpacity={1 - i * 0.1} strokeWidth={3 + (i % 3)} fill="none" />
      ));
      break;
    case "bars":
      body = Array.from({ length: 14 }, (_, i) => {
        const hgt = 30 + r() * 120;
        return <rect key={i} x={10 + i * 13} y={190 - hgt} width="8" height={hgt} rx="4" fill={i % 4 === 0 ? b : a} />;
      });
      break;
    case "type":
      body = (
        <text x="12" y="150" fontSize="92" fontWeight="800" letterSpacing="-6" fill={`url(#${id}-g)`} fontFamily="ui-sans-serif, system-ui">
          {album.title.slice(0, 3).toLowerCase()}
        </text>
      );
      break;
  }
  return (
    <svg className={className} viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={b} />
          <stop offset="1" stopColor={c} />
        </linearGradient>
        <radialGradient id={`${id}-v`} cx="0.5" cy="0.4" r="0.8">
          <stop offset="0.6" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.45" />
        </radialGradient>
      </defs>
      <rect width="200" height="200" fill={bg} />
      {body}
      <rect width="200" height="200" fill={`url(#${id}-v)`} />
      <text x="12" y="24" fontSize="11" fontWeight="700" letterSpacing="1.4" fill="#fff" fillOpacity="0.92" fontFamily="ui-sans-serif, system-ui">
        {album.artist.toUpperCase()}
      </text>
      <text x="12" y="188" fontSize="10" fontWeight="500" letterSpacing="0.6" fill="#fff" fillOpacity="0.72" fontFamily="ui-sans-serif, system-ui">
        {album.title}
      </text>
    </svg>
  );
}

/* a landscape at some hour: a sky, a sun, three ridges going back into
   haze, and sometimes water that holds the light */
export function PhotoArt({ photo, className }: { photo: Photo; className?: string }) {
  if (photo.src) return <img className={className} src={photo.src} alt={photo.title} draggable={false} />;
  const r = seeded(photo.seed * 7919);
  const h = Math.floor(r() * 360);
  const id = `p-${photo.id}`;
  const sky1 = hsl(h, 60, 22 + r() * 30);
  const sky2 = hsl(h + 50, 80, 72);
  const sunY = 70 + r() * 70;
  const water = r() < 0.5;
  const ridge = (base: number, amp: number, k: number) => {
    let d = `M0 ${base}`;
    for (let x = 0; x <= 300; x += 20) d += ` L${x} ${base - Math.abs(Math.sin(x / 40 + k)) * amp - r() * amp * 0.4}`;
    return d + " L300 200 L0 200 Z";
  };
  return (
    <svg className={className} viewBox="0 0 300 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label={photo.title}>
      <defs>
        <linearGradient id={`${id}-s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky1} />
          <stop offset="1" stopColor={sky2} />
        </linearGradient>
      </defs>
      <rect width="300" height="200" fill={`url(#${id}-s)`} />
      <circle cx={60 + r() * 180} cy={sunY} r={16 + r() * 14} fill={hsl(h + 60, 95, 88)} fillOpacity="0.9" />
      <path d={ridge(130, 36, r() * 6)} fill={hsl(h + 20, 30, 52)} fillOpacity="0.55" />
      <path d={ridge(150, 30, r() * 6)} fill={hsl(h + 10, 35, 34)} fillOpacity="0.8" />
      <path d={ridge(170, 22, r() * 6)} fill={hsl(h, 40, 16)} />
      {water && <rect y="172" width="300" height="28" fill={hsl(h + 40, 50, 30)} fillOpacity="0.85" />}
      {water && <rect x="0" y="176" width="300" height="2" fill={hsl(h + 60, 95, 88)} fillOpacity="0.4" />}
    </svg>
  );
}
