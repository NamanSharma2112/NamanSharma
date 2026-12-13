import type { Metadata } from "next";
import { Playground } from "@/components/playground/Playground";
import "@/components/playground/playground.css";

export const metadata: Metadata = {
  title: "Playground — Naman Sharma",
  description: "Crates of things I keep around: records to put on a turntable, photos to hold up to the light.",
};

export default function PlaygroundPage() {
  return (
    <main className="page playpage">
      <Playground />
    </main>
  );
}
