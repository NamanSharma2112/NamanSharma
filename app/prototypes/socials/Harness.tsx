"use client";

import * as React from "react";
import { Picker } from "../Picker";
import { Front, contact, intro } from "../Front";
import { FocusBlur, type FocusLink } from "./FocusBlur";

const LINKS: FocusLink[] = [
  { label: "X", href: "https://x.com/NamanSharma2112" },
  { label: "GitHub", href: "https://github.com/NamanSharma2112" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/namansharma--ns/" },
  { label: "Email", href: "mailto:namansharmans03@gmail.com" },
];

const NAMES = ["Liquid (now)", "Corner row", "Sign-off"];

/* 1 · Liquid (now): the gooey + in the corner, as the site has it today.
   2 · Corner row: FocusBlur takes the corner, small, always showing.
   3 · Sign-off: FocusBlur, large, is how the last chapter ends; nothing
       in the corner. */
export function Harness() {
  return (
    <Picker
      names={NAMES}
      render={(v) =>
        v === 0 ? (
          <Front chapters={[intro(), contact()]} />
        ) : v === 1 ? (
          <Front
            chapters={[intro(), contact()]}
            corner={
              <nav className="socials fb-corner" aria-label="Socials">
                <FocusBlur items={LINKS} size="sm" />
              </nav>
            }
          />
        ) : (
          <Front
            chapters={[
              intro(),
              contact(
                <nav className="ln" aria-label="Socials">
                  <FocusBlur items={LINKS} size="lg" />
                </nav>,
              ),
            ]}
            corner={null}
          />
        )
      }
    />
  );
}
