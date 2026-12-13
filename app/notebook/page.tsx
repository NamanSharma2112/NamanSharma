import type { Metadata } from "next";
import { Notebook } from "./Notebook";

export const metadata: Metadata = {
  title: "Notebook — Naman Sharma",
  description: "The work as a passport: eight projects, thirty screens, stamped and kept.",
};

export default function NotebookPage() {
  return <Notebook />;
}
