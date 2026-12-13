import { Anton, Caveat } from "next/font/google";

/* the two faces the notebook shares with its sticker on the front page: a
   tall condensed one for what is printed big, and a hand */
export const display = Anton({ subsets: ["latin"], weight: "400", variable: "--nb-display" });
export const hand = Caveat({ subsets: ["latin"], weight: ["500", "700"], variable: "--nb-hand" });
