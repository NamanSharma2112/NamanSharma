"use client";

import * as React from "react";
import { seedOf, type Album } from "@/lib/playground";
import { crackle, renderSketch } from "@/lib/synth";

/* ══ The deck: sound that behaves like a record ═════════════════════════
   One AudioContext, made on the first press (browsers allow sound only
   after one). A track is a buffer — a decoded file, or a generated
   sketch — played by a buffer source whose playback rate is the platter's
   speed. So the record behaves like one:

   - Play, and the platter spins up from still: the rate ramps from nearly
     nothing to full over most of a second, and the sound slides up into
     pitch with it.
   - Pause, and it spins down the same way, the sound sinking as it slows,
     then stops.
   - 45 instead of 33⅓ plays everything 35% faster and higher, gliding
     there rather than jumping.
   - Under it all, while the needle is down, the hiss and pops of a groove.

   Where the record is (seconds into the track) is never read back from
   the audio; it is worked out from the same ramps the audio was given —
   speed changes linearly between two rates over a known time — so the
   platter, the tonearm and the progress bar move with the sound exactly. */

const SPIN_UP = 0.9;
const SPIN_DOWN = 0.8;
const GLIDE = 0.45;
/* 45 over 33⅓ */
export const FAST = 45 / (100 / 3);
const STILL = 0.001;

type Ramp = { t0: number; pos0: number; r0: number; r1: number; T: number };

export type DeckState = {
  /* sound coming out, or spinning up to it */
  playing: boolean;
  /* a sketch being made, or a file being fetched */
  loading: boolean;
  track: number;
  duration: number;
  power: boolean;
  speed: 33 | 45;
};

export function useDeck(album: Album | null) {
  const [state, setState] = React.useState<DeckState>({ playing: false, loading: false, track: 0, duration: 30, power: true, speed: 33 });
  /* the loop and the handlers read the state as it is now, not as it was
     when they were made */
  const st = React.useRef(state);
  React.useLayoutEffect(() => {
    st.current = state;
  });

  const audio = React.useRef<{ ctx: AudioContext; out: GainNode; hiss: GainNode } | null>(null);
  const src = React.useRef<{ node: AudioBufferSourceNode; gain: GainNode } | null>(null);
  const ramp = React.useRef<Ramp>({ t0: 0, pos0: 0, r0: 0, r1: 0, T: 0 });
  const buffers = React.useRef(new Map<string, Promise<AudioBuffer>>());
  const token = React.useRef(0);

  const now = () => audio.current?.ctx.currentTime ?? 0;
  /* the platter's speed and the record's place, from the ramp */
  const rateAt = (t: number) => {
    const k = ramp.current;
    const dt = t - k.t0;
    return dt >= k.T ? k.r1 : k.r0 + ((k.r1 - k.r0) * dt) / k.T;
  };
  const posAt = (t: number) => {
    const k = ramp.current;
    const dt = Math.max(0, t - k.t0);
    if (dt < k.T) return k.pos0 + k.r0 * dt + ((k.r1 - k.r0) * dt * dt) / (2 * k.T);
    return k.pos0 + ((k.r0 + k.r1) / 2) * k.T + k.r1 * (dt - k.T);
  };
  const speedRate = () => (st.current.speed === 45 ? FAST : 1);

  const ensure = () => {
    if (!audio.current) {
      const ctx = new AudioContext();
      const out = ctx.createGain();
      out.connect(ctx.destination);
      const hiss = ctx.createGain();
      hiss.gain.value = 0;
      const loop = ctx.createBufferSource();
      loop.buffer = crackle(ctx);
      loop.loop = true;
      loop.connect(hiss).connect(out);
      loop.start();
      audio.current = { ctx, out, hiss };
    }
    void audio.current.ctx.resume();
    return audio.current;
  };

  const bufferFor = (a: Album, i: number) => {
    const key = `${a.id}/${i}`;
    let p = buffers.current.get(key);
    if (!p) {
      const t = a.tracks[i]!;
      const { ctx } = ensure();
      p = t.src
        ? fetch(t.src)
            .then((r) => r.arrayBuffer())
            .then((b) => ctx.decodeAudioData(b))
        : renderSketch(seedOf(key), a.mood);
      buffers.current.set(key, p);
      p.catch(() => buffers.current.delete(key));
    }
    return p;
  };

  /* move the platter toward a speed over T seconds, from wherever it is */
  const setRate = (to: number, T: number) => {
    const t = now();
    const pos = posAt(t);
    const from = rateAt(t);
    ramp.current = { t0: t, pos0: pos, r0: from, r1: to, T: Math.max(T, 0.0001) };
    const s = src.current;
    if (s) {
      const pr = s.node.playbackRate;
      pr.cancelScheduledValues(t);
      pr.setValueAtTime(Math.max(from, STILL), t);
      pr.linearRampToValueAtTime(Math.max(to, STILL), t + ramp.current.T);
    }
  };

  const drop = (fade = 0.06) => {
    const s = src.current;
    if (!s || !audio.current) return;
    const t = now();
    s.gain.gain.cancelScheduledValues(t);
    s.gain.gain.setValueAtTime(s.gain.gain.value, t);
    s.gain.gain.linearRampToValueAtTime(0, t + fade);
    s.node.stop(t + fade + 0.02);
    src.current = null;
  };

  /* start sound at `pos`, at the platter's present speed */
  const needle = async (a: Album, i: number, pos: number, spinUp: boolean) => {
    const my = ++token.current;
    const { ctx, out, hiss } = ensure();
    setState((s) => ({ ...s, loading: true }));
    let buf: AudioBuffer;
    try {
      buf = await bufferFor(a, i);
    } catch {
      setState((s) => ({ ...s, loading: false, playing: false }));
      return;
    }
    if (my !== token.current) return;
    drop();
    const t = ctx.currentTime;
    const node = ctx.createBufferSource();
    node.buffer = buf;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(1, t + 0.05);
    node.connect(gain).connect(out);
    const target = speedRate();
    /* the place is the record's own now; the speed carries on from the
       platter's, so a change of track mid-spin does not jump */
    const from = spinUp ? STILL : Math.max(rateAt(t), STILL);
    ramp.current = { t0: t, pos0: pos, r0: from, r1: target, T: spinUp ? SPIN_UP : GLIDE };
    node.playbackRate.setValueAtTime(from, t);
    node.playbackRate.linearRampToValueAtTime(target, t + ramp.current.T);
    node.start(t, Math.min(pos, buf.duration - 0.01));
    src.current = { node, gain };
    hiss.gain.setTargetAtTime(0.5, t, 0.2);
    setState((s) => ({ ...s, loading: false, duration: buf.duration }));
  };

  const play = (i = st.current.track) => {
    if (!album) return;
    const s = st.current;
    const fresh = i !== s.track;
    const pos = fresh ? 0 : posAt(now()) >= s.duration - 0.05 ? 0 : posAt(now());
    setState((x) => ({ ...x, playing: true, power: true, track: i }));
    void needle(album, i, pos, !s.playing || !s.power);
  };

  const pause = () => {
    if (!audio.current) return setState((s) => ({ ...s, playing: false }));
    token.current++;
    const { hiss } = audio.current;
    setRate(0, SPIN_DOWN);
    const s = src.current;
    if (s) {
      const t = now();
      s.gain.gain.setValueAtTime(1, t + SPIN_DOWN * 0.6);
      s.gain.gain.linearRampToValueAtTime(0, t + SPIN_DOWN);
      s.node.stop(t + SPIN_DOWN + 0.02);
      src.current = null;
    }
    hiss.gain.setTargetAtTime(0, now(), 0.15);
    setState((x) => ({ ...x, playing: false, loading: false }));
  };

  const toggle = () => (st.current.playing ? pause() : play());

  const go = (i: number) => {
    if (!album) return;
    const n = album.tracks.length;
    const j = ((i % n) + n) % n;
    if (st.current.playing) play(j);
    else {
      ramp.current = { t0: now(), pos0: 0, r0: 0, r1: 0, T: 0.0001 };
      setState((s) => ({ ...s, track: j }));
    }
  };

  const seek = (frac: number) => {
    if (!album) return;
    const pos = frac * st.current.duration;
    if (st.current.playing) void needle(album, st.current.track, pos, false);
    else ramp.current = { t0: now(), pos0: pos, r0: 0, r1: 0, T: 0.0001 };
  };

  const setSpeed = (speed: 33 | 45) => {
    setState((s) => ({ ...s, speed }));
    st.current = { ...st.current, speed };
    if (st.current.playing) setRate(speedRate(), GLIDE);
  };

  const setPower = (power: boolean) => {
    if (!power && st.current.playing) pause();
    setState((s) => ({ ...s, power }));
  };

  /* a new album: stop, back to the first track */
  React.useEffect(() => {
    token.current++;
    drop(0.15);
    audio.current?.hiss.gain.setTargetAtTime(0, now(), 0.1);
    ramp.current = { t0: now(), pos0: 0, r0: 0, r1: 0, T: 0.0001 };
    setState((s) => ({ ...s, playing: false, loading: false, track: 0, duration: 30 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [album?.id]);

  /* leaving the page: silence, and let the context go */
  React.useEffect(
    () => () => {
      audio.current?.ctx.close();
      audio.current = null;
    },
    [],
  );

  return {
    state,
    play,
    pause,
    toggle,
    go,
    seek,
    setSpeed,
    setPower,
    /* read every frame by the turntable */
    sample: () => {
      const t = now();
      return { pos: Math.min(posAt(t), st.current.duration), rate: rateAt(t) };
    },
  };
}
