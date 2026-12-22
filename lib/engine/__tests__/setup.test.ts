import { describe, expect, it } from "vitest";
import { LEVELS, getLevel } from "../levels";
import { createRng } from "../rng";

describe("levels", () => {
  it("each level keeps the panels of the one before and adds more", () => {
    for (let i = 1; i < LEVELS.length; i++) {
      const prev = LEVELS[i - 1].panels;
      expect(LEVELS[i].panels.slice(0, prev.length)).toEqual(prev);
      expect(LEVELS[i].panels.length).toBeGreaterThan(prev.length);
    }
  });

  it("at most 6 panels fit the board", () => {
    for (const l of LEVELS) expect(l.panels.length).toBeLessThanOrEqual(6);
  });

  it("getLevel finds by id", () => {
    expect(getLevel(3).name).toBe("Social life");
  });
});

describe("rng", () => {
  it("same seed gives the same numbers", () => {
    const a = createRng(42);
    const b = createRng(42);
    for (let i = 0; i < 5; i++) expect(a()).toBe(b());
  });
});
