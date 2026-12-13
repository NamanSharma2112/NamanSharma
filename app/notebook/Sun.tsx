import * as React from "react";

/* ══ Sun through leaves ═════════════════════════════════════════════════
   The desk sits under a tree on a bright day. What falls on it is the
   shadow of branches: soft where the leaves are high, sharper where they
   are close, and never quite still. Each branch is drawn once into an
   image, blurred there, so the browser rasterises it once; after that
   only the images move, and moving an image is cheap. */

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* a leaf, pointing along +x from its stem */
const LEAF = "M0 0C14-11 38-13 62 0C38 13 14 11 0 0Z";

/* one branch: a curve from its root, leaves on alternate sides of it, and
   twigs of their own leaves now and then */
function branch(seed: number, x: number, y: number, angle: number, length: number, size: number) {
  const r = rng(seed);
  const parts: string[] = [];
  const pts: [number, number, number][] = [];
  let a = angle;
  let px = x;
  let py = y;
  const steps = 26;
  for (let i = 0; i <= steps; i++) {
    pts.push([px, py, a]);
    a += (r() - 0.5) * 0.12;
    px += Math.cos(a) * (length / steps);
    py += Math.sin(a) * (length / steps);
  }
  parts.push(`<path d="M${pts.map(([u, v]) => `${u.toFixed(1)} ${v.toFixed(1)}`).join("L")}" fill="none" stroke="#14212e" stroke-width="${(size * 0.09).toFixed(1)}" stroke-linecap="round"/>`);
  pts.forEach(([u, v, b], i) => {
    if (i < 3) return;
    const sides = r() < 0.75 ? [1, -1] : [r() < 0.5 ? 1 : -1];
    for (const side of sides) {
      const k = size * (0.7 + r() * 0.6) * (0.55 + (i / steps) * 0.5);
      const deg = ((b + side * (0.6 + r() * 0.7)) * 180) / Math.PI;
      parts.push(`<path d="${LEAF}" transform="translate(${u.toFixed(1)} ${v.toFixed(1)}) rotate(${deg.toFixed(1)}) scale(${(k / 62).toFixed(3)})"/>`);
    }
  });
  return parts.join("");
}

/* a cluster of branches from one root, as an SVG image, blurred */
function cluster(seed: number, blur: number) {
  const r = rng(seed);
  const W = 1400;
  const H = 1400;
  let out = "";
  const n = 4 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const a = -0.2 + (i / n) * 1.9 + (r() - 0.5) * 0.3;
    out += branch(seed * 31 + i, 220 + r() * 60, 220 + r() * 60, a, 420 + r() * 360, 50 + r() * 26);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><filter id="b" x="0" y="0" width="100%" height="100%"><feGaussianBlur stdDeviation="${blur}"/></filter><radialGradient id="f" cx="0.16" cy="0.16" r="0.84"><stop offset="0.6" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient><mask id="m"><rect width="${W}" height="${H}" fill="url(#f)"/></mask><g mask="url(#m)"><g filter="url(#b)" fill="#14212e">${out}</g></g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/* where the branches come in from, and how close each is to the desk */
const CLUSTERS = [
  { seed: 3, blur: 9, x: "-14%", y: "-18%", w: "93vmax", rot: 0, dur: 9, far: false },
  { seed: 8, blur: 16, x: "62%", y: "-26%", w: "105vmax", rot: 80, dur: 12, far: true },
  { seed: 13, blur: 7, x: "70%", y: "48%", w: "84vmax", rot: 200, dur: 10, far: false },
  { seed: 21, blur: 18, x: "-20%", y: "52%", w: "90vmax", rot: 290, dur: 14, far: true },
  { seed: 34, blur: 12, x: "30%", y: "-40%", w: "72vmax", rot: 110, dur: 11, far: true },
];

export function Sun() {
  const images = React.useMemo(() => CLUSTERS.map((c) => cluster(c.seed, c.blur)), []);
  return (
    <>
      <div className="nb-sun" aria-hidden="true">
        {CLUSTERS.map((c, i) => (
          <span
            key={c.seed}
            className="nb-branch"
            data-far={c.far || undefined}
            style={
              {
                left: `calc(${c.x} - ${c.w} * 0.12)`,
                top: `calc(${c.y} - ${c.w} * 0.12)`,
                width: c.w,
                backgroundImage: images[i],
                "--rot": `${c.rot}deg`,
                "--dur": `${c.dur}s`,
                "--delay": `${-i * 2.3}s`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
      <div className="nb-glow" aria-hidden="true" />
    </>
  );
}
