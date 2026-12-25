/* ══ Snow on the front page ══════════════════════════════════════════════
   One canvas over the page, under the corner controls. Flakes come down
   from the top, a few at a time, drifting with a slow wind. Where they
   land, snow builds up:

   - on the two buttons of whichever chapter is in, following the pill's
     shape: it heaps in the middle and slides off the round ends;
   - on the ghost's head, read off the ghost's own pixels every frame, so
     it sits on whatever the ghost has on (headphones, a party hat) and
     goes up and down with it; when the ghost hops the snow is thrown off;
   - on the ground along the bottom of the screen, which fills slowly
     whether or not you are watching, and keeps what is brushed off the
     buttons.

   Snow on the buttons and the ghost is brushed off by the pointer: it
   breaks into a puff that falls on to whatever is below, usually the
   ground. Snow that has nowhere to rest slides off the edges.

   The ground can be played with. Press in it and drag: a snowball forms
   and grows as it rolls, eating the snow it passes over and leaving a
   track. Lift it and let go over another ball to stack it. Two stacked is
   a snowman, and the top one gets a face that looks towards you; three
   and it has buttons and twig arms too.

   Everything is per column: a surface is a row of columns a few pixels
   wide, each holding a height of snow, and each frame the heights settle
   so no slope is steeper than snow will stand. */

type Flake = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  a: number;
  ph: number;
  /* far flakes are small, slow and pass behind everything */
  far: boolean;
  /* loose snow, thrown or brushed off, falls under gravity */
  loose: boolean;
  /* where loose snow came from; it does not settle back there */
  src?: Surf;
};

type Surf = {
  el: HTMLElement;
  kind: "pill" | "pixels";
  n: number;
  colW: number;
  left: number;
  h: Float32Array;
  base: Float32Array;
  cap: number;
  shown: boolean;
  mean: number;
  spill: number;
  ctx?: CanvasRenderingContext2D | null;
};

type Ball = {
  x: number;
  y: number;
  r: number;
  rot: number;
  vy: number;
  on: Ball | null;
  held: boolean;
  /* where it is being lowered to, after being dropped on to a stack */
  seat: number;
  specks: [number, number, number][];
};

export type SnowHooks = { onSnowman?: () => void };

const TAU = Math.PI * 2;
const G = 900;
const GROUND_COL = 3;
const MAX_LOOSE = 520;
const MAX_BALLS = 12;

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function startSnow(canvas: HTMLCanvasElement, hooks: SnowHooks = {}) {
  const ctx = canvas.getContext("2d")!;
  let W = 0;
  let H = 0;
  let dpr = 1;
  let ground = new Float32Array(0);
  let groundCap = 36;
  let gN = 0;
  /* a fixed lie of the land, so the ground drifts rather than rising flat */
  const lie = [rand(0, TAU), rand(0, TAU), rand(0, TAU)];

  const flakes: Flake[] = [];
  const surfs = new Map<HTMLElement, Surf>();
  const balls: Ball[] = [];
  let made = 0;
  let snowmen = 0;

  const pointer = { x: -999, y: -999, vx: 0, vy: 0, t: 0, down: false };
  let held: Ball | null = null;

  /* ── sizes ───────────────────────────────────────────────────────── */
  const resize = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const n = Math.ceil(w / GROUND_COL) + 2;
    const next = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const old = gN ? ground[Math.min(gN - 1, Math.floor((i / n) * gN))]! : 7 + Math.sin(i * 0.05 + lie[0]!) * 2;
      next[i] = old;
    }
    ground = next;
    gN = n;
    W = w;
    H = h;
    groundCap = clamp(H * 0.045, 24, 40);
    const want = Math.round(clamp((W * H) / 15000, 40, 120));
    while (flakes.filter((f) => !f.loose).length < want) flakes.push(spawn(true));
  };

  const spawn = (anywhere = false): Flake => {
    const far = Math.random() < 0.35;
    const r = far ? rand(0.6, 1.3) : rand(1.1, 2.7);
    return {
      x: rand(-20, W + 20),
      y: anywhere ? rand(-H * 0.1, H * 0.9) : rand(-30, -6),
      vx: 0,
      vy: far ? rand(14, 26) : 18 + r * rand(9, 14),
      r,
      a: far ? rand(0.25, 0.45) : rand(0.6, 0.95),
      ph: rand(0, TAU),
      far,
      loose: false,
    };
  };

  const loose = (x: number, y: number, vx: number, vy: number, src?: Surf, r = rand(1, 2.1)) => {
    if (flakes.length > MAX_LOOSE + 140) return;
    flakes.push({ x, y, vx, vy, r, a: 0.95, ph: 0, far: false, loose: true, src });
  };

  /* ── the ground ──────────────────────────────────────────────────── */
  const gi = (x: number) => clamp(Math.round(x / GROUND_COL), 0, gN - 1);
  const groundTop = (x: number) => {
    const f = clamp(x / GROUND_COL, 0, gN - 1);
    const i = Math.floor(f);
    const j = Math.min(gN - 1, i + 1);
    return H - (ground[i]! + (ground[j]! - ground[i]!) * (f - i));
  };
  const addGround = (x: number, amount: number) => {
    const i = gi(x);
    for (let k = -5; k <= 5; k++) {
      const j = i + k;
      if (j < 0 || j >= gN) continue;
      ground[j] = Math.min(groundCap * 1.15, ground[j]! + amount * 0.17 * Math.exp(-(k * k) / 8));
    }
  };

  /* ── surfaces ────────────────────────────────────────────────────── */
  const find = () => {
    const els = [...document.querySelectorAll<HTMLElement>(".front .cta, .front .mark canvas")];
    for (const el of els) {
      if (surfs.has(el)) continue;
      surfs.set(el, {
        el,
        kind: el.tagName === "CANVAS" ? "pixels" : "pill",
        n: 0,
        colW: 2,
        left: 0,
        h: new Float32Array(0),
        base: new Float32Array(0),
        cap: el.tagName === "CANVAS" ? 7 : 9,
        shown: false,
        mean: NaN,
        spill: 0,
      });
    }
    for (const el of surfs.keys()) if (!el.isConnected) surfs.delete(el);
  };

  /* everything on a surface comes off as loose snow, as when its chapter goes */
  const shed = (s: Surf, part: number, vy: number) => {
    for (let i = 0; i < s.n; i++) {
      const take = s.h[i]! * part;
      if (take <= 0.05) continue;
      s.h[i] = s.h[i]! - take;
      const x = s.left + (i + 0.5) * s.colW;
      const y = (Number.isFinite(s.base[i]!) ? s.base[i]! : 0) - s.h[i]!;
      for (let k = 0; k < take * s.colW * 0.32; k++) loose(x + rand(-1, 1), y - rand(0, take), rand(-30, 30), vy + rand(-50, 10), s);
    }
  };

  const shape = (s: Surf, r: DOMRect) => {
    const n = Math.max(1, Math.round(r.width / 2));
    if (n !== s.n) {
      const h = new Float32Array(n);
      for (let i = 0; i < n; i++) h[i] = s.n ? s.h[Math.min(s.n - 1, Math.floor((i / n) * s.n))]! : 0;
      s.h = h;
      s.base = new Float32Array(n);
      s.n = n;
    }
    s.colW = r.width / n;
    s.left = r.left;
    if (s.kind === "pill") {
      const R = r.height / 2;
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * s.colW;
        const d = Math.min(x, r.width - x);
        s.base[i] = r.top + (d < R ? R - Math.sqrt(Math.max(0, R * R - (R - d) * (R - d))) : 0);
      }
      return;
    }
    /* the ghost: the first solid pixel down each column of its own canvas */
    const c = s.el as HTMLCanvasElement;
    if (s.ctx === undefined) s.ctx = c.getContext("2d");
    const cw = c.width;
    const ch = c.height;
    let data: Uint8ClampedArray | null = null;
    try {
      if (s.ctx && cw && ch) data = s.ctx.getImageData(0, 0, cw, ch).data;
    } catch {
      s.ctx = null;
    }
    if (!data) {
      s.base.fill(Infinity);
      return;
    }
    const sx = cw / r.width;
    const sy = r.height / ch;
    for (let i = 0; i < n; i++) {
      const px = Math.min(cw - 1, Math.floor((i + 0.5) * s.colW * sx));
      let y = -1;
      for (let py = 0; py < ch; py++) {
        if (data[(py * cw + px) * 4 + 3]! > 150) {
          y = py;
          break;
        }
      }
      s.base[i] = y < 0 ? Infinity : r.top + y * sy;
    }
  };

  const deposit = (s: Surf, i: number, amount: number) => {
    for (let k = -1; k <= 1; k++) {
      const j = i + k;
      if (j < 0 || j >= s.n || !Number.isFinite(s.base[j]!)) continue;
      s.h[j] = Math.min(s.cap, s.h[j]! + amount * (k ? 0.25 : 0.5));
    }
  };

  /* no slope steeper than snow will stand; what goes over an edge falls */
  const settle = (s: Surf) => {
    const step = s.colW * 1.05;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < s.n - 1; i++) {
        const a = pass ? s.n - 2 - i : i;
        const b = a + 1;
        const ba = s.base[a]!;
        const bb = s.base[b]!;
        if (!Number.isFinite(ba) && !Number.isFinite(bb)) continue;
        if (!Number.isFinite(bb)) {
          spillAt(s, a, Math.max(0, s.h[a]! - 0.8) * 0.5, 1);
          continue;
        }
        if (!Number.isFinite(ba)) {
          spillAt(s, b, Math.max(0, s.h[b]! - 0.8) * 0.5, -1);
          continue;
        }
        const d = bb - s.h[b]! - (ba - s.h[a]!);
        if (d > step && s.h[a]! > 0) {
          const m = Math.min(s.h[a]!, (d - step) / 2);
          s.h[a] = s.h[a]! - m;
          s.h[b] = s.h[b]! + m;
        } else if (d < -step && s.h[b]! > 0) {
          const m = Math.min(s.h[b]!, (-d - step) / 2);
          s.h[b] = s.h[b]! - m;
          s.h[a] = s.h[a]! + m;
        }
      }
    }
    spillAt(s, 0, Math.max(0, s.h[0]! - 1.2) * 0.4, -1);
    spillAt(s, s.n - 1, Math.max(0, s.h[s.n - 1]! - 1.2) * 0.4, 1);
  };

  const spillAt = (s: Surf, i: number, m: number, side: number) => {
    if (m <= 0) return;
    s.h[i] = s.h[i]! - m;
    s.spill += m * s.colW;
    while (s.spill > 2.6) {
      s.spill -= 2.6;
      const x = s.left + (i + 0.5 + side) * s.colW;
      const y = (Number.isFinite(s.base[i]!) ? s.base[i]! : H) - s.h[i]!;
      loose(x, y, side * rand(10, 40), rand(0, 20), s);
    }
  };

  /* ── where a falling bit of snow lands ───────────────────────────── */
  const land = (f: Flake, y0: number): boolean => {
    for (const s of surfs.values()) {
      if (!s.shown || s === f.src || f.x < s.left || f.x >= s.left + s.n * s.colW) continue;
      const i = Math.floor((f.x - s.left) / s.colW);
      const b = s.base[i]!;
      if (!Number.isFinite(b)) continue;
      const top = b - s.h[i]!;
      if (y0 <= top + 0.5 && f.y >= top) {
        /* on the round ends of a pill a flake glances off */
        const l = s.base[Math.max(0, i - 1)]!;
        const r = s.base[Math.min(s.n - 1, i + 1)]!;
        const slope = Number.isFinite(l) && Number.isFinite(r) ? (r - l) / (2 * s.colW) : 9;
        if (Math.abs(slope) > 1.4 && Math.random() < 0.85) {
          f.vx += Math.sign(slope) * 30;
          f.y = top - 0.2;
          return false;
        }
        deposit(s, i, f.r * (f.loose ? 0.5 : 1.7));
        return true;
      }
    }
    for (const b of balls) {
      if (b.held) continue;
      const dx = f.x - b.x;
      if (Math.abs(dx) < b.r * 0.8 && f.y >= b.y - Math.sqrt(b.r * b.r - dx * dx) && y0 < b.y - b.r * 0.4) return true;
    }
    if (f.y >= groundTop(f.x)) {
      addGround(f.x, f.r * (f.loose ? 0.9 : 1.2));
      return true;
    }
    return false;
  };

  /* ── the pointer ─────────────────────────────────────────────────── */
  const sweep = (x: number, y: number, vx: number, vy: number) => {
    const speed = Math.hypot(vx, vy);
    const R = 16;
    for (const s of surfs.values()) {
      if (!s.shown || x < s.left - R || x > s.left + s.n * s.colW + R) continue;
      for (let i = 0; i < s.n; i++) {
        const cx = s.left + (i + 0.5) * s.colW;
        const d = Math.abs(cx - x);
        if (d > R || s.h[i]! <= 0.05) continue;
        const b = s.base[i]!;
        if (!Number.isFinite(b)) continue;
        const top = b - s.h[i]!;
        if (y < top - 16 || y > b + 12) continue;
        const take = s.h[i]! * Math.min(1, 0.7 + speed * 0.002) * Math.min(1, (1 - d / R) * 2.2);
        s.h[i] = s.h[i]! - take;
        for (let k = 0; k < take * s.colW * 0.4; k++) loose(cx + rand(-1, 1), top + rand(0, take), vx * 0.25 + rand(-40, 40), Math.min(vy * 0.2, 0) - rand(40, 130), s);
      }
    }
  };

  const topBall = (x: number, y: number, except?: Ball) => {
    let best: Ball | null = null;
    for (const b of balls) {
      if (b === except || b.held || balls.some((o) => o.on === b)) continue;
      if (Math.hypot(x - b.x, y - b.y) < b.r + 6 && (!best || b.y < best.y)) best = b;
    }
    return best;
  };

  /* the ball a dropped or falling ball would sit on: one with nothing on
     it, more or less under it, not far below */
  const seatFor = (b: Ball) => {
    let best: Ball | null = null;
    for (const o of balls) {
      if (o === b || o.held || balls.some((u) => u.on === o)) continue;
      let c: Ball | null = o;
      while (c && c !== b) c = c.on;
      if (c === b) continue;
      const dx = Math.abs(o.x - b.x);
      const gap = o.y - o.r - (b.y + b.r);
      if (dx < Math.max(o.r, b.r) * 0.9 && gap < 70 && b.y < o.y && (!best || o.y < best.y)) best = o;
    }
    return best;
  };

  const blocked = (t: EventTarget | null) =>
    !!(t as Element | null)?.closest?.("a, button, input, textarea, select, label, [role='button'], .mark, .pst, .island, [data-no-snow]");

  const canRoll = (x: number, y: number) => ground[gi(x)]! >= 6 && y >= groundTop(x) - 14;

  const onDown = (e: PointerEvent) => {
    if (e.button !== 0 || blocked(e.target)) return;
    const b = topBall(e.clientX, e.clientY);
    if (b) {
      held = b;
      b.on = null;
    } else if (canRoll(e.clientX, e.clientY) && balls.length < MAX_BALLS) {
      const r = 5;
      held = { x: e.clientX, y: groundTop(e.clientX) - r * 0.82, r, rot: 0, vy: 0, on: null, held: true, seat: 0, specks: specks() };
      balls.push(held);
      made++;
    } else return;
    held.held = true;
    pointer.down = true;
    e.preventDefault();
    document.documentElement.classList.add("snow-grabbing");
  };

  const onUp = () => {
    if (!held) return;
    const b = held;
    held = null;
    b.held = false;
    pointer.down = false;
    document.documentElement.classList.remove("snow-grabbing");
    const under = seatFor(b);
    if (under) {
      b.on = under;
      b.seat = 0;
    }
  };

  const onMove = (e: PointerEvent) => {
    const now = performance.now();
    const dt = Math.max(1, now - pointer.t) / 1000;
    const vx = (e.clientX - pointer.x) / dt;
    const vy = (e.clientY - pointer.y) / dt;
    const dx = e.clientX - pointer.x;
    const px = pointer.t ? pointer.x : e.clientX;
    const py = pointer.t ? pointer.y : e.clientY;
    pointer.vx = pointer.t ? clamp(vx, -3000, 3000) : 0;
    pointer.vy = pointer.t ? clamp(vy, -3000, 3000) : 0;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.t = now;
    if (held) {
      roll(held, e.clientX, e.clientY, dx);
      e.preventDefault();
      return;
    }
    /* along the whole way the pointer came, not just where it is now */
    const steps = Math.min(40, Math.ceil(Math.hypot(e.clientX - px, e.clientY - py) / 6));
    for (let k = 1; k <= steps; k++) sweep(px + ((e.clientX - px) * k) / steps, py + ((e.clientY - py) * k) / steps, pointer.vx, pointer.vy);
    const grab = !blocked(e.target) && (!!topBall(e.clientX, e.clientY) || canRoll(e.clientX, e.clientY));
    document.documentElement.classList.toggle("snow-grab", grab);
  };

  /* a held ball follows the pointer; down in the snow it rolls and grows */
  const roll = (b: Ball, x: number, y: number, dx: number) => {
    const rMax = clamp(H * 0.055, 26, 46);
    const gt = groundTop(x);
    if (y > gt - b.r * 1.8) {
      b.x = x;
      b.rot += dx / Math.max(4, b.r);
      const reach = b.r * 0.8;
      let took = 0;
      const d = Math.abs(dx);
      for (let cx = x - reach; cx <= x + reach; cx += GROUND_COL) {
        const i = gi(cx);
        const t = Math.min(ground[i]!, d * 0.2);
        ground[i] = ground[i]! - t;
        took += t * GROUND_COL;
      }
      if (b.r < rMax) b.r = Math.min(rMax, Math.sqrt(b.r * b.r + (took * 1.3) / Math.PI));
      b.y = groundTop(x) - b.r * 0.82;
    } else {
      b.x = x;
      b.y = y;
    }
  };

  /* blocks whose touches the chapters must not read as a swipe */
  const onTouchStart = (e: TouchEvent) => {
    const t = e.touches[0];
    if (!t || blocked(e.target)) return;
    if (topBall(t.clientX, t.clientY) || canRoll(t.clientX, t.clientY)) e.stopPropagation();
  };
  const onTouchMove = (e: TouchEvent) => {
    if (held) e.preventDefault();
  };

  const specks = (): [number, number, number][] => Array.from({ length: 7 }, () => [rand(0, TAU), rand(0.25, 0.85), rand(0.5, 1.1)]);

  /* ── the clock ───────────────────────────────────────────────────── */
  let last = performance.now();
  let raf = 0;
  let clock = 0;
  let hintAlpha = 0;

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += dt;
    if (document.hidden) return;
    if (Math.floor(clock * 2) !== Math.floor((clock - dt) * 2)) find();

    /* the ground fills by itself, slowly, and settles */
    for (let i = 0; i < gN; i++) {
      const v = ground[i]!;
      const lieAt = 0.75 + 0.25 * Math.sin(i * 0.021 + lie[0]!) * Math.sin(i * 0.007 + lie[1]!) + 0.1 * Math.sin(i * 0.06 + lie[2]!);
      if (v < groundCap * lieAt) ground[i] = v + dt * 0.9 * Math.sqrt(1 - v / (groundCap * lieAt) + 0.02) * (0.85 + Math.random() * 0.3);
    }
    /* and rounds off, so a heap is a drift and not a cone */
    for (let i = 1; i < gN - 1; i++) ground[i] = ground[i]! + (ground[i - 1]! + ground[i + 1]! - 2 * ground[i]!) * 0.08;
    for (let pass = 0; pass < 2; pass++) {
      for (let k = 0; k < gN - 1; k++) {
        const i = pass ? gN - 2 - k : k;
        const d = ground[i]! - ground[i + 1]!;
        const step = GROUND_COL * 0.4;
        if (Math.abs(d) > step) {
          const m = (Math.abs(d) - step) * 0.3 * Math.sign(d);
          ground[i] = ground[i]! - m;
          ground[i + 1] = ground[i + 1]! + m;
        }
      }
    }

    /* surfaces: where they are, and whether their chapter is in */
    for (const s of surfs.values()) {
      const r = s.el.getBoundingClientRect();
      const live = r.width > 0 && !!s.el.closest(".ch.is-in") && r.bottom > 0 && r.top < H;
      if (!live) {
        if (s.shown) shed(s, 1, 20);
        s.shown = false;
        s.mean = NaN;
        continue;
      }
      s.shown = true;
      shape(s, r);
      /* a fine even dusting, as well as the flakes you can see land */
      const dust = s.kind === "pill" ? 0.16 : 0.13;
      for (let i = 0; i < s.n; i++) {
        if (!Number.isFinite(s.base[i]!) || s.h[i]! >= s.cap) continue;
        const grain = 0.7 + 0.3 * Math.sin(i * 0.9 + lie[0]!) * Math.sin(i * 0.37 + lie[1]!);
        s.h[i] = s.h[i]! + dt * dust * grain * (1 - s.h[i]! / s.cap);
      }
      if (s.kind === "pixels") {
        /* the ghost hopping throws its snow off */
        let sum = 0;
        let k = 0;
        for (let i = 0; i < s.n; i++) {
          if (!Number.isFinite(s.base[i]!)) continue;
          sum += s.base[i]!;
          k++;
        }
        const mean = k ? sum / k : NaN;
        const dy = mean - s.mean;
        if (dy < -0.9) shed(s, Math.min(0.6, -dy * 0.12), (dy / dt) * 0.9);
        s.mean = mean;
      }
      settle(s);
    }

    /* flakes and loose snow */
    const wind = Math.sin(clock * 0.07) * 14 + Math.sin(clock * 0.029 + 1) * 9;
    for (let k = flakes.length - 1; k >= 0; k--) {
      const f = flakes[k]!;
      const y0 = f.y;
      if (f.loose) {
        f.vy += G * dt;
        f.vx *= 1 - 1.2 * dt;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
      } else {
        f.ph += dt * (0.8 + f.r * 0.2);
        const sway = Math.sin(f.ph) * (f.far ? 6 : 14);
        f.vx += (wind * (f.far ? 0.6 : 1) + sway - f.vx) * Math.min(1, dt * 1.6);
        const dxp = f.x - pointer.x;
        const dyp = f.y - pointer.y;
        const d2 = dxp * dxp + dyp * dyp;
        if (!f.far && d2 < 80 * 80) {
          const sp = Math.min(900, Math.hypot(pointer.vx, pointer.vy));
          const push = (1 - Math.sqrt(d2) / 80) * sp * 0.04;
          f.vx += (dxp / (Math.sqrt(d2) + 1)) * push + pointer.vx * 0.01 * (1 - Math.sqrt(d2) / 80);
        }
        f.x += f.vx * dt;
        f.y += f.vy * dt;
      }
      const gone = f.x < -40 || f.x > W + 40 || f.y > H + 10;
      /* far flakes go behind the ground's edge; near ones land */
      const landed = f.far ? f.y > groundTop(f.x) - 2 : land(f, y0);
      if (landed || gone) {
        if (f.loose) flakes.splice(k, 1);
        else Object.assign(f, spawn());
      }
    }

    /* balls */
    for (const b of balls) {
      if (b.held) continue;
      if (b.on) {
        if (!balls.includes(b.on) || b.on.held) {
          b.on = null;
          continue;
        }
        const target = b.on.y - (b.on.r + b.r) * 0.84;
        b.x += (b.on.x - b.x) * Math.min(1, dt * 14);
        b.seat = Math.min(1, b.seat + dt * 5);
        b.y += (target - b.y) * Math.min(1, dt * 16);
        b.vy = 0;
        continue;
      }
      b.vy += G * dt;
      b.y += b.vy * dt;
      const under = seatFor(b);
      if (under && b.vy > 0 && b.y + b.r * 0.9 > under.y - under.r * 0.84) {
        b.on = under;
        b.vy = 0;
        continue;
      }
      const floor = groundTop(b.x) - b.r * 0.82;
      if (b.y >= floor) {
        b.y = floor;
        b.vy = 0;
      }
    }
    /* a snowman of three, the first time, is worth a word */
    let tallest = 0;
    for (const b of balls) {
      let n = 1;
      for (let c = b.on; c; c = c.on) n++;
      tallest = Math.max(tallest, n);
    }
    if (tallest >= 3 && snowmen < 1) {
      snowmen++;
      hooks.onSnowman?.();
    }

    draw(dt);
  };

  /* ── drawing ─────────────────────────────────────────────────────── */
  const snowPath = (xs: (i: number) => number, top: (i: number) => number, base: (i: number) => number, from: number, to: number) => {
    ctx.beginPath();
    ctx.moveTo(xs(from), base(from));
    ctx.lineTo(xs(from), top(from));
    for (let i = from + 1; i <= to; i++) {
      const mx = (xs(i - 1) + xs(i)) / 2;
      const my = (top(i - 1) + top(i)) / 2;
      ctx.quadraticCurveTo(xs(i - 1), top(i - 1), mx, my);
    }
    ctx.lineTo(xs(to), top(to));
    ctx.lineTo(xs(to), base(to));
    for (let i = to; i >= from; i--) ctx.lineTo(xs(i), base(i));
    ctx.closePath();
  };

  let soft = new Float32Array(0);
  const drawSurf = (s: Surf) => {
    /* drawn from a softened copy of the heights, so a pile reads as one */
    if (soft.length < s.n) soft = new Float32Array(s.n * 2);
    for (let j = 0; j < s.n; j++) {
      const a = s.h[Math.max(0, j - 1)]!;
      const c = s.h[Math.min(s.n - 1, j + 1)]!;
      soft[j] = (a + 2 * s.h[j]! + c) / 4;
    }
    const has = (j: number) => soft[j]! >= 0.2 && Number.isFinite(s.base[j]!);
    let i = 0;
    while (i < s.n) {
      while (i < s.n && !has(i)) i++;
      const from = i;
      while (i < s.n && has(i)) i++;
      const to = i - 1;
      if (to < from + 1) continue;
      const xs = (j: number) => s.left + (j + 0.5) * s.colW;
      const base = (j: number) => s.base[j]! + 0.6;
      const top = (j: number) => s.base[j]! - soft[j]! - 0.4;
      snowPath(xs, top, base, Math.max(0, from - 0), to);
      let hi = Infinity;
      let lo = -Infinity;
      for (let j = from; j <= to; j++) {
        hi = Math.min(hi, top(j));
        lo = Math.max(lo, base(j));
      }
      const g = ctx.createLinearGradient(0, hi, 0, lo);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(1, "#d4e0f2");
      ctx.fillStyle = g;
      ctx.shadowColor = "rgba(0,0,0,0.35)";
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 1;
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
    }
  };

  const drawGround = () => {
    const xs = (i: number) => i * GROUND_COL;
    const top = (i: number) => H - ground[i]!;
    const base = () => H + 2;
    snowPath(xs, top, base, 0, gN - 1);
    const g = ctx.createLinearGradient(0, H - groundCap * 1.2, 0, H);
    g.addColorStop(0, "#f7faff");
    g.addColorStop(0.5, "#e2ebf8");
    g.addColorStop(1, "#c3d2e8");
    ctx.fillStyle = g;
    ctx.shadowColor = "rgba(160,190,255,0.25)";
    ctx.shadowBlur = 14;
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    /* a lit edge, and a few glints that come and go */
    ctx.beginPath();
    for (let i = 0; i < gN; i++) (i ? ctx.lineTo : ctx.moveTo).call(ctx, xs(i), top(i) + 0.5);
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = 1;
    ctx.stroke();
    for (let k = 0; k < 26; k++) {
      const i = Math.floor(((k * 7919) % 997) / 997 * gN);
      const tw = Math.sin(clock * (1.3 + (k % 5) * 0.4) + k * 2.1);
      if (tw < 0.6 || ground[i]! < 5) continue;
      ctx.fillStyle = `rgba(255,255,255,${(tw - 0.6) * 2.4})`;
      ctx.fillRect(xs(i), top(i) + 3 + (k % 4) * 2, 1.4, 1.4);
    }
  };

  const drawBall = (b: Ball) => {
    /* its shadow on the snow */
    if (!b.on) {
      const gt = groundTop(b.x);
      const lift = Math.max(0, gt - (b.y + b.r));
      ctx.fillStyle = `rgba(90,120,170,${0.28 * Math.max(0, 1 - lift / 120)})`;
      ctx.beginPath();
      ctx.ellipse(b.x + 2, gt + 1, b.r * 0.95, b.r * 0.22, 0, 0, TAU);
      ctx.fill();
    }
    const g = ctx.createRadialGradient(b.x - b.r * 0.35, b.y - b.r * 0.4, b.r * 0.1, b.x, b.y, b.r * 1.05);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.65, "#eef3fb");
    g.addColorStop(1, "#bccbe2");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, TAU);
    ctx.fill();
    /* specks that turn with it, so it reads as rolling */
    ctx.fillStyle = "rgba(150,170,205,0.45)";
    for (const [a, d, s] of b.specks) {
      const x = b.x + Math.cos(a + b.rot) * d * b.r;
      const y = b.y + Math.sin(a + b.rot) * d * b.r;
      ctx.beginPath();
      ctx.arc(x, y, s * Math.max(0.8, b.r * 0.045), 0, TAU);
      ctx.fill();
    }
  };

  const coal = (x: number, y: number, r: number) => {
    ctx.fillStyle = "#1d1d22";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  };

  const dress = (stack: Ball[]) => {
    const top = stack[stack.length - 1]!;
    const body = stack[stack.length - 2]!;
    /* twig arms and buttons on the one under the head */
    const wave = Math.sin(clock * 2.2) * 0.08;
    ctx.strokeStyle = "#6e4b2f";
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(1.6, body.r * 0.07);
    for (const side of [-1, 1]) {
      const sx = body.x + side * body.r * 0.82;
      const sy = body.y - body.r * 0.18;
      const a = side < 0 ? Math.PI + 0.5 + wave : -0.5 - wave;
      const L = body.r * 0.95;
      const ex = sx + Math.cos(a) * L;
      const ey = sy + Math.sin(a) * L;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      const fx = sx + Math.cos(a) * L * 0.65;
      const fy = sy + Math.sin(a) * L * 0.65;
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + Math.cos(a - side * 0.7) * L * 0.3, fy + Math.sin(a - side * 0.7) * L * 0.3);
      ctx.stroke();
    }
    if (stack.length >= 3) for (const k of [-0.4, 0, 0.4]) coal(body.x, body.y + k * body.r, Math.max(1.3, body.r * 0.075));
    /* a face that looks your way */
    const look = clamp((pointer.x - top.x) / 300, -1, 1);
    const dir = look >= 0 ? 1 : -1;
    const er = Math.max(1.2, top.r * 0.09);
    coal(top.x - top.r * 0.32 + look * top.r * 0.1, top.y - top.r * 0.2, er);
    coal(top.x + top.r * 0.32 + look * top.r * 0.1, top.y - top.r * 0.2, er);
    ctx.fillStyle = "#f08a24";
    ctx.beginPath();
    const nx = top.x + look * top.r * 0.12;
    const ny = top.y + top.r * 0.04;
    ctx.moveTo(nx, ny - top.r * 0.09);
    ctx.lineTo(nx + dir * top.r * (0.45 + Math.abs(look) * 0.15), ny + top.r * 0.04);
    ctx.lineTo(nx, ny + top.r * 0.09);
    ctx.closePath();
    ctx.fill();
    for (let k = -2; k <= 2; k++) {
      const a = Math.PI / 2 + k * 0.32;
      coal(top.x + look * top.r * 0.08 + Math.cos(a) * top.r * 0.42, top.y + top.r * 0.02 + Math.sin(a) * top.r * 0.42, Math.max(0.9, top.r * 0.05));
    }
  };

  const draw = (dt: number) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    /* far flakes first, behind everything else */
    for (const f of flakes) {
      if (!f.far) continue;
      ctx.fillStyle = `rgba(235,242,255,${f.a})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, TAU);
      ctx.fill();
    }
    drawGround();
    for (const s of surfs.values()) if (s.shown) drawSurf(s);
    /* stacks, bottom up, dressed once there are two */
    const bottoms = balls.filter((b) => !b.on);
    for (const b of bottoms) {
      const stack = [b];
      for (;;) {
        const up = balls.find((o) => o.on === stack[stack.length - 1]);
        if (!up) break;
        stack.push(up);
      }
      for (const s of stack) drawBall(s);
      if (stack.length >= 2) dress(stack);
    }
    /* near flakes and loose snow */
    for (const f of flakes) {
      if (f.far) continue;
      if (f.r > 1.8 && !f.loose) {
        ctx.fillStyle = `rgba(220,232,255,${f.a * 0.12})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * 2.2, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = `rgba(255,255,255,${f.a})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, TAU);
      ctx.fill();
    }
    /* a word on what the ground is for, until a ball has been made */
    const deep = ground[gi(W / 2)]!;
    const want = made === 0 && deep > 14 && !held ? 1 : 0;
    hintAlpha += (want - hintAlpha) * Math.min(1, dt * 2);
    if (hintAlpha > 0.02) {
      ctx.font = "500 12px ui-sans-serif, system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = `rgba(200,215,240,${0.7 * hintAlpha})`;
      ctx.fillText("press in the snow and drag to roll a snowball", W / 2, H - Math.max(deep + 18, 62));
    }
  };

  resize();
  find();
  raf = requestAnimationFrame(frame);
  addEventListener("resize", resize);
  addEventListener("pointerdown", onDown);
  addEventListener("pointermove", onMove, { passive: false });
  addEventListener("pointerup", onUp);
  addEventListener("pointercancel", onUp);
  addEventListener("touchstart", onTouchStart, { capture: true, passive: true });
  addEventListener("touchmove", onTouchMove, { passive: false });

  return () => {
    cancelAnimationFrame(raf);
    removeEventListener("resize", resize);
    removeEventListener("pointerdown", onDown);
    removeEventListener("pointermove", onMove);
    removeEventListener("pointerup", onUp);
    removeEventListener("pointercancel", onUp);
    removeEventListener("touchstart", onTouchStart, { capture: true });
    removeEventListener("touchmove", onTouchMove);
    document.documentElement.classList.remove("snow-grab", "snow-grabbing");
  };
}
