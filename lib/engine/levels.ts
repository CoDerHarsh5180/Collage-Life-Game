import type { LevelConfig } from "./types";

// Level structure. All other tuning numbers live in balance.ts. See docs/PLAN.md section 3.
export const LEVELS: LevelConfig[] = [
  {
    id: 1, name: "Orientation", durationMs: 60_000,
    panels: ["attendance", "writing"],
    speed: 1, gapScale: 1, energyDrain: 0, enjoyEvents: 0, priceScale: 1, items: ["water", "chai", "maggi"],
  },
  {
    id: 2, name: "Assignment szn", durationMs: 75_000,
    panels: ["attendance", "writing", "math"],
    speed: 1, gapScale: 1, energyDrain: 0.35, enjoyEvents: 1, priceScale: 1.1, items: ["water", "chai", "maggi"],
  },
  {
    id: 3, name: "Situationship era", durationMs: 75_000,
    panels: ["attendance", "writing", "math", "phone"],
    speed: 1.05, gapScale: 1.2, energyDrain: 0.4, enjoyEvents: 1, priceScale: 1.2, items: ["water", "chai", "maggi"],
  },
  {
    id: 4, name: "Fest week", durationMs: 90_000,
    panels: ["attendance", "writing", "math", "phone", "lab"],
    speed: 1.05, gapScale: 1.6, energyDrain: 0.45, enjoyEvents: 2, priceScale: 1.3, items: ["water", "chai", "maggi", "pizza"],
  },
  {
    // Finals: no lectures, only exams. Exam takes Attendance's slot.
    id: 5, name: "Finals", durationMs: 90_000,
    panels: ["exam", "writing", "math", "phone", "lab"],
    speed: 1.1, gapScale: 1.8, energyDrain: 0.5, enjoyEvents: 2, priceScale: 1.4, items: ["water", "chai", "maggi", "pizza"],
  },
];

export function getLevel(id: number): LevelConfig {
  const level = LEVELS.find((l) => l.id === id);
  if (!level) throw new Error(`Unknown level ${id}`);
  return level;
}
