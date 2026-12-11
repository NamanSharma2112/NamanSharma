"use client";

import * as React from "react";
import Link from "next/link";
import { DistortionWave, type DistortionWaveHandle } from "distortion-waves";
import { Mark } from "@/components/chapters/Pieces";
import { FRAMES, PROJECTS } from "@/lib/work-frames";
import { Picker } from "../Picker";
import { Front, contact, intro } from "../Front";
import "./waves.css";

const EMAIL = "namansharmans03@gmail.com";

/* ── 1 · Sent (vertical) ────────────────────────────────────────────────
   The last chapter ends on a small card: the address and one button at
   the bottom. Copying it sends the wave up from that button and leaves a
   thank-you behind; Done collapses it back into the button. */
function SentCard() {
  const [sent, setSent] = React.useState(false);
  const button = React.useRef<HTMLButtonElement>(null);
  const wave = React.useRef<DistortionWaveHandle>(null);

  const press = async () => {
    if (!sent) await navigator.clipboard?.writeText(EMAIL).catch(() => {});
    await wave.current?.prepare();
    setSent((s) => !s);
  };

  return (
    <DistortionWave
      ref={wave}
      className="wv-card wv-sent"
      type="vertical"
      palette="colorful"
      revealed={sent}
      source={button}
      revealedContent={
        <div className="wv-view">
          <p className="wv-eyebrow">Copied</p>
          <p className="wv-title">Thank you. I read everything, and reply within a day.</p>
          <p className="wv-body">{EMAIL} is on your clipboard.</p>
        </div>
      }
      overlay={
        <button ref={button} type="button" className="wv-btn wv-btn-bottom" onClick={press}>
          {sent ? "Done" : "Copy my email"}
        </button>
      }
    >
      <div className="wv-view">
        <p className="wv-eyebrow">Write to me</p>
        <p className="wv-title">{EMAIL}</p>
        <p className="wv-body">A role, a freelance brief, or a thing with a mechanism in it.</p>
      </div>
    </DistortionWave>
  );
}

/* ── 2 · Projects (horizontal) ──────────────────────────────────────────
   A Work chapter with one project card. A tall Next strip down its left
   edge sweeps the wave across, carrying one project into the next. The
   wave always runs forwards: when it lands, the first view quietly takes
   the new project and the wave is reset under it. */
const HEROES = ["iso-home", "mk-home", "acc-card", "churn-hero", "oil-overview", "ease-compare"].map((id) => FRAMES.find((f) => f.id === id)!);

function ProjectView({ i }: { i: number }) {
  const f = HEROES[i % HEROES.length];
  const p = PROJECTS[f.project];
  return (
    <div className="wv-view wv-proj">
      <img className="wv-shot" src={`/work/ring/${f.id}.webp`} alt="" />
      <div className="wv-proj-text">
        <p className="wv-title">{p.name}</p>
        <p className="wv-body">{p.about}</p>
        <p className="wv-eyebrow">{p.role.join(" · ")}</p>
      </div>
    </div>
  );
}

function ProjectCard() {
  const [at, setAt] = React.useState(0);
  const [busy, setBusy] = React.useState(false);
  const wave = React.useRef<DistortionWaveHandle>(null);
  const edge = React.useRef<HTMLButtonElement>(null);

  const next = async () => {
    if (busy) return;
    setBusy(true);
    await wave.current?.prepare();
    wave.current?.play({ source: edge.current });
  };

  return (
    <DistortionWave
      ref={wave}
      className="wv-card wv-projects"
      type="horizontal"
      palette="mono"
      source={edge}
      onFinish={() => {
        setAt((a) => a + 1);
        requestAnimationFrame(() => {
          wave.current?.reset();
          setBusy(false);
        });
      }}
      revealedContent={<ProjectView i={at + 1} />}
      overlay={
        <button ref={edge} type="button" className="wv-edge" aria-label="Next project" onClick={next}>
          <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="m9 6 6 6-6 6" />
          </svg>
        </button>
      }
    >
      <ProjectView i={at} />
    </DistortionWave>
  );
}

/* ── 3 · Ghost (center) ─────────────────────────────────────────────────
   No card at all: the intro itself. Press the ghost and a ring opens out
   of it, bending the page's own words into what I am doing right now; the
   ghost stays sharp above the wave. Press it again and the ring closes
   back into it. */
function GhostIntro() {
  const [now, setNow] = React.useState(false);
  const ghost = React.useRef<HTMLButtonElement>(null);
  const wave = React.useRef<DistortionWaveHandle>(null);

  const press = async () => {
    await wave.current?.prepare();
    setNow((n) => !n);
  };

  return (
    <DistortionWave
      ref={wave}
      className="wv-intro"
      type="center"
      palette="#8cb2ff"
      revealed={now}
      source={ghost}
      revealedContent={
        <div className="wv-intro-view">
          <div className="wv-ghost-room" />
          <p className="name">Right now</p>
          <p>
            Building AI Control Center, a desktop island for AI agents: a ghost at the top of the screen that says what Claude Code and Codex
            are doing and who needs you.
          </p>
          <p>Open to roles and freelance work from January.</p>
          <p className="hint">Press the ghost to go back.</p>
        </div>
      }
      overlay={
        <button ref={ghost} type="button" className="wv-ghost" aria-label={now ? "Back to the intro" : "What I am doing now"} aria-pressed={now} onClick={press}>
          <Mark />
        </button>
      }
    >
      <div className="wv-intro-view">
        <div className="wv-ghost-room" />
        <h1 className="name">Naman Sharma</h1>
        <p>
          Design engineer. I build for the web, and I care about how an interface feels — the easing curve, the hairline, the way a thing behaves
          when you interrupt it halfway.
        </p>
        <p>Open to roles and freelance work.</p>
        <p className="hint">
          Press the ghost for what I&rsquo;m doing now, or see my <Link href="/work">work</Link>.
        </p>
      </div>
    </DistortionWave>
  );
}

const NAMES = ["Sent", "Projects", "Ghost"];

export function Harness() {
  return (
    <Picker
      names={NAMES}
      replay={false}
      render={(v) =>
        v === 0 ? (
          <Front chapters={[intro(), contact(<div className="ln">{<SentCard />}</div>)]} />
        ) : v === 1 ? (
          <Front
            chapters={[
              intro(),
              {
                label: "Work",
                content: (
                  <>
                    <h2 className="ln name">Selected work</h2>
                    <div className="ln">
                      <ProjectCard />
                    </div>
                  </>
                ),
              },
              contact(),
            ]}
          />
        ) : (
          <Front
            chapters={[
              {
                label: "Intro",
                content: (
                  <div className="ln">
                    <GhostIntro />
                  </div>
                ),
              },
              contact(),
            ]}
          />
        )
      }
    />
  );
}
