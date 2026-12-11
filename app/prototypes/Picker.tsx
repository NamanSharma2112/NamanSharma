"use client";

import * as React from "react";
import "./picker.css";

/* The prototype harness: one variant at a time, full size, switched by the
   picker pill (1–N, ← →, R to replay). Nothing outside app/prototypes
   imports from here. */
export function Picker({ names, render, replay = true }: { names: string[]; render: (i: number) => React.ReactNode; replay?: boolean }) {
  const [current, setCurrent] = React.useState(0);
  const [nonce, setNonce] = React.useState(0);
  const [mounted, setMounted] = React.useState(false);
  const nav = React.useRef<HTMLElement>(null);
  const highlight = React.useRef<HTMLSpanElement>(null);
  const items = React.useRef<(HTMLButtonElement | null)[]>([]);
  const key = typeof window === "undefined" ? "" : `proto:${location.pathname}`;

  /* ?v=2 picks the variant; the front page's chapters rewrite the address
     as you move between them, so the choice is also kept for the tab. */
  React.useLayoutEffect(() => {
    const fromUrl = parseInt(new URLSearchParams(location.search).get("v") ?? "", 10);
    const fromTab = parseInt(sessionStorage.getItem(key) ?? "", 10);
    const v = fromUrl || fromTab || 1;
    if (v >= 1 && v <= names.length) setCurrent(v - 1);
    setMounted(true);
    const a = requestAnimationFrame(() => requestAnimationFrame(() => nav.current?.setAttribute("data-ready", "")));
    return () => cancelAnimationFrame(a);
  }, [key, names.length]);

  const moveHighlight = React.useCallback(() => {
    const el = items.current[current];
    const hl = highlight.current;
    if (!el || !hl) return;
    hl.style.width = `${el.offsetWidth}px`;
    hl.style.transform = `translateX(${el.offsetLeft}px)`;
  }, [current]);

  React.useLayoutEffect(() => {
    moveHighlight();
    addEventListener("resize", moveHighlight);
    return () => removeEventListener("resize", moveHighlight);
  }, [moveHighlight]);

  const setActive = React.useCallback(
    (i: number) => {
      if (i < 0 || i >= names.length) return;
      setCurrent(i);
      setNonce((n) => n + 1);
      const url = new URL(location.href);
      url.searchParams.set("v", String(i + 1));
      history.replaceState(history.state, "", url);
      sessionStorage.setItem(key, String(i + 1));
    },
    [key, names.length],
  );

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= names.length) setActive(num - 1);
      else if (e.key === "ArrowRight") setActive((current + 1) % names.length);
      else if (e.key === "ArrowLeft") setActive((current - 1 + names.length) % names.length);
      else if (replay && (e.key === "r" || e.key === "R")) setNonce((n) => n + 1);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [current, names.length, replay, setActive]);

  return (
    <>
      {mounted && <React.Fragment key={`${current}-${nonce}`}>{render(current)}</React.Fragment>}
      <nav ref={nav} className="proto-picker" aria-label="Prototype variants">
        <span ref={highlight} className="proto-picker-highlight" aria-hidden="true" />
        {names.map((n, i) => (
          <button
            key={n}
            ref={(el) => {
              items.current[i] = el;
            }}
            type="button"
            className="proto-picker-item"
            data-active={i === current ? "" : undefined}
            aria-current={i === current ? "true" : undefined}
            onClick={() => setActive(i)}
          >
            {n}
          </button>
        ))}
        {replay && (
          <>
            <span className="proto-picker-divider" aria-hidden="true" />
            <button type="button" className="proto-picker-item proto-picker-replay" aria-label="Replay animation (R)" onClick={() => setNonce((n) => n + 1)}>
              ↻
            </button>
          </>
        )}
      </nav>
    </>
  );
}
