import { describe, it } from "vitest";
import { createGame } from "../game";
import { LEVELS } from "../levels";
import { isBuilt } from "../panels/registry";
import { playWithBot } from "./helpers";

// Balance report, not a test: `npm run sim`. Shows how fast, average and slow bots do on each level,
// so balance.ts changes can be judged with numbers. Skipped in `npm test`.
const REACTIONS = { fast: 200, average: 350, slow: 500 };
const SEEDS = [1, 2, 3, 4, 5];

describe.runIf(import.meta.env.MODE === "sim")("balance report", () => {
  it("prints bot results per level", () => {
    const rows = [];
    for (const level of LEVELS.filter((l) => l.panels.every(isBuilt))) {
      for (const [player, reactionMs] of Object.entries(REACTIONS)) {
        const runs = SEEDS.map((seed) => playWithBot(createGame({ levelId: level.id, seed }), reactionMs));
        const avg = (f: (s: (typeof runs)[number]) => number) => Math.round(runs.reduce((a, s) => a + f(s), 0) / runs.length);
        rows.push({
          level: `${level.id} ${level.name}`,
          player,
          cleared: `${runs.filter((s) => s.phase === "shop" || s.phase === "won").length}/${runs.length}`,
          done: avg((s) => s.stats.done),
          missed: avg((s) => s.stats.missed),
          hearts: avg((s) => s.hearts),
          energy: avg((s) => s.energy),
          coinsEarned: avg((s) => s.aura),
          coinsLeft: avg((s) => s.coins),
          orders: avg((s) => s.stats.orders),
          bestCombo: avg((s) => s.bestCombo),
        });
      }
    }
    console.table(rows);
  }, 120_000); // plays every level many times
});
