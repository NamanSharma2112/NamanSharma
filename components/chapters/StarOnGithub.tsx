"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SiGithub } from "@icons-pack/react-simple-icons";
import { Star } from "lucide-react";

/* This site's own repository, so a visitor who likes it can star it. */
export const REPO = "https://github.com/NamanSharma2112/NamanSharma";

const SPRING = { type: "spring", stiffness: 600, damping: 28 } as const;

/* ── Star on GitHub, top right ───────────────────────────────────────────
   The GitHub mark drops out the top as the pointer arrives and a yellow
   star rises in from below with a small spark over its shoulder; leaving
   plays it back. Keyboard focus plays it too. On a phone only the icon
   shows, so it never runs into the island at the top centre. */
export function StarOnGithub() {
  const [on, setOn] = React.useState(false);
  const still = useReducedMotion();
  const enter = still ? { opacity: 0 } : undefined;

  return (
    <motion.a
      className="star-gh"
      href={REPO}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Star this site on GitHub"
      onPointerEnter={(e) => e.pointerType === "mouse" && setOn(true)}
      onPointerLeave={() => setOn(false)}
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && setOn(true)}
      onBlur={() => setOn(false)}
      whileHover={still ? undefined : { scale: 1.02 }}
      whileTap={still ? undefined : { scale: 0.96 }}
    >
      <span className="star-gh-icon" aria-hidden="true">
        <AnimatePresence mode="popLayout" initial={false}>
          {!on ? (
            <motion.span
              key="gh"
              className="star-gh-face"
              initial={enter ?? { y: -15, opacity: 0, scale: 0.8 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={enter ?? { y: -15, opacity: 0, scale: 0.8 }}
              transition={SPRING}
            >
              <SiGithub size={15} />
            </motion.span>
          ) : (
            <motion.span
              key="star"
              className="star-gh-face"
              initial={enter ?? { y: 15, opacity: 0, scale: 0.8 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={enter ?? { y: 15, opacity: 0, scale: 0.8 }}
              transition={SPRING}
            >
              <Star size={16} className="star-gh-star" />
              <motion.span
                className="star-gh-spark"
                initial={still ? { opacity: 0 } : { opacity: 0, scale: 0, rotate: -45, y: 10 }}
                animate={{ opacity: 1, scale: 1, rotate: 0, y: 0 }}
                exit={still ? { opacity: 0 } : { opacity: 0, scale: 0, rotate: 45, y: 10 }}
                transition={{ ...SPRING, delay: 0.05 }}
              >
                <svg viewBox="0 0 24 24" width={10} height={10} fill="currentColor">
                  <path d="M12 2l2.4 7.6H22l-6.2 4.5 2.4 7.6-6.2-4.5-6.2 4.5 2.4-7.6L2 9.6h7.6z" />
                </svg>
              </motion.span>
            </motion.span>
          )}
        </AnimatePresence>
      </span>
      <span className="star-gh-label">Star on GitHub</span>
    </motion.a>
  );
}
