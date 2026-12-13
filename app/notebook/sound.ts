/* ══ The sound of a page ════════════════════════════════════════════════
   Made here rather than loaded: a short burst of crinkled noise for the
   paper leaving the pile, swept up in pitch as it lifts, and a soft pat as
   it lands on the other side. Quiet — a tenth of full volume — and only
   ever started by the reader's own hand, so the browser allows it. */

const VOLUME = 0.1;

let ctx: AudioContext | null = null;
let out: GainNode | null = null;
let crinkle: AudioBuffer | null = null;

function setup() {
  if (ctx) return ctx;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  out = ctx.createGain();
  out.gain.value = VOLUME;
  out.connect(ctx.destination);
  /* noise whose loudness itself flickers at random: paper does not hiss,
     it crackles */
  const len = Math.floor(ctx.sampleRate * 0.9);
  crinkle = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = crinkle.getChannelData(0);
  let env = 0;
  let aim = 0;
  for (let i = 0; i < len; i++) {
    if (i % 90 === 0) aim = Math.pow(Math.random(), 3);
    env += (aim - env) * 0.02;
    d[i] = (Math.random() * 2 - 1) * (0.25 + env * 1.6);
  }
  return ctx;
}

/* one page turning over `ms` milliseconds, starting `delay` from now */
export function rustle(ms = 900, delay = 0, weight = 1) {
  if (typeof window === "undefined") return;
  const c = setup();
  if (!c || !out || !crinkle) return;
  if (c.state === "suspended") void c.resume();
  const t = c.currentTime + delay / 1000 + 0.01;
  const dur = Math.max(0.25, ms / 1000);

  /* the lift: a swish that rises as the page comes up off the pile */
  const src = c.createBufferSource();
  src.buffer = crinkle;
  src.playbackRate.value = 0.85 + Math.random() * 0.3;
  const band = c.createBiquadFilter();
  band.type = "bandpass";
  band.Q.value = 0.7;
  band.frequency.setValueAtTime(1400, t);
  band.frequency.exponentialRampToValueAtTime(4200, t + dur * 0.35);
  band.frequency.exponentialRampToValueAtTime(2200, t + dur * 0.8);
  const high = c.createBiquadFilter();
  high.type = "highpass";
  high.frequency.value = 500;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.9 * weight, t + 0.05);
  g.gain.exponentialRampToValueAtTime(0.35 * weight, t + dur * 0.45);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.85);
  src.connect(band).connect(high).connect(g).connect(out);
  src.start(t);
  src.stop(t + dur);

  /* the landing: a low, short pat of air */
  const pat = c.createBufferSource();
  pat.buffer = crinkle;
  const low = c.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = 520;
  const pg = c.createGain();
  const at = t + dur * 0.82;
  pg.gain.setValueAtTime(0.0001, at);
  pg.gain.exponentialRampToValueAtTime(1.4 * weight, at + 0.012);
  pg.gain.exponentialRampToValueAtTime(0.0001, at + 0.11);
  pat.connect(low).connect(pg).connect(out);
  pat.start(at, 0.3);
  pat.stop(at + 0.14);
}
