/* ══ A page in the air ══════════════════════════════════════════════════
   A real page does not swing round its spine like a door. You take it by
   its edge, the edge lifts first and the rest follows, so for most of the
   turn the page is bent: a curve that rolls over and flattens out as it
   lands. Here a turning page is cut into narrow strips, hinged one to the
   next; each strip leans a little further than the one before it, the
   most at the middle of the turn and none at either end. Each strip takes
   the light by its own angle, so the bend shades the way paper does, and
   the page throws a soft shadow on the one it lifts from and the one it
   falls onto.

   The strips are copies of the page, made when it starts to turn and
   thrown away when it lands; the page itself is hidden in the meantime
   and is already where it will end up.

   Progress, q, runs from 0 (lying on the right) to 1 (lying on the left),
   whichever way the page is going. */

type Mode = "tween" | "spring" | "held";

export type Curl = {
  i: number;
  root: HTMLDivElement;
  segs: HTMLDivElement[];
  shades: HTMLDivElement[];
  casts: [HTMLDivElement, HTMLDivElement];
  rigid: boolean;
  q: number;
  v: number;
  bend: number;
  /* which way it is heading, for the way it bends: +1 over to the left */
  heading: number;
  target: number;
  mode: Mode;
  q0: number;
  t0: number;
  dur: number;
  z0: number;
  z1: number;
};

const BEND = 58;

export function makeCurl(leaf: HTMLElement, host: HTMLElement, i: number, strips: number, rigid: boolean, z0: number, z1: number, q: number): Curl {
  const W = leaf.offsetWidth;
  const H = leaf.offsetHeight;
  const S = rigid ? 1 : strips;
  const w = W / S;
  const root = document.createElement("div");
  root.className = "nb-curl";
  root.setAttribute("aria-hidden", "true");
  root.inert = true;
  if (leaf.dataset.inked !== undefined) root.dataset.inked = "";
  Object.assign(root.style, { left: `${leaf.offsetLeft}px`, top: `${leaf.offsetTop}px`, width: `${W}px`, height: `${H}px` });

  const castR = document.createElement("div");
  castR.className = "nb-cast nb-cast-r";
  const castL = document.createElement("div");
  castL.className = "nb-cast nb-cast-l";
  root.append(castR, castL);

  const front = leaf.querySelector<HTMLElement>(":scope > .nb-front")!;
  const back = leaf.querySelector<HTMLElement>(":scope > .nb-back")!;
  const segs: HTMLDivElement[] = [];
  const shades: HTMLDivElement[] = [];
  let parent: HTMLElement = root;
  for (let k = 0; k < S; k++) {
    const seg = document.createElement("div");
    seg.className = "nb-seg";
    Object.assign(seg.style, { left: k === 0 ? "0px" : `${w}px`, width: `${w}px` });
    for (const [face, x, cls] of [
      [front, -k * w, "nb-win"],
      [back, -(W - (k + 1) * w), "nb-win nb-win-back"],
    ] as const) {
      const win = document.createElement("div");
      win.className = cls;
      const copy = copyFace(face, W, H);
      copy.style.left = `${x}px`;
      const shade = document.createElement("div");
      shade.className = "nb-wshade";
      win.append(copy, shade);
      seg.append(win);
      shades.push(shade);
    }
    parent.append(seg);
    segs.push(seg);
    parent = seg;
  }
  host.append(root);
  const c: Curl = { i, root, segs, shades, casts: [castR, castL], rigid, q, v: 0, bend: 0, heading: 1, target: q, mode: "held", q0: q, t0: 0, dur: 1, z0, z1 };
  render(c);
  return c;
}

function copyFace(face: HTMLElement, W: number, H: number) {
  const copy = face.cloneNode(true) as HTMLElement;
  copy.className = "nb-copy";
  copy.removeAttribute("style");
  Object.assign(copy.style, { width: `${W}px`, height: `${H}px` });
  copy.querySelectorAll("img").forEach((img) => (img.loading = "eager"));
  /* a canvas copies empty; paint what the original holds into it */
  const from = face.querySelectorAll("canvas");
  copy.querySelectorAll("canvas").forEach((cv, j) => {
    const src = from[j];
    if (!src || !src.width) return;
    cv.width = src.width;
    cv.height = src.height;
    cv.getContext("2d")?.drawImage(src, 0, 0);
  });
  return copy;
}

const ease = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);

/* advance one frame; returns true once the page has landed */
export function step(c: Curl, now: number, dt: number) {
  if (c.mode === "tween") {
    if (now < c.t0) return false;
    const t = Math.min(1, (now - c.t0) / c.dur);
    const prev = c.q;
    c.q = c.q0 + (c.target - c.q0) * ease(t);
    c.v = (c.q - prev) / Math.max(dt, 0.001);
    if (t >= 1) c.q = c.target;
  } else if (c.mode === "spring") {
    /* in small steps of real time, so a slow frame does not slow it */
    const k = 150;
    const d = 2 * Math.sqrt(k) * 0.95;
    for (let left = dt; left > 0; left -= 1 / 240) {
      const h = Math.min(left, 1 / 240);
      c.v += (k * (c.target - c.q) - d * c.v) * h;
      c.q += c.v * h;
      if (c.q < 0 || c.q > 1) {
        c.q = Math.max(0, Math.min(1, c.q));
        c.v = 0;
      }
    }
  }
  if (c.mode !== "held" && Math.abs(c.target - c.q) > 1e-4) c.heading = Math.sign(c.target - c.q);
  else if (c.mode === "held" && Math.abs(c.v) > 0.05) c.heading = Math.sign(c.v);
  /* the bend leads the way the page is going, deepest mid-turn */
  const goal = c.rigid ? 0 : c.heading * BEND * Math.sin(Math.PI * c.q);
  c.bend += (goal - c.bend) * (1 - Math.exp(-dt * 14));
  render(c);
  if (c.mode === "held") return false;
  const settled = c.mode === "tween" ? c.q === c.target : Math.abs(c.target - c.q) < 0.002 && Math.abs(c.v) < 0.02;
  if (settled) {
    c.q = c.target;
    c.bend = 0;
    render(c);
  }
  return settled;
}

function render(c: Curl) {
  const S = c.segs.length;
  const base = -180 * c.q;
  let prev = 0;
  const lift = Math.sin(Math.PI * c.q) * 3;
  c.root.style.transform = `translateZ(${(c.z0 + (c.z1 - c.z0) * c.q + lift).toFixed(2)}px)`;
  const dark: number[] = [];
  for (let k = 0; k < S; k++) {
    const f = S === 1 ? 0 : Math.pow(k / (S - 1), 1.35);
    const a = Math.max(-180, Math.min(0, base - c.bend * f));
    c.segs[k]!.style.transform = `rotateY(${(a - prev).toFixed(2)}deg)`;
    prev = a;
    /* standing up out of the light it darkens; flat, it does not */
    dark.push((1 - Math.abs(Math.cos((a * Math.PI) / 180))) * 0.55);
  }
  /* each strip's shade runs from its left hinge to its right one, so the
     bend reads as one smooth curve and not a row of slats */
  for (let k = 0; k < S; k++) {
    const l = ((dark[k - 1] ?? dark[k]!) + dark[k]!) / 2;
    const r = (dark[k]! + (dark[k + 1] ?? dark[k]!)) / 2;
    const g = (x: number) => `rgba(28,20,10,${x.toFixed(3)})`;
    c.shades[k * 2]!.style.background = `linear-gradient(90deg,${g(l)},${g(r)})`;
    c.shades[k * 2 + 1]!.style.background = `linear-gradient(90deg,${g(r)},${g(l)})`;
  }
  const s = Math.sin(Math.PI * c.q);
  c.casts[0].style.opacity = (s * (1 - c.q) * 0.9).toFixed(3);
  c.casts[1].style.opacity = (s * c.q * 0.9).toFixed(3);
}
