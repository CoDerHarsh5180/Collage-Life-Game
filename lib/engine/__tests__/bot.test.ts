import { describe, expect, it } from "vitest";
import { createGame } from "../game";
import { LEVELS } from "../levels";
import { isBuilt } from "../panels/registry";
import { playWithBot, runUntil } from "./helpers";

// Proof that the game is fair: a decent player wins every level, a player who does nothing loses.
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];

describe("bot players", () => {
  for (const level of LEVELS) {
    it.skipIf(!level.panels.every(isBuilt))(`a decent player beats level ${level.id} (${level.name})`, () => {
      for (const seed of SEEDS) {
        const end = playWithBot(createGame({ levelId: level.id, seed }));
        expect({ seed, phase: end.phase, reason: end.overReason }).toEqual({
          seed,
          phase: level.id === LEVELS.at(-1)!.id ? "won" : "shop",
          reason: null,
        });
      }
    });
  }

  it("a player who does nothing loses level 1", () => {
    const start = { ...createGame({ seed: 3 }), phase: "playing" as const };
    const end = runUntil(start, (s) => s.phase !== "playing");
    expect(end.phase).toBe("over");
  });
});
