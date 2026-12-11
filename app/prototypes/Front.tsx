"use client";

import * as React from "react";
import Link from "next/link";
import { Chapters, type Chapter } from "@/components/chapters/Chapters";
import { ContactCta, Mark, Socials } from "@/components/chapters/Pieces";
import { Signature } from "@/components/chapters/Signature";
import { StarOnGithub } from "@/components/chapters/StarOnGithub";
import "@/components/chapters/chapters.css";

/* The front page as app/page.tsx builds it, in pieces, so a prototype can
   swap one piece and judge it in the real page around it. */

export function intro(extra?: React.ReactNode): Chapter {
  return {
    label: "Intro",
    content: (
      <>
        <div className="ln mark-row" aria-hidden="true">
          <Mark />
        </div>
        <h1 className="ln name">Naman Sharma</h1>
        <p className="ln">
          Design engineer. I build for the web, and I care about how an interface feels — the easing curve, the hairline, the way a thing
          behaves when you interrupt it halfway.
        </p>
        <p className="ln">Open to roles and freelance work.</p>
        <div className="ln cta-row">
          <ContactCta />
        </div>
        <p className="ln hint">
          See my <Link href="/work">work</Link>, or scroll to say hello.
        </p>
        {extra}
      </>
    ),
  };
}

export function contact(reach?: React.ReactNode): Chapter {
  return {
    label: "Contact",
    content: (
      <>
        <h2 className="ln name">Say hello</h2>
        <p className="ln">
          Design and build are the same job to me, and a thing is finished when it reads true. If yours has a mechanism in it, I&rsquo;d like to
          hear about it.
        </p>
        {reach ?? (
          <p className="ln">
            Reach out anytime on <a href="https://x.com/NamanSharma2112">X</a>, <a href="https://github.com/NamanSharma2112">GitHub</a> or{" "}
            <a href="mailto:namansharmans03@gmail.com">email</a>, or read my <Link href="/blog">writing</Link>.
          </p>
        )}
        <div className="ln cta-row">
          <ContactCta />
        </div>
        <div className="ln sign-row">
          <Signature />
        </div>
      </>
    ),
  };
}

/* corner: what sits bottom left; the gooey socials unless a variant says otherwise */
export function Front({ chapters, corner }: { chapters: Chapter[]; corner?: React.ReactNode | null }) {
  return (
    <div className="front">
      <Chapters chapters={chapters} />
      {corner === undefined ? (
        <div className="socials">
          <Socials />
        </div>
      ) : (
        corner
      )}
      <StarOnGithub />
    </div>
  );
}
