"use client";

import * as React from "react";
import { BorderBeam } from "border-beam";
import { Liquid } from "liquid-gooey";
import { BotAvatar } from "bot-avatars";
import { SiGithub, SiX } from "@icons-pack/react-simple-icons";

const EMAIL = "namansharmans03@gmail.com";

/* ── the mark above the name ────────────────────────────────────────────
   A ghost, the library's own outline, in a cool soft blue, at its best
   asleep on the 404. The jump is kept low and barely stretched: at the
   library's default (26 units up, full stretch) the outline rose past the
   top of its canvas and was cut flat.

   ── IT HAS MOODS ──────────────────────────────────────────────────────
   Left alone it does not hold still like a logo. Every so often it drifts
   into a mood for a few seconds and out again: it says something (the
   face with a mouth, and a word in a bubble), it hums with headphones on,
   it reads with its glasses, it hops for no reason, and once in a while
   it is pleased with itself in a party hat. The library's own idle — the
   blink, and the eyes and head following a pointer that comes near — runs
   underneath all of it.

   It notices you. Pointing at it wakes it into the working hop and it
   says hello; a press makes it jump, and enough presses earn the crown.
   Nobody near it for half a minute and it dozes off, and the first move of
   the pointer anywhere wakes it. The moods are chosen at random but never
   the same one twice running, and the pauses between them are uneven, so
   it never settles into a rhythm you can see. Under reduced motion it
   keeps its idle and nothing else. */

type Mood = "idle" | "talk" | "hum" | "read" | "hop" | "party" | "doze" | "hello" | "crown";

const MOODS: { mood: Mood; weight: number }[] = [
  { mood: "talk", weight: 4 },
  { mood: "hum", weight: 3 },
  { mood: "read", weight: 3 },
  { mood: "hop", weight: 3 },
  { mood: "party", weight: 1 },
];

/* what it says, in each mood that says something; one at random */
const SAYS: Partial<Record<Mood, string[]>> = {
  talk: ["hi", "hello there", "nice to see you", "psst, my work →", "scroll down, say hi"],
  hello: ["oh, hi!", "hello!", "hey you"],
  hum: ["♪", "♪ ♫", "la la"],
  read: ["hmm…", "interesting", "reading up"],
  party: ["yay", "ta-da"],
  doze: ["zzz"],
  crown: ["thank you, thank you"],
};

const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]!;

export function Mark({ sleeping = false }: { sleeping?: boolean }) {
  const [awake, setAwake] = React.useState(false);
  const [mood, setMood] = React.useState<Mood>("idle");
  const [line, setLine] = React.useState<string | null>(null);
  const presses = React.useRef(0);
  const last = React.useRef<Mood>("idle");

  const show = React.useCallback((m: Mood) => {
    setMood(m);
    const says = SAYS[m];
    setLine(says ? pick(says) : null);
  }, []);

  /* the moods, on an uneven clock, and the dozing off when left alone */
  React.useEffect(() => {
    if (sleeping || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let t = 0;
    let idleSince = performance.now();
    const next = () => {
      t = window.setTimeout(
        () => {
          if (document.hidden) return next();
          if (performance.now() - idleSince > 30000) {
            show("doze");
            return;
          }
          const pool = MOODS.filter((x) => x.mood !== last.current);
          let r = Math.random() * pool.reduce((a, x) => a + x.weight, 0);
          const m = pool.find((x) => (r -= x.weight) < 0)?.mood ?? "talk";
          last.current = m;
          show(m);
          t = window.setTimeout(
            () => {
              show("idle");
              next();
            },
            2600 + Math.random() * 2200,
          );
        },
        5000 + Math.random() * 6000,
      );
    };
    next();
    /* any move anywhere counts as company, and wakes it from a doze */
    const stir = () => {
      idleSince = performance.now();
      setMood((m) => {
        if (m !== "doze") return m;
        window.clearTimeout(t);
        setLine(pick(SAYS.hello!));
        window.setTimeout(() => {
          show("idle");
          next();
        }, 1800);
        return "hello";
      });
    };
    /* someone built a snowman in the snow along the bottom */
    const snowman = () => {
      window.clearTimeout(t);
      setMood("party");
      setLine("a snowman! ☃");
      t = window.setTimeout(() => {
        show("idle");
        next();
      }, 3600);
    };
    addEventListener("pointermove", stir, { passive: true });
    addEventListener("keydown", stir);
    addEventListener("snow:snowman", snowman);
    return () => {
      window.clearTimeout(t);
      removeEventListener("pointermove", stir);
      removeEventListener("keydown", stir);
      removeEventListener("snow:snowman", snowman);
    };
  }, [sleeping, show]);

  const m: Mood = awake ? (mood === "crown" ? "crown" : "hello") : mood;
  const state = sleeping && !awake ? "sleeping" : m === "doze" ? "sleeping" : awake || m === "hop" || m === "party" || m === "crown" ? "working" : "default";
  const said = awake ? (mood === "crown" ? line : line ?? "hi!") : line;

  return (
    <span
      className="mark"
      data-mood={m}
      onPointerEnter={() => {
        setAwake(true);
        if (!sleeping && mood !== "crown") setLine(pick(SAYS.hello!));
      }}
      onPointerLeave={() => {
        setAwake(false);
        if (mood !== "crown") setLine(null);
      }}
      onPointerDown={() => {
        presses.current += 1;
        /* enough presses and it is crowned, and says so */
        if (presses.current === 5) {
          show("crown");
          window.setTimeout(() => show("idle"), 4000);
        }
      }}
    >
      <BotAvatar
        type="ghost"
        color="#8cb2ff"
        state={state}
        face={m === "talk" || m === "hello" || m === "party" || m === "crown" ? "mouth" : "eyes"}
        hat={m === "party" ? "party" : m === "crown" ? "crown" : "none"}
        glasses={m === "read" ? "round" : "none"}
        headphones={m === "hum"}
        size={64}
        jumpHeight={14}
        jumpStretch={0.6}
        aria-hidden="true"
      />
      {/* what it says, in a small bubble beside it */}
      <span className="mark-say" data-on={(!!said && state !== "sleeping") || m === "doze" || undefined} aria-hidden="true">
        {m === "doze" ? "zzz" : said}
      </span>
    </span>
  );
}


/* ── the one call to action ─────────────────────────────────────────────
   LinkedIn rather than email: one click, no mail client, and it shows the
   profile at the same time. Email stays in the socials and the last
   chapter. Both buttons carry the border beam, the full-border rotating
   glow (md): LinkedIn in colour as the main way in, Follow on X in mono,
   X's own black and white, so the pair still reads first and second. */
export function ContactCta() {
  return (
    <span className="cta-pair">
      <BorderBeam size="md" colorVariant="colorful" theme="dark" strength={0.7} style={{ display: "inline-block", borderRadius: 999 }}>
        <a className="cta" href="https://www.linkedin.com/in/namansharma--ns/" target="_blank" rel="noopener noreferrer">
          <LinkedIn />
          Connect on LinkedIn
        </a>
      </BorderBeam>
      <BorderBeam size="md" colorVariant="mono" theme="dark" strength={0.7} style={{ display: "inline-block", borderRadius: 999 }}>
        <a className="cta cta-quiet" href="https://x.com/intent/follow?screen_name=NamanSharma2112" target="_blank" rel="noopener noreferrer">
          <SiX size={13} aria-hidden="true" />
          Follow on X
        </a>
      </BorderBeam>
    </span>
  );
}

/* ── the socials ────────────────────────────────────────────────────────
   One round button in the corner that splits into four, Morph effect: the
   pieces run out of it as liquid and are pulled back into it on close. At
   rest the buttons sit 18px apart, well past what a 10px blur can bridge,
   so open they are separate drops; only in motion, while they pass close
   to each other, does the goo stretch and pinch between them. */

function LinkedIn() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" width={15} height={15} aria-hidden="true">
      <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4v11H3zM10 9.5h3.8v1.5h.06a4.2 4.2 0 0 1 3.77-2c4.03 0 4.77 2.65 4.77 6.1v5.4h-4v-4.8c0-1.15-.02-2.62-1.6-2.62-1.6 0-1.85 1.25-1.85 2.54v4.88H10z" />
    </svg>
  );
}

function Mail() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" width={16} height={16} aria-hidden="true">
      <rect x="3" y="5.5" width="18" height="13" rx="2.4" />
      <path d="m3.9 7.2 7.2 5.3a1.5 1.5 0 0 0 1.8 0l7.2-5.3" />
    </svg>
  );
}

const LINKS = [
  { label: "X", href: "https://x.com/NamanSharma2112", icon: <SiX size={14} aria-hidden="true" /> },
  { label: "GitHub", href: "https://github.com/NamanSharma2112", icon: <SiGithub size={15} aria-hidden="true" /> },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/namansharma--ns/", icon: <LinkedIn /> },
  { label: "Email", href: `mailto:${EMAIL}`, icon: <Mail /> },
];

const SIZE = 40;
const STEP = 58;

export function Socials() {
  const [open, setOpen] = React.useState(false);
  const root = React.useRef<HTMLDivElement>(null);

  /* Escape and a click anywhere else put it away. */
  React.useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    addEventListener("keydown", key);
    addEventListener("pointerdown", away);
    return () => {
      removeEventListener("keydown", key);
      removeEventListener("pointerdown", away);
    };
  }, [open]);

  const slot: React.CSSProperties = { position: "absolute", left: 0, bottom: 0 };
  const last = LINKS.length - 1;

  return (
    <div ref={root} className="socials-inner" data-open={open ? "" : undefined}>
      {/* Sized to the open footprint: the liquid's filter region is the
          group's own box. */}
      <Liquid fill="#1c1c1c" blur={10} contrast={18} style={{ position: "relative", width: SIZE, height: SIZE + STEP * LINKS.length }}>
        {LINKS.map((l, i) => (
          <Liquid.Item
            key={l.label}
            style={slot}
            y={open ? -(i + 1) * STEP : 0}
            /* The "bouncy" preset (320/17) with a little more damping:
               same speed, about half the overshoot and wobble. */
            transition={{ stiffness: 320, damping: 22, mass: 1 }}
            /* out from the nearest, back in from the farthest */
            delay={open ? i * 45 : (last - i) * 35}
          >
            <a
              className="soc soc-link"
              style={{ "--i": i } as React.CSSProperties}
              href={l.href}
              target={l.href.startsWith("http") ? "_blank" : undefined}
              rel="noopener noreferrer"
              aria-label={l.label}
              tabIndex={open ? 0 : -1}
              aria-hidden={!open}
            >
              {l.icon}
            </a>
          </Liquid.Item>
        ))}
        <Liquid.Item style={slot}>
          <button
            type="button"
            className="soc soc-toggle"
            aria-expanded={open}
            aria-controls="socials-names"
            aria-label={open ? "Hide socials" : "Show socials"}
            onClick={() => setOpen((o) => !o)}
          >
            <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        </Liquid.Item>
      </Liquid>

      {/* The names, set beside each drop once it has arrived: crisp text
          outside the liquid, so it never melts. */}
      <ul id="socials-names" className="soc-names" aria-hidden="true" data-open={open ? "" : undefined}>
        {LINKS.map((l, i) => (
          <li key={l.label} style={{ bottom: (i + 1) * STEP + SIZE / 2, transitionDelay: open ? `${180 + i * 45}ms` : "0ms" }}>
            {l.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
