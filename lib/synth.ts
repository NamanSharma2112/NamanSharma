import { seeded, type Mood } from "@/lib/playground";

/* ══ Sample songs, made on the spot ═════════════════════════════════════
   Until real songs are added, every track is a 30-second sketch rendered
   in the browser from its seed: a chord progression on a soft pad, a bass
   line, a plucked arpeggio and a light beat, through a warm low-pass and a
   little echo. The seed picks the key, the tempo, the progression and the
   patterns, and the album's mood shades them, so each track is its own
   piece and an album hangs together. Rendering is offline — faster than
   real time, into a buffer — so the player treats it exactly like a
   decoded file: it can start anywhere, change speed and pitch like a
   record, and stop. */

const SECONDS = 30;
const RATE = 32000;

const MOODS: Record<Mood, { bpm: [number, number]; minor: number; bright: number; busy: number; beat: number }> = {
  dusk: { bpm: [72, 86], minor: 0.75, bright: 0.35, busy: 0.4, beat: 0.7 },
  drive: { bpm: [104, 122], minor: 0.5, bright: 0.75, busy: 0.8, beat: 1 },
  bloom: { bpm: [80, 96], minor: 0.25, bright: 0.6, busy: 0.6, beat: 0.6 },
  rain: { bpm: [66, 78], minor: 0.85, bright: 0.25, busy: 0.3, beat: 0.45 },
  glow: { bpm: [86, 100], minor: 0.2, bright: 0.65, busy: 0.55, beat: 0.85 },
};

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export async function renderSketch(seed: number, mood: Mood): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, SECONDS * RATE, RATE);
  const r = seeded(seed);
  const m = MOODS[mood];
  const bpm = m.bpm[0] + r() * (m.bpm[1] - m.bpm[0]);
  const beat = 60 / bpm;
  const bar = beat * 4;
  const root = 45 + Math.floor(r() * 10);
  const minor = r() < m.minor;
  const scale = minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
  const progs = minor
    ? [[0, 5, 2, 6], [0, 3, 4, 0], [0, 6, 5, 4], [0, 2, 5, 3], [5, 3, 0, 4]]
    : [[0, 4, 5, 3], [0, 5, 3, 4], [0, 3, 0, 4], [3, 4, 0, 5], [0, 2, 3, 4]];
  const prog = progs[Math.floor(r() * progs.length)]!;
  const note = (d: number, oct = 0) => root + scale[((d % 7) + 7) % 7]! + 12 * (Math.floor(d / 7) + oct);

  /* the chain: everything into a warm low-pass, a soft compressor, and a
     fade at either end; a feedback echo on the side */
  const master = ctx.createGain();
  master.gain.setValueAtTime(0, 0);
  master.gain.linearRampToValueAtTime(0.9, 1.2);
  master.gain.setValueAtTime(0.9, SECONDS - 2.5);
  master.gain.linearRampToValueAtTime(0, SECONDS - 0.05);
  const warm = ctx.createBiquadFilter();
  warm.type = "lowpass";
  warm.frequency.value = 2600 + m.bright * 4200;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.ratio.value = 3;
  master.connect(warm).connect(comp).connect(ctx.destination);
  const echo = ctx.createDelay(2);
  echo.delayTime.value = beat * 0.75;
  const fb = ctx.createGain();
  fb.gain.value = 0.3;
  const wet = ctx.createGain();
  wet.gain.value = 0.22;
  echo.connect(fb).connect(echo);
  echo.connect(wet).connect(master);

  const noise = ctx.createBuffer(1, RATE, RATE);
  const nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

  const voice = (type: OscillatorType, f: number, t: number, len: number, peak: number, attack: number, release: number, out: AudioNode[], detune = 0, cutoff = 0) => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.detune.value = detune;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.setValueAtTime(peak, t + Math.max(attack, len - release));
    g.gain.linearRampToValueAtTime(0, t + len);
    let tail: AudioNode = g;
    if (cutoff) {
      const f2 = ctx.createBiquadFilter();
      f2.type = "lowpass";
      f2.frequency.value = cutoff;
      g.connect(f2);
      tail = f2;
    }
    o.connect(g);
    for (const n of out) tail.connect(n);
    o.start(t);
    o.stop(t + len + 0.05);
  };
  const hit = (t: number, len: number, peak: number, type: BiquadFilterType, freq: number) => {
    const s = ctx.createBufferSource();
    s.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    s.connect(f).connect(g).connect(master);
    s.start(t, r() * 0.5);
    s.stop(t + len + 0.02);
  };
  const kick = (t: number) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(120, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    g.gain.setValueAtTime(0.75, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + 0.35);
  };

  /* the patterns, chosen once per track */
  const arpShape = [0, 2, 4, 7, 4, 2, 4, 9].map((x) => (r() < 0.25 ? x + 2 : x));
  const arpOn = Array.from({ length: 8 }, () => r() < 0.35 + m.busy * 0.6);
  const kickAt = [0, 2].concat(r() < 0.5 ? [2.5] : [], r() < m.busy * 0.6 ? [1.75] : []);
  const swing = beat * (0.04 + r() * 0.06);
  const bars = Math.ceil(SECONDS / bar);
  /* the beat comes in after the first two bars, the arpeggio after one */
  for (let b = 0; b < bars; b++) {
    const t0 = b * bar;
    const d = prog[b % prog.length]!;
    /* pad: the chord, two detuned saws each, slow in and out */
    for (const k of [0, 2, 4]) {
      for (const det of [-7, 7]) voice("sawtooth", mtof(note(d + k, 1)), t0, bar + 0.25, 0.028, 0.5, 0.6, [master, echo], det, 900 + m.bright * 900);
    }
    /* bass: the root, on a pattern */
    for (const q of [0, 1.5, 2, 3]) {
      if (q === 1.5 && r() > m.busy) continue;
      voice("triangle", mtof(note(d, -1)), t0 + q * beat, beat * (q === 1.5 ? 0.45 : 0.9), 0.22, 0.01, 0.12, [master]);
    }
    /* arpeggio: plucked chord tones in eighths */
    if (b >= 1) {
      for (let e = 0; e < 8; e++) {
        if (!arpOn[e]) continue;
        const t = t0 + e * (beat / 2) + (e % 2 ? swing : 0);
        voice("triangle", mtof(note(d + arpShape[e]!, 2)), t, beat * 0.42, 0.055, 0.005, 0.3, [master, echo]);
      }
    }
    /* the beat */
    if (b >= 2) {
      for (const q of kickAt) kick(t0 + q * beat);
      hit(t0 + beat, 0.18, 0.32 * m.beat, "bandpass", 1900);
      hit(t0 + 3 * beat, 0.18, 0.32 * m.beat, "bandpass", 1900);
      for (let e = 0; e < 8; e++) hit(t0 + e * (beat / 2) + (e % 2 ? swing : 0), 0.05, (e % 2 ? 0.05 : 0.08) * m.beat, "highpass", 7000);
    }
  }
  return ctx.startRendering();
}

/* ── the sound of the needle in the groove ────────────────────────────
   A few seconds of quiet hiss with sparse clicks and pops, looped while
   the needle is down, so even silence sounds like a record. */
export function crackle(ctx: BaseAudioContext): AudioBuffer {
  const len = ctx.sampleRate * 4;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    lp = lp * 0.86 + (Math.random() * 2 - 1) * 0.14;
    d[i] = lp * 0.18;
  }
  const pops = 26;
  for (let p = 0; p < pops; p++) {
    const at = Math.floor(Math.random() * (len - 80));
    const amp = (Math.random() < 0.15 ? 0.9 : 0.35) * (Math.random() < 0.5 ? 1 : -1);
    for (let k = 0; k < 40; k++) d[at + k] = (d[at + k] ?? 0) + amp * Math.exp(-k / 6) * (k % 2 ? -0.6 : 1);
  }
  return buf;
}
