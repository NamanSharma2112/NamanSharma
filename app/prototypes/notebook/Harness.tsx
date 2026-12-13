"use client";

import * as React from "react";
import { Passport } from "./Passport";
import { Stickers } from "./Stickers";
import { Story } from "./Story";
import "./picker.css";

/* ══ The picker: three takes on the portfolio notebook ═════════════════
   One variant at a time, full size. Switching is instant (keyed re-mount,
   so entrances re-run); 1–3 or ←/→ switch, R replays. Prototype only:
   nothing outside app/prototypes imports from here. */

const VARIANTS = [
  { name: "Passport", C: Passport },
  { name: "Sticker book", C: Stickers },
  { name: "Story", C: Story },
];

export function Harness() {
  const [current, setCurrent] = React.useState(0);
  const [round, setRound] = React.useState(0);
  const picker = React.useRef<HTMLElement>(null);
  const highlight = React.useRef<HTMLSpanElement>(null);
  const items = React.useRef<(HTMLButtonElement | null)[]>([]);

  const setActive = React.useCallback((i: number) => {
    if (i < 0 || i >= VARIANTS.length) return;
    setCurrent(i);
    const url = new URL(location.href);
    url.searchParams.set("v", String(i + 1));
    history.replaceState(null, "", url);
  }, []);

  /* selection survives a reload */
  React.useLayoutEffect(() => {
    const v = parseInt(new URLSearchParams(location.search).get("v") ?? "", 10);
    if (v >= 1 && v <= VARIANTS.length) setCurrent(v - 1);
    requestAnimationFrame(() => requestAnimationFrame(() => picker.current?.setAttribute("data-ready", "")));
  }, []);

  const moveHighlight = React.useCallback(() => {
    const el = items.current[current];
    const h = highlight.current;
    if (!el || !h) return;
    h.style.width = `${el.offsetWidth}px`;
    h.style.transform = `translateX(${el.offsetLeft}px)`;
  }, [current]);
  React.useLayoutEffect(() => {
    moveHighlight();
    addEventListener("resize", moveHighlight);
    return () => removeEventListener("resize", moveHighlight);
  }, [moveHighlight]);

  React.useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= VARIANTS.length) setActive(num - 1);
      else if (e.key === "ArrowRight") setActive((current + 1) % VARIANTS.length);
      else if (e.key === "ArrowLeft") setActive((current - 1 + VARIANTS.length) % VARIANTS.length);
      else if (e.key === "r" || e.key === "R") setRound((r) => r + 1);
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [current, setActive]);

  const { C } = VARIANTS[current]!;
  return (
    <>
      <div key={`${current}-${round}`}>
        <C />
      </div>
      <nav ref={picker} className="proto-picker" aria-label="Prototype variants">
        <span ref={highlight} className="proto-picker-highlight" aria-hidden="true" />
        {VARIANTS.map((v, i) => (
          <button
            key={v.name}
            ref={(el) => {
              items.current[i] = el;
            }}
            className="proto-picker-item"
            data-active={i === current || undefined}
            aria-current={i === current ? "true" : undefined}
            onClick={() => setActive(i)}
          >
            {v.name}
          </button>
        ))}
        <span className="proto-picker-divider" aria-hidden="true" />
        <button className="proto-picker-item proto-picker-replay" aria-label="Replay animation (R)" onClick={() => setRound((r) => r + 1)}>
          ↻
        </button>
      </nav>
    </>
  );
}
