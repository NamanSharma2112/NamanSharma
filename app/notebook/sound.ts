/* ══ The sound of a page ════════════════════════════════════════════════
   One recorded page turn, a few kilobytes, fetched once the notebook is on
   screen and decoded the first time a page turns. Each turn plays it a
   touch faster or slower, so the same page never quite repeats itself; a
   riffle is a run of quieter, quicker ones laid over each other.

   Quiet: a tenth of full volume, and only ever started by the reader's
   own hand, so the browser allows it. */

const VOLUME = 0.1;
const SRC = "/sounds/page-turn.mp3";

let ctx: AudioContext | null = null;
let out: GainNode | null = null;
let bytes: Promise<ArrayBuffer | null> | null = null;
let page: Promise<AudioBuffer | null> | null = null;

/* fetch early, so the first turn is not kept waiting; no audio is made yet */
export function prime() {
  if (typeof window === "undefined" || bytes) return;
  bytes = fetch(SRC)
    .then((r) => (r.ok ? r.arrayBuffer() : null))
    .catch(() => null);
}

function setup() {
  if (ctx) return ctx;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  out = ctx.createGain();
  out.gain.value = VOLUME;
  out.connect(ctx.destination);
  prime();
  const c = ctx;
  page = bytes!.then((b) => (b ? c.decodeAudioData(b).catch(() => null) : null));
  return ctx;
}

/* one page turning over `ms` milliseconds, starting `delay` from now */
export function rustle(ms = 900, delay = 0, weight = 1) {
  if (typeof window === "undefined") return;
  const c = setup();
  if (!c || !out || !page) return;
  if (c.state === "suspended") void c.resume();
  const at = c.currentTime + delay / 1000;
  void page.then((buf) => {
    if (!buf || !out) return;
    /* the first turn waits for the download: late is fine, very late is not */
    if (c.currentTime - at > 0.25) return;
    const src = c.createBufferSource();
    src.buffer = buf;
    /* a quick turn sounds quicker, a heavy cover a little slower */
    const pace = Math.max(0.9, Math.min(1.15, 800 / Math.max(300, ms)));
    src.playbackRate.value = pace * (0.95 + Math.random() * 0.1);
    const g = c.createGain();
    g.gain.value = weight;
    src.connect(g).connect(out);
    src.start(Math.max(c.currentTime, at) + 0.005);
  });
}
