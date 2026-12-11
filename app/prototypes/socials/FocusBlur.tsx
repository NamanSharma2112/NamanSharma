"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import "./focus-blur.css";

export type FocusLink = { label: string; href: string };

/* FocusBlur: point at one link and the others go out of focus, while a
   dashed outline closes in round the one you mean. Keyboard focus does the
   same, so tabbing along the row reads exactly like pointing along it.
   Reworked from the snippet for this site: the ink instead of blue for the
   chosen link, the site's rule grey for the dashes, real links. */
export function FocusBlur({ items, size = "lg", className }: { items: FocusLink[]; size?: "sm" | "lg"; className?: string }) {
  const [on, setOn] = React.useState<number | null>(null);
  const still = useReducedMotion();

  return (
    <div className={`fb fb-${size}${className ? ` ${className}` : ""}`} onPointerLeave={() => setOn(null)}>
      {items.map((item, i) => {
        const chosen = on === i;
        const out = on !== null && !chosen;
        return (
          <a
            key={item.label}
            href={item.href}
            target={item.href.startsWith("http") ? "_blank" : undefined}
            rel="noopener noreferrer"
            className="fb-link"
            data-on={chosen ? "" : undefined}
            data-out={out ? "" : undefined}
            onPointerEnter={(e) => e.pointerType === "mouse" && setOn(i)}
            onFocus={() => setOn(i)}
            onBlur={() => setOn(null)}
          >
            <span className="fb-label">{item.label}</span>
            <AnimatePresence>
              {chosen && (
                <motion.span
                  className="fb-ring"
                  aria-hidden="true"
                  initial={still ? { opacity: 0 } : { opacity: 0, scale: 1.3 }}
                  animate={{ opacity: 1, scale: 1.1 }}
                  exit={still ? { opacity: 0 } : { opacity: 0, scale: 1.3 }}
                  transition={still ? { duration: 0.15 } : { type: "spring", stiffness: 350, damping: 28 }}
                />
              )}
            </AnimatePresence>
          </a>
        );
      })}
    </div>
  );
}
