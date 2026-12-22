// The student, drawn as code: one string per pixel row, one char per pixel.
// Faces right by default (backpack on the left); the renderer flips it to face the focused tile.

export type Mood = "fresh" | "tired" | "cooked" | "sleep" | "dance" | "eat";

const BODY = [
  "....HHHHH...",
  "...HHHHHHH..",
  "..HHHHHHHHH.",
  "..HSSSSSSSH.",
  "..SSE1SSE1S.", // eyes
  "..SSSSSSSSS.",
  "..SSSS22SSS.", // mouth
  "...SSSSSSS..",
  "....SSSSS...",
  "..KTTTTTTT..",
  ".KKTTTTTTTT.",
  ".KKTTTTTTTS.",
  ".KKTTTTTTTS.",
  "..PPPPPPPP..",
  "..PP....PP..",
  "..BB....BB..",
];

// Per mood: what the eye ("1") and mouth ("2") pixels become.
const FACE: Record<Mood, { eye: string; mouth: string }> = {
  fresh: { eye: "E", mouth: "M" },
  tired: { eye: "L", mouth: "E" },
  cooked: { eye: "R", mouth: "M" },
  sleep: { eye: "S", mouth: "E" },
  dance: { eye: "E", mouth: "M" },
  eat: { eye: "E", mouth: "O" },
};

/** Token names (CSS variables), never raw colors. */
const COLORS: Record<string, string> = {
  H: "var(--p-night)",
  S: "var(--p-orange)",
  E: "var(--outline)",
  L: "var(--p-plum)",
  R: "var(--p-red)",
  M: "var(--p-red)",
  O: "var(--outline)",
  T: "var(--p-sky)",
  K: "var(--p-green)",
  P: "var(--p-navy)",
  B: "var(--outline)",
};

export const STUDENT_SIZE = { w: BODY[0].length, h: BODY.length };

export function studentPixels(mood: Mood): { x: number; y: number; fill: string }[] {
  const face = FACE[mood];
  const out: { x: number; y: number; fill: string }[] = [];
  BODY.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const c = ch === "1" ? face.eye : ch === "2" ? face.mouth : ch;
      if (c !== ".") out.push({ x, y, fill: COLORS[c] });
    });
  });
  return out;
}
