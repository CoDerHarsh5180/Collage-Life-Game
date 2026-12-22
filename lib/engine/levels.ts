import type { LevelConfig } from "./types";

// Difficulty lives here, never inside panels. See docs/PLAN.md section 2.
export const LEVELS: LevelConfig[] = [
  { id: 1, name: "Orientation", durationMs: 60_000, panels: ["attendance", "writing"], speed: 1, burnoutRate: 0 },
  { id: 2, name: "Assignments", durationMs: 75_000, panels: ["attendance", "writing", "math"], speed: 1.1, burnoutRate: 0.6 },
  { id: 3, name: "Social life", durationMs: 75_000, panels: ["attendance", "writing", "math", "phone"], speed: 1.2, burnoutRate: 0.7 },
  { id: 4, name: "Fest week", durationMs: 90_000, panels: ["attendance", "writing", "math", "phone", "body"], speed: 1.3, burnoutRate: 0.8 },
  { id: 5, name: "Finals", durationMs: 90_000, panels: ["attendance", "writing", "math", "phone", "body", "wallet"], speed: 1.5, burnoutRate: 0.9 },
];

export const START_HEARTS = 4;
export const MAX_BURNOUT = 100;

export function getLevel(id: number): LevelConfig {
  const level = LEVELS.find((l) => l.id === id);
  if (!level) throw new Error(`Unknown level ${id}`);
  return level;
}
