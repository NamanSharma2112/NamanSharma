/* ══ The playground's crates, and what is in them ═══════════════════════
   Three crates: records, photos, and one kept for later. Everything here
   is sample content for now.

   ── TO ADD YOUR OWN ───────────────────────────────────────────────────
   A record: give the album a `cover` (an image in /public, square) and
   each track a `src` (an audio file in /public, e.g. "/playground/songs/
   one.mp3"). A track with a `src` plays that file; a track without one is
   made up on the spot by lib/synth.ts from its seed, a 30-second sketch,
   so the player always has something to play. An album without a `cover`
   gets a generated one in its `hue`.

   A photo: give it a `src` (an image in /public). Without one it is a
   generated landscape from its seed. */

export type Track = {
  title: string;
  /* an audio file to play; without one, a generated 30-second sketch */
  src?: string;
};

/* the generated sketch's character: how fast, how dark, how busy */
export type Mood = "dusk" | "drive" | "bloom" | "rain" | "glow";

export type Album = {
  id: string;
  title: string;
  artist: string;
  year: number;
  /* the generated cover's colour, 0–360, and its pattern */
  hue: number;
  art: "sun" | "waves" | "grid" | "rings" | "type" | "bars";
  mood: Mood;
  /* a square image in /public; without one, the generated cover */
  cover?: string;
  tracks: Track[];
};

export type Photo = {
  id: string;
  title: string;
  place: string;
  /* an image in /public; without one, a generated landscape */
  src?: string;
  seed: number;
};

export type Crate =
  | { id: "records"; name: string; color: string; kind: "records" }
  | { id: "photos"; name: string; color: string; kind: "photos" }
  | { id: "soon"; name: string; color: string; kind: "soon" };

export const CRATES: Crate[] = [
  { id: "records", name: "Records", color: "#2f6bf0", kind: "records" },
  { id: "photos", name: "Photos", color: "#8b4ee8", kind: "photos" },
  { id: "soon", name: "Coming soon", color: "#1f9d55", kind: "soon" },
];

export const ALBUMS: Album[] = [
  {
    id: "night-bus",
    title: "Night Bus",
    artist: "Low Orbit",
    year: 2024,
    hue: 222,
    art: "sun",
    mood: "dusk",
    tracks: [{ title: "Last Stop" }, { title: "Window Seat" }, { title: "Sodium Lights" }, { title: "Ring Road" }, { title: "Home by Two" }],
  },
  {
    id: "paper-moons",
    title: "Paper Moons",
    artist: "June Harbor",
    year: 2023,
    hue: 330,
    art: "rings",
    mood: "bloom",
    tracks: [{ title: "Folded" }, { title: "Tide Tables" }, { title: "Slow Bloom" }, { title: "Small Hours" }],
  },
  {
    id: "static-garden",
    title: "Static Garden",
    artist: "Velvet Static",
    year: 2022,
    hue: 150,
    art: "grid",
    mood: "rain",
    tracks: [{ title: "Greenhouse" }, { title: "Moss" }, { title: "Rain Delay" }, { title: "Under Glass" }, { title: "Seedlings" }, { title: "After" }],
  },
  {
    id: "overdrive",
    title: "Overdrive",
    artist: "Kite Club",
    year: 2025,
    hue: 14,
    art: "bars",
    mood: "drive",
    tracks: [{ title: "Green Light" }, { title: "Fast Lane" }, { title: "Tail Lights" }, { title: "Exit 9" }],
  },
  {
    id: "honey",
    title: "Honey",
    artist: "Marlo",
    year: 2021,
    hue: 42,
    art: "type",
    mood: "glow",
    tracks: [{ title: "Golden" }, { title: "Slow Dance" }, { title: "Porch Light" }, { title: "Sweet Spot" }, { title: "Late Sun" }],
  },
  {
    id: "blue-hour",
    title: "Blue Hour",
    artist: "Northern Lines",
    year: 2020,
    hue: 200,
    art: "waves",
    mood: "dusk",
    tracks: [{ title: "Low Tide" }, { title: "Harbour" }, { title: "Undertow" }, { title: "Lighthouse" }],
  },
  {
    id: "neon-psalms",
    title: "Neon Psalms",
    artist: "Ada Vale",
    year: 2024,
    hue: 285,
    art: "rings",
    mood: "drive",
    tracks: [{ title: "Arcade" }, { title: "Pink Noise" }, { title: "Afterglow" }, { title: "Night Shift" }, { title: "Encore" }],
  },
  {
    id: "terracotta",
    title: "Terracotta",
    artist: "The Clay Rooms",
    year: 2019,
    hue: 24,
    art: "sun",
    mood: "glow",
    tracks: [{ title: "Kiln" }, { title: "Courtyard" }, { title: "Siesta" }, { title: "Red Earth" }],
  },
];

export const PHOTOS: Photo[] = [
  { id: "p1", title: "First light", place: "Ridge", seed: 11 },
  { id: "p2", title: "Still water", place: "Lake", seed: 23 },
  { id: "p3", title: "Long shadows", place: "Valley", seed: 37 },
  { id: "p4", title: "Pink hour", place: "Coast", seed: 41 },
  { id: "p5", title: "Blue ridge", place: "Highlands", seed: 58 },
  { id: "p6", title: "Golden field", place: "Plains", seed: 64 },
  { id: "p7", title: "Night ferry", place: "Bay", seed: 79 },
  { id: "p8", title: "Haze", place: "Foothills", seed: 85 },
  { id: "p9", title: "Afterglow", place: "Dunes", seed: 97 },
];

/* a small seeded random, so a generated cover, picture or song is the
   same every time */
export function seeded(seed: number) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const seedOf = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);
