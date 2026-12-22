import type { PanelAction } from "../types";

/**
 * Shared shape of Phone, Lab and Exam: a prompt and numbered options. The UI draws all three with
 * one ChoicePanel. `tried` holds options already picked wrong (they get crossed out).
 */
export interface ChoiceTask {
  kind: "phone" | "lab" | "exam";
  from?: string;       // phone: who texted
  prompt: string;
  options: string[];
  tried: number[];
}

/** Key "1".."n" or on-screen button "choice:i" -> 0-based option index, else null. */
export function choiceIndex(action: PanelAction, count: number): number | null {
  const raw = action.type === "key" ? action.key : action.id.startsWith("choice:") ? action.id.slice(7) : "";
  const n = action.type === "key" ? Number(raw) - 1 : Number(raw);
  return /^\d$/.test(raw) && n >= 0 && n < count ? n : null;
}

/** Fisher-Yates with the game rng, so the same seed gives the same order. */
export function shuffled<T>(rng: () => number, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
