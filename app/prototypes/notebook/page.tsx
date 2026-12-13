import type { Metadata } from "next";
import { Harness } from "./Harness";

export const metadata: Metadata = {
  title: "Notebook prototypes — Naman Sharma",
  robots: { index: false, follow: false },
};

export default function NotebookPrototypes() {
  return <Harness />;
}
