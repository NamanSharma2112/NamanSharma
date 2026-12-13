import { Anton, Caveat, Instrument_Serif, Space_Mono } from "next/font/google";

/* the notebook's type: a tall condensed face for what is printed big, a
   book serif for what is read, a typewriter for the labels and the
   machine-readable lines, and a hand for what was written in later */
export const display = Anton({ subsets: ["latin"], weight: "400", variable: "--nb-display" });
export const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--nb-serif" });
export const mono = Space_Mono({ subsets: ["latin"], weight: ["400", "700"], variable: "--nb-mono" });
export const hand = Caveat({ subsets: ["latin"], weight: ["500", "700"], variable: "--nb-hand" });

export const FONTS = [display, serif, mono, hand].map((f) => f.variable).join(" ");
