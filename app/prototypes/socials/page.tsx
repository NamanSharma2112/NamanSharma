import type { Metadata } from "next";
import { Harness } from "./Harness";

export const metadata: Metadata = {
  title: "Prototype · Socials",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <Harness />;
}
