/* ══ The sound of a page ════════════════════════════════════════════════
   A page turning is not a hiss. Listen close and it is three things:
   crackle — hundreds of tiny bright clicks as the fibres flex, thickest
   while the page is bending fastest; under it a soft rush of air as the
   sheet sweeps over; and at the end a flat, papery slap as it lands, with
   a last scatter of crackle. Each of those is built here sample by
   sample, a few takes of it the first time a page turns, so no two turns
   sound quite the same. Nothing to download.

   Quiet: a tenth of full volume, and only ever started by the reader's
   own hand, so the browser allows it. */

const VOLUME = 0.1;
const TAKES = 5;
/* the length of a take, and where in it the page lands */
const LEN = 0.8;
const LAND = 0.74;

/* a page turn, as samples */
export function paper(rate: number, seed: number) {
  let s = seed >>> 0 || 1;
  const rnd = () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
  const n = Math.floor(rate * LEN);
  const out = new Float32Array(n);
  const land = LAND * rate;

  /* how hard the page is working at each moment: a quick rise as it is
     lifted and bent, easing off as it goes over, then the landing */
  const motion = (t: number) => {
    const lift = Math.exp(-Math.pow((t - 0.12) / 0.09, 2));
    const over = 0.45 * Math.exp(-Math.pow((t - 0.38) / 0.2, 2));
    const down = 0.7 * Math.exp(-Math.pow((t - LAND + 0.03) / 0.05, 2));
    return Math.min(1, lift + over + down) * (t < 0.01 ? t / 0.01 : 1);
  };

  /* the rush of air: noise, darkened, swelling with the motion */
  let lp1 = 0;
  let lp2 = 0;
  let hp = 0;
  let prev = 0;
  const kAir = 1 - Math.exp((-2 * Math.PI * 1400) / rate);
  const kHp = Math.exp((-2 * Math.PI * 180) / rate);
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    const w = rnd() * 2 - 1;
    lp1 += kAir * (w - lp1);
    lp2 += kAir * (lp1 - lp2);
    hp = kHp * (hp + lp2 - prev);
    prev = lp2;
    const m = motion(t);
    out[i] = hp * 0.55 * m * m;
  }

  /* the crackle: little clicks of bright noise, each dying away in a
     millisecond or two, as many as the bending calls for */
  const crack = new Float32Array(n);
  let t = 0;
  while (t < LEN) {
    const m = motion(t);
    const rateNow = 60 + 2600 * m;
    t += -Math.log(1 - rnd()) / rateNow;
    if (t >= LEN) break;
    const at = Math.floor(t * rate);
    const amp = Math.pow(rnd(), 2.2) * (0.25 + 0.75 * motion(t)) * 0.9;
    const len = Math.floor(rate * (0.0004 + rnd() * 0.0022));
    const decay = Math.exp(-6 / len);
    let e = amp;
    let last = 0;
    for (let k = 0; k < len && at + k < n; k++) {
      const v = rnd() * 2 - 1;
      /* differenced, so the clicks are bright, like dry fibres */
      crack[at + k]! += (v - last) * e * 0.5;
      last = v;
      e *= decay;
    }
  }
  /* paper crackles in the upper middle, not up in the hiss: take the very
     top off before it joins the rest */
  let c1 = 0;
  let c2 = 0;
  const kCrack = 1 - Math.exp((-2 * Math.PI * 7000) / rate);
  for (let i = 0; i < n; i++) {
    c1 += kCrack * (crack[i]! - c1);
    c2 += kCrack * (c1 - c2);
    out[i]! += c2 * 1.6;
  }

  /* the landing: a short flat slap of air pushed out from under the page,
     low and quick, with its own crisp edge */
  let body = 0;
  const kBody = 1 - Math.exp((-2 * Math.PI * 520) / rate);
  const start = Math.floor(land);
  const slap = Math.floor(rate * 0.09);
  for (let k = 0; k < slap && start + k < n; k++) {
    const w = rnd() * 2 - 1;
    body += kBody * (w - body);
    const env = Math.exp(-k / (rate * 0.018));
    const edge = k < rate * 0.004 ? w * Math.exp(-k / (rate * 0.0012)) * 0.2 : 0;
    out[start + k]! += body * 1.5 * env + edge;
  }

  /* to a common loudness, set by the turn rather than its loudest click:
     level to the body of the sound, then round off whatever sticks out */
  let sum = 0;
  for (let i = 0; i < n; i++) sum += out[i]! * out[i]!;
  const rms = Math.sqrt(sum / n) || 1;
  for (let i = 0; i < n; i++) out[i] = Math.tanh((out[i]! / rms) * 0.22);
  let peak = 0;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(out[i]!));
  const g = peak > 0 ? 0.9 / peak : 1;
  const fade = Math.floor(rate * 0.02);
  for (let i = 0; i < n; i++) {
    const edge = Math.min(1, i / 64, (n - 1 - i) / fade);
    out[i] = out[i]! * g * edge;
  }
  return out;
}

let ctx: AudioContext | null = null;
let out: GainNode | null = null;
let takes: AudioBuffer[] = [];

function setup() {
  if (ctx) return ctx;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  out = ctx.createGain();
  out.gain.value = VOLUME;
  out.connect(ctx.destination);
  takes = Array.from({ length: TAKES }, (_, k) => {
    const data = paper(ctx!.sampleRate, 0x9e3779b1 * (k + 1));
    const buf = ctx!.createBuffer(1, data.length, ctx!.sampleRate);
    buf.copyToChannel(data, 0);
    return buf;
  });
  return ctx;
}

let lastTake = -1;

/* one page turning over `ms` milliseconds, starting `delay` from now; the
   take is stretched a little so it lands when the page does */
export function rustle(ms = 900, delay = 0, weight = 1) {
  if (typeof window === "undefined") return;
  const c = setup();
  if (!c || !out || !takes.length) return;
  if (c.state === "suspended") void c.resume();
  let k = Math.floor(Math.random() * takes.length);
  if (k === lastTake) k = (k + 1) % takes.length;
  lastTake = k;
  const src = c.createBufferSource();
  src.buffer = takes[k]!;
  src.playbackRate.value = Math.max(0.85, Math.min(1.2, (LAND * 1000) / Math.max(200, ms * 0.96))) * (0.97 + Math.random() * 0.06);
  const g = c.createGain();
  g.gain.value = weight;
  src.connect(g).connect(out);
  src.start(c.currentTime + delay / 1000 + 0.005);
}
